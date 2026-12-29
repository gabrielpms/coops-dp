import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { readDraft } from '@/lib/drafts';
import { projectReadiness } from '@/lib/agent/readiness';
import { contextCount } from '@/lib/initiativeLinks';
import { IniciativasClient } from './IniciativasClient';
import type { InitiativeDraft } from '@/components/initiative/InitiativeDeck';

export const dynamic = 'force-dynamic';

export default async function IniciativasPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const project = await db.project.findFirst({ where: { id: projectId, ...accessibleWhere(u.id) }, select: { id: true, name: true } });
  if (!project) notFound();
  const [readiness, items, draft] = await Promise.all([
    projectReadiness(projectId, u.id),
    db.initiative.findMany({ where: { projectId }, orderBy: { createdAt: 'desc' }, include: { contextCards: { select: { kind: true } }, attachments: { where: { uploaded: true }, select: { kind: true } } } }),
    readDraft<InitiativeDraft['form']>(u.id, 'initiative', projectId),
  ]);
  // quem abriu cada uma; as antigas não têm autor
  const authorIds = [...new Set(items.map((i) => i.createdById).filter((x): x is string => !!x))];
  const authors = new Map(authorIds.length ? (await db.user.findMany({ where: { id: { in: authorIds } }, select: { id: true, name: true } })).map((a) => [a.id, a.name]) : []);
  return (
    <IniciativasClient
      user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} project={project}
      items={items.map((i) => ({ id: i.id, product: i.product, problem: i.problem ?? '', status: i.status, moment: i.moment, cards: contextCount(i.contextCards, i.attachments), createdAt: i.createdAt.toISOString(), createdBy: (i.createdById && authors.get(i.createdById)) || null, resultPending: i.status === 'ENCERRADA' && i.closeResult === 'CEDO' }))}
      draft={draft as InitiativeDraft | null} readiness={readiness}
    />
  );
}
