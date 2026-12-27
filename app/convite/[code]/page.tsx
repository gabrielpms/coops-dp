import type { Metadata } from 'next';
import { CadastroClient } from '@/app/cadastro/CadastroClient';
import { pendingInvite } from '@/lib/invites';
import { sessionUser } from '@/lib/session';
import { ConviteClient } from './ConviteClient';

export const dynamic = 'force-dynamic';
// o endereço carrega o código do convite: não vai para buscadores nem para outros sites
export const metadata: Metadata = { title: 'Coops · Convite', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function ConvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [invite, u] = await Promise.all([pendingInvite(code), sessionUser()]);
  if (!invite) return <ConviteClient />;
  const view = { code, project: invite.project.name, from: invite.project.owner.name, name: invite.name, email: invite.email, position: invite.position };
  return u ? <ConviteClient invite={view} me={{ email: u.email, role: u.role, needsPassword: u.passwordProvisional }} /> : <CadastroClient invite={view} />;
}
