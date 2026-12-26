import type { Prisma } from '@prisma/client';
import { db } from '../db';
import { accessibleWhere } from '../projects';
import { present } from './present';
import type { NotificationList, NotificationType } from './types';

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

export async function listInbox(userId: string): Promise<NotificationList> {
  const where = await visibleWhere(userId);
  const [unread, rows] = await Promise.all([
    db.notification.count({ where: { ...where, readAt: null } }),
    db.notification.findMany({ where, orderBy: [{ lastAt: 'desc' }, { id: 'desc' }], take: INBOX_LIMIT, include: { project: { select: { id: true, name: true } } } }),
  ]);
  return { unread, items: rows.map((n) => ({ id: n.id, type: n.type as NotificationType, ...present(n), project: n.project, at: n.lastAt.toISOString(), read: !!n.readAt })) };
}

/** Marca só o que é da própria pessoa; ids de outra são ignorados. Devolve o contador novo. */
export async function markRead(userId: string, which: { ids: string[] } | { all: true }) {
  const where = 'ids' in which ? { userId, id: { in: which.ids } } : await visibleWhere(userId);
  await db.notification.updateMany({ where: { ...where, readAt: null }, data: { readAt: new Date() } });
  return unreadCount(userId);
}
