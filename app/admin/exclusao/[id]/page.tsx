import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { ExclusaoClient } from './ExclusaoClient';

export const dynamic = 'force-dynamic';

/** Resposta a um pedido de exclusão de conta. Quem pode ver e responder é decidido em /api/deletions/[id]. */
export default async function ExclusaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await currentUser();
  if (!u) redirect(`/entrar?next=${encodeURIComponent(`/admin/exclusao/${id}`)}`);
  return <ExclusaoClient id={id} user={{ name: u.name, email: u.email, role: u.role, avatar: u.avatar as any }} />;
}
