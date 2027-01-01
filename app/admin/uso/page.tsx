import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { isCoopsTeam, usageFor, type UsageScope } from '@/lib/usage';
import { UsoClient } from './UsoClient';

export const dynamic = 'force-dynamic';

export default async function UsoPage({ searchParams }: { searchParams: Promise<{ projeto?: string | string[] }> }) {
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  if (u.role !== 'MANAGER') redirect('/admin');
  const coopsTeam = isCoopsTeam(u), asked = (await searchParams).projeto;
  // os mesmos da Administração: só os que são da conta. `usageFor` não confere permissão
  const projects = await db.project.findMany({ where: { ...accessibleWhere(u.id), ownerId: u.id }, select: { id: true, name: true }, orderBy: { createdAt: 'asc' } });
  // com um projeto só, "todos" já é ele
  const selected = asked === 'coops' ? (coopsTeam ? asked : '') : projects.length > 1 ? projects.find((p) => p.id === asked)?.id ?? '' : '';
  const scope: UsageScope = selected === 'coops' ? { kind: 'all' } : { kind: 'projects', ids: selected ? [selected] : projects.map((p) => p.id) };
  const usage = scope.kind === 'all' || scope.ids.length ? await usageFor(scope) : null;
  return <UsoClient user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} projects={projects} coopsTeam={coopsTeam} selected={selected} usage={usage?.projects ? usage : null} />;
}
