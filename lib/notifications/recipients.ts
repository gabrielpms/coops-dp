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
