import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectCycle } from '@/lib/projectCycle';
import { cycleWeeks } from '@/lib/cycles';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import type { EcoCycle } from '@/components/ecosystem/meta';

export type EcoUser = { id: string; name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null };

/** O ciclo atual do projeto, como as telas o mostram. */
export async function ecoCycle(projectId: string): Promise<EcoCycle> {
  const { cycle: id } = await projectCycle(projectId), w = cycleWeeks(id);
  return { id, short: id.split('-')[1], week: w?.week ?? 1, total: w?.total ?? 1 };
}

/** Acesso e ciclo, iguais nas três telas do Ecossistema: quem está no projeto vê, o manager edita. */
export async function ecoPage(projectId: string): Promise<{ user: EcoUser; isManager: boolean; project: { id: string; name: string }; cycle: EcoCycle }> {
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const project = await db.project.findFirst({ where: { id: projectId, ...accessibleWhere(u.id) }, select: { id: true, name: true } });
  if (!project) notFound();
  return {
    user: { id: u.id, name: u.name, email: u.email, role: u.role, avatar: u.avatar as AvatarConfig | null }, isManager: u.role === 'MANAGER', project,
    cycle: await ecoCycle(projectId),
  };
}
