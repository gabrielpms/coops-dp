import { db } from '@/lib/db';
import { loadPersonPage } from '@/lib/person';
import { readSkillSuggestionDrafts } from '@/lib/drafts';
import { loadSuggestions } from '@/lib/suggestions';
import { projectCycle } from '@/lib/projectCycle';
import { SkillsClient } from './SkillsClient';

export const dynamic = 'force-dynamic';

export default async function SkillsPage({ params }: { params: Promise<{ projectId: string; personId: string }> }) {
  const { projectId, personId } = await params;
  const { user, person, isOwn, isManager, invited } = await loadPersonPage(projectId, personId);
  const canGrade = isManager && !isOwn;
  const { cycle } = await projectCycle(projectId);
  const [skills, categories, ratings, study, suggestions, drafts] = await Promise.all([
    db.skill.findMany({ where: { projectId }, orderBy: { position: 'asc' } }),
    db.skillCategory.findMany({ where: { projectId }, orderBy: { name: 'asc' } }),
    db.skillRating.findMany({ where: { personId, cycle } }),
    db.studyItem.findMany({ where: { personId, deletedAt: null, skillId: { not: null } }, select: { skillId: true } }),
    loadSuggestions(personId, { userId: user.id, isOwn, isManager }),
    canGrade ? readSkillSuggestionDrafts(user.id, personId) : {},
  ]);
  const pending = suggestions.filter((s) => s.status === 'PENDENTE');
  return (
    <SkillsClient
      user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }}
      person={{ id: person.id, name: person.name, avatar: (person.avatar as any) ?? null, invited }} projectId={projectId} cycle={cycle} isOwn={isOwn} canGrade={canGrade} drafts={drafts}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      skills={skills.map((s) => ({ id: s.id, name: s.name, categoryId: s.categoryId, self: ratings.find((r) => r.skillId === s.id)?.selfScore ?? 0, manager: ratings.find((r) => r.skillId === s.id)?.managerScore ?? 0, gym: study.filter((x) => x.skillId === s.id).length, pending: pending.filter((x) => x.skillId === s.id).map(({ id, title, authorName, isMine }) => ({ id, title, authorName, isMine })) }))}
    />
  );
}
