import { redirect } from 'next/navigation';
import { sessionUser } from '@/lib/session';
import { clientById, redirectMatches, validChallenge } from '@/lib/oauth/core';
import { AuthorizeClient } from './AuthorizeClient';

export const dynamic = 'force-dynamic';
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Tela de consentimento do OAuth: o Claude pede acesso às iniciativas e a pessoa aprova ou nega. */
export default async function Authorize({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const p = { client_id: one(sp.client_id), redirect_uri: one(sp.redirect_uri), code_challenge: one(sp.code_challenge), state: one(sp.state) };
  const client = await clientById(p.client_id);
  // sem cliente ou endereço de retorno confiável não há para onde devolver o erro: mostra aqui, sem redirecionar
  const problem = !client || !redirectMatches(client.redirectUris, p.redirect_uri) ? 'Este pedido de acesso não é válido (aplicativo ou endereço de retorno desconhecido).'
    : one(sp.response_type) !== 'code' || one(sp.code_challenge_method) !== 'S256' || !validChallenge(p.code_challenge) ? 'O aplicativo não enviou um pedido seguro (precisa ser código com PKCE S256).' : null;
  if (!problem) {
    const u = await sessionUser();
    if (!u || u.passwordProvisional) {
      const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (Array.isArray(v) ? v : v === undefined ? [] : [v]).map((x) => [k, x] as [string, string])));
      redirect(`${u ? '/nova-senha' : '/entrar'}?next=${encodeURIComponent(`/oauth/authorize?${qs}`)}`);
    }
    return <AuthorizeClient app={client!.name} host={new URL(p.redirect_uri).host || new URL(p.redirect_uri).protocol} params={p} user={{ name: u.name, email: u.email }} isManager={u.role === 'MANAGER'} />;
  }
  return <AuthorizeClient problem={problem} />;
}
