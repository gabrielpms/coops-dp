import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { agentReply, fullSummary } from '@/lib/agentStub';
import { ConfereClient } from './ConfereClient';

export const dynamic = 'force-dynamic';

export default async function ConferePage({ params }: { params: Promise<{ projectId: string; id: string }> }) {
  const { projectId, id } = await params;
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const i = await db.initiative.findFirst({
    where: { id, projectId, project: accessibleWhere(u.id) },
    include: { doubts: { orderBy: { position: 'asc' }, include: { messages: { orderBy: { createdAt: 'asc' } } } } },
  });
  if (!i) notFound();
  if (i.status === 'ENCERRADA' && !i.tableOpenedAt) redirect(`/p/${projectId}/iniciativas/${id}/mesa`); // só a mesa tem o "Reabrir"
  return (
    <ConfereClient
      user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} projectId={projectId}
      initiative={{ id: i.id, product: i.product, problem: i.problem ?? '', need: i.need ?? '', deducedNeed: i.deducedNeed ?? '', tableOpened: !!i.tableOpenedAt }}
      doubts={i.doubts.map((d) => {
        const said = d.messages.filter((m) => m.role === 'USER').map((m) => m.text);
        // o último "Entendi assim" é refeito das mensagens: um texto antigo, cortado, não pode ser confirmado como se fosse o todo
        const text = (m: (typeof d.messages)[number], n: number) => (m.role === 'AGENT' && said.length && n === d.messages.length - 1 ? agentReply(said) : m.text);
        return { id: d.id, question: d.question, resolved: d.resolved, summary: fullSummary(d.summary, said), messages: d.messages.map((m, n) => ({ id: m.id, role: m.role as 'USER' | 'AGENT', text: text(m, n) })) };
      })}
    />
  );
}
