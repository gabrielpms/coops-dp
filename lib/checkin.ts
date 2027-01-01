// Um check-in continua o anterior: o que ficou em aberto volta no próximo. Funções puras, usadas pela página e pela rota.
export type Lista = 'PEDIDO' | 'COMBINADO';
export type Estado = 'CONTINUA' | 'FEITO' | 'NAO_VALE';
/** `i`: posição na lista do check-in. `desde`: AAAA-MM-DD do primeiro check-in em que o item apareceu. */
export type ItemAberto = { lista: Lista; i: number; texto: string; desde: string };
export type Retomado = { lista: Lista; texto: string; desde: string; estado: Estado };
export type Retomada = { eventId: string; date: string; itens: ItemAberto[]; proximo: string[] };
export type Marca = { lista: Lista; i: number; estado: Estado };

export type CheckinRow = { id: string; type: string; date: Date; createdAt: Date; archivedAt: Date | null; data: unknown };

const CAMPO = { PEDIDO: 'pedidos', COMBINADO: 'combinados' } as const;
const dia = (d: Date) => d.toISOString().slice(0, 10);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const temTexto = (v: unknown): v is string => typeof v === 'string' && !!v.trim();

/**
 * Último check-in não arquivado (maior `date`; no empate, maior `createdAt`).
 * Compara o dia, não a hora: um check-in com a data informada fica gravado à meia-noite e perderia para outro do mesmo dia.
 */
export const ultimoCheckin = (events: CheckinRow[]): CheckinRow | undefined => events.filter((e) => e.type === 'CHECKIN' && !e.archivedAt)
  .sort((a, b) => dia(b.date).localeCompare(dia(a.date)) || b.createdAt.getTime() - a.createdAt.getTime())[0];

/** O que o último check-in deixou em aberto. Nulo se não há check-in ou se não deixou nada. */
export function retomadaDe(events: CheckinRow[]): Retomada | null {
  const ultimo = ultimoCheckin(events);
  if (!ultimo) return null;
  const data = (ultimo.data ?? {}) as Record<string, unknown>, date = dia(ultimo.date);
  const itens = (['PEDIDO', 'COMBINADO'] as const).flatMap((l) => {
    // os que já vinham de antes ocupam o começo da lista, na ordem de `retomados`
    const antigos = (lista(data.retomados) as Retomado[]).filter((r) => r?.lista === l && r.estado === 'CONTINUA');
    return lista(data[CAMPO[l]]).flatMap((texto, i): ItemAberto[] => (temTexto(texto) ? [{ lista: l, i, texto, desde: antigos[i]?.desde ?? date }] : []));
  });
  const proximo = lista(data.proximo).filter(temTexto);
  return itens.length || proximo.length ? { eventId: ultimo.id, date, itens, proximo } : null;
}

/** Junta as marcas aos itens em aberto; o que não foi marcado continua. Nulo se uma marca se repete ou não é de um item em aberto. */
export function aplicarMarcas(itens: ItemAberto[], marcas: Marca[]): Retomado[] | null {
  const chave = (x: { lista: Lista; i: number }) => `${x.lista}:${x.i}`;
  const estados = new Map(marcas.map((m) => [chave(m), m.estado]));
  const abertos = new Set(itens.map(chave));
  if (estados.size !== marcas.length || [...estados.keys()].some((k) => !abertos.has(k))) return null;
  return itens.map((x) => ({ lista: x.lista, texto: x.texto, desde: x.desde, estado: estados.get(chave(x)) ?? 'CONTINUA' }));
}

/** Textos que continuam em uma lista, na ordem em que entram no novo check-in, antes dos novos. */
export const continuam = (retomados: Retomado[], l: Lista): string[] => retomados.filter((r) => r.lista === l && r.estado === 'CONTINUA').map((r) => r.texto);
