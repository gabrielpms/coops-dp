import type { Categoria, Estado, Mudanca, Reanalise } from '@/lib/reanalysis';

// Como a tela lê o estado da reanálise de cada ponto. Sem componente aqui: a página no servidor também usa.
export type Alvo = { id: string; /** "Achado 1" */ nome: string; titulo: string; categoria: Categoria };
/** Nome de um ponto pela chave. Nulo quando a categoria dele não rodou. */
export type NomeDoPonto = (id: string) => Alvo | null;

export const rodadaDe = (r: Reanalise, id: string) => r.pontos[id]?.rodadas.at(-1);
const PRE: Record<Categoria, string> = { prioridades: 'p', usabilidade: 'h', metricas: 'm', estrategia: 'e' };
/** Tudo o que tem contexto ou mudou por causa de outro ponto. */
const tocados = (r: Reanalise, k?: Categoria) => Object.keys(r.pontos).filter((id) => (!k || id.startsWith(PRE[k])) && (rodadaDe(r, id) || r.pontos[id].origem));
const com = (r: Reanalise, es: Estado[], k?: Categoria) => tocados(r, k).filter((id) => es.includes(rodadaDe(r, id)?.estado as Estado));
export const tocado = (r: Reanalise, id: string) => tocados(r).includes(id);
/** Falta pedir: o que foi salvo e o que não foi concluído. */
export const esperando = (r: Reanalise, k?: Categoria) => (r.encerrada ? [] : com(r, ['SALVO', 'FALHOU'], k));
export const reavaliando = (r: Reanalise, k?: Categoria) => com(r, ['REAVALIANDO'], k);
const respondido = (e?: Estado) => e === 'MANTIDO' || e === 'AJUSTADO' || e === 'DESCARTADO';
/** Já tem resposta, ou mudou por causa de outro ponto. */
export const reavaliados = (r: Reanalise, k?: Categoria) => tocados(r, k).filter((id) => { const e = rodadaDe(r, id)?.estado; return !e || respondido(e); });
/** Vale a última resposta: um descartado que ganhou contexto novo continua fora até ser reavaliado. */
export const descartado = (r: Reanalise, id: string) => r.pontos[id]?.rodadas.findLast((x) => respondido(x.estado))?.estado === 'DESCARTADO';
/** "do achado 1", "da prioridade 2" */
export const doPonto = (nome: string) => `${/^prioridade/i.test(nome) ? 'da' : 'do'} ${nome.toLowerCase()}`;

/** Etiqueta do estado. Prioridade é feminino; achado, ponto e gap, masculino. */
export function etiqueta(r: Reanalise, id: string) {
  const o = id.startsWith('p') ? 'A' : 'O', e = rodadaDe(r, id)?.estado;
  if (!e) return r.pontos[id]?.origem ? `AJUSTAD${o}` : null;
  return { SALVO: 'CONTEXTO SALVO', REAVALIANDO: 'REAVALIANDO', MANTIDO: `MANTID${o}`, AJUSTADO: `AJUSTAD${o}`, DESCARTADO: `DESCARTAD${o}`, FALHOU: 'NÃO CONCLUÍDA' }[e];
}
/** Uma linha para o rodapé da carta na lista. */
export function resumoDoEstado(r: Reanalise, id: string, nome: NomeDoPonto) {
  const p = r.pontos[id], x = rodadaDe(r, id);
  if (!x) return p?.origem ? `Pela reanálise ${doPonto(nome(p.origem.de)?.nome ?? 'outro ponto')}` : null;
  const curta = (x.resposta?.mudou ?? []).find((m: Mudanca) => m.agora);
  return { SALVO: r.encerrada ? 'Ficou sem reanálise' : 'Já dá para pedir a reanálise', REAVALIANDO: r.encerrada ? 'Ficou sem reanálise' : 'O Claude está trabalhando', MANTIDO: 'Continua como estava', AJUSTADO: curta ? `${curta.campo} era ${curta.antes}` : 'Texto ajustado', DESCARTADO: 'Fora das contagens', FALHOU: r.encerrada ? 'Ficou sem reanálise' : 'O contexto continua salvo' }[x.estado];
}
