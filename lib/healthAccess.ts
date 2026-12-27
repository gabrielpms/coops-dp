import type { Prisma } from '@prisma/client';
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

// com ordem fixa, a resposta é sempre a mesma se houver mais de uma liderança
const lead = { orderBy: { leadership: { createdAt: 'asc' } }, select: { leadership: { select: { deletedAt: true, person: { select: { id: true, name: true, userId: true, deletedAt: true } } } } } } as const;
const select = {
  id: true, userId: true, reportsTo: lead,
  squads: { where: { squad: { deletedAt: null } }, orderBy: { squad: { createdAt: 'asc' } }, select: { squad: { select: { leaderships: lead } } } },
  project: { select: { owner: { select: { id: true, name: true } } } },
} as const satisfies Prisma.PersonSelect;
/** A liderança ainda sem conta não vê, então não sobra ninguém além da pessoa. */
const viewerOf = (p: Prisma.PersonGetPayload<{ select: typeof select }>) => {
  const l = pickLeader(p, p.reportsTo, p.squads.flatMap((s) => s.squad.leaderships), p.project.owner);
  return l?.userId ? { id: l.userId, name: l.name } : null;
};

/** Quem, além da própria pessoa, vê as respostas de saúde dela (decisão do Gabriel, 26/12/2026). */
export async function healthAccess(personId: string, viewerId: string): Promise<{ canSee: boolean; leader: string | null }> {
  const p = await db.person.findUniqueOrThrow({ where: { id: personId }, select });
  const viewer = viewerOf(p);
  return { canSee: p.userId === viewerId || viewer?.id === viewerId, leader: viewer?.name ?? null };
}

/** Quem vê as respostas de cada pessoa com conta no projeto. `viewer` nulo: ninguém além dela. */
export type HealthViewers = Map<string, { userId: string; viewer: { id: string; name: string } | null }>;
export async function healthViewers(projectId: string): Promise<HealthViewers> {
  const people = await db.person.findMany({ where: { projectId, deletedAt: null, userId: { not: null } }, select });
  return new Map(people.map((p) => [p.id, { userId: p.userId!, viewer: viewerOf(p) }]));
}
