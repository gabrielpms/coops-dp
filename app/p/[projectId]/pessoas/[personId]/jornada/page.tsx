import { db } from '@/lib/db';
import { loadPersonPage } from '@/lib/person';
import { readDraft } from '@/lib/drafts';
import { projectCycle } from '@/lib/projectCycle';
import { JornadaClient } from './JornadaClient';
import { parseActivities } from '@/lib/journeyProgress';

export const dynamic = 'force-dynamic';

export default async function JornadaPage({ params }: { params: Promise<{ projectId: string; personId: string }> }) {
  const { projectId, personId } = await params;
  const { user, person, isOwn, isManager, invited } = await loadPersonPage(projectId, personId);
  const { cycle } = await projectCycle(projectId);
  const [goals, skills, ratings, dGoal, dFoco, dCarry] = await Promise.all([
    db.journeyGoal.findMany({ where: { personId, deletedAt: null }, orderBy: [{ cycle: 'desc' }, { createdAt: 'asc' }] }),
    db.skill.findMany({ where: { projectId }, orderBy: { position: 'asc' }, select: { name: true } }),
    db.skillRating.findMany({ where: { personId, cycle, selfScore: { not: null } }, select: { selfScore: true, skill: { select: { name: true } } } }),
    isOwn || isManager ? readDraft<any>(user.id, 'journey:OBJETIVO', personId) : null,
    isOwn || isManager ? readDraft<any>(user.id, 'journey:FOCO', personId) : null,
    isOwn || isManager ? readDraft<Record<string, string>>(user.id, 'journey:carry', personId) : null,
  ]);
  return (
    <JornadaClient
      user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }}
      person={{ id: person.id, name: person.name, avatar: (person.avatar as any) ?? null, invited }} projectId={projectId} isOwn={isOwn} cycle={cycle} skills={skills.map((s) => s.name)} skillLevels={Object.fromEntries(ratings.map((r) => [r.skill.name, r.selfScore as number]))}
      goals={goals.map((g) => ({ id: g.id, kind: g.kind, cycle: g.cycle, title: g.title, why: g.why ?? '', signal: g.signal ?? '', activities: parseActivities(g.activities), measure: g.measure ?? '', levelFrom: g.levelFrom ?? 0, levelTo: g.levelTo ?? 0, practice: g.practice ?? '', progress: g.progress, outcome: g.outcome, continuedFromId: g.continuedFromId }))}
      drafts={{ OBJETIVO: dGoal, FOCO: dFoco }} carryDraft={dCarry}
    />
  );
}
