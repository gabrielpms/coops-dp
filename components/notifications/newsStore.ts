import type { NotificationItem, NotificationList } from '@/lib/notifications/types';

/**
 * Novidades de quem está usando o navegador. Fica fora do componente porque cada tela monta o próprio cabeçalho:
 * assim o contador não pisca ao navegar e a lista anterior aparece enquanto a nova carrega. `who` (e-mail) impede que
 * a próxima pessoa a entrar neste navegador veja o que ficou da anterior. Só funções de navegador escrevem aqui.
 */
type Inbox = { who: string; unread: number; items: NotificationItem[] | null };
let inbox: Inbox | null = null;
const listeners = new Set<() => void>();
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const snapshot = () => inbox;
export const serverSnapshot = () => null;
const save = (next: Inbox) => { inbox = next; listeners.forEach((f) => f()); };
const mine = (who: string): Inbox => (inbox?.who === who ? inbox : { who, unread: 0, items: null });

let pending: Promise<unknown> = Promise.resolve(); // marcações a caminho: a carga espera por elas para não trazer o contador antigo
let edits = 0, seq = 0, countSeq = 0, listSeq = 0;

/** Busca o contador ou a lista. Devolve false se falhar; o que já estava na tela fica. */
export async function loadNews(who: string, what: 'count' | 'list'): Promise<boolean> {
  try {
    let data: { unread: number; items?: NotificationItem[] }, n: number, seen: number;
    do {
      await pending;
      seen = edits; n = ++seq;
      const res = await fetch(`/api/notifications${what === 'count' ? '?count=1' : ''}`, { cache: 'no-store' });
      if (!res.ok) return false;
      data = (await res.json()) as NotificationList | { unread: number };
    } while (seen !== edits); // marcou algo no meio: esta resposta já nasceu velha
    const next = { ...mine(who) };
    if (n > countSeq) { countSeq = n; next.unread = data.unread; }
    if (data.items && n > listSeq) { listSeq = n; next.items = data.items; }
    save(next);
    return true;
  } catch { return false; }
}

async function send(who: string, body: { ids: string[] } | { all: true }): Promise<boolean> {
  const edit = ++edits;
  const post = fetch('/api/notifications/read', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) })
    .then(async (r) => (r.ok ? ((await r.json()) as { unread: number }) : null)).catch(() => null);
  pending = Promise.all([pending, post]);
  const data = await post;
  if (data && edit === edits) save({ ...mine(who), unread: data.unread });
  return !!data;
}

/** Marca uma. Se falhar, a carta volta como nova na próxima carga. */
export function markOne(who: string, id: string) {
  const cur = mine(who);
  if (!cur.items?.some((x) => x.id === id && !x.read)) return;
  save({ ...cur, unread: Math.max(0, cur.unread - 1), items: cur.items.map((x) => (x.id === id ? { ...x, read: true } : x)) });
  void send(who, { ids: [id] });
}

/** Marca todas na hora; se falhar, cartas e contador voltam e devolve false. */
export async function markAll(who: string): Promise<boolean> {
  const before = mine(who);
  const unread = new Set(before.items?.filter((x) => !x.read).map((x) => x.id));
  save({ ...before, unread: 0, items: before.items?.map((x) => ({ ...x, read: true })) ?? null });
  const ok = await send(who, { all: true });
  if (!ok) { const cur = mine(who); save({ ...cur, unread: before.unread, items: cur.items?.map((x) => (unread.has(x.id) ? { ...x, read: false } : x)) ?? null }); }
  return ok;
}
