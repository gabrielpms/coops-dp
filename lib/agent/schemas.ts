import { z } from 'zod';
import { TOOLS } from '@/lib/tools';

// Saída de cada passo do motor. Tudo é validado antes de ser guardado; o que falta vira texto "[CONFIRMAR …]", nunca número inventado.
// Cada campo é declarado uma vez só: daí saem a validação, o corte e o texto do formato que vai no prompt (a `description`), para os limites não divergirem.
const FRENTES = ['heuristica', 'metricas', 'estrategia'] as const;
export type Frente = (typeof FRENTES)[number];
const TOOL_IDS: string[] = TOOLS.map((t) => t.id);

/**
 * Os schemas dos passos, em duas versões com os mesmos campos e limites:
 * - `strict` (conector): texto ou lista acima do limite é recusado, porque o Claude da pessoa reescreve na hora;
 * - sem `strict` (chave da Anthropic): corta, porque pedir de novo custaria outra chamada.
 */
function build(strict: boolean) {
  const txt = (max: number, { ex, optional }: { ex?: string; optional?: boolean } = {}) => {
    const base = z.string().trim();
    const limited: z.ZodType<string> = strict
      ? base.superRefine((s, ctx) => { if (s.length > max) ctx.addIssue({ code: 'custom', message: `tem ${s.length} caracteres e o limite é ${max}` }); })
      : base.transform((s) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s));
    return (optional ? limited.default('') : limited).describe(`"${ex ? `ex.: ${ex}` : '…'} (até ${max} caracteres)"`) as z.ZodType<string>;
  };
  const opt = (max: number, ex?: string) => txt(max, { ex, optional: true });
  const list = <T extends z.ZodType>(item: T, max: number) => {
    const base = z.array(item);
    const limited = strict
      ? base.superRefine((l, ctx) => { if (l.length > max) ctx.addIssue({ code: 'custom', message: `tem ${l.length} itens e o limite é ${max}` }); })
      : base.transform((l) => l.slice(0, max));
    return (limited as z.ZodType<z.output<T>[]>).default([]).describe(`[${item.description}, … até ${max} itens]`) as z.ZodType<z.output<T>[]>;
  };
  const obj = <S extends z.ZodRawShape>(shape: S) => z.object(shape).describe(`{${Object.entries(shape).map(([k, f]) => `"${k}":${(f as z.ZodType).description}`).join(',')}}`);
  const orElse = <T extends z.ZodType>(field: T, value: z.output<T>) => (field as z.ZodType<z.output<T>>).default(value as never).describe(field.description!) as z.ZodType<z.output<T>>;
  const oneOf = <const V extends readonly [string, ...string[]]>(values: V, fallback: V[number]) => z.enum(values).catch(fallback as never).describe(`"${values.join('|')}"`);

  const score = z.coerce.number().min(0).max(100).transform((n) => Math.round(n)).describe('0-100');
  const scoreOuNull = score.nullable().catch(null).describe('0-100 ou null');
  const frente = z.enum(FRENTES).describe(`"${FRENTES.join('|')}"`);
  const sev = oneOf(['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'], 'MEDIO');
  const lvl = oneOf(['ALTO', 'MEDIO', 'BAIXO'], 'MEDIO');
  const tela = opt(80, 'Tela 2');

  // os itens que podem receber contexto para reanálise (lib/agent/reanalysisRules.ts), pela letra da chave
  const pontos = {
    p: obj({ item: txt(400), tipo: oneOf(['CORRECAO', 'DECISAO', 'LACUNA'], 'CORRECAO'), frentes: list(frente, 3), impacto: lvl, esforco: lvl, tela }),
    h: obj({ tela, titulo: txt(160), severidade: sev, principio: opt(160), descricao: txt(1000), recomendacao: opt(800) }),
    m: obj({ tela, camada: oneOf(['NEGOCIO', 'PRODUTO', 'EXPERIENCIA'], 'PRODUTO'), evento: txt(200), porque: opt(700), pergunta: opt(300), gatilho: opt(300), atributos: opt(400), metrica: opt(400) }),
    e: obj({ tela, titulo: txt(160), severidade: sev, descricao: txt(1000), recomendacao: opt(800), fonte: opt(500, 'UX Estratégico, cap. 4: “trecho copiado”') }),
  };

  const passos = {
    rotear: obj({
      tipoMaterial: opt(200),
      frentes: z.array(frente).min(1).max(3).describe(`["${FRENTES.join('","')}"]`),
      coreAction: opt(300),
      suposicoes: list(txt(400), 8),
      justificativa: opt(600),
    }),
    heuristica: obj({
      score,
      resumo: txt(1600),
      achados: list(pontos.h, 15),
      funciona: list(txt(400), 6),
      perguntas: list(txt(400), 6),
    }),
    metricas: obj({
      coreAction: txt(400),
      confirmada: z.boolean().catch(false).describe('false'),
      pontos: list(pontos.m, 25),
      lacunas: list(txt(400), 12),
    }),
    estrategia: obj({
      score,
      problema: obj({ veredito: oneOf(['CLARO', 'PARCIAL', 'AUSENTE'], 'PARCIAL'), justificativa: txt(1400) }),
      gaps: list(pontos.e, 12),
      cenarios: list(obj({ titulo: txt(200), plausibilidade: oneOf(['PROVAVEL', 'PLAUSIVEL', 'POSSIVEL', 'SURPRESA'], 'POSSIVEL'), sinalAlerta: opt(400), mitigacao: opt(500) }), 8),
      horizontes: orElse(obj({ h1: opt(1000), h2: opt(1000), h3: opt(1000) }), { h1: '', h2: '', h3: '' }),
      dicas: orElse(obj({ quick: list(txt(400), 8), estruturantes: list(txt(400), 8) }), { quick: [], estruturantes: [] }),
      provocacoes: list(txt(300), 15),
      funciona: list(txt(400), 6),
      leituras: opt(1000),
    }),
    consolidar: obj({
      resumo: txt(1200),
      scoreUsabilidade: scoreOuNull,
      scoreEstrategico: scoreOuNull,
      coreAction: opt(400),
      maiorRisco: opt(600),
      recomendacao: opt(700),
      prioridades: list(pontos.p, 10),
      proximosPassos: list(obj({ acao: txt(400), dono: oneOf(['DESIGN', 'PRODUTO', 'DADOS', 'ENGENHARIA', 'NEGOCIO', 'ATENDIMENTO', 'COMPLIANCE'], 'PRODUTO') }), 6),
      momento: z.coerce.number().int().min(1).max(5).describe('1-5'),
      motivoMomento: opt(600),
      // id fora do catálogo sai em silêncio (não é texto da análise); o orquestrador completa até 4
      ferramentas: list(z.string().describe('"id do catálogo"'), 6).transform((ids) => ids.filter((i) => TOOL_IDS.includes(i)).slice(0, 6)).describe('["id do catálogo", … de 4 a 6 itens]'),
    }),
  };
  return { passos, pontos };
}

const cut = build(false).passos, strict = build(true);
export const routerSchema = cut.rotear;
export const heuristicaSchema = cut.heuristica;
export const metricasSchema = cut.metricas;
export const estrategiaSchema = cut.estrategia;
export const consolidadoSchema = cut.consolidar;
export type Router = z.infer<typeof routerSchema>;
export type Consolidado = z.infer<typeof consolidadoSchema>;

/** Por que a frente não rodou. Pareceres antigos podem não ter o motivo; também não tem a frente que o roteamento preferiu não pedir. */
export type Skipped = Partial<Record<Frente, 'DESLIGADA' | 'SEM_TELAS'>>;
export type Resultados = Partial<{ rotear: Router; heuristica: z.infer<typeof heuristicaSchema>; metricas: z.infer<typeof metricasSchema>; estrategia: z.infer<typeof estrategiaSchema>; consolidar: Consolidado; skipped: Skipped }>;
export const FRONT_SCHEMA = { heuristica: heuristicaSchema, metricas: metricasSchema, estrategia: estrategiaSchema } as const;
/** Os mesmos formatos, para o conector: recusam o que passa do limite em vez de cortar. */
export const STRICT_SCHEMA = strict.passos;
/** Os campos de um ponto, com os mesmos limites: o que a reanálise pode mudar nele. */
export const STRICT_POINT = strict.pontos;
/** O formato de cada passo, em texto, com o limite de cada campo. */
export const shapeOf = (step: keyof typeof cut): string => cut[step].description!;

/** Extrai o último bloco JSON da resposta (cerca ```json ou o último objeto {...}) e o devolve já interpretado. */
export function extractJson(text: string): unknown {
  const fences = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1].trim()).filter((x) => x.startsWith('{') || x.startsWith('['));
  const candidates = fences.length ? fences : [text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)];
  for (const c of candidates.reverse()) { try { return JSON.parse(c); } catch { /* tenta o anterior */ } }
  throw new Error('A resposta do agente não trouxe um JSON válido.');
}
