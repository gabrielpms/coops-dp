import { beforeEach, describe, expect, it, vi } from 'vitest';

const s = vi.hoisted(() => ({ saved: [] as any[], order: [] as string[], denied: null as string | null, broken: false }));
vi.mock('@/lib/team', () => ({ requireManagerOfProject: async () => ({ user: { id: 'gestor', name: 'Ana Gestora' }, project: { id: 'p1', name: 'P' } }) }));
vi.mock('@/lib/accounts', async (orig) => ({ ...(await orig<typeof import('@/lib/accounts')>()), usedElsewhere: async () => false, dropConnections: async () => {}, deniedAccountChange: () => s.denied }));
vi.mock('@/lib/db', () => {
  const db: any = {
    $queryRaw: async () => [], $executeRaw: async () => { if (s.broken) throw new Error('banco fora'); },
    $transaction: async (f: any) => f(db),
    person: { findFirst: async () => ({ id: 'pe1', projectId: 'p1', userId: 'bia', email: 'b@x.com', user: { id: 'bia', email: 'b@x.com' }, project: { ownerId: 'dono' } }), update: async () => ({}) },
    user: { findUniqueOrThrow: async () => ({}), update: async ({ data }: any) => { s.order.push(data.passwordHash ? 'senha' : 'conta'); } },
    notification: { findFirst: async () => null, create: async ({ data }: any) => { s.order.push('novidade'); s.saved.push(data); } },
  };
  return { db };
});

import { PATCH } from '@/app/api/projects/[id]/users/[userId]/route';
import { serializeProject } from '@/lib/projects';
import { selfRecorded } from '@/lib/feedback';
// @ts-expect-error a configuração do Next é JavaScript, sem tipos
import config from '../next.config.mjs';

describe('convites do projeto', () => {
  const invite = (email: string, status: string) => ({ name: email, email, position: 'IC', status });
  const row = { id: 'p1', name: 'P', segment: 'S', indicators: [], competitors: [], referenceLinks: [], skills: [], invites: [invite('a@x.com', 'PENDING'), invite('b@x.com', 'ACCEPTED')], persons: [{ email: 'b@x.com' }], _count: { squads: 1, persons: 2, initiatives: 0 } };
  it('o manager recebe a lista; o IC, lista vazia e zero, com o mesmo total de pessoas', () => {
    const m = serializeProject(row, { role: 'MANAGER' }), i = serializeProject(row, { role: 'IC' });
    expect([m.invites.length, m.pendingInvites, m.counts.people]).toEqual([2, 1, 3]);
    expect([i.invites, i.pendingInvites, i.counts]).toEqual([[], 0, m.counts]);
    expect(JSON.stringify(i)).not.toContain('@x.com');
  });
});

describe('quem registrou o feedback', () => {
  const bia = { userId: 'bia', name: 'Bia Reis' }, fb = { type: 'FEEDBACK', createdById: 'bia' };
  it('a própria pessoa: "você" para ela, o nome para os outros', () => {
    expect(selfRecorded(fb, bia, 'bia')).toBe('registrado por você');
    expect(selfRecorded(fb, bia, 'gestor')).toBe('registrado por Bia Reis');
  });
  it('registro de manager, outro tipo, sem autor ou pessoa sem conta: nada muda', () => {
    expect(selfRecorded({ ...fb, createdById: 'gestor' }, bia, 'gestor')).toBeNull();
    expect(selfRecorded({ ...fb, type: 'CHECKIN' }, bia, 'bia')).toBeNull();
    expect(selfRecorded({ ...fb, createdById: null }, { ...bia, userId: null }, 'bia')).toBeNull();
  });
});

describe('nova senha provisória', () => {
  beforeEach(() => { Object.assign(s, { saved: [], order: [], denied: null, broken: false }); });
  const patch = (body: object) => PATCH(new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) }), { params: Promise.resolve({ id: 'p1', userId: 'bia' }) }) as Promise<Response>;
  it('a pessoa recebe a novidade depois da troca, sem a senha', async () => {
    expect((await patch({ password: 'provisoria-9' })).status).toBe(200);
    expect(s.order).toEqual(['senha', 'novidade']);
    expect(s.saved[0]).toMatchObject({ type: 'ACESSO', userId: 'bia', actorName: 'Ana Gestora', projectId: 'p1' });
    expect(JSON.stringify(s.saved)).not.toContain('provisoria-9');
  });
  it('sem senha nova ou com a troca recusada, não avisa', async () => {
    await patch({ name: 'Bia R' });
    s.denied = 'não pode'; expect((await patch({ password: 'provisoria-9' })).status).toBe(403);
    expect(s.saved).toEqual([]);
  });
  it('sem conseguir avisar, a troca vale', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    s.broken = true;
    expect((await patch({ password: 'provisoria-9' })).status).toBe(200);
    expect(s.order).toEqual(['senha']);
    log.mockRestore();
  });
});

describe('cabeçalhos', () => {
  it('valem em todas as rotas, e os da página do design system vêm depois', async () => {
    const [all, ds, ...rest] = await config.headers();
    expect([all.source, ds.source, rest.length]).toEqual(['/:path*', '/ds-:token', 0]);
    expect(Object.fromEntries(all.headers.map((h: { key: string; value: string }) => [h.key, h.value]))).toEqual({
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
      'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    expect(ds.headers).toContainEqual({ key: 'Referrer-Policy', value: 'no-referrer' });
  });
});
