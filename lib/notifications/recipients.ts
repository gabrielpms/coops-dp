import { db } from '../db';
import { accessibleWhere } from '../projects';

/** A pessoa ainda abre as telas de outra neste projeto: conta ativa, papel de manager e acesso ao projeto. */
export async function isActiveManager(projectId: string, userId: string) {
  const [user, project] = await Promise.all([
    db.user.findFirst({ where: { id: userId, blockedAt: null, role: 'MANAGER' }, select: { id: true } }),
    db.project.findFirst({ where: { id: projectId, ...accessibleWhere(userId) }, select: { id: true } }),
  ]);
  return !!user && !!project;
}

/**
 * Conta de quem é "o manager" de alguém no projeto: a liderança à qual a pessoa está ligada, se tiver conta ativa;
 * senão, o dono do projeto. Mesma ordem de `resolveProjectManager`. Nulo só se o projeto não existir.
 */
export async function managerUserOf(projectId: string, who: { userId: string } | { personId: string }): Promise<string | null> {
  const [project, person] = await Promise.all([
    db.project.findFirst({ where: { id: projectId, deletedAt: null }, select: { ownerId: true } }),
    db.person.findFirst({
      where: { projectId, deletedAt: null, ...('userId' in who ? { userId: who.userId } : { id: who.personId }) },
      select: {
        userId: true,
        reportsTo: {
          where: { leadership: { deletedAt: null, person: { deletedAt: null, user: { blockedAt: null, role: 'MANAGER' } } } },
          orderBy: { leadership: { createdAt: 'asc' } },
          select: { leadership: { select: { person: { select: { userId: true } } } } },
        },
      },
    }),
  ]);
  if (!project) return null;
  const lead = person?.reportsTo.map((r) => r.leadership.person.userId).find((id) => id && id !== person.userId);
  return lead ?? project.ownerId;
}

/**
 * Contas que recebem um comentário na iniciativa: participantes, quem abriu sem ser uma pessoa do projeto e quem já comentou na mesma conversa.
 * Só quem ainda tem conta ativa e acesso ao projeto.
 */
export async function commentAudience(projectId: string, initiativeId: string, thread: string): Promise<string[]> {
  const [initiative, participants, authors] = await Promise.all([
    db.initiative.findUnique({ where: { id: initiativeId }, select: { createdById: true } }),
    db.initiativeParticipant.findMany({ where: { initiativeId, person: { deletedAt: null, userId: { not: null } } }, select: { person: { select: { userId: true } } } }),
    db.initiativeComment.findMany({ where: { initiativeId, thread }, distinct: ['authorId'], select: { authorId: true } }),
  ]);
  const opener = initiative?.createdById;
  const isPerson = opener ? await db.person.findFirst({ where: { projectId, userId: opener, deletedAt: null }, select: { id: true } }) : null;
  return activeAccounts(projectId, [...participants.map((p) => p.person.userId!), ...authors.map((a) => a.authorId), ...(opener && !isPerson ? [opener] : [])]);
}

/** Das contas pedidas, sem repetir, as que ainda estão ativas e têm acesso ao projeto. */
export async function activeAccounts(projectId: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const users = await db.user.findMany({
    where: { id: { in: [...new Set(ids)] }, blockedAt: null, OR: [{ projectsOwned: { some: { id: projectId } } }, { persons: { some: { projectId, deletedAt: null } } }] },
    select: { id: true },
  });
  return users.map((u) => u.id);
}
