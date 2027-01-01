import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { db } from '@/lib/db';
import { accessibleWhere, projectInclude, serializeProject } from '@/lib/projects';
import { readDraft, readProjectDraft } from '@/lib/drafts';
import { isCoopsTeam } from '@/lib/usage';
import { AdminClient } from './AdminClient';
import { hasMcpConnection } from '@/lib/mcp/token';
import type { UserDraft } from '@/components/admin/UserDeck';

export const dynamic = 'force-dynamic';

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ claude?: string; dados?: string }> }) {
  const u = await currentUser();
  if (!u) redirect('/cadastro');
  const isManager = u.role === 'MANAGER';
  const q = await searchParams;
  const claude = isManager ? null : { connected: await hasMcpConnection(u.id), open: q.claude === '1' };
  const [rows, projectDraft, userDraft] = await Promise.all([
    isManager ? db.project.findMany({ where: { ...accessibleWhere(u.id), ownerId: u.id }, include: { ...projectInclude, _count: { select: { ...projectInclude._count.select, leaderships: { where: { deletedAt: null } }, skillCategories: true, jobPositions: true } } }, orderBy: { createdAt: 'asc' } }) : [],
    isManager ? readProjectDraft(u.id) : null,
    readDraft<any>(u.id, 'udata', u.id),
  ]);
  const projects = rows.map((r) => ({ ...serializeProject(r, u), leaderships: r._count.leaderships, positions: r._count.jobPositions, categories: r._count.skillCategories }));
  return (
    <AdminClient
      user={{ id: u.id, name: u.name, email: u.email, title: u.title ?? '', phone: u.phone ?? '', avatar: u.avatar as any, role: u.role }}
      claude={claude} startOnMe={q.dados === '1'} coopsTeam={isManager && isCoopsTeam(u)} projects={projects} projectDraft={projectDraft} userDraft={userDraft as UserDraft | null}
    />
  );
}
