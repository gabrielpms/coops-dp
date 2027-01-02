import { notFound, redirect } from 'next/navigation';
import type { RunInput } from '@/lib/agent/context';
import { withSkipped, type RunState } from '@/lib/agent/orchestrator';
import { db } from '@/lib/db';
import { isClosed } from '@/lib/initiatives';
import { accessibleWhere } from '@/lib/projects';
import { reanaliseDe, telasDo } from '@/lib/reanalysisData';
import { currentUser } from '@/lib/session';

/** O parecer mais novo da iniciativa, com as telas e as reanálises: é o que a abertura e as categorias mostram. Sem parecer, volta para a mesa. */
export async function lerParecer(projectId: string, id: string) {
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const i = await db.initiative.findFirst({ where: { id, projectId, project: accessibleWhere(u.id) }, select: { id: true, product: true, status: true } });
  if (!i) notFound();
  const run = await db.agentRun.findFirst({ where: { initiativeId: id, status: 'DONE' }, orderBy: { createdAt: 'desc' } });
  if (!run) redirect(`/p/${projectId}/iniciativas/${id}/mesa`);
  const [rean, telas] = await Promise.all([reanaliseDe(run, u.id, isClosed(i)), telasDo(run)]);
  return {
    user: { name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }, base: `/p/${projectId}/iniciativas/${id}`, initiative: { id: i.id, product: i.product },
    results: withSkipped((run.state as unknown as RunState).results, run.input as unknown as RunInput | null), telas, rean, when: run.createdAt.toISOString(), model: run.model ?? '',
  };
}
export type ParecerProps = Awaited<ReturnType<typeof lerParecer>>;
