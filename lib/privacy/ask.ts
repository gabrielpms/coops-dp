import type { Prisma } from '@prisma/client';
import { db } from '../db';
import { deletionApprovers } from '../healthAccess';
import { notifyDeletion } from '../notifications/events';

/** Pedido ainda sem recusa. Aprovado em todos os projetos, ele some com a conta. */
export const OPEN = { answers: { none: { approved: false } } } satisfies Prisma.DeletionRequestWhereInput;

/** Leva o pedido aberto a quem pode responder e ainda não recebeu a novidade. Pode rodar de novo sem repetir. Nunca lança. */
export async function askApprovers(where: Prisma.DeletionRequestWhereInput): Promise<void> {
  try {
    const open = await db.deletionRequest.findMany({ where: { AND: [where, OPEN] }, include: { answers: { select: { projectId: true } }, user: { select: { id: true, name: true } } } });
    for (const r of open) {
      const told = new Set((await db.notification.findMany({ where: { type: 'CONTA', targetId: r.id }, select: { userId: true } })).map((n) => n.userId));
      for (const p of await deletionApprovers(db, r.userId, r.createdAt)) {
        if (r.answers.some((a) => a.projectId === p.projectId)) continue;
        for (const a of p.approvers) {
          if (told.has(a.id)) continue; // a mesma carta abre o pedido inteiro, com todos os projetos dela
          told.add(a.id);
          await notifyDeletion('PEDIDO', r.user, r.id, { userId: a.id, projectId: p.projectId });
        }
      }
    }
  } catch (e) {
    console.error('[exclusão] não deu para avisar quem aprova:', e);
  }
}

/** Quem criou o projeto entra na conversa quando o prazo passa ou a liderança não pode responder. Não há tarefa agendada: o aviso sai quando a pessoa usa a plataforma. */
export const remindOwner = (userId: string) => askApprovers({ user: { persons: { some: { deletedAt: null, project: { ownerId: userId, deletedAt: null } } } } });
