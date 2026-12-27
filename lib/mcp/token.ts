import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import { dbNotReady } from '@/lib/api/http';
import { hashToken } from '@/lib/tokens';

export const MCP_PREFIX = 'coops_mcp_';
const MAX_ACTIVE = 10;

/** Cria um token pessoal. O valor só existe aqui: no banco fica o hash, e a tela mostra o valor uma única vez. */
export async function createMcpToken(userId: string, name: string): Promise<{ id: string; token: string } | { error: string }> {
  const active = await db.mcpToken.count({ where: { userId, revokedAt: null, clientId: null } });
  if (active >= MAX_ACTIVE) return { error: `Você já tem ${MAX_ACTIVE} tokens ativos. Revogue algum para criar outro.` };
  const token = MCP_PREFIX + randomBytes(32).toString('base64url');
  const row = await db.mcpToken.create({ data: { userId, name, tokenHash: hashToken(token), last4: token.slice(-4) }, select: { id: true } });
  return { id: row.id, token };
}

/** Quem é o dono do token (conta bloqueada, com senha provisória ou token revogado não valem). Atualiza o último uso no máximo uma vez por minuto. */
export async function userForToken(raw: string | null | undefined) {
  if (!raw || !raw.startsWith(MCP_PREFIX) || raw.length > 200) return null;
  const t = await db.mcpToken.findUnique({ where: { tokenHash: hashToken(raw) }, include: { user: true } });
  if (!t || t.revokedAt || t.user.blockedAt || t.user.passwordProvisional || (t.expiresAt && t.expiresAt < new Date())) return null;
  if (!t.lastUsedAt || Date.now() - t.lastUsedAt.getTime() > 60_000) await db.mcpToken.update({ where: { id: t.id }, data: { lastUsedAt: new Date() } }).catch(() => null);
  return t.user;
}

/** O token vem em `Authorization: Bearer …`. */
export const bearerOf = (req: Request) => /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1] ?? null;

/** Conexões que ainda valem: tokens criados à mão e os do OAuth cujo refresh não venceu. */
export const activeTokens = (userId: string) => ({ userId, revokedAt: null, OR: [{ refreshExpiresAt: null }, { refreshExpiresAt: { gt: new Date() } }] });

/** A pessoa já conectou o Claude dela? Sem as tabelas do MCP no banco a resposta é não, para os outros avisos do projeto não caírem junto. */
export async function hasMcpConnection(userId: string): Promise<boolean> {
  try { return (await db.mcpToken.count({ where: activeTokens(userId) })) > 0; } catch (e) {
    if (dbNotReady(e)) return false;
    throw e;
  }
}
