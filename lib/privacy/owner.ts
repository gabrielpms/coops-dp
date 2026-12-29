import type { Prisma } from '@prisma/client';
import { lockUser } from '../accounts';
import { db } from '../db';
import { watchHealthAccess } from '../notifications/healthChange';
import { OPEN } from './ask';
import { again } from './retry';
import type { OwnedProject } from './types';

type Client = Pick<Prisma.TransactionClient, 'project' | 'person'>;

/** Manager ativo que pode receber um projeto. Quem pediu a exclusão da conta não pode. */
const canOwn = (projectId: string, except: string) => ({
  projectId, deletedAt: null, AND: [{ userId: { not: null } }, { userId: { not: except } }], user: { role: 'MANAGER', blockedAt: null, NOT: { deletion: { is: OPEN } } },
}) satisfies Prisma.PersonWhereInput;

/** Projetos que a pessoa criou e em que há outra conta, com quem pode recebê-los. */
export async function ownedWithOthers(client: Client, userId: string): Promise<OwnedProject[]> {
  const projects = await client.project.findMany({
    where: { ownerId: userId, deletedAt: null, persons: { some: { deletedAt: null, AND: [{ userId: { not: null } }, { userId: { not: userId } }] } } },
    orderBy: { createdAt: 'asc' }, select: { id: true, name: true },
  });
  const out: OwnedProject[] = [];
  for (const p of projects) {
    const people = await client.person.findMany({ where: canOwn(p.id, userId), orderBy: { name: 'asc' }, select: { userId: true, name: true } });
    out.push({ ...p, managers: people.map((m) => ({ userId: m.userId!, name: m.name })) });
  }
  return out;
}

/** Passa o projeto para outro manager. Devolve a recusa, ou null se passou. */
export async function transferProject(owner: { id: string; name: string }, projectId: string, toId: string): Promise<{ status: 404 | 409; message: string } | null> {
  const tellHealth = await watchHealthAccess(projectId);
  const no = await again(() => db.$transaction(async (tx) => {
    // as duas contas travadas, sempre na mesma ordem: nenhuma delas sai, muda de papel ou pede a exclusão no meio
    for (const id of [owner.id, toId].sort()) await lockUser(tx, id);
    if (!(await tx.person.findFirst({ where: { ...canOwn(projectId, owner.id), userId: toId }, select: { id: true } }))) {
      return { status: 409 as const, message: 'Essa pessoa não pode receber o projeto agora. Escolha outro manager ativo do projeto.' };
    }
    const moved = await tx.project.updateMany({ where: { id: projectId, ownerId: owner.id, deletedAt: null }, data: { ownerId: toId } });
    return moved.count ? null : { status: 404 as const, message: 'Projeto não encontrado' };
  }));
  if (!no) await tellHealth(owner);
  return no;
}
