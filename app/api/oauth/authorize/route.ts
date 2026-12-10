import { z } from 'zod';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { clientById, createCode, redirectMatches, validChallenge } from '@/lib/oauth/core';

// Decisão da pessoa na tela de consentimento. Exige a sessão (cookie) e confere tudo de novo: nada que veio do navegador é confiável.
const authorizeSchema = z.object({
  client_id: z.string().max(60), redirect_uri: z.string().max(500), code_challenge: z.string().max(100), state: z.string().max(500).optional(), approve: z.boolean(),
});

export async function POST(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  if (u.role !== 'MANAGER') return fail(403, 'Só managers conectam o Claude à plataforma.');
  const b = await parse(req, authorizeSchema);
  if (isResponse(b)) return b;
  const client = await clientById(b.client_id);
  if (!client || !redirectMatches(client.redirectUris, b.redirect_uri)) return fail(400, 'Aplicativo ou endereço de retorno não reconhecido.');
  if (!validChallenge(b.code_challenge)) return fail(400, 'O pedido não traz um PKCE S256 válido.');
  const to = new URL(b.redirect_uri);
  if (b.state) to.searchParams.set('state', b.state);
  if (!b.approve) { to.searchParams.set('error', 'access_denied'); return json({ redirect: to.toString() }); }
  to.searchParams.set('code', await createCode({ clientId: client.id, userId: u.id, redirectUri: b.redirect_uri, codeChallenge: b.code_challenge }));
  return json({ redirect: to.toString() });
}
