import { stat } from '@/components/ecosystem/meta';
import type { Frente, Resultados } from '@/lib/agent/schemas';
import { pad2, plural } from '@/lib/format';

export type Categoria = 'prioridades' | 'usabilidade' | 'metricas' | 'estrategia';
type Meta = { nome: string; pergunta: string; /** chave no resultado; Prioridades vem da consolidação */ frente?: Frente; /** número grande da pilha e o que ele mede */ numero: (r: Resultados) => [string, string]; stats: (r: Resultados, veredito: Record<string, string>) => [string, string][] };
export const CATEGORIAS: Record<Categoria, Meta> = {
  prioridades: { nome: 'Prioridades', pergunta: 'O que fazer primeiro?', numero: (r) => { const n = r.consolidar!.prioridades.length; return [pad2(n), plural(n, 'PRIORIDADE', 'PRIORIDADES')]; }, stats: (r) => [stat(r.consolidar!.prioridades.length, 'prioridade', 'prioridades'), stat(r.consolidar!.proximosPassos.length, 'próximo passo', 'próximos passos')] },
  usabilidade: { nome: 'Usabilidade', pergunta: 'É fácil de usar?', frente: 'heuristica', numero: (r) => [String(r.heuristica!.score), 'FACILIDADE / 100'], stats: (r) => [[String(r.heuristica!.score), 'de 100 em facilidade de uso'], stat(r.heuristica!.achados.length, 'achado', 'achados')] },
  metricas: { nome: 'Métricas', pergunta: 'O que medir?', frente: 'metricas', numero: (r) => { const n = r.metricas!.pontos.length; return [pad2(n), plural(n, 'PONTO', 'PONTOS')]; }, stats: (r) => [stat(r.metricas!.pontos.length, 'ponto', 'pontos'), stat(r.metricas!.lacunas.length, 'lacuna', 'lacunas')] },
  estrategia: { nome: 'Estratégia', pergunta: 'Resolve o problema certo?', frente: 'estrategia', numero: (r) => [String(r.estrategia!.score), 'MATURIDADE / 100'], stats: (r, v) => [[String(r.estrategia!.score), `de 100 em maturidade · ${v[r.estrategia!.problema.veredito]}`], stat(r.estrategia!.gaps.length, 'gap', 'gaps')] },
};
export const rodou = (r: Resultados, k: Categoria) => { const f = CATEGORIAS[k].frente; return !!(f ? r[f] : r.consolidar); };
export const motivo = (r: Resultados, k: Categoria) => { const f = CATEGORIAS[k].frente, w = f && r.skipped?.[f]; return w === 'DESLIGADA' ? 'Não analisada: estava desligada em Integrações, pelo manager do projeto.' : w === 'SEM_TELAS' ? 'Não analisada: não havia telas que o Claude conseguisse abrir.' : 'Não fez parte desta análise.'; };

/** Corta no fim de uma frase. Se nem a primeira couber, corta entre palavras e avisa com reticências. */
export const corte = (s: string, max: number) => {
  const t = s.trim(); if (t.length <= max) return t;
  let o = ''; for (const f of t.split(/(?<=[.!?]["”)]?)\s+(?=["“(]?[A-ZÀ-Ý])/)) { if ((o + ' ' + f).trim().length > max) break; o = (o + ' ' + f).trim(); }
  return o || t.slice(0, max - 1).replace(/[\s,;:.]*\s\S*$/, '') + '…';
};
/** Análise sem telas: o Claude às vezes escreve "Sem tela" no campo, e isso não vira selo. */
const SEM_TELA = /^(sem telas?|nenhuma( tela)?|n[ãa]o se aplica|n\/?a|[-–—])\.?$/i;
export const selo = (t?: string) => { const x = (t ?? '').trim(); return SEM_TELA.test(x) ? '' : x; };
/** "Tela 2" → [2]; "Telas 2 e 3" → [2, 3]; o que não casa com uma tela do material → [] */
export const telasDe = (t: string | undefined, total: number) => (selo(t).match(/\d+/g) ?? []).map(Number).filter((n) => n >= 1 && n <= total);
export const leu = (n: number) => `${n ? `A análise leu ${plural(n, 'a tela', `as ${n} telas`)} e o contexto da mesa.` : 'A análise leu o contexto da mesa, sem telas.'}`;
const FRENTE: Record<Frente, string> = { heuristica: 'Usabilidade', metricas: 'Métricas', estrategia: 'Estratégia' };
export const lista = (fs: Frente[]) => fs.map((f) => FRENTE[f]).join(', ').replace(/, ([^,]*)$/, ' e $1');

/** O que cada categoria concluiu. Métricas não traz resumo: a frase junta a ação principal, os pontos e as telas. */
export const conclusao = (r: Resultados, k: Categoria, total: number): string => {
  if (k === 'prioridades') return r.consolidar!.resumo;
  if (k === 'usabilidade') return r.heuristica!.resumo;
  if (k === 'estrategia') return r.estrategia!.problema.justificativa;
  const m = r.metricas!, n = m.pontos.length, nt = new Set(m.pontos.flatMap((p) => telasDe(p.tela, total))).size;
  return `${n === 1 ? 'Há 1 ponto' : `São ${n} pontos`} para medir${nt ? ` em ${nt} ${plural(nt, 'tela', 'telas')}` : ''}. A ação principal${m.confirmada ? '' : ', ainda a confirmar,'} é “${m.coreAction.trim().replace(/\.$/, '')}”.`;
};

const ORD = ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'];
export const porGravidade = <T extends { severidade: string }>(l: T[]) => [...l].sort((a, b) => ORD.indexOf(a.severidade) - ORD.indexOf(b.severidade));
/** Por impacto e, no empate, na ordem em que a análise escreveu. */
export const ordenadas = <T extends { impacto: string }>(l: T[]) => [...l].sort((a, b) => ORD.indexOf(a.impacto) - ORD.indexOf(b.impacto));
/** O que as frentes disseram das telas `ns`; sem tela, o que não cita nenhuma. */
export const daTela = (r: Resultados, ns: number[], total: number, frentes: Frente[]) => {
  const ok = (x: { tela: string }) => { const t = telasDe(x.tela, total); return ns.length ? t.some((n) => ns.includes(n)) : !t.length; };
  const ach = frentes.includes('heuristica') ? (r.heuristica?.achados ?? []).map((a, i) => ({ ...a, num: i + 1, frente: 'heuristica' as const })) : [];
  const gaps = frentes.includes('estrategia') ? (r.estrategia?.gaps ?? []).map((a, i) => ({ ...a, num: i + 1, frente: 'estrategia' as const })) : [];
  return { itens: porGravidade([...ach, ...gaps].filter(ok)), pontos: frentes.includes('metricas') ? (r.metricas?.pontos ?? []).filter(ok) : [] };
};
