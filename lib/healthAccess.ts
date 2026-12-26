import { db } from './db';

type Account = { name: string; userId: string | null; deletedAt?: Date | null };
type Lead = { leadership: { deletedAt: Date | null; person: Account & { id: string } } };

/**
 * A liderança direta de uma pessoa: a liderança à qual ela está ligada; sem ela, a do squad; sem nenhuma, quem criou o projeto.
 * Null quando não sobra ninguém além da própria pessoa.
 */
export function pickLeader(person: { id: string; userId: string | null }, direct: Lead[], squad: Lead[], owner: { id: string; name: string }): { name: string; userId: string | null } | null {
  const valid = (ls: Lead[]) => ls.filter((l) => !l.leadership.deletedAt && !l.leadership.person.deletedAt && l.leadership.person.id !== person.id).map((l) => l.leadership.person);
  const lead = valid(direct)[0] ?? valid(squad)[0];
  if (lead) return { name: lead.name, userId: lead.userId };
  return owner.id === person.userId ? null : { name: owner.name, userId: owner.id };
}

/** Quem, além da própria pessoa, vê as respostas de saúde dela (decisão do Gabriel, 26/12/2026). */
export async function healthAccess(personId: string, viewerId: string): Promise<{ canSee: boolean; leader: string | null }> {
  const lead = { select: { leadership: { select: { deletedAt: true, person: { select: { id: true, name: true, userId: true, deletedAt: true } } } } } } as const;
  const p = await db.person.findUniqueOrThrow({
    where: { id: personId },
    select: { id: true, userId: true, reportsTo: lead, squads: { where: { squad: { deletedAt: null } }, select: { squad: { select: { leaderships: lead } } } }, project: { select: { owner: { select: { id: true, name: true } } } } },
  });
  const leader = pickLeader(p, p.reportsTo, p.squads.flatMap((s) => s.squad.leaderships), p.project.owner);
  return { canSee: p.userId === viewerId || (!!leader && leader.userId === viewerId), leader: leader?.name ?? null };
}
