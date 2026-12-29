import type { Prisma } from '@prisma/client';
import { nameKey } from './positions';

export type SkillRename = { id: string; name: string };
export type SkillRemoval = { id: string; withRatings: boolean };
export type SkillChanges = { renames?: SkillRename[]; removals?: SkillRemoval[] };
type Named = { id: string; name: string };

/** Recusa que a rota devolve como 409. Lançada dentro da transação, desfaz tudo o que já foi escrito nela. */
export class SkillConflict extends Error {}
export const SKILLS_STALE = 'As skills mudaram desde que você abriu esta tela. Recarregue a página.';

/** Só conta nota de verdade (própria ou do manager) de quem ainda está no projeto. */
export const ratedWhere = { person: { deletedAt: null }, OR: [{ selfScore: { not: null } }, { managerScore: { not: null } }] } satisfies Prisma.SkillRatingWhereInput;
export const countPeople = (ratings: { personId: string }[]) => new Set(ratings.map((r) => r.personId)).size;

/** Skill com esse nome, sem diferenciar maiúsculas. O nome idêntico vence, porque projetos antigos podem ter "Visual" e "visual". */
export const findSkill = <T extends { name: string }>(skills: T[], name: string): T | undefined =>
  skills.find((s) => s.name === name) ?? skills.find((s) => nameKey(s.name) === nameKey(name));

/** Confere o pedido contra as skills do projeto. Devolve as que ficam (nome antigo e novo) ou lança SkillConflict. */
export function planSkillChanges(current: (Named & { ratedPeople: number })[], { renames = [], removals = [] }: SkillChanges) {
  const sent = [...renames, ...removals].map((x) => x.id), byId = new Map(current.map((s) => [s.id, s]));
  if (new Set(sent).size !== sent.length || sent.some((id) => !byId.has(id))) throw new SkillConflict(SKILLS_STALE);
  for (const r of removals) {
    const s = byId.get(r.id)!;
    if (s.ratedPeople > 0 && !r.withRatings) throw new SkillConflict(`A skill ${s.name} recebeu notas depois que você abriu esta tela. Recarregue a página para conferir.`);
  }
  const gone = new Set(removals.map((r) => r.id)), to = new Map(renames.map((r) => [r.id, r.name]));
  const kept = current.filter((s) => !gone.has(s.id)).map((s) => ({ id: s.id, from: s.name, name: to.get(s.id) ?? s.name }));
  for (const s of kept) if (s.name !== s.from && kept.some((o) => o.id !== s.id && nameKey(o.name) === nameKey(s.name))) throw new SkillConflict(`Já existe uma skill chamada ${s.name}.`);
  return kept;
}

/** Nome novo para um texto que cita uma skill, ou null se nada muda. Cada texto é trocado uma vez só, a partir dos nomes antigos. */
export function renamedText(kept: { from: string; name: string }[], text: string): string | null {
  const hit = findSkill(kept.map((s) => ({ name: s.from, to: s.name })), text);
  return hit && hit.to !== hit.name ? hit.to : null;
}

/**
 * Remove e renomeia skills do projeto pelo `id`. Chame primeiro na transação: trava o projeto, para dois salvamentos não se cruzarem.
 * O nome novo vai também para onde a skill está escrita por extenso: skill principal, power up e foco da Jornada (todos os ciclos).
 */
export async function applySkillChanges(tx: Prisma.TransactionClient, projectId: string, changes: SkillChanges): Promise<Named[]> {
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR UPDATE`;
  const removed = (changes.removals ?? []).map((r) => r.id);
  // trava as skills que saem e as notas delas: uma nota dada agora ou entra na contagem, ou espera
  if (removed.length) {
    await tx.$queryRaw`SELECT "id" FROM "Skill" WHERE "projectId" = ${projectId} AND "id" = ANY(${removed}) FOR UPDATE`;
    await tx.$queryRaw`SELECT "id" FROM "SkillRating" WHERE "skillId" = ANY(${removed}) FOR UPDATE`;
  }
  const rows = await tx.skill.findMany({ where: { projectId }, orderBy: { position: 'asc' }, include: { ratings: { where: ratedWhere, select: { personId: true } } } });
  const kept = planSkillChanges(rows.map((s) => ({ id: s.id, name: s.name, ratedPeople: countPeople(s.ratings) })), changes);
  if (removed.length) await tx.skill.deleteMany({ where: { projectId, id: { in: removed } } });
  const renamed = kept.filter((s) => s.name !== s.from);
  for (const s of renamed) await tx.skill.update({ where: { id: s.id }, data: { name: s.name } });
  if (renamed.length) await renameMentions(tx, projectId, kept);
  return kept.map(({ id, name }) => ({ id, name }));
}

/** Lê tudo antes de escrever e grava por `id`: na troca de nomes entre duas skills, nenhum registro muda duas vezes. */
async function renameMentions(tx: Prisma.TransactionClient, projectId: string, kept: { from: string; name: string }[]) {
  const person = { projectId };
  const people = await tx.person.findMany({ where: { projectId, mainSkill: { not: null } }, select: { id: true, mainSkill: true } });
  const powerUps = await tx.powerUp.findMany({ where: { person, skill: { not: null } }, select: { id: true, skill: true } });
  const focos = await tx.journeyGoal.findMany({ where: { person, kind: 'FOCO' }, select: { id: true, title: true } });
  const group = (list: { id: string; text: string }[]) => {
    const out = new Map<string, string[]>();
    for (const x of list) { const to = renamedText(kept, x.text); if (to !== null) out.set(to, [...(out.get(to) ?? []), x.id]); }
    return out;
  };
  for (const [mainSkill, id] of group(people.map((x) => ({ id: x.id, text: x.mainSkill! })))) await tx.person.updateMany({ where: { id: { in: id } }, data: { mainSkill } });
  for (const [skill, id] of group(powerUps.map((x) => ({ id: x.id, text: x.skill! })))) await tx.powerUp.updateMany({ where: { id: { in: id } }, data: { skill } });
  for (const [title, id] of group(focos.map((x) => ({ id: x.id, text: x.title })))) await tx.journeyGoal.updateMany({ where: { id: { in: id } }, data: { title } });
}

/** Lista final de skills do projeto: cria as que faltam e ordena. Quem não veio na lista fica, no fim: tirar é sempre um pedido explícito. */
export async function syncProjectSkills(tx: Prisma.TransactionClient, projectId: string, current: Named[], names: string[]) {
  const order: string[] = [];
  const all = [...current];
  for (const name of names) {
    let s = findSkill(all, name);
    if (!s) { s = await tx.skill.create({ data: { projectId, name }, select: { id: true, name: true } }); all.push(s); }
    if (!order.includes(s.id)) order.push(s.id);
  }
  for (const s of current) if (!order.includes(s.id)) order.push(s.id);
  for (const [position, id] of order.entries()) await tx.skill.update({ where: { id }, data: { position } });
}
