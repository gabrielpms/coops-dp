import { db } from '@/lib/db';
import { loadPersonPage } from '@/lib/person';
import { healthAccess } from '@/lib/healthAccess';
import { HealthLocked } from '@/components/person/HealthLocked';
import { readDraft } from '@/lib/drafts';
import { projectCycle } from '@/lib/projectCycle';
import { SaudeClient } from './SaudeClient';

export const dynamic = 'force-dynamic';

export default async function SaudePage({ params }: { params: Promise<{ projectId: string; personId: string }> }) {
  const { projectId, personId } = await params;
  const { user, person, isOwn } = await loadPersonPage(projectId, personId);
  const { canSee, leader } = await healthAccess(personId, user.id);
  if (!canSee) return <HealthLocked user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }} person={{ id: person.id, name: person.name }} projectId={projectId} leader={leader} />;
  const { cycle } = await projectCycle(projectId);
  const rows = await db.healthCheckin.findMany({ where: { personId }, orderBy: { createdAt: 'desc' }, take: 8 });
  const draft = isOwn ? await readDraft<{ v: Record<string, number>; note: string }>(user.id, 'health', personId) : null;
  return (
    <SaudeClient cycle={cycle} draft={draft?.form ?? null}
      user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }}
      person={{ id: person.id, name: person.name, avatar: (person.avatar as any) ?? null }} projectId={projectId} isOwn={isOwn} leader={leader}
      consentAt={person.healthConsentAt?.toISOString() ?? null}
      history={rows.map((r) => ({ id: r.id, cycle: r.cycle, saude: r.saude, design: r.design, produto: r.produto, negocio: r.negocio, note: r.note ?? '', at: r.createdAt.toISOString() }))}
    />
  );
}
