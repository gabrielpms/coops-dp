import { db } from './db';
import { applySkillChanges, countPeople, ratedWhere, syncProjectSkills } from './skills';
import { hostOf, type ProjectInput, type ProjectPatchInput } from './validation';

export const projectInclude = {
  indicators: { orderBy: { position: 'asc' as const } },
  competitors: { orderBy: { position: 'asc' as const } },
  referenceLinks: { orderBy: { position: 'asc' as const } },
  skills: { orderBy: { position: 'asc' as const }, include: { ratings: { where: ratedWhere, select: { personId: true } } } },
  invites: true,
  persons: { where: { deletedAt: null }, select: { email: true } },
  _count: { select: { squads: { where: { deletedAt: null } }, persons: { where: { deletedAt: null } }, initiatives: true } },
};

/** O projeto como `viewer` pode ver: a lista e a conta de convites são só do manager. O total de pessoas é igual para todos. */
export function serializeProject(p: any, viewer: { role: 'IC' | 'MANAGER' }) {
  const invites = viewer.role === 'MANAGER' ? p.invites : [];
  return {
    id: p.id, name: p.name, segment: p.segment, tagline: p.tagline ?? '', strategy: p.strategy ?? '',
    indicators: p.indicators.map((x: any) => x.name), competitors: p.competitors.map((x: any) => x.name),
    links: p.referenceLinks.map((x: any) => x.url), skills: p.skills.map((x: any) => x.name),
    skillItems: p.skills.map((x: any) => ({ id: x.id, name: x.name, ratedPeople: countPeople(x.ratings) })) as { id: string; name: string; ratedPeople: number }[],
    invites: invites.map((x: any) => ({ name: x.name, email: x.email, position: x.position, status: x.status })),
    counts: { squads: p._count.squads, people: p._count.persons + p.invites.filter((i: any) => i.status === 'PENDING' && !p.persons.some((x: any) => x.email === i.email)).length, initiatives: p._count.initiatives },
    pendingInvites: invites.filter((i: any) => i.status === 'PENDING').length,
  };
}

const dedupe = <T extends { email: string }>(a: T[]) => a.filter((v, i, arr) => arr.findIndex((o) => o.email === v.email) === i);
const rows = <T, R extends object>(arr: T[], f: (x: T, i: number) => R) => arr.map((x, i) => ({ ...f(x, i), position: i }));

export async function createProject(ownerId: string, ownerName: string, input: ProjectInput) {
  return db.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name: input.name, segment: input.segment, tagline: input.tagline || null, strategy: input.strategy || null, ownerId,
        indicators: { create: rows(input.indicators, (name) => ({ name })) },
        competitors: { create: rows(input.competitors, (name) => ({ name })) },
        referenceLinks: { create: rows(input.links, (url) => ({ url, host: hostOf(url) })) },
        skills: { create: rows(input.skills, (name) => ({ name })) },
        invites: { create: input.invites.filter((v, i, a) => a.findIndex((o) => o.email === v.email) === i).map((i) => ({ name: i.name, email: i.email, position: i.position })) },
        // O dono e cada convidado viram cartas no Time (convidado sem conta ainda: userId vazio)
        persons: { create: [{ name: ownerName, userId: ownerId }, ...dedupe(input.invites).map((i) => ({ name: i.name, email: i.email }))] },
      },
    });
    await tx.user.updateMany({ where: { id: ownerId, onboardingStep: { lt: 3 } }, data: { onboardingStep: 3 } });
    return project.id;
  });
}

/** Lança SkillConflict (lib/skills.ts) sem salvar nada se o pedido sobre as skills não vale mais. */
export async function updateProject(id: string, input: ProjectPatchInput) {
  await db.$transaction(async (tx) => {
    const skills = await applySkillChanges(tx, id, { renames: input.skillRenames, removals: input.skillRemovals });
    await syncProjectSkills(tx, id, skills, input.skills);
    await tx.project.update({ where: { id }, data: { name: input.name, segment: input.segment, tagline: input.tagline || null, strategy: input.strategy || null } });
    await Promise.all([tx.keyIndicator.deleteMany({ where: { projectId: id } }), tx.competitor.deleteMany({ where: { projectId: id } }), tx.referenceLink.deleteMany({ where: { projectId: id } })]);
    await tx.keyIndicator.createMany({ data: rows(input.indicators, (name) => ({ name, projectId: id })) });
    await tx.competitor.createMany({ data: rows(input.competitors, (name) => ({ name, projectId: id })) });
    await tx.referenceLink.createMany({ data: rows(input.links, (url) => ({ url, host: hostOf(url), projectId: id })) });
    // convites: acrescenta novos; remove pendentes que saíram da lista; nunca mexe em aceitos
    const emails = input.invites.map((i) => i.email);
    // convite removido da lista: some também a carta, se a pessoa ainda não entrou
    await tx.person.deleteMany({ where: { projectId: id, userId: null, email: { not: null, notIn: emails }, deletedAt: null, squads: { none: {} } } });
    await tx.invite.deleteMany({ where: { projectId: id, status: 'PENDING', email: { notIn: emails } } });
    // convite já aceito não volta a valer nem ganha outra carta, mesmo que a pessoa tenha trocado de e-mail
    const accepted = new Set((await tx.invite.findMany({ where: { projectId: id, status: 'ACCEPTED' }, select: { email: true } })).map((i) => i.email));
    for (const i of dedupe(input.invites).filter((v) => !accepted.has(v.email))) {
      await tx.invite.upsert({ where: { projectId_email: { projectId: id, email: i.email } }, create: { projectId: id, name: i.name, email: i.email, position: i.position }, update: {} });
      const has = await tx.person.findFirst({ where: { projectId: id, email: i.email, deletedAt: null } });
      if (!has) await tx.person.create({ data: { projectId: id, name: i.name, email: i.email } });
    }
  });
}

/** Projeto visível para o usuário (dono ou pessoa vinculada). */
export function accessibleWhere(userId: string) {
  return { deletedAt: null, OR: [{ ownerId: userId }, { persons: { some: { userId, deletedAt: null } } }] };
}
