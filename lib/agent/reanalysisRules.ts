import { createHash } from 'node:crypto';
import { z } from 'zod';
import { CATEGORIA_DE, type Categoria, type Mudanca } from '@/lib/reanalysis';
import { STRICT_POINT, STRICT_SCHEMA, type Frente, type Resultados } from './schemas';

// Regras da reanálise de um ponto: o que o Claude pode mudar, o que é recusado e o que mudou. Sem banco.

type Letra = keyof typeof STRICT_POINT;
type Item = Record<string, unknown>;
type Conclusao = Exclude<Categoria, 'metricas'>;
/** Uma reanálise que entrou: como estava antes o que ela mudou. Só cresce, para o que era antes nunca se perder. */
type Antes = { em: string; pontos: Record<string, Item>; notas: Partial<Record<Categoria, number>>; conclusoes: Partial<Record<Categoria, string>> };
/** Guardado em AgentRun.state.review. */
export type Review = {
  /** ponto que mudou pela reanálise de outro */ origens?: Record<string, { de: string; texto: string; mudou: Mudanca[] }>;
  /** a nota original, gravada só na primeira mudança */ notas?: Partial<Record<Categoria, number>>;
  /** a conclusão original e o último ponto que a mudou */ conclusoes?: Partial<Record<Categoria, { antes: string; de: string }>>;
  historico?: Antes[];
};

const listas = (r: Resultados): Record<Letra, Item[] | undefined> => ({ p: r.consolidar?.prioridades, h: r.heuristica?.achados, m: r.metricas?.pontos, e: r.estrategia?.gaps });
/** Todos os pontos do parecer, pela chave. */
export const pontosDe = (r: Resultados): Map<string, Item> => new Map(Object.entries(listas(r)).flatMap(([k, l]) => (l ?? []).map((x, n) => [`${k}${n}`, x] as const)));
const letra = (chave: string) => chave[0] as Letra;
export const tituloDe = (chave: string, x: Item) => String({ p: x.item, h: x.titulo, m: x.evento, e: x.titulo }[letra(chave)] ?? '');
const NOME: Record<Letra, string> = { p: 'Prioridade', h: 'Achado', m: 'Ponto', e: 'Gap' };
/** O nome que a pessoa vê: "Achado 1". */
export const nomeDe = (chave: string) => `${NOME[letra(chave)]} ${Number(chave.slice(1)) + 1}`;
/** Muda quando o contexto é editado: a resposta do texto antigo não vale para o novo. */
export const codigoDe = (n: { id: string; text: string }) => createHash('sha256').update(`${n.id}\n${n.text}`).digest('hex').slice(0, 10);

// ---------- o que mudou ----------
const GRAVIDADE: Record<string, string> = { CRITICO: 'crítica', ALTO: 'alta', MEDIO: 'média', BAIXO: 'baixa' };
const NIVEL: Record<string, string> = { ALTO: 'alto', MEDIO: 'médio', BAIXO: 'baixo' };
const TIPO: Record<string, string> = { CORRECAO: 'correção', DECISAO: 'decisão do time', LACUNA: 'lacuna de design' };
const CAMADA: Record<string, string> = { NEGOCIO: 'negócio', PRODUTO: 'produto', EXPERIENCIA: 'experiência' };
const FRENTE: Record<Frente, string> = { heuristica: 'Usabilidade', metricas: 'Métricas', estrategia: 'Estratégia' };
const frentes = (v: unknown) => (v as Frente[]).map((f) => FRENTE[f]).join(', ').replace(/, ([^,]*)$/, ' e $1');
const de = (mapa: Record<string, string>) => (v: unknown) => mapa[String(v)] ?? String(v);
const texto = (v: unknown) => String(v ?? '');
/** Nome na tela e, nos campos curtos, como mostrar o valor. Sem o segundo, é texto longo: vai só o de antes. */
const CAMPOS: Record<string, [string, ((v: unknown) => string)?]> = {
  severidade: ['Gravidade', de(GRAVIDADE)], impacto: ['Impacto', de(NIVEL)], esforco: ['Esforço', de(NIVEL)], tipo: ['Tipo', de(TIPO)], camada: ['Camada', de(CAMADA)], frentes: ['Frentes', frentes],
  tela: ['Tela', texto], titulo: ['Título', texto], evento: ['Evento', texto],
  item: ['Prioridade'], principio: ['Princípio'], descricao: ['O que acontece'], recomendacao: ['Recomendação'], fonte: ['Fonte'], porque: ['Por que medir'], pergunta: ['Pergunta que responde'], gatilho: ['Gatilho'], atributos: ['Atributos'], metrica: ['Métrica'],
};
const VAZIO = 'não informado';
const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
/** Compara o ponto antes e depois. Quem diz o que mudou é a plataforma, e não o Claude. */
export function oQueMudou(antes: Item, agora: Item): Mudanca[] {
  return Object.keys(CAMPOS).filter((k) => k in agora && !igual(antes[k], agora[k])).map((k) => {
    const [campo, curto] = CAMPOS[k];
    return curto ? { campo, antes: curto(antes[k] ?? '') || VAZIO, agora: curto(agora[k]) || VAZIO } : { campo, antes: texto(antes[k]) || VAZIO };
  });
}

// ---------- o que o Claude envia ----------
const DECISOES = ['MANTIDO', 'AJUSTADO', 'DESCARTADO'] as const;
const MOTIVO_MAX = 900;
const frase = z.string().trim().min(1, 'escreva o texto').superRefine((s, ctx) => { if (s.length > MOTIVO_MAX) ctx.addIssue({ code: 'custom', message: `tem ${s.length} caracteres e o limite é ${MOTIVO_MAX}` }); });
const novo = z.record(z.string(), z.unknown()).nullish().transform((v) => v ?? {});
const nota = z.number().min(0).max(100).transform((n) => Math.round(n)).nullish();
const envioSchema = z.strictObject({
  pontos: z.array(z.strictObject({ ponto: z.string(), rodada: z.string({ message: 'copie o código "rodada" do ponto, como veio em obter_reanalise' }), decisao: z.enum(DECISOES), motivo: frase, novo })),
  outros: z.array(z.strictObject({ ponto: z.string(), de: z.string(), motivo: frase, novo })).nullish().transform((l) => l ?? []),
  scoreUsabilidade: nota, scoreEstrategico: nota,
  conclusoes: z.array(z.strictObject({ categoria: z.enum(['prioridades', 'usabilidade', 'estrategia'], { message: 'use prioridades, usabilidade ou estrategia (a conclusão de métricas é montada pela plataforma)' }), de: z.string(), texto: z.string() })).nullish().transform((l) => l ?? []),
});

const campos = (k: Letra) => STRICT_POINT[k].shape as Record<string, z.ZodType>;
const CONCLUSAO: Record<Conclusao, { campo: z.ZodType; ler: (r: Resultados) => string | undefined; gravar: (r: Resultados, t: string) => void }> = {
  prioridades: { campo: STRICT_SCHEMA.consolidar.shape.resumo, ler: (r) => r.consolidar?.resumo, gravar: (r, t) => { r.consolidar!.resumo = t; } },
  usabilidade: { campo: STRICT_SCHEMA.heuristica.shape.resumo, ler: (r) => r.heuristica?.resumo, gravar: (r, t) => { r.heuristica!.resumo = t; } },
  estrategia: { campo: STRICT_SCHEMA.estrategia.shape.problema.shape.justificativa, ler: (r) => r.estrategia?.problema.justificativa, gravar: (r, t) => { r.estrategia!.problema.justificativa = t; } },
};
/** O formato do envio, em texto, com os limites de cada campo. */
export const formatoDoEnvio = (): string => [
  `{"pontos":[{"ponto":"chave","rodada":"código do ponto","decisao":"${DECISOES.join('|')}","motivo":"… (até ${MOTIVO_MAX} caracteres)","novo":{só em AJUSTADO}}],"outros":[{"ponto":"chave de outro ponto que o contexto afeta","de":"chave do ponto pedido que levou a isso","motivo":"… (até ${MOTIVO_MAX} caracteres)","novo":{…}}],"scoreUsabilidade":0-100,"scoreEstrategico":0-100,"conclusoes":[{"categoria":"prioridades|usabilidade|estrategia","de":"chave do ponto pedido","texto":"…"}]}`,
  '"novo" traz só os campos do ponto que mudam, com o valor inteiro de cada um. Os campos, pela letra da chave:',
  ...(['p', 'h', 'm', 'e'] as const).map((k) => `- ${k} (${NOME[k].toLowerCase()}): ${STRICT_POINT[k].description}`),
  `"texto" da conclusão é a conclusão inteira, já reescrita: prioridades ${CONCLUSAO.prioridades.campo.description}; usabilidade ${CONCLUSAO.usabilidade.campo.description}; estrategia ${CONCLUSAO.estrategia.campo.description}.`,
  'Só "pontos" é obrigatório. Deixe "outros", as notas e "conclusoes" de fora quando nada mudar neles.',
].join('\n');

const OBRIGATORIOS = ['item', 'titulo', 'evento', 'descricao', 'frentes'];
type Problema = { path: PropertyKey[]; message: string };
/** Lê os campos novos de um ponto, com os limites da análise. Aqui, valor fora da lista é recusado, e não trocado pelo padrão. */
function lerNovo(k: Letra, v: Item, path: PropertyKey[], problemas: Problema[]): Item {
  const out: Item = {}, shape = campos(k);
  for (const [campo, valor] of Object.entries(v)) {
    const onde = [...path, campo];
    if (!Object.hasOwn(shape, campo)) { problemas.push({ path: onde, message: `esse campo não existe neste ponto. Use: ${Object.keys(shape).join(', ')}` }); continue; }
    const r = shape[campo].safeParse(valor);
    if (!r.success) problemas.push(...r.error.issues.map((i) => ({ path: [...onde, ...i.path], message: i.message })));
    else if (typeof r.data === 'string' && r.data !== String(valor).trim()) problemas.push({ path: onde, message: `use um destes valores: ${shape[campo].description}` });
    else if (OBRIGATORIOS.includes(campo) && !(r.data as string | unknown[]).length) problemas.push({ path: onde, message: 'não pode ficar vazio' });
    else out[campo] = r.data;
  }
  return out;
}

export type Pedida = { id: string; point: string; text: string };
export type Resposta = { id: string; point: string; status: (typeof DECISOES)[number]; reply: string; changes: Mudanca[] };
type Entrada = { results: Resultados; review?: Review; pedidas: Pedida[]; /** pontos fora do parecer por uma reanálise anterior */ descartados: ReadonlySet<string>; envio: unknown; agora: Date };
type Saida = { ok: false; problemas: Problema[] } | { ok: true; results: Resultados; review: Review; respostas: Resposta[] };

/** Confere o envio inteiro e, se tudo vale, devolve o parecer ajustado e a resposta de cada ponto. Não altera o que recebeu. */
export function aplicar({ results: original, review: anterior, pedidas, descartados, envio, agora }: Entrada): Saida {
  const lido = envioSchema.safeParse(envio);
  if (!lido.success) return { ok: false, problemas: lido.error.issues };
  const e = lido.data, problemas: Problema[] = [];
  const recusa = (path: PropertyKey[], message: string) => { problemas.push({ path, message }); };
  const results = structuredClone(original), review: Review = structuredClone(anterior ?? {});
  const pontos = pontosDe(results), porChave = new Map(pedidas.map((p) => [p.point, p]));
  const antes: Antes = { em: agora.toISOString(), pontos: {}, notas: {}, conclusoes: {} };
  const respostas: Resposta[] = [], tocadas = new Set<Categoria>(), vistos = new Set<string>();

  /** Grava os campos novos e devolve o que mudou. */
  const ajusta = (chave: string, v: Item, path: PropertyKey[]): Mudanca[] => {
    const n = problemas.length, campos = lerNovo(letra(chave), v, path, problemas);
    if (problemas.length > n) return [];
    const item = pontos.get(chave)!, era = structuredClone(item);
    Object.assign(item, campos);
    const mudou = oQueMudou(era, item);
    if (mudou.length) antes.pontos[chave] = era;
    return mudou;
  };

  for (const [i, p] of e.pontos.entries()) {
    const pedida = porChave.get(p.ponto), at = (campo: string) => ['pontos', i, campo];
    if (!pontos.has(p.ponto)) { recusa(at('ponto'), `a chave "${p.ponto.slice(0, 20)}" não existe neste parecer`); continue; }
    if (!pedida) { recusa(at('ponto'), `${p.ponto} não está no pedido de reanálise. Se estava, o contexto foi editado ou apagado: tire este ponto do envio. Para outro ponto afetado, use "outros"`); continue; }
    if (vistos.has(p.ponto)) { recusa(at('ponto'), `${p.ponto} veio repetido`); continue; }
    vistos.add(p.ponto);
    if (p.rodada !== codigoDe(pedida)) { recusa(at('rodada'), 'o código não é o do contexto de agora: o texto pode ter sido editado. Chame obter_reanalise de novo e leia o contexto novo antes de responder'); continue; }
    const temNovo = Object.keys(p.novo).length > 0;
    let changes: Mudanca[] = [];
    if (p.decisao === 'AJUSTADO') {
      const n = problemas.length; changes = ajusta(p.ponto, p.novo, at('novo'));
      if (!changes.length && problemas.length === n) recusa(at('novo'), 'AJUSTADO não muda nada: traga em "novo" os campos com o valor novo, ou use MANTIDO');
    } else if (temNovo) recusa(at('novo'), `${p.decisao} não traz "novo". Para mudar o ponto, use AJUSTADO`);
    if (p.decisao !== 'MANTIDO' || descartados.has(p.ponto)) tocadas.add(CATEGORIA_DE[letra(p.ponto)]);
    respostas.push({ id: pedida.id, point: p.ponto, status: p.decisao, reply: p.motivo, changes });
  }
  const faltam = pedidas.filter((p) => !e.pontos.some((x) => x.ponto === p.point)).map((p) => p.point);
  if (faltam.length) recusa(['pontos'], `falta a resposta de: ${faltam.join(', ')}. Se não conhece algum, chame obter_reanalise de novo`);

  const origemValida = (chave: string, path: PropertyKey[]) => { if (!porChave.has(chave)) recusa(path, `"${chave.slice(0, 20)}" não está entre os pontos pedidos`); };
  const outros = new Set<string>();
  for (const [i, o] of e.outros.entries()) {
    const at = (campo: string) => ['outros', i, campo];
    origemValida(o.de, at('de'));
    if (!pontos.has(o.ponto)) { recusa(at('ponto'), `a chave "${o.ponto.slice(0, 20)}" não existe neste parecer`); continue; }
    if (porChave.has(o.ponto)) { recusa(at('ponto'), `${o.ponto} foi pedido: responda em "pontos"`); continue; }
    if (outros.has(o.ponto)) { recusa(at('ponto'), `${o.ponto} veio repetido`); continue; }
    outros.add(o.ponto);
    const n = problemas.length, mudou = ajusta(o.ponto, o.novo, at('novo'));
    if (!mudou.length) { if (problemas.length === n) recusa(at('novo'), 'não muda nada: traga os campos com o valor novo ou tire este ponto de "outros"'); continue; }
    (review.origens ??= {})[o.ponto] = { de: o.de, texto: o.motivo, mudou };
    tocadas.add(CATEGORIA_DE[letra(o.ponto)]);
  }

  const notas = [['scoreUsabilidade', 'usabilidade', results.heuristica], ['scoreEstrategico', 'estrategia', results.estrategia]] as const;
  for (const [campo, categoria, frente] of notas) {
    const valor = e[campo];
    if (valor == null || valor === frente?.score) continue;
    if (!frente) { recusa([campo], 'essa frente não fez parte do parecer'); continue; }
    if (!tocadas.has(categoria)) { recusa([campo], `a nota só muda com um ponto de ${categoria} ajustado ou descartado, ou com efeito em outro ponto dela`); continue; }
    antes.notas[categoria] = frente.score;
    review.notas = { [categoria]: frente.score, ...review.notas };
    frente.score = valor;
    if (results.consolidar && results.consolidar[campo] !== null) results.consolidar[campo] = valor;
  }

  const ditas = new Set<string>();
  for (const [i, c] of e.conclusoes.entries()) {
    const at = (campo: string) => ['conclusoes', i, campo], def = CONCLUSAO[c.categoria], atual = def.ler(results);
    origemValida(c.de, at('de'));
    if (ditas.has(c.categoria)) { recusa(at('categoria'), `${c.categoria} veio repetida`); continue; }
    ditas.add(c.categoria);
    if (atual === undefined) { recusa(at('categoria'), 'essa categoria não fez parte do parecer'); continue; }
    const r = def.campo.safeParse(c.texto);
    if (!r.success) { problemas.push(...r.error.issues.map((x) => ({ path: at('texto'), message: x.message }))); continue; }
    const t = r.data as string;
    if (!t) { recusa(at('texto'), 'não pode ficar vazio'); continue; }
    if (t === atual) continue;
    antes.conclusoes[c.categoria] = atual;
    review.conclusoes = { ...review.conclusoes, [c.categoria]: { antes: review.conclusoes?.[c.categoria]?.antes ?? atual, de: c.de } };
    def.gravar(results, t);
  }

  if (problemas.length) return { ok: false, problemas };
  if ([antes.pontos, antes.notas, antes.conclusoes].some((x) => Object.keys(x).length)) review.historico = [...(review.historico ?? []), antes];
  return { ok: true, results, review, respostas };
}
