import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const ID = '00000000-0000-4000-8000-000000000001';
const s = vi.hoisted(() => ({ role: 'IC', email: 'ana@x.com', elsewhere: 0, inProject: 0, claim: 1, given: null as string | null, writes: [] as [string, any][] }));
vi.mock('@/lib/db', () => {
  const w = (name: string, out: unknown) => async ({ data }: any) => { s.writes.push([name, data]); return out; };
  const tx: any = {
    $queryRaw: async () => [],
    user: { findUniqueOrThrow: async () => ({ id: 'u1', name: 'Ana', email: s.email, role: s.role, passwordProvisional: !!s.given, passwordHash: s.given }), update: w('user.update', {}) },
    person: { count: async ({ where }: any) => (where.projectId ? s.inProject : s.elsewhere), updateMany: w('person.updateMany', { count: 1 }), create: w('person.create', {}) },
    project: { count: async () => 0 },
    oAuthCode: { deleteMany: w('oAuthCode.deleteMany', { count: 0 }) },
    mcpToken: { updateMany: w('mcpToken.updateMany', { count: 0 }) },
    invite: { updateMany: async () => ({ count: s.claim }) },
  };
  return { db: { ...tx, $transaction: async (f: any) => f(tx) } };
});
import { acceptInvite, inviteCode, readInviteCode } from '@/lib/invites';
import { deniedAccountChange } from '@/lib/accounts';
import { hashPassword, verifyPassword } from '@/lib/password';
import { safeNext } from '@/lib/safeNext';

const invite = { id: ID, projectId: 'p1', email: 'ana@x.com', position: 'IC' as 'IC' | 'MANAGER' };
beforeEach(() => Object.assign(s, { role: 'IC', email: 'ana@x.com', elsewhere: 0, inProject: 0, claim: 1, given: null, writes: [] }));

describe('código do convite', () => {
  it('ida e volta', () => expect(readInviteCode(inviteCode(ID))).toBe(ID));
  it.each([ID, `${ID}.`, `${ID}.abc`, inviteCode(ID).replace(/^0/, '1'), `${inviteCode(ID)}.x`, '', null, 'x'.repeat(300)])('recusa %s', (c) => expect(readInviteCode(c)).toBeNull());
  it('depende do segredo do servidor', () => {
    const code = inviteCode(ID);
    process.env.SESSION_SECRET = 'b'.repeat(40);
    expect(readInviteCode(code)).toBeNull();
    process.env.SESSION_SECRET = 'a'.repeat(40);
  });
});

describe('aceitar com conta existente', () => {
  it('conta sem projeto recebe o papel do convite', async () => {
    expect(await acceptInvite('u1', { ...invite, position: 'MANAGER' })).toMatchObject({ ok: true });
    expect(s.writes.find(([n]) => n === 'user.update')![1].role).toBe('MANAGER');
  });
  it('conta com projeto só entra com o mesmo papel', async () => {
    s.elsewhere = 1;
    expect(await acceptInvite('u1', invite)).toMatchObject({ ok: true });
    s.role = 'MANAGER'; s.writes = [];
    expect(await acceptInvite('u1', invite)).toMatchObject({ ok: false, status: 409 });
    expect(s.writes).toEqual([]);
  });
  it('recusa outro e-mail, quem já está no projeto e convite já usado', async () => {
    s.email = 'outra@x.com'; expect(await acceptInvite('u1', invite)).toMatchObject({ ok: false, status: 403 });
    s.email = 'ana@x.com'; s.inProject = 1; expect(await acceptInvite('u1', invite)).toMatchObject({ ok: false, status: 409 });
    s.inProject = 0; s.claim = 0; expect(await acceptInvite('u1', invite)).toMatchObject({ ok: false, status: 409 });
    expect(s.writes).toEqual([]);
  });
});

describe('senha criada pela liderança de outro projeto', () => {
  it('só entra com uma senha nova, que passa a ser só da pessoa', async () => {
    s.given = hashPassword('senha-antiga');
    expect(await acceptInvite('u1', invite)).toMatchObject({ ok: false, status: 409 });
    expect(await acceptInvite('u1', invite, 'senha-antiga')).toMatchObject({ ok: false, status: 409 });
    expect(s.writes).toEqual([]);
    expect(await acceptInvite('u1', invite, 'senha-nova-1')).toMatchObject({ ok: true });
    const data = s.writes.find(([n, d]) => n === 'user.update' && d.passwordHash)![1];
    expect(data.passwordProvisional).toBe(false);
    expect(verifyPassword('senha-nova-1', data.passwordHash)).toBe(true);
  });
});

describe('o que o manager muda na conta', () => {
  const own = { email: 'a@x.com', role: 'IC', blockedAt: null, managedLogin: false }, given = { ...own, managedLogin: true };
  it('conta criada no projeto e só dele: tudo', () => expect(deniedAccountChange(given, false, { email: 'b@x.com', password: '12345678', role: 'MANAGER', blocked: true })).toBeNull());
  it.each([{ email: 'b@x.com' }, { password: '12345678' }, { role: 'MANAGER' as const }, { blocked: true }])('conta usada em outro projeto: recusa %o', (p) => expect(deniedAccountChange(given, true, p)).toBeTruthy());
  it('conta criada pela própria pessoa: papel e bloqueio sim, e-mail e senha não', () => {
    expect(deniedAccountChange(own, false, { role: 'MANAGER', blocked: true })).toBeNull();
    expect(deniedAccountChange(own, false, { password: '12345678' })).toBeTruthy();
    expect(deniedAccountChange(own, false, { email: 'b@x.com' })).toBeTruthy();
  });
  it('valores iguais aos atuais não são mudança', () => expect(deniedAccountChange(own, true, { email: 'a@x.com', role: 'IC', blocked: false })).toBeNull());
});

describe('safeNext', () => {
  it.each(['/hub', '/convite/abc.def', '/oauth/authorize?client_id=1&redirect_uri=https%3A%2F%2Fx.com'])('mantém %s', (n) => expect(safeNext(n)).toBe(n));
  it.each(['//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', '/\t\\evil.com', '/.//evil.com', '/a/..//evil.com', 'https://evil.com', 'javascript:alert(1)', '', undefined, ['/a', '/b']])('recusa %j', (n) => expect(safeNext(n)).toBeUndefined());
});
