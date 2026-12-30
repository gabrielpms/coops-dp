import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignJWT } from 'jose';

const s = vi.hoisted(() => ({ jar: new Map<string, string>(), user: null as any, revoked: new Set<string>() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (s.jar.has(k) ? { value: s.jar.get(k) } : undefined), set: (k: string, v: string) => s.jar.set(k, v), delete: (k: string) => s.jar.delete(k) }) }));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); } }));
vi.mock('@/lib/db', () => ({ db: {
  user: { findUnique: async () => s.user },
  revokedSession: { findUnique: async ({ where }: any) => (s.revoked.has(where.tokenHash) ? {} : null), createMany: async ({ data }: any) => s.revoked.add(data.tokenHash), deleteMany: async () => ({}) },
} }));
import { COOKIE, createSession, currentUser, destroySession, sessionUser } from '@/lib/session';
import { requireUser, isResponse } from '@/lib/api/http';

const SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
beforeEach(() => { process.env.SESSION_SECRET = SECRET; s.jar.clear(); s.revoked.clear(); s.user = { id: 'u1', passwordHash: 'h1', blockedAt: null, passwordProvisional: false, passwordChangedAt: null }; });

describe('sessão', () => {
  it('sair encerra a sessão no servidor, sem mexer nas outras', async () => {
    await createSession(s.user); const copy = s.jar.get(COOKIE)!;
    await createSession(s.user); const other = s.jar.get(COOKIE)!;
    s.jar.set(COOKIE, copy); await destroySession();
    expect(s.jar.has(COOKIE)).toBe(false);
    s.jar.set(COOKIE, copy); expect(await sessionUser()).toBeNull();
    s.jar.set(COOKIE, other); expect(await sessionUser()).toMatchObject({ id: 'u1' });
  });
  it('trocar a senha encerra as sessões anteriores', async () => {
    await createSession(s.user);
    s.user = { ...s.user, passwordHash: 'h2' };
    expect(await sessionUser()).toBeNull();
  });
  it('sessão antiga, sem a marca da senha, vale até a troca de senha', async () => {
    s.jar.set(COOKIE, await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('u1').setIssuedAt().setExpirationTime('30d').sign(new TextEncoder().encode(SECRET)));
    expect(await sessionUser()).toMatchObject({ id: 'u1' });
    s.user = { ...s.user, passwordChangedAt: new Date(Date.now() + 1000) };
    expect(await sessionUser()).toBeNull();
  });
  it('com a senha provisória, a página leva para criar a senha e a API recusa', async () => {
    s.user = { ...s.user, passwordProvisional: true }; await createSession(s.user);
    await expect(currentUser()).rejects.toThrow('REDIRECT /nova-senha');
    const r = await requireUser(); expect(isResponse(r) && r.status).toBe(403);
    expect(isResponse(await requireUser({ provisional: true }))).toBe(false);
  });
});
