import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

type Row = Record<string, any>;
const mem = vi.hoisted(() => ({ clients: [] as Row[], codes: [] as Row[], tokens: [] as Row[], users: { u1: { id: 'u1', role: 'MANAGER', blockedAt: null } } as Record<string, Row>, n: 0 }));
const match = (r: Row, w: Row) => Object.entries(w).every(([k, v]) => {
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('lt' in v) return r[k] < v.lt;
    if ('gte' in v) return r[k] >= v.gte;
    if ('not' in v) return r[k] !== v.not;
    if ('notIn' in v) return !v.notIn.includes(r[k]);
  }
  return r[k] === v;
});
vi.mock('@/lib/db', () => ({
  db: {
    oAuthClient: {
      create: async ({ data }: Row) => { const c = { id: `00000000-0000-4000-8000-${String(++mem.n).padStart(12, '0')}`, createdAt: new Date(), ...data }; mem.clients.push(c); return c; },
      findUnique: async ({ where }: Row) => mem.clients.find((c) => c.id === where.id) ?? null,
      deleteMany: async () => ({ count: 0 }),
    },
    oAuthCode: {
      create: async ({ data }: Row) => { mem.codes.push({ id: `c${++mem.n}`, createdAt: new Date(), usedAt: null, ...data }); },
      findUnique: async ({ where }: Row) => { const c = mem.codes.find((x) => x.codeHash === where.codeHash); return c ? { ...c, client: mem.clients.find((k) => k.id === c.clientId) } : null; },
      updateMany: async ({ where, data }: Row) => { const hit = mem.codes.filter((c) => match(c, where)); hit.forEach((c) => Object.assign(c, data)); return { count: hit.length }; },
    },
    mcpToken: {
      create: async ({ data }: Row) => { mem.tokens.push({ id: `t${++mem.n}`, createdAt: new Date(), revokedAt: null, ...data }); },
      findMany: async () => [],
      findUnique: async ({ where }: Row) => { const t = mem.tokens.find((x) => (where.refreshHash ? x.refreshHash === where.refreshHash : x.tokenHash === where.tokenHash)); return t ? { ...t, user: mem.users[t.userId] } : null; },
      updateMany: async ({ where, data }: Row) => { const hit = mem.tokens.filter((t) => match(t, where)); hit.forEach((t) => Object.assign(t, data)); return { count: hit.length }; },
      update: async ({ where, data }: Row) => { Object.assign(mem.tokens.find((t) => t.id === where.id)!, data); },
    },
    user: { findUnique: async ({ where }: Row) => mem.users[where.id] ?? null },
  },
}));

import { authServer, clientById, createCode, exchangeCode, pkceOk, protectedResource, redirectMatches, refresh, registerClient, validChallenge, validRedirect } from '@/lib/oauth/core';
import { userForToken } from '@/lib/mcp/token';
import { safeNext } from '@/lib/safeNext';

const verifier = 'v'.repeat(50);
const challenge = createHash('sha256').update(verifier).digest('base64url');
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
beforeEach(() => { mem.clients.length = 0; mem.codes.length = 0; mem.tokens.length = 0; mem.users.u1 = { id: 'u1', role: 'MANAGER', blockedAt: null }; });

async function setup() {
  const r = await registerClient({ client_name: 'Claude', redirect_uris: [REDIRECT] });
  if (!r.ok) throw new Error('registro falhou');
  const code = await createCode({ clientId: r.client.id, userId: 'u1', redirectUri: REDIRECT, codeChallenge: challenge });
  return { clientId: r.client.id, code };
}
const ex = (o: Row) => exchangeCode({ code: o.code, verifier: o.verifier ?? verifier, clientId: o.clientId, redirectUri: o.redirectUri ?? REDIRECT });

describe('redirecionamentos', () => {
  it('aceita https, loopback e esquema de app; recusa o resto', () => {
    for (const ok of [REDIRECT, 'http://localhost:3118/cb', 'http://127.0.0.1/cb', 'cursor://anysphere.cursor/mcp/oauth']) expect(validRedirect(ok)).toBe(true);
    for (const bad of ['http://evil.com/cb', 'javascript:alert(1)', 'data:text/html,x', 'https://a.com/cb#frag', 'https://u:p@a.com/cb', 'file:///etc/passwd', 'não é url', 42, `https://a.com/${'x'.repeat(600)}`]) expect(validRedirect(bad)).toBe(false);
  });
  it('só casa exatamente, exceto a porta em loopback', () => {
    expect(redirectMatches([REDIRECT], REDIRECT)).toBe(true);
    expect(redirectMatches([REDIRECT], `${REDIRECT}/x`)).toBe(false);
    expect(redirectMatches([REDIRECT], 'https://claude.ai.evil.com/api/mcp/auth_callback')).toBe(false);
    expect(redirectMatches(['http://localhost:1/cb'], 'http://localhost:9999/cb')).toBe(true);
    expect(redirectMatches(['http://localhost:1/cb'], 'http://localhost:9999/outro')).toBe(false);
  });
  it('safeNext só deixa passar caminho interno', () => {
    expect(safeNext('/oauth/authorize?x=1')).toBe('/oauth/authorize?x=1');
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:x', undefined, '']) expect(safeNext(bad as string)).toBeUndefined();
  });
});

describe('PKCE', () => {
  it('confere o verifier com o challenge S256', () => {
    expect(pkceOk(verifier, challenge)).toBe(true);
    expect(pkceOk('w'.repeat(50), challenge)).toBe(false);
    expect(pkceOk('curto', challenge)).toBe(false);
    expect(validChallenge(challenge)).toBe(true);
    expect(validChallenge('plain')).toBe(false);
  });
});

describe('registro de cliente', () => {
  it('registra com nome e redirect_uris válidos, e limpa o nome', async () => {
    const r = await registerClient({ client_name: '  <b>Claude</b>  ', redirect_uris: [REDIRECT, REDIRECT] });
    expect(r.ok && r.client.name).toBe('bClaude/b');
    expect(r.ok && r.client.redirectUris).toEqual([REDIRECT]);
    expect(await clientById(r.ok ? r.client.id : '')).not.toBeNull();
    expect(await clientById('qualquer coisa')).toBeNull();
  });
  it('recusa sem redirect_uris, com inválido ou demais', async () => {
    for (const body of [{}, { redirect_uris: [] }, { redirect_uris: ['http://evil.com'] }, { redirect_uris: Array(6).fill(REDIRECT) }]) expect((await registerClient(body)).ok).toBe(false);
  });
});

describe('troca de código e renovação', () => {
  it('troca o código por tokens que o MCP aceita', async () => {
    const { clientId, code } = await setup();
    const t = await ex({ code, clientId });
    expect('access_token' in t).toBe(true);
    if (!('access_token' in t)) return;
    expect(t.token_type).toBe('Bearer');
    expect(t.expires_in).toBe(3600);
    expect((await userForToken(t.access_token))?.id).toBe('u1');
    expect(mem.tokens[0].name).toBe('Claude');
  });
  it('o código só vale uma vez, e o reuso derruba os tokens emitidos', async () => {
    const { clientId, code } = await setup();
    const t = await ex({ code, clientId });
    expect(((await ex({ code, clientId })) as any).error).toBe('invalid_grant');
    expect(await userForToken((t as any).access_token)).toBeNull();
  });
  it('recusa verifier errado, redirect diferente, outro cliente e código inexistente', async () => {
    const { clientId, code } = await setup();
    expect(((await ex({ code: 'nada', clientId })) as any).error).toBe('invalid_grant');
    expect(((await ex({ code, clientId, redirectUri: 'https://claude.ai/outro' })) as any).error).toBe('invalid_grant');
    expect(((await ex({ code, clientId: '00000000-0000-4000-8000-999999999999' })) as any).error).toBe('invalid_grant');
    expect(((await ex({ code, clientId, verifier: 'x'.repeat(50) })) as any).error).toBe('invalid_grant');
    expect(((await exchangeCode({})) as any).error).toBe('invalid_request');
  });
  it('código expirado não vale', async () => {
    const { clientId, code } = await setup();
    mem.codes[0].expiresAt = new Date(Date.now() - 1000);
    expect(((await ex({ code, clientId })) as any).error).toBe('invalid_grant');
  });
  it('o IC também troca o código e renova o acesso', async () => {
    mem.users.u1 = { id: 'u1', role: 'IC', blockedAt: null };
    const s = await setup();
    const t = (await ex(s)) as any;
    expect((await userForToken(t.access_token))?.role).toBe('IC');
    const n = (await refresh({ token: t.refresh_token, clientId: s.clientId })) as any;
    expect((await userForToken(n.access_token))?.id).toBe('u1');
  });
  it('conta bloqueada não recebe token, não renova e perde o acesso, em qualquer papel', async () => {
    for (const role of ['IC', 'MANAGER']) {
      mem.users.u1 = { id: 'u1', role, blockedAt: null };
      const a = await setup(), b = await setup();
      const t = (await ex(a)) as any;
      mem.users.u1.blockedAt = new Date();
      expect(((await ex(b)) as any).error).toBe('invalid_grant');
      expect(((await refresh({ token: t.refresh_token, clientId: a.clientId })) as any).error).toBe('invalid_grant');
      expect(await userForToken(t.access_token)).toBeNull();
    }
  });
  it('o refresh gira: o novo par vale, o antigo não, e o acesso antigo é substituído', async () => {
    const { clientId, code } = await setup();
    const t = (await ex({ code, clientId })) as any;
    const n = (await refresh({ token: t.refresh_token, clientId })) as any;
    expect(n.access_token).not.toBe(t.access_token);
    expect(await userForToken(t.access_token)).toBeNull();
    expect((await userForToken(n.access_token))?.id).toBe('u1');
    expect(((await refresh({ token: t.refresh_token, clientId })) as any).error).toBe('invalid_grant');
    expect(((await refresh({ token: n.refresh_token, clientId: 'outro' })) as any).error).toBe('invalid_grant');
  });
  it('token de acesso expirado deixa de valer; refresh vencido ou revogado também', async () => {
    const { clientId, code } = await setup();
    const t = (await ex({ code, clientId })) as any;
    mem.tokens[0].expiresAt = new Date(Date.now() - 1000);
    expect(await userForToken(t.access_token)).toBeNull();
    mem.tokens[0].refreshExpiresAt = new Date(Date.now() - 1000);
    expect(((await refresh({ token: t.refresh_token, clientId })) as any).error).toBe('invalid_grant');
    mem.tokens[0].refreshExpiresAt = new Date(Date.now() + 1e6); mem.tokens[0].revokedAt = new Date();
    expect(((await refresh({ token: t.refresh_token, clientId })) as any).error).toBe('invalid_grant');
  });
});

describe('metadados', () => {
  it('anunciam PKCE S256, cliente público e os endpoints do site', () => {
    const m = authServer('https://coops.app');
    expect(m.code_challenge_methods_supported).toEqual(['S256']);
    expect(m.token_endpoint_auth_methods_supported).toEqual(['none']);
    expect(m.authorization_endpoint).toBe('https://coops.app/oauth/authorize');
    expect(protectedResource('https://coops.app').resource).toBe('https://coops.app/api/mcp');
  });
});
