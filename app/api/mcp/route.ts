import { NextResponse } from 'next/server';
import { bearerOf, userForToken } from '@/lib/mcp/token';
import { handleRpc } from '@/lib/mcp/server';
import { CORS, originOf } from '@/lib/oauth/core';

// Servidor MCP (Streamable HTTP, sem estado): o Claude do usuário se conecta aqui com um token pessoal.
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const unauthorized = (req: Request) => NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Token inválido ou revogado. Gere um novo na plataforma: em Meus dados › Seu Claude ou, se você é manager, em Administração › Integrações.' } }, { status: 401, headers: { ...CORS, 'WWW-Authenticate': `Bearer realm="coops", resource_metadata="${originOf(req)}/.well-known/oauth-protected-resource/api/mcp"` } }); // resource_metadata: é por onde o Claude descobre o OAuth

export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });

export async function POST(req: Request) {
  const user = await userForToken(bearerOf(req));
  if (!user) return unauthorized(req);
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }, { status: 400, headers: CORS }); }
  const batch = Array.isArray(body);
  const msgs = (batch ? body : [body]) as Parameters<typeof handleRpc>[0][];
  if (msgs.length === 0 || msgs.length > 20) return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Requisição inválida' } }, { status: 400, headers: CORS });
  const out = (await Promise.all(msgs.map((m) => handleRpc(m, user)))).filter((r): r is object => r !== null);
  if (out.length === 0) return new NextResponse(null, { status: 202, headers: CORS }); // só notificações
  return NextResponse.json(batch ? out : out[0], { headers: CORS });
}

// Sem fluxo de servidor para cliente: quem pergunta por um stream recebe 405, como o protocolo prevê.
export const GET = () => new NextResponse(null, { status: 405, headers: { Allow: 'POST' } });
export const DELETE = () => new NextResponse(null, { status: 405, headers: { Allow: 'POST' } });
