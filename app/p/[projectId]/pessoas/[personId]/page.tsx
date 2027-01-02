import { db } from '@/lib/db';
import { loadPersonPage } from '@/lib/person';
import { healthAccess } from '@/lib/healthAccess';
import { readDraft } from '@/lib/drafts';
import { lowHealth } from '@/lib/signals';
import { personYear } from '@/lib/yearLineData';
import { projectCycle } from '@/lib/projectCycle';
import { ProfileClient } from './ProfileClient';
import { PositionTag } from '@/components/person/PositionTag';
import { loadPersonPosition, loadPositionOptions } from '@/lib/positionData';
import { carryTitle, pendingCarry } from '@/lib/journeyCarry';
import { cycleProgress, parseActivities } from '@/lib/journeyProgress';

/** Objetivos do ciclo com as atividades já lidas, para calcular o progresso. */
const objectivesOf = (goals: { kind: string; progress: number; activities: unknown }[]) => goals.filter((g) => g.kind === 'OBJETIVO').map((g) => ({ progress: g.progress, activities: parseActivities(g.activities) }));

/** Posição e nível. A lista de posições do projeto só sai daqui para o manager no perfil de outra pessoa. */
const positionProps = async (projectId: string, personId: string, isOwn: boolean, isManager: boolean) => {
  const [position, positions, count] = await Promise.all([loadPersonPosition(personId), isManager && !isOwn ? loadPositionOptions(projectId) : null, isOwn && !isManager ? db.jobPosition.count({ where: { projectId } }) : 0]);
  return { position, positions, projectHasPositions: count > 0 };
};

export const dynamic = 'force-dynamic';

export default async function PessoaPage({ params }: { params: Promise<{ projectId: string; personId: string }> }) {
  const { projectId, personId } = await params;
  const { user, person, isOwn, isManager, invited } = await loadPersonPage(projectId, personId);
  const healthSeen = await healthAccess(personId, user.id);
  const { cycle } = await projectCycle(projectId);
  const [squadOptions, project, powerUps, deliveries, study, ratings, draft, goalsAll, healthRows, eventsByType, lastEvent, focos, champFrentes, allGoals, pendingSuggestions, positionData, year] = await Promise.all([
    isManager && !isOwn ? db.squad.findMany({ where: { projectId, deletedAt: null }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, color: true } }) : Promise.resolve([] as { id: string; name: string; color: string }[]),
    db.project.findUniqueOrThrow({ where: { id: projectId }, include: { skills: { orderBy: { position: 'asc' } } } }),
    db.powerUp.findMany({ where: { personId, deletedAt: null }, orderBy: { createdAt: 'desc' } }),
    db.delivery.findMany({ where: { personId, deletedAt: null }, orderBy: { date: 'desc' }, select: { title: true, status: true } }),
    db.studyItem.findMany({ where: { personId, deletedAt: null }, orderBy: { createdAt: 'desc' }, select: { title: true, type: true, progress: true, total: true } }),
    db.skillRating.findMany({ where: { personId, cycle } }),
    readDraft<any>(user.id, 'powerup', personId),
    db.journeyGoal.findMany({ where: { personId, deletedAt: null, cycle }, select: { kind: true, title: true, progress: true, activities: true } }),
    healthSeen.canSee ? db.healthCheckin.findMany({ where: { personId }, orderBy: { createdAt: 'desc' }, take: 8 }) : [],
    db.personEvent.groupBy({ by: ['type'], where: { personId, archivedAt: null }, _count: { _all: true } }),
    db.personEvent.findFirst({ where: { personId, archivedAt: null }, orderBy: { date: 'desc' }, select: { title: true, type: true, date: true } }),
    db.journeyGoal.findMany({ where: { personId, deletedAt: null, cycle, kind: 'FOCO' }, select: { title: true } }),
    db.squadCard.findMany({ where: { deck: 'FRENTE', championPersonId: personId, deletedAt: null, status: 'ABERTA', squad: { projectId, deletedAt: null } }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, level: true, squad: { select: { id: true, name: true } } } }),
    db.journeyGoal.findMany({ where: { personId, deletedAt: null }, select: { id: true, kind: true, cycle: true, progress: true, activities: true, outcome: true, continuedFromId: true } }),
    isOwn ? db.studySuggestion.count({ where: { personId, status: 'PENDENTE' } }) : 0,
    positionProps(projectId, personId, isOwn, isManager),
    personYear(personId, { isOwn, canSeeHealth: healthSeen.canSee }),
  ]);
  const carry = isOwn || isManager ? pendingCarry(allGoals.map((g) => ({ ...g, activities: parseActivities(g.activities) })), cycle) : null;
  const eventCount = eventsByType.reduce((a, g) => a + g._count._all, 0);
  const nEv = (t: string) => eventsByType.find((g) => g.type === t)?._count._all ?? 0;
  const avgH = (h: { saude: number; design: number; produto: number; negocio: number }) => (h.saude + h.design + h.produto + h.negocio) / 4;
  const healthLast = healthRows[0] ?? null;
  const healthPrev = healthLast ? healthRows.find((h) => h.cycle !== healthLast.cycle) ?? null : null;
  const skills = project.skills.map((s) => ({ name: s.name, self: ratings.find((r) => r.skillId === s.id)?.selfScore ?? 0 }));
  const rated = skills.filter((s) => s.self > 0);
  // a carta do Brain gym fala do mesmo grupo que o número dela conta: em andamento; senão, na fila; senão, o mais recente
  const studying = study.filter((s) => s.progress > 0 && s.progress < s.total), queued = study.filter((s) => s.progress === 0), latest = studying[0] ?? queued[0] ?? study[0];
  return (
    <ProfileClient
      roleLine={<PositionTag key="cargo" projectId={projectId} person={{ id: person.id, name: person.name, title: person.title ?? '', hasAccount: !!person.userId }} goals={objectivesOf(goalsAll).length} {...positionData} />}
      user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }}
      project={{ id: projectId, name: project.name, skills: project.skills.map((s) => s.name) }}
      person={{ id: person.id, name: person.name, title: person.title ?? '', avatar: (person.avatar as any) ?? null, invited, mainSkill: person.mainSkill ?? '', joinedAt: person.joinedAt ? person.joinedAt.toISOString() : null, createdAt: person.createdAt.toISOString(), squads: person.squads.filter((m) => !m.squad.deletedAt).map((m) => ({ id: m.squad.id, name: m.squad.name, color: m.squad.color, crown: m.crown })) }}
      champions={champFrentes.map((c) => ({ id: c.id, title: c.title, pct: (c.level ?? 1) * 20, squadId: c.squad.id, squadName: c.squad.name }))}
      isOwn={isOwn} isManager={isManager} squadOptions={squadOptions}
      powerUps={powerUps.map((p) => ({ id: p.id, type: p.type, name: p.name, skill: p.skill ?? '', frequency: p.frequency ?? '', progress: p.progress }))}
      skillsSummary={{ cycle, total: skills.length, top: rated.slice(0, 3), avg: rated.length ? rated.reduce((a, s) => a + s.self, 0) / rated.length : 0, rated: rated.length }}
      studySummary={{ pendingSuggestions, total: study.length, active: studying.length, queued: queued.length, latest: latest ? { title: latest.title, type: latest.type, pct: Math.round((latest.progress / latest.total) * 100) } : null }}
      deliverySummary={{ total: deliveries.length, delivered: deliveries.filter((d) => d.status === 'ENTREGUE').length, ongoing: deliveries.filter((d) => d.status === 'EM_ANDAMENTO').length, paused: deliveries.filter((d) => d.status === 'PAUSADA').length, latest: deliveries[0] ? { title: deliveries[0].title } : null }}
      journeySummary={{ done: cycleProgress(objectivesOf(goalsAll)).reached, focos: focos.map((x) => x.title),  total: goalsAll.length, goals: objectivesOf(goalsAll).length, avg: cycleProgress(objectivesOf(goalsAll)).percent, first: goalsAll[0]?.title ?? null, carry: carry?.cycle && carry.goals.length ? carryTitle(carry.goals.length, carry.cycle) : null }}
      healthLocked={!healthSeen.canSee} healthLeader={healthSeen.leader}
      healthSummary={healthLast ? { avg: avgH(healthLast), cycle: healthLast.cycle, current: healthLast.cycle === cycle, low: lowHealth(healthLast), delta: healthPrev ? avgH(healthLast) - avgH(healthPrev) : null, prevCycle: healthPrev?.cycle ?? null } : null}
      eventSummary={{ total: eventCount + deliveries.filter((d) => d.status === 'ENTREGUE').length, last: lastEvent ? { title: lastEvent.title, type: lastEvent.type, date: lastEvent.date.toISOString().slice(0, 10) } : null, checkins: nEv('CHECKIN'), feedbacks: nEv('FEEDBACK') }}
      year={year}
      draft={draft}
    />
  );
}
