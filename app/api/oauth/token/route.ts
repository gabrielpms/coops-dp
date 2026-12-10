import { NextResponse } from 'next/server';
import { CORS, exchangeCode, refresh } from '@/lib/oauth/core';

// Endpoint de token (RFC 6749): troca o código (com PKCE) por tokens e renova com o refresh token.
export const dynamic = 'force-dynamic';
const H = { ...CORS, 'Cache-Control': 'no-store', Pragma: 'no-cache' };
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });

export async function POST(req: Request) {
  let f: Record<string, string> = {};
  try {
    const ct = req.headers.get('content-type') ?? '';
    if (ct.includes('application/json')) { const j = await req.json(); for (const [k, v] of Object.entries(j ?? {})) if (typeof v === 'string') f[k] = v; }
    else for (const [k, v] of new URLSearchParams(await req.text())) f[k] = v;
  } catch { f = {}; }
  const out = f.grant_type === 'authorization_code'
    ? await exchangeCode({ code: f.code, verifier: f.code_verifier, clientId: f.client_id, redirectUri: f.redirect_uri })
    : f.grant_type === 'refresh_token'
      ? await refresh({ token: f.refresh_token, clientId: f.client_id })
      : { error: 'unsupported_grant_type' as const, error_description: 'Use authorization_code ou refresh_token.' };
  return NextResponse.json(out, { status: 'error' in out ? 400 : 200, headers: H });
}
