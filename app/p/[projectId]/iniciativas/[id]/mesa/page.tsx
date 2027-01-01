import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectReadiness } from '@/lib/agent/readiness';
import { readDrafts } from '@/lib/drafts';
import type { CloseDraft } from '@/components/initiative/CloseDeck';
import { tableLinks } from '@/lib/initiativeLinks';
import { enderecoDaConversa } from '@/lib/initiativeThreads';
import { contagensDe, conversaDaIniciativa, participantesDe, totalDe } from '@/lib/initiativeTeam';
import { oQueGuarda } from '@/lib/initiativeEdit';
import { canDelete } from '@/lib/initiatives';
import type { InitiativeForm } from '@/components/initiative/InitiativeDeck';
import { fullSummary } from '@/lib/agentStub';
import { ecoChoices } from '@/lib/ecosystemData';
import { linkedProductId } from '@/lib/ecosystem';
import { ecoCycle } from '../../../ecossistema/access';
import { MesaClient } from './MesaClient';

export const dynamic = 'force-dynamic';

export default async function MesaPage({ params, searchParams }: { params: Promise<{ projectId: string; id: string }>; searchParams: Promise<{ conversa?: string | string[] }> }) {
  const { projectId, id } = await params;
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const i = await db.initiative.findFirst({
    where: { id, projectId, project: accessibleWhere(u.id) },
    include: { contextCards: true, attachments: { where: { uploaded: true }, orderBy: { createdAt: 'asc' } }, doubts: { where: { resolved: true }, orderBy: { position: 'asc' }, include: { messages: { where: { role: 'USER' }, orderBy: { createdAt: 'asc' } } } } },
  });
  if (!i) notFound(); // antes de ler qualquer coisa do projeto
  const [readiness, people, [closeDraft, editDraft]] = await Promise.all([
    projectReadiness(projectId, u.id),
    db.person.findMany({ where: { projectId, deletedAt: null }, orderBy: { name: 'asc' }, select: { id: true, name: true, userId: true } }),
    readDrafts(u.id, [{ scope: 'initiative-close', entityId: id }, { scope: 'initiative-edit', entityId: id }]),
  ]);
  // `?conversa=` vem da Novidade: a conversa abre onde a carta dela está; uma que não é desta iniciativa é ignorada
  const { conversa } = await searchParams;
  const found = typeof conversa === 'string' ? await conversaDaIniciativa(id, conversa) : null;
  const openThread = found ? (conversa as string) : null;
  const home = `/p/${projectId}/iniciativas/${id}`, to = enderecoDaConversa(home, i, openThread, found?.tipo === 'CAMINHO' ? found : null);
  if (!to.startsWith(`${home}/mesa`)) redirect(to);
  const [{ paths, deliveries }, team, counts, stored, products, cycle] = await Promise.all([tableLinks(id, projectId, u), participantesDe(id), contagensDe(id), oQueGuarda(id), ecoChoices(projectId), ecoCycle(projectId)]);
  return (
    <MesaClient
      user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} projectId={projectId}
      initiative={{ id: i.id, product: i.product, problem: i.problem ?? '', need: i.need || i.deducedNeed || '', writtenNeed: i.need ?? '', status: i.status, moment: i.moment, momentReason: i.momentReason ?? '', ecoProductId: linkedProductId(products, i.ecoProductId) }} products={products} cycle={cycle}
      people={people.map(({ id, name }) => ({ id, name }))} suggested={people.filter((p) => p.userId && (p.userId === i.createdById || p.userId === u.id)).map((p) => p.id)} closeDraft={closeDraft as CloseDraft | null}
      closing={{ outcome: i.closeOutcome, note: i.closeNote ?? '', result: i.closeResult, impact: i.closeImpact ?? '', delivery: i.closeDelivery ?? '', participants: team.map(({ id, name }) => ({ id, name })) }}
      canDelete={canDelete(u, i)} editDraft={editDraft as { form: Partial<InitiativeForm>; step: number } | null} holds={{ ...stored, comments: totalDe(counts) }}
      team={team} counts={counts} openThread={openThread}
      readiness={readiness} hasAnalysis={stored.analysis}
      cards={i.contextCards.map((c) => ({ kind: c.kind, text: c.text, links: c.links }))}
      attachments={i.attachments.map((a) => ({ id: a.id, kind: a.kind, name: a.name, mime: a.mime, size: a.size }))}
      paths={paths} deliveries={deliveries}
      resolved={i.doubts.map((d) => ({ question: d.question, summary: fullSummary(d.summary, d.messages.map((m) => m.text)) }))}
    />
  );
}
