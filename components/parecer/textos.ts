import { stat } from '@/components/ecosystem/meta';
import type { Frente, Resultados } from '@/lib/agent/schemas';
import { pad2, plural } from '@/lib/format';
import type { Categoria, Reanalise, TelaDoMaterial } from '@/lib/reanalysis';
import { descartado } from './estado';

// O que cada categoria do parecer diz e como os textos da análise são lidos. Sem componente aqui: a página no servidor também usa.
/** Sem os descartados. */
const conta = (l: unknown[], pre: string, rean: Reanalise) => l.filter((_, i) => !descartado(rean, pre + i)).length;
const era = (k: Categoria, rean: Reanalise) => (rean.notas[k] != null ? ` · era ${rean.notas[k]}` : '');
type Meta = { nome: string; pergunta: string; /** chave no resultado; Prioridades vem da consolidação */ frente?: Frente; /** número grande da pilha e o que ele mede */ numero: (r: Resultados, rean: Reanalise) => [string, string]; stats: (r: Resultados, veredito: Record<string, string>, rean: Reanalise) => [string, string][] };
export const CATEGORIAS: Record<Categoria, Meta> = {
  prioridades: { nome: 'Prioridades', pergunta: 'O que fazer primeiro?', numero: (r, x) => { const n = conta(r.consolidar!.prioridades, 'p', x); return [pad2(n), plural(n, 'PRIORIDADE', 'PRIORIDADES')]; }, stats: (r, _v, x) => [stat(conta(r.consolidar!.prioridades, 'p', x), 'prioridade', 'prioridades'), stat((r.consolidar!.proximosPassos ?? []).length, 'próximo passo', 'próximos passos')] },
  usabilidade: { nome: 'Usabilidade', pergunta: 'É fácil de usar?', frente: 'heuristica', numero: (r) => [String(r.heuristica!.score), 'FACILIDADE / 100'], stats: (r, _v, x) => [[String(r.heuristica!.score), `de 100 em facilidade de uso${era('usabilidade', x)}`], stat(conta(r.heuristica!.achados, 'h', x), 'achado', 'achados')] },
  metricas: { nome: 'Métricas', pergunta: 'O que medir?', frente: 'metricas', numero: (r, x) => { const n = conta(r.metricas!.pontos, 'm', x); return [pad2(n), plural(n, 'PONTO', 'PONTOS')]; }, stats: (r, _v, x) => [stat(conta(r.metricas!.pontos, 'm', x), 'ponto', 'pontos'), stat((r.metricas!.lacunas ?? []).length, 'lacuna', 'lacunas')] },
  estrategia: { nome: 'Estratégia', pergunta: 'Resolve o problema certo?', frente: 'estrategia', numero: (r) => [String(r.estrategia!.score), 'MATURIDADE / 100'], stats: (r, v, x) => [[String(r.estrategia!.score), `de 100 em maturidade${era('estrategia', x)} · ${v[r.estrategia!.problema.veredito]}`], stat(conta(r.estrategia!.gaps, 'e', x), 'gap', 'gaps')] },
};
export const rodou = (r: Resultados, k: Categoria) => { const f = CATEGORIAS[k].frente; return !!(f ? r[f] : r.consolidar); };
export const motivo = (r: Resultados, k: Categoria) => { const f = CATEGORIAS[k].frente, w = f && r.skipped?.[f]; return w === 'DESLIGADA' ? 'Não analisada: estava desligada em Integrações, pelo manager do projeto.' : w === 'SEM_TELAS' ? 'Não analisada: não havia telas que o Claude conseguisse abrir.' : 'Não fez parte desta análise.'; };

export const KEYS = Object.keys(CATEGORIAS) as Categoria[];

const entrePalavras = (t: string, max: number) => (t.length <= max ? t : t.slice(0, max - 1).replace(/[\s,;:.]*\s\S*$/, '') + '…');
/** Corta no fim de uma frase. Se nem a primeira couber, corta entre palavras e avisa com reticências. */
export const corte = (s: string, max: number) => {
  const t = s.trim(); if (t.length <= max) return t;
  let o = ''; for (const f of t.split(/(?<=[.!?]["”)]?)\s+(?=["“(]?[A-ZÀ-Ý])/)) { if ((o + ' ' + f).trim().length > max) break; o = (o + ' ' + f).trim(); }
  return o || entrePalavras(t, max);
};
/** Análise sem telas: o Claude às vezes escreve "Sem tela" no campo, e isso não vira selo. */
const SEM_TELA = /^(sem telas?|nenhuma( tela)?|n[ãa]o se aplica|n\/?a|[-–—])\.?$/i;
export const selo = (t?: string) => { const x = (t ?? '').trim(); return SEM_TELA.test(x) ? '' : x; };
/** Quantas telas o parecer pode citar. Com PDF ou apresentação (`null`) não dá para saber: todo número vale como citação. */
export const totalDe = (telas: TelaDoMaterial[] | null) => telas?.length ?? Infinity;
// Os números que vêm depois de "tela" ou que abrem o campo. Um número de outra coisa ("passo 3 de 4") não é tela.
const CITA = /(?:telas?\s*(?:n[º°.]\s*)?|^)#?(\d+(?:\s*(?:,\s*e\b|,|;|\/|&|\+|e|até|a|à|ao|[-–—])\s*(?:(?:a\s+)?telas?\s*)?#?\d+)*)/gi;
const MUITAS = 200; // com PDF não há total: um intervalo absurdo para aqui
/** "Tela 2" → [2]; "Telas 2 e 3" → [2, 3]; "Telas 1 a 3" → [1, 2, 3]; "Tela 2 (passo 3 de 4)" → [2]; o que não casa com uma tela do material → [] */
export const telasDe = (t: string | undefined, total: number) => {
  const ns = new Set<number>(), max = Math.min(total, MUITAS);
  for (const [, lista] of selo(t).matchAll(CITA)) {
    let de = 0;
    for (const [, liga, d] of lista.matchAll(/(\D*)(\d+)/g)) {
      const n = Number(d), faixa = de && /^\s*(a|à|ao|até|[-–—])(?![a-zà-ÿ])/i.test(liga);
      for (let i = faixa ? Math.min(de, n) : n; i <= Math.min(faixa ? Math.max(de, n) : n, max); i++) if (i >= 1) ns.add(i);
      de = n;
    }
  }
  return [...ns];
};
export const leu = (telas: TelaDoMaterial[] | null) => { const n = telas?.length; return n === undefined ? 'A análise leu as telas do material e o contexto da mesa.' : n ? `A análise leu ${plural(n, 'a tela', `as ${n} telas`)} e o contexto da mesa.` : 'A análise leu o contexto da mesa, sem telas.'; };
const FRENTE: Record<Frente, string> = { heuristica: 'Usabilidade', metricas: 'Métricas', estrategia: 'Estratégia' };
export const lista = (fs: Frente[]) => fs.map((f) => FRENTE[f]).join(', ').replace(/, ([^,]*)$/, ' e $1');

/** O que cada categoria concluiu, em até `max` caracteres. Métricas não traz resumo: a frase junta a ação principal, os pontos e as telas, e o corte fica dentro das aspas. */
export const conclusao = (r: Resultados, k: Categoria, total: number, rean: Reanalise, max = Infinity): string => {
  if (k === 'prioridades') return corte(r.consolidar!.resumo, max);
  if (k === 'usabilidade') return corte(r.heuristica!.resumo, max);
  if (k === 'estrategia') return corte(r.estrategia!.problema.justificativa, max);
  const m = r.metricas!, pontos = m.pontos.filter((_, i) => !descartado(rean, `m${i}`)), n = pontos.length, nt = new Set(pontos.flatMap((p) => telasDe(p.tela, total))).size;
  const antes = `${!n ? 'Não há pontos' : n === 1 ? 'Há 1 ponto' : `São ${n} pontos`} para medir${nt ? ` em ${nt} ${plural(nt, 'tela', 'telas')}` : ''}. A ação principal${m.confirmada ? '' : ', ainda a confirmar,'} é “`, fim = '”.';
  return antes + entrePalavras(m.coreAction.trim().replace(/\.$/, ''), Math.max(40, max - antes.length - fim.length)) + fim;
};

const ORD = ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'];
export const porGravidade = <T extends { severidade: string }>(l: T[]) => [...l].sort((a, b) => ORD.indexOf(a.severidade) - ORD.indexOf(b.severidade));
/** Por impacto e, no empate, na ordem em que a análise escreveu. */
export const ordenadas = <T extends { impacto: string }>(l: T[]) => [...l].sort((a, b) => ORD.indexOf(a.impacto) - ORD.indexOf(b.impacto));
/** O que as frentes disseram das telas `ns`; sem tela, o que não cita nenhuma. `vale` deixa de fora o que foi descartado. */
export const daTela = (r: Resultados, ns: number[], total: number, frentes: Frente[], vale: (id: string) => boolean) => {
  const ok = (x: { tela: string }) => { const t = telasDe(x.tela, total); return ns.length ? t.some((n) => ns.includes(n)) : !t.length; };
  const ach = frentes.includes('heuristica') ? (r.heuristica?.achados ?? []).map((a, i) => ({ ...a, num: i + 1, frente: 'heuristica' as const })).filter((a) => vale(`h${a.num - 1}`)) : [];
  const gaps = frentes.includes('estrategia') ? (r.estrategia?.gaps ?? []).map((a, i) => ({ ...a, num: i + 1, frente: 'estrategia' as const })).filter((g) => vale(`e${g.num - 1}`)) : [];
  return { itens: porGravidade([...ach, ...gaps].filter(ok)), pontos: frentes.includes('metricas') ? (r.metricas?.pontos ?? []).filter((m, i) => vale(`m${i}`) && ok(m)) : [] };
};
