import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectReadiness } from '@/lib/agent/readiness';
import { readDraft } from '@/lib/drafts';
import type { CloseForm } from '@/components/initiative/CloseDeck';
import { tableLinks } from '@/lib/initiativeLinks';
import { fullSummary } from '@/lib/agentStub';
import { MesaClient } from './MesaClient';

export const dynamic = 'force-dynamic';

export default async function MesaPage({ params }: { params: Promise<{ projectId: string; id: string }> }) {
  const { projectId, id } = await params;
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const [readiness, done, people, closeDraft] = await Promise.all([
    projectReadiness(projectId, u.id),
    db.agentRun.findFirst({ where: { initiativeId: id, status: 'DONE' }, select: { id: true } }),
    db.person.findMany({ where: { projectId, deletedAt: null }, orderBy: { name: 'asc' }, select: { id: true, name: true, userId: true } }),
    readDraft<CloseForm>(u.id, 'initiative-close', id),
  ]);
  const i = await db.initiative.findFirst({
    where: { id, projectId, project: accessibleWhere(u.id) },
    include: { contextCards: true, attachments: { where: { uploaded: true }, orderBy: { createdAt: 'asc' } }, doubts: { where: { resolved: true }, orderBy: { position: 'asc' }, include: { messages: { where: { role: 'USER' }, orderBy: { createdAt: 'asc' } } } }, participants: { select: { person: { select: { id: true, name: true } } }, orderBy: { person: { name: 'asc' } } } },
  });
  if (!i) notFound();
  if (!i.tableOpenedAt && i.status !== 'ENCERRADA') redirect(`/p/${projectId}/iniciativas/${id}`);
  const { paths, deliveries } = await tableLinks(id, projectId, u);
  return (
    <MesaClient
      user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} projectId={projectId}
      initiative={{ id: i.id, product: i.product, problem: i.problem ?? '', need: i.need || i.deducedNeed || '', status: i.status, moment: i.moment, momentReason: i.momentReason ?? '' }}
      people={people.map(({ id, name }) => ({ id, name }))} suggested={people.filter((p) => p.userId && (p.userId === i.createdById || p.userId === u.id)).map((p) => p.id)} closeDraft={closeDraft}
      closing={{ outcome: i.closeOutcome, note: i.closeNote ?? '', result: i.closeResult, impact: i.closeImpact ?? '', delivery: i.closeDelivery ?? '', participants: i.participants.map((p) => p.person) }}
      readiness={readiness} hasAnalysis={!!done}
      cards={i.contextCards.map((c) => ({ kind: c.kind, text: c.text, links: c.links }))}
      attachments={i.attachments.map((a) => ({ id: a.id, kind: a.kind, name: a.name, mime: a.mime, size: a.size }))}
      paths={paths} deliveries={deliveries}
      resolved={i.doubts.map((d) => ({ question: d.question, summary: fullSummary(d.summary, d.messages.map((m) => m.text)) }))}
    />
  );
}
