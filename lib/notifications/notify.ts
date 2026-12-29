import type { Prisma } from '@prisma/client';
import { db } from '../db';
import type { NotificationMeta, NotificationType } from './types';

export type NotifyInput = {
  type: NotificationType;
  projectId: string;
  actor: { id: string; name: string };
  /** Quem recebe. Nulo: a pessoa ainda não tem conta. */
  userId: string | null;
  groupKey: string;
  personId?: string; targetId?: string; title?: string | null;
  meta?: Pick<NotificationMeta, 'reserved' | 'eventType' | 'kind' | 'action' | 'thread'>;
  /** Identifica o item dentro do grupo; repetir o mesmo item atualiza a carta sem somar. */
  item?: string;
};

/** Grava a novidade, juntando-a à carta não lida do mesmo grupo. Lança se o banco falhar: fora de "Avisar o manager", use `notify`. */
export async function saveNotification(n: NotifyInput): Promise<void> {
  const { userId, actor, groupKey } = n;
  if (!userId || userId === actor.id) return;
  await db.$transaction(async (tx) => {
    // um grupo por vez: ações simultâneas esperam aqui e encontram a carta que a anterior criou
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`novidade|${userId}|${groupKey}`}, 0))`;
    // a iniciativa não some enquanto a carta que leva a ela entra; excluída antes, a carta não entra
    if (n.type === 'INICIATIVA' && n.targetId && !(await tx.$queryRaw<unknown[]>`SELECT "id" FROM "Initiative" WHERE "id" = ${n.targetId} FOR KEY SHARE`).length) return;
    const cur = await tx.notification.findFirst({ where: { userId, groupKey, readAt: null }, orderBy: { lastAt: 'desc' } });
    const old = (cur?.meta ?? {}) as NotificationMeta;
    const items = n.item ? [...new Set([...(old.items ?? []), n.item])] : undefined;
    const withMeta = (list?: string[]): Prisma.InputJsonObject => ({ ...n.meta, ...(list ? { items: list } : {}) });
    const data = { actorId: actor.id, actorName: actor.name, title: n.title ?? null, lastAt: new Date() };
    // `readAt: null` de novo: se a pessoa leu a carta neste instante, a ação gera outra
    const joined = cur && (await tx.notification.updateMany({ where: { id: cur.id, readAt: null }, data: { ...data, meta: withMeta(items), count: items ? items.length : cur.count + 1 } })).count;
    if (joined) return;
    await tx.notification.create({ data: { ...data, meta: withMeta(n.item ? [n.item] : undefined), userId, projectId: n.projectId, type: n.type, personId: n.personId ?? null, targetId: n.targetId ?? null, groupKey } });
  }, { maxWait: 5000, timeout: 10000 });
}

/**
 * Avisa sem atrapalhar: nunca lança. Recebe uma função para que uma falha ao descobrir quem recebe
 * também não derrube a ação original, que já foi salva.
 */
export async function notify(build: () => NotifyInput | null | Promise<NotifyInput | null>): Promise<void> {
  try {
    const n = await build();
    if (n) await saveNotification(n);
  } catch (e) {
    console.error('[novidades] não deu para gravar a novidade:', e);
  }
}
