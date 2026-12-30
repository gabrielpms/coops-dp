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

/** Depois destes dias sem resposta, quem criou o projeto também responde ao pedido de exclusão. */
export const OWNER_DAYS = 15;
const DAY = 86_400_000;
export const daysSince = (d: Date, now = new Date()) => Math.max(0, Math.floor((now.getTime() - d.getTime()) / DAY));
type AccountRef = { id: string; name: string };

/** Quem aprova a exclusão: a liderança que vê a saúde e, depois do prazo, quem criou o projeto. Sem liderança que possa responder, quem criou o projeto responde desde o começo. */
export function pickApprovers(leader: AccountRef | null, owner: AccountRef, days: number, able: (id: string) => boolean): AccountRef[] {
  const l = leader && able(leader.id) ? leader : null, o = able(owner.id) ? owner : null;
  if (!l) return o ? [o] : [];
  return o && o.id !== l.id && days >= OWNER_DAYS ? [l, o] : [l];
}

export type ProjectApprovers = { projectId: string; projectName: string; approvers: AccountRef[] };
/** Quem pode responder ao pedido de exclusão desta conta, em cada projeto de que ela participa. Lista vazia: não há a quem perguntar. */
export async function deletionApprovers(client: Pick<Prisma.TransactionClient, 'person' | 'user'>, userId: string, since: Date): Promise<ProjectApprovers[]> {
  const people = await client.person.findMany({ where: { userId, deletedAt: null, project: { deletedAt: null } }, orderBy: { createdAt: 'asc' }, select: { ...select, projectId: true, project: { select: { name: true, owner: { select: { id: true, name: true } } } } } });
  const rows = people.map((p) => ({ p, leader: viewerOf(p) }));
  const ids = [...new Set(rows.flatMap(({ p, leader }) => [p.project.owner.id, ...(leader ? [leader.id] : [])]))];
  const active = new Set((await client.user.findMany({ where: { id: { in: ids }, blockedAt: null }, select: { id: true } })).map((u) => u.id));
  const days = daysSince(since), out = new Map<string, ProjectApprovers>();
  for (const { p, leader } of rows) {
    const cur = out.get(p.projectId) ?? { projectId: p.projectId, projectName: p.project.name, approvers: [] };
    const more = pickApprovers(leader, p.project.owner, days, (id) => id !== userId && active.has(id)).filter((a) => !cur.approvers.some((b) => b.id === a.id));
    out.set(p.projectId, { ...cur, approvers: [...cur.approvers, ...more] });
  }
  return [...out.values()];
}

/** Quem vê as respostas de cada pessoa com conta no projeto. `viewer` nulo: ninguém além dela. */
export type HealthViewers = Map<string, { userId: string; viewer: { id: string; name: string } | null }>;
export async function healthViewers(projectId: string): Promise<HealthViewers> {
  const people = await db.person.findMany({ where: { projectId, deletedAt: null, userId: { not: null } }, select });
  return new Map(people.map((p) => [p.id, { userId: p.userId!, viewer: viewerOf(p) }]));
}
