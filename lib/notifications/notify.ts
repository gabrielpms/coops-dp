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

/** Um grupo por vez: quem chega depois espera aqui, até o fim da transação que está com ele. */
export const lockGroup = (tx: Prisma.TransactionClient, userId: string, groupKey: string) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`novidade|${userId}|${groupKey}`}, 0))`;

/** As sugestões de conteúdo que uma pessoa recebeu (lib/suggestions.ts, `withdrawSuggestion`). */
export const suggestionGroup = (personId: string) => `sugestao:${personId}`;

/** Grava a novidade, juntando-a à carta não lida do mesmo grupo. Lança se o banco falhar: fora de "Avisar o manager", use `notify`. */
export async function saveNotification(n: NotifyInput): Promise<void> {
  const { userId, actor, groupKey } = n;
  if (!userId || userId === actor.id) return;
  await db.$transaction(async (tx) => {
    // ações simultâneas esperam aqui e encontram a carta que a anterior criou
    await lockGroup(tx, userId, groupKey);
    // retirada antes de a novidade entrar: quem retira usa a mesma trava, então a situação lida aqui é a final
    if (n.type === 'SUGESTAO' && !n.meta?.kind && !(await tx.studySuggestion.findFirst({ where: { id: n.targetId, status: 'PENDENTE' }, select: { id: true } }))) return;
    // a iniciativa não some enquanto a carta que leva a ela entra; excluída antes, a carta não entra. A do cancelamento também não, se já reabriram
    const cancelou = n.meta?.kind === 'ENTREGA_SAIU' || n.meta?.kind === 'ENTREGA_PAUSADA';
    if (n.type === 'INICIATIVA' && n.targetId && !(await tx.$queryRaw<unknown[]>`SELECT "id" FROM "Initiative" WHERE "id" = ${n.targetId} AND (${!cancelou}::boolean OR ("status" = 'ENCERRADA' AND "closeOutcome" = 'CANCELADA')) FOR KEY SHARE`).length) return;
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
