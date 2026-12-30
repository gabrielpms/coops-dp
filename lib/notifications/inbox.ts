import type { Prisma } from '@prisma/client';
import { db } from '../db';
import { accessibleWhere } from '../projects';
import { present } from './present';
import { enderecoDaConversa, lerConversa } from '../initiativeThreads';
import type { NotificationList, NotificationMeta, NotificationType } from './types';

export const INBOX_DAYS = 90;
export const INBOX_LIMIT = 50;

/** O que a pessoa pode ver agora. Lista, contador e "marcar todas" usam o mesmo recorte. */
async function visibleWhere(userId: string): Promise<Prisma.NotificationWhereInput> {
  const where = { userId, lastAt: { gte: new Date(Date.now() - INBOX_DAYS * 86_400_000) }, project: accessibleWhere(userId) };
  // entrega removida (ou de quem saiu do projeto): a novidade ainda não lida sobre ela sai da caixa
  const pending = await db.notification.findMany({ where: { ...where, type: 'ENTREGA', readAt: null }, select: { targetId: true } });
  if (!pending.length) return where;
  const ids = pending.map((n) => n.targetId).filter((id): id is string => !!id);
  const alive = new Set((await db.delivery.findMany({ where: { id: { in: ids }, deletedAt: null, person: { deletedAt: null } }, select: { id: true } })).map((d) => d.id));
  const gone = ids.filter((id) => !alive.has(id));
  return gone.length ? { ...where, NOT: { type: 'ENTREGA', readAt: null, targetId: { in: gone } } } : where;
}

export async function unreadCount(userId: string) {
  return db.notification.count({ where: { ...(await visibleWhere(userId)), readAt: null } });
}

/**
 * O endereço final de cada novidade de conversa, para o toque não passar por um redirecionamento:
 * trocar de tela por ele, partindo da própria tela, às vezes deixava a página em branco.
 */
async function talkHrefs(rows: { id: string; type: string; projectId: string; targetId: string | null; meta: Prisma.JsonValue }[]): Promise<Map<string, string>> {
  const talks = rows.flatMap((n) => {
    const thread = n.type === 'INICIATIVA' ? ((n.meta ?? {}) as NotificationMeta).thread : undefined, c = lerConversa(thread);
    return c && n.targetId ? [{ id: n.id, home: `/p/${n.projectId}/iniciativas/${n.targetId}`, initiativeId: n.targetId, thread: thread!, cardId: c.tipo === 'CAMINHO' ? c.cardId : null }] : [];
  });
  if (!talks.length) return new Map();
  const [initiatives, cards] = await Promise.all([
    db.initiative.findMany({ where: { id: { in: talks.map((t) => t.initiativeId) } }, select: { id: true, status: true, tableOpenedAt: true, moment: true } }),
    db.responseCard.findMany({ where: { id: { in: talks.flatMap((t) => t.cardId ?? []) } }, select: { id: true, decision: true, play: { select: { toolId: true, initiativeId: true } } } }),
  ]);
  return new Map(talks.flatMap((t) => {
    const i = initiatives.find((x) => x.id === t.initiativeId), card = cards.find((x) => x.id === t.cardId && x.play.initiativeId === t.initiativeId);
    if (!i || (t.cardId && !card)) return []; // a tela decide o que mostrar
    return [[t.id, enderecoDaConversa(t.home, i, t.thread, card ? { cardId: card.id, toolId: card.play.toolId, naMesa: card.decision === 'KEPT' } : null)] as const];
  }));
}

export async function listInbox(userId: string): Promise<NotificationList> {
  const where = await visibleWhere(userId);
  const [unread, rows] = await Promise.all([
    db.notification.count({ where: { ...where, readAt: null } }),
    db.notification.findMany({ where, orderBy: [{ lastAt: 'desc' }, { id: 'desc' }], take: INBOX_LIMIT, include: { project: { select: { id: true, name: true } } } }),
  ]);
  const talks = await talkHrefs(rows);
  return { unread, items: rows.map((n) => ({ id: n.id, type: n.type as NotificationType, ...present(n), ...(talks.has(n.id) ? { href: talks.get(n.id)! } : {}), project: n.project, at: n.lastAt.toISOString(), read: !!n.readAt })) };
}

/** Marca só o que é da própria pessoa; ids de outra são ignorados. Devolve o contador novo. */
export async function markRead(userId: string, which: { ids: string[] } | { all: true }) {
  const where = 'ids' in which ? { userId, id: { in: which.ids } } : await visibleWhere(userId);
  await db.notification.updateMany({ where: { ...where, readAt: null }, data: { readAt: new Date() } });
  return unreadCount(userId);
}
