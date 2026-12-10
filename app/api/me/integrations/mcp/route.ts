import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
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

export async function GET(req: Request) {
  const u = await me();
  if (isResponse(u)) return u;
  return json({ url: urlOf(req), tokens: await list(u.id) });
}

export async function POST(req: Request) {
  const u = await me();
  if (isResponse(u)) return u;
  const body = await parse(req, z.object({ name: z.string().trim().min(1, 'Dê um nome ao token').max(60) }));
  if (isResponse(body)) return body;
  const t = await createMcpToken(u.id, body.name);
  if ('error' in t) return fail(409, t.error);
  return json({ url: urlOf(req), token: t.token, tokens: await list(u.id) }, 201);
}

export async function DELETE(req: Request) {
  const u = await me();
  if (isResponse(u)) return u;
  const body = await parse(req, z.object({ id: z.string().min(1).max(100) }));
  if (isResponse(body)) return body;
  const r = await db.mcpToken.updateMany({ where: { id: body.id, userId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (r.count === 0) return fail(404, 'Token não encontrado.');
  return json({ url: urlOf(req), tokens: await list(u.id) });
}
