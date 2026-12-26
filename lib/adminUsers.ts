import { db } from './db';
import { invitePath } from './invites';
import { openSecret } from './secret';
import type { ManagedUser } from '@/components/admin/AdminUserDeck';

/** Usuários que o admin gerencia num projeto: contas com carta ativa (menos a própria e a da dona do projeto) e pessoas que ainda não têm acesso. */
export async function loadManagedUsers(projectId: string, meId: string, ownerId: string): Promise<ManagedUser[]> {
  const [accounts, loose, invites] = await Promise.all([
    db.user.findMany({ where: { persons: { some: { projectId, deletedAt: null } } }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, email: true, title: true, phone: true, role: true, avatar: true, blockedAt: true, accessPassword: true, _count: { select: { projectsOwned: { where: { deletedAt: null } }, persons: { where: { deletedAt: null, projectId: { not: projectId }, project: { deletedAt: null } } } } }, persons: { where: { projectId, deletedAt: null }, select: { name: true, title: true, squads: { where: { squad: { deletedAt: null } }, select: { squadId: true } } } } } }),
    db.person.findMany({ where: { projectId, deletedAt: null, userId: null }, orderBy: { createdAt: 'asc' }, include: { leads: true, squads: { where: { squad: { deletedAt: null } }, select: { squadId: true } } } }),
    db.invite.findMany({ where: { projectId, status: 'PENDING' }, select: { id: true, email: true, position: true } }),
  ]);
  const inviteOf = (email: string | null) => invites.find((i) => i.email === email);
  // mesmas regras de deniedAccountChange (lib/accounts.ts): a tela só oferece o que o servidor aceita
  const elsewhere = (a: (typeof accounts)[number]) => a._count.projectsOwned + a._count.persons > 0;
  return [
    ...accounts.filter((a) => a.id !== meId && a.id !== ownerId).map((a) => ({ id: a.id, name: (elsewhere(a) && a.persons[0]?.name) || a.name, email: a.email, title: (elsewhere(a) ? a.persons[0]?.title : a.title) ?? '', phone: elsewhere(a) ? '' : a.phone ?? '', role: a.role, avatar: a.avatar as any, blocked: !!a.blockedAt, pending: false, shared: elsewhere(a), ownLogin: !a.accessPassword, password: elsewhere(a) ? '' : openSecret(a.accessPassword) ?? '', squadId: a.persons[0]?.squads[0]?.squadId ?? null })),
    ...loose.map((p) => ({ id: p.id, name: p.name, email: p.email ?? '', title: p.title ?? '', phone: '', role: (p.leads && !p.leads.deletedAt ? 'MANAGER' : inviteOf(p.email)?.position ?? 'IC') as 'IC' | 'MANAGER', avatar: p.avatar as any, blocked: false, pending: true, inviteLink: inviteOf(p.email) ? invitePath(inviteOf(p.email)!.id) : undefined, password: '', squadId: p.squads[0]?.squadId ?? null })),
  ];
}
