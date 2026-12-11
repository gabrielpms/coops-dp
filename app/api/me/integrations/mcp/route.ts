import { z } from 'zod';
import { db } from '@/lib/db';
import { DB_NOT_READY_MSG, dbNotReady, fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { createMcpToken } from '@/lib/mcp/token';

// Tokens pessoais do MCP (só o próprio manager). O valor aparece uma única vez, na criação; depois só os 4 últimos caracteres.
async function me() {
  const u = await requireUser();
  if (isResponse(u)) return u;
  if (u.role !== 'MANAGER') return fail(403, 'Só managers conectam o Claude à plataforma.');
  return u;
}

const urlOf = (req: Request) => `${new URL(req.url).origin}/api/mcp`;
const list = (userId: string) => db.mcpToken.findMany({ where: { userId, revokedAt: null, OR: [{ refreshExpiresAt: null }, { refreshExpiresAt: { gt: new Date() } }] }, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, last4: true, lastUsedAt: true, createdAt: true } });

async function guard(run: () => Promise<Response>): Promise<Response> {
  try { return await run(); } catch (e) {
    if (dbNotReady(e)) return fail(503, DB_NOT_READY_MSG, { code: 'DB_NOT_READY' });
    console.error('[mcp-tokens]', e);
    return fail(500, 'Não deu certo agora. Tente de novo em instantes.');
  }
}

export const GET = (req: Request) => guard(async () => {
  const u = await me();
  if (isResponse(u)) return u;
  return json({ url: urlOf(req), tokens: await list(u.id) });
});

export const POST = (req: Request) => guard(async () => {
  const u = await me();
  if (isResponse(u)) return u;
  const body = await parse(req, z.object({ name: z.string().trim().min(1, 'Dê um nome ao token').max(60) }));
  if (isResponse(body)) return body;
  const t = await createMcpToken(u.id, body.name);
  if ('error' in t) return fail(409, t.error);
  return json({ url: urlOf(req), token: t.token, tokens: await list(u.id) }, 201);
});

export const DELETE = (req: Request) => guard(async () => {
  const u = await me();
  if (isResponse(u)) return u;
  const body = await parse(req, z.object({ id: z.string().min(1).max(100) }));
  if (isResponse(body)) return body;
  const r = await db.mcpToken.updateMany({ where: { id: body.id, userId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (r.count === 0) return fail(404, 'Token não encontrado.');
  return json({ url: urlOf(req), tokens: await list(u.id) });
});
