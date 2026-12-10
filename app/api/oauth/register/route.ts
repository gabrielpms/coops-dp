import { NextResponse } from 'next/server';
import { CORS, registerClient } from '@/lib/oauth/core';

// Registro dinâmico de cliente (RFC 7591): o Claude se cadastra sozinho antes de pedir acesso. Só clientes públicos, com PKCE.
export const dynamic = 'force-dynamic';
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'invalid_client_metadata', error_description: 'JSON inválido.' }, { status: 400, headers: CORS }); }
  const r = await registerClient(body);
  if (!r.ok) return NextResponse.json({ error: r.error, error_description: r.description }, { status: 400, headers: CORS });
  return NextResponse.json({ client_id: r.client.id, client_name: r.client.name, redirect_uris: r.client.redirectUris, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' }, { status: 201, headers: { ...CORS, 'Cache-Control': 'no-store' } });
}
