import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from '@/lib/db';
import { hashToken } from '@/lib/tokens';
import { MCP_PREFIX } from '@/lib/mcp/token';

export const ACCESS_TTL_S = 60 * 60; // o token de acesso vale 1 hora
const REFRESH_TTL_MS = 60 * 24 * 60 * 60 * 1000; // o de renovação, 60 dias sem uso
const CODE_TTL_MS = 5 * 60 * 1000;
const MAX_REDIRECTS = 5;
const CLIENT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_PREFIX = 'coops_rt_';

/** Endereço público do site (a base de todos os endpoints do OAuth). */
export const originOf = (req: Request) => new URL(req.url).origin;

const BAD_SCHEMES = new Set(['javascript:', 'data:', 'file:', 'vbscript:', 'blob:', 'about:', 'ftp:']);
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);
/** Redirecionamento aceito: https, http só em loopback (apps locais) ou o esquema próprio de um app (cursor://, vscode://…). Sem fragmento. */
export function validRedirect(uri: unknown): uri is string {
  if (typeof uri !== 'string' || uri.length > 500) return false;
  let u: URL;
  try { u = new URL(uri); } catch { return false; }
  if (u.hash || BAD_SCHEMES.has(u.protocol)) return false;
  if (u.protocol === 'http:') return LOOPBACK.has(u.hostname);
  if (u.protocol === 'https:') return !u.username && !u.password;
  return /^[a-z][a-z0-9+.-]*:$/.test(u.protocol);
}
/** Loopback aceita qualquer porta (RFC 8252); o resto precisa bater exatamente com o que foi registrado. */
export function redirectMatches(registered: string[], uri: string): boolean {
  if (registered.includes(uri)) return true;
  try {
    const u = new URL(uri);
    if (u.protocol !== 'http:' || !LOOPBACK.has(u.hostname)) return false;
    return registered.some((r) => { const x = new URL(r); return x.protocol === 'http:' && x.hostname === u.hostname && x.pathname === u.pathname && x.search === u.search; });
  } catch { return false; }
}

const clean = (s: unknown, n: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');

/** Registro dinâmico de cliente (RFC 7591): só clientes públicos (PKCE, sem segredo). */
export async function registerClient(body: any): Promise<{ ok: true; client: { id: string; name: string; redirectUris: string[] } } | { ok: false; error: string; description: string }> {
  const uris = Array.isArray(body?.redirect_uris) ? body.redirect_uris : [];
  if (uris.length === 0 || uris.length > MAX_REDIRECTS || !uris.every(validRedirect)) return { ok: false, error: 'invalid_redirect_uri', description: `Informe de 1 a ${MAX_REDIRECTS} redirect_uris válidos (https, loopback ou esquema do app).` };
  const name = clean(body?.client_name, 80) || 'Aplicativo sem nome';
  // limpeza: clientes antigos que nunca emitiram token saem; evita que o registro aberto acumule lixo
  const used = (await db.mcpToken.findMany({ where: { clientId: { not: null } }, select: { clientId: true }, distinct: ['clientId'] })).map((t) => t.clientId as string);
  await db.oAuthClient.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - CLIENT_TTL_MS) }, id: { notIn: used } } }).catch(() => null);
  const c = await db.oAuthClient.create({ data: { name, redirectUris: [...new Set<string>(uris)] }, select: { id: true, name: true, redirectUris: true } });
  return { ok: true, client: c };
}

export const clientById = async (id: unknown) => (typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id) ? db.oAuthClient.findUnique({ where: { id } }) : null);

const b64url = (b: Buffer) => b.toString('base64url');
export const pkceOk = (verifier: string, challenge: string) => {
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const a = Buffer.from(createHash('sha256').update(verifier).digest('base64url'));
  const b = Buffer.from(challenge);
  return a.length === b.length && timingSafeEqual(a, b);
};
export const validChallenge = (c: unknown): c is string => typeof c === 'string' && /^[A-Za-z0-9\-_]{43}$/.test(c); // SHA-256 em base64url

/** Gera o código de autorização depois que a pessoa aprovou. */
export async function createCode(p: { clientId: string; userId: string; redirectUri: string; codeChallenge: string }): Promise<string> {
  const code = b64url(randomBytes(32));
  await db.oAuthCode.create({ data: { codeHash: hashToken(code), clientId: p.clientId, userId: p.userId, redirectUri: p.redirectUri, codeChallenge: p.codeChallenge, expiresAt: new Date(Date.now() + CODE_TTL_MS) } });
  return code;
}

export type Tokens = { access_token: string; token_type: 'Bearer'; expires_in: number; refresh_token: string };
const newPair = () => ({ access: MCP_PREFIX + b64url(randomBytes(32)), refresh: REFRESH_PREFIX + b64url(randomBytes(32)) });
const respond = (p: { access: string; refresh: string }): Tokens => ({ access_token: p.access, token_type: 'Bearer', expires_in: ACCESS_TTL_S, refresh_token: p.refresh });

export type OAuthError = { error: 'invalid_request' | 'invalid_grant' | 'invalid_client' | 'unsupported_grant_type'; error_description: string };
const err = (error: OAuthError['error'], error_description: string): OAuthError => ({ error, error_description });

/** Troca o código (com o verifier do PKCE) por tokens. O código só funciona uma vez. */
export async function exchangeCode(p: { code?: string; verifier?: string; clientId?: string; redirectUri?: string }): Promise<Tokens | OAuthError> {
  if (!p.code || !p.verifier || !p.clientId || !p.redirectUri) return err('invalid_request', 'Faltam parâmetros (code, code_verifier, client_id, redirect_uri).');
  const row = await db.oAuthCode.findUnique({ where: { codeHash: hashToken(p.code) }, include: { client: true } });
  if (!row || row.clientId !== p.clientId || row.redirectUri !== p.redirectUri || row.expiresAt < new Date()) return err('invalid_grant', 'Código inválido ou expirado.');
  // uso único: quem marcar primeiro leva; um segundo uso (replay) derruba os tokens que esse código já gerou
  const claimed = await db.oAuthCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count === 0) {
    await db.mcpToken.updateMany({ where: { userId: row.userId, clientId: row.clientId, revokedAt: null, createdAt: { gte: row.createdAt } }, data: { revokedAt: new Date() } });
    return err('invalid_grant', 'Este código já foi usado.');
  }
  if (!pkceOk(p.verifier, row.codeChallenge)) return err('invalid_grant', 'code_verifier não confere.');
  const u = await db.user.findUnique({ where: { id: row.userId }, select: { blockedAt: true, role: true } });
  if (!u || u.blockedAt || u.role !== 'MANAGER') return err('invalid_grant', 'A conta não pode mais usar o MCP.');
  const t = newPair();
  await db.mcpToken.create({ data: { userId: row.userId, name: row.client.name, tokenHash: hashToken(t.access), last4: t.access.slice(-4), clientId: row.clientId, expiresAt: new Date(Date.now() + ACCESS_TTL_S * 1000), refreshHash: hashToken(t.refresh), refreshExpiresAt: new Date(Date.now() + REFRESH_TTL_MS) } });
  return respond(t);
}

/** Renova: o refresh antigo deixa de valer (rotação) e o mesmo registro ganha o novo par. */
export async function refresh(p: { token?: string; clientId?: string }): Promise<Tokens | OAuthError> {
  if (!p.token || !p.clientId) return err('invalid_request', 'Faltam parâmetros (refresh_token, client_id).');
  const row = await db.mcpToken.findUnique({ where: { refreshHash: hashToken(p.token) }, include: { user: { select: { blockedAt: true, role: true } } } });
  if (!row || row.revokedAt || row.clientId !== p.clientId || !row.refreshExpiresAt || row.refreshExpiresAt < new Date() || row.user.blockedAt || row.user.role !== 'MANAGER') return err('invalid_grant', 'Refresh token inválido, revogado ou expirado.');
  const t = newPair();
  const upd = await db.mcpToken.updateMany({ where: { id: row.id, refreshHash: row.refreshHash, revokedAt: null }, data: { tokenHash: hashToken(t.access), last4: t.access.slice(-4), expiresAt: new Date(Date.now() + ACCESS_TTL_S * 1000), refreshHash: hashToken(t.refresh), refreshExpiresAt: new Date(Date.now() + REFRESH_TTL_MS) } });
  if (upd.count === 0) return err('invalid_grant', 'Refresh token já foi usado.');
  return respond(t);
}

export const protectedResource = (origin: string) => ({ resource: `${origin}/api/mcp`, authorization_servers: [origin], bearer_methods_supported: ['header'], resource_name: 'Coops · iniciativas' });
export const authServer = (origin: string) => ({
  issuer: origin, authorization_endpoint: `${origin}/oauth/authorize`, token_endpoint: `${origin}/api/oauth/token`, registration_endpoint: `${origin}/api/oauth/register`,
  response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'],
});

/** Cabeçalhos para clientes que rodam no navegador (sem cookies: o acesso é por Bearer). */
export const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id', 'Access-Control-Expose-Headers': 'WWW-Authenticate', 'Access-Control-Max-Age': '600' } as const;
