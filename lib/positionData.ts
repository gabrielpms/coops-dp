import { db } from './db';
import { personPosition, type PersonPosition, type PositionView } from './positions';
import { again } from './privacy/retry';

const fields = { id: true, name: true, responsibilities: true } as const;
const active = { select: { people: { where: { deletedAt: null } } } } as const;

/** Posições do projeto, com quantas pessoas ativas há em cada posição e nível. Só para a Administração. */
export async function loadPositions(projectId: string): Promise<PositionView[]> {
  const positions = await db.jobPosition.findMany({
    where: { projectId }, orderBy: { createdAt: 'asc' },
    select: { ...fields, _count: active, levels: { orderBy: { order: 'asc' }, select: { ...fields, _count: active } } },
  });
  return positions.map(({ _count, levels, ...p }) => ({ ...p, people: _count.people, levels: levels.map(({ _count: c, ...l }) => ({ ...l, people: c.people })) }));
}

/** Posições do projeto para escolher a de uma pessoa, sem quantas pessoas há em cada uma. Só para managers. */
export const loadPositionOptions = (projectId: string): Promise<PositionView[]> => db.jobPosition.findMany({
  where: { projectId }, orderBy: { createdAt: 'asc' }, select: { ...fields, levels: { orderBy: { order: 'asc' }, select: fields } },
});

/** Posição e nível de uma pessoa, com todos os níveis da posição dela. Quem chama confere o acesso: só ela e os managers do projeto podem ver. */
export async function loadPersonPosition(personId: string): Promise<PersonPosition | null> {
  const p = await db.person.findUnique({ where: { id: personId }, select: { levelId: true, position: { select: { ...fields, levels: { orderBy: { order: 'asc' }, select: fields } } } } });
  return p && personPosition(p.position, p.levelId);
}

/**
 * Grava o nível da pessoa e a posição dele; `null` limpa os dois. Devolve se ela passou a ter outro nível,
 * ou o que não existe mais. As travas seguem a ordem de quem remove posição ou nível (posição, nível, pessoa):
 * a remoção espera esta gravação, ou esta vê que o nível saiu.
 */
export const setPersonLevel = (projectId: string, personId: string, levelId: string | null): Promise<{ changed: boolean } | 'NO_LEVEL' | 'NO_PERSON'> => again(() => db.$transaction(async (tx) => {
  let positionId: string | null = null;
  if (levelId) {
    const [position] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "JobPosition" WHERE "projectId" = ${projectId} AND "id" = (SELECT "positionId" FROM "JobLevel" WHERE "id" = ${levelId}) FOR KEY SHARE`;
    const [level] = position ? await tx.$queryRaw<unknown[]>`SELECT "id" FROM "JobLevel" WHERE "id" = ${levelId} FOR KEY SHARE` : [];
    if (!level) return 'NO_LEVEL';
    positionId = position.id;
  }
  const [person] = await tx.$queryRaw<{ levelId: string | null }[]>`SELECT "levelId" FROM "Person" WHERE "id" = ${personId} AND "projectId" = ${projectId} AND "deletedAt" IS NULL FOR UPDATE`;
  if (!person) return 'NO_PERSON';
  await tx.person.update({ where: { id: personId }, data: { positionId, levelId } });
  return { changed: !!levelId && person.levelId !== levelId };
}));
