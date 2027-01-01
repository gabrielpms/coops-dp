import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';

const L1 = '11111111-1111-4111-8111-111111111111', L2 = '22222222-2222-4222-8222-222222222222';
const s = vi.hoisted(() => ({
  denied: null as any, me: { id: 'gestor', name: 'Ana Gestora' },
  person: null as any, position: null as any, level: null as any, onLock: null as null | (() => void),
  order: [] as string[], updates: [] as any[], rows: [] as any[], lookups: [] as any[],
  db: {} as any,
}));
vi.mock('@/lib/db', () => ({ db: s.db }));
vi.mock('@/lib/team', () => ({ requireManagerOfProject: vi.fn(async () => s.denied ?? { user: s.me, project: { id: 'p1', name: 'Nimbo' } }) }));

import { PUT } from '@/app/api/projects/[id]/people/[personId]/position/route';
import { present } from '@/lib/notifications/present';
import { personPosition, type PositionView } from '@/lib/positions';
import { loadPersonPosition, loadPositionOptions, loadPositions } from '@/lib/positionData';
import { eraseAccount } from '@/lib/privacy/erase';
import type { MyData } from '@/lib/privacy/export';
import { toHtml } from '@/lib/privacy/exportHtml';

const level = (id: string, over = {}) => ({ id, name: `Nível ${id}`, responsibilities: '', ...over });
const ladder: PositionView = { id: 'pos', name: 'Product Designer', responsibilities: 'Desenha.', levels: [level('a', { people: 3 }), level('b'), level('c')], people: 5 };

describe('posição da pessoa · regras', () => {
  it('traz o nível atual, o próximo e todos os níveis na ordem da escada', () => {
    expect(personPosition(ladder, 'a')).toEqual({ id: 'pos', name: 'Product Designer', responsibilities: 'Desenha.', level: level('a'), next: level('b'), levels: [level('a'), level('b'), level('c')], step: 1, total: 3 });
    expect(personPosition({ ...ladder, levels: [level('b'), level('a'), level('c')] }, 'a')).toMatchObject({ next: { id: 'c' }, levels: [{ id: 'b' }, { id: 'a' }, { id: 'c' }], step: 2 });
  });
  it('no nível mais alto, e em posição de um nível só, não há próximo', () => {
    expect(personPosition(ladder, 'c')).toMatchObject({ level: { id: 'c' }, next: null, step: 3, total: 3 });
    expect(personPosition({ ...ladder, levels: [level('a')] }, 'a')).toMatchObject({ next: null, step: 1, total: 1 });
  });
  it('sem nível, ou com nível de outra posição, fica a posição com a escada dela', () => {
    for (const id of [null, 'z']) expect(personPosition(ladder, id)).toMatchObject({ name: 'Product Designer', level: null, next: null, levels: [level('a'), level('b'), level('c')], step: 0, total: 3 });
  });
  it('sem posição, nada; e quantas pessoas há em cada nível nunca sai', () => {
    expect(personPosition(null, null)).toBeNull();
    expect(JSON.stringify(personPosition(ladder, 'a'))).not.toContain('people');
  });
});

describe('posição da pessoa · leitura', () => {
  it('a Administração conta só pessoas ativas, por posição e por nível', async () => {
    const findMany = vi.fn(async () => [{ id: 'pos', name: 'PD', responsibilities: '', _count: { people: 2 }, levels: [{ ...level('a'), _count: { people: 1 } }] }]);
    s.db.jobPosition = { findMany };
    expect(await loadPositions('p1')).toEqual([{ id: 'pos', name: 'PD', responsibilities: '', people: 2, levels: [{ ...level('a'), people: 1 }] }]);
    const q = (findMany.mock.calls as any)[0][0], active = { select: { people: { where: { deletedAt: null } } } };
    expect(q).toMatchObject({ where: { projectId: 'p1' }, orderBy: { createdAt: 'asc' }, select: { _count: active, levels: { orderBy: { order: 'asc' }, select: { _count: active } } } });
  });
  it('o perfil recebe as posições do projeto sem pedir a contagem', async () => {
    const findMany = vi.fn(async () => []);
    s.db.jobPosition = { findMany };
    await loadPositionOptions('p1');
    const q = (findMany.mock.calls as any)[0][0];
    expect(q).toMatchObject({ where: { projectId: 'p1' }, orderBy: { createdAt: 'asc' }, select: { name: true, levels: { orderBy: { order: 'asc' }, select: { name: true } } } });
    expect(JSON.stringify(q)).not.toMatch(/_count|people/);
  });
  it('a do perfil sai pronta; pessoa que não existe dá null', async () => {
    s.db.person = { findUnique: vi.fn(async () => ({ levelId: 'b', position: ladder })) };
    expect(await loadPersonPosition('pe1')).toMatchObject({ level: { id: 'b' }, next: { id: 'c' }, levels: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
    s.db.person.findUnique = vi.fn(async () => null);
    expect(await loadPersonPosition('x')).toBeNull();
  });
});

describe('posição da pessoa · rota', () => {
  const put = (body: unknown, personId = 'pe1') => PUT(new Request('http://x', { method: 'PUT', body: JSON.stringify(body) }), { params: Promise.resolve({ id: 'p1', personId }) });
  const answer = async (r: Response) => [r.status, (await r.json()).error];
  const GONE = 'Esse nível não existe mais. Recarregue a página e tente de novo.';
  beforeEach(() => {
    Object.assign(s, { denied: null, person: { id: 'pe1', projectId: 'p1', userId: 'designer', levelId: null }, position: { id: 'pos' }, level: { id: L1 }, onLock: null, order: [], updates: [], rows: [], lookups: [] });
    Object.assign(s.db, {
      $transaction: vi.fn(async (f: any) => f(s.db)),
      $executeRaw: vi.fn(async () => 1),
      $queryRaw: vi.fn(async (q: string[], ...v: any[]) => {
        const table = /FROM "(\w+)"/.exec(q[0])![1];
        s.order.push(table); s.lookups.push(v);
        if (table === 'JobPosition') { const r = s.position; s.onLock?.(); return r ? [r] : []; }
        const r = table === 'JobLevel' ? s.level : s.person;
        return r ? [{ ...r }] : [];
      }),
      person: {
        findFirst: vi.fn(async ({ where }: any) => (s.person && where.id === s.person.id && where.projectId === 'p1' && where.deletedAt === null ? s.person : null)),
        update: vi.fn(async ({ data }: any) => { s.updates.push(data); Object.assign(s.person, data); }),
      },
      notification: { findFirst: vi.fn(async () => null), create: vi.fn(async ({ data }: any) => { s.rows.push(data); }) },
    });
  });

  it('sem sessão, IC ou de fora do projeto: nada é gravado', async () => {
    for (const status of [401, 403, 404]) { s.denied = NextResponse.json({ error: 'x' }, { status }); expect((await put({ levelId: L1 })).status).toBe(status); }
    expect(s.db.$transaction).not.toHaveBeenCalled();
  });
  it('a posição vem do nível, procurado só neste projeto', async () => {
    const r = await put({ levelId: L1 });
    expect([r.status, await r.json()]).toEqual([200, { ok: true }]);
    expect(s.updates).toEqual([{ positionId: 'pos', levelId: L1 }]);
    expect(s.lookups[0]).toEqual(['p1', L1]);
  });
  it('trava na ordem de quem remove: posição, nível, pessoa', async () => {
    await put({ levelId: L1 });
    expect(s.order).toEqual(['JobPosition', 'JobLevel', 'Person']);
  });
  it('ninguém define a própria posição, nem para tirar', async () => {
    s.person.userId = 'gestor';
    for (const levelId of [L1, null]) expect(await answer(await put({ levelId }))).toEqual([403, 'Outro manager define a sua posição e o seu nível.']);
    expect(s.updates).toEqual([]);
  });
  it('pessoa de outro projeto ou removida, inclusive no meio do caminho: 404', async () => {
    expect(await answer(await put({ levelId: L1 }, 'outra'))).toEqual([404, 'Pessoa não encontrada neste projeto.']);
    s.onLock = () => { s.person = null; };
    expect((await put({ levelId: L1 })).status).toBe(404);
    expect(s.updates).toEqual([]);
  });
  it('nível de outro projeto, ou removido enquanto salva: 400, sem gravar nem avisar', async () => {
    s.position = null;
    expect(await answer(await put({ levelId: L1 }))).toEqual([400, GONE]);
    s.position = { id: 'pos' }; s.onLock = () => { s.level = null; };
    expect(await answer(await put({ levelId: L1 }))).toEqual([400, GONE]);
    expect([s.updates, s.rows]).toEqual([[], []]);
  });
  it.each([{}, { levelId: '' }, { levelId: 'x' }, { levelId: 1 }, null])('corpo inválido, 400 em português: %j', async (b) => {
    const [status, error] = await answer(await put(b));
    expect(status).toBe(400);
    expect(error).not.toMatch(/invalid/i);
    expect(s.db.$transaction).not.toHaveBeenCalled();
  });
  it('avisa quando o nível muda de fato, sem dizer qual é', async () => {
    await put({ levelId: L1 });
    await put({ levelId: L1 }); // o mesmo
    await put({ levelId: null }); // tirou
    expect(s.updates.at(-1)).toEqual({ positionId: null, levelId: null });
    expect(s.rows).toHaveLength(1);
    s.level = { id: L2 };
    await put({ levelId: L2 });
    expect(s.rows).toHaveLength(2);
    expect(s.rows[0]).toMatchObject({ type: 'POSICAO', userId: 'designer', personId: 'pe1', groupKey: 'posicao:pe1', title: null, targetId: null, meta: {} });
  });
  it('pessoa sem conta não recebe, e a posição fica salva', async () => {
    s.person.userId = null;
    expect((await put({ levelId: L1 })).status).toBe(200);
    expect([s.updates.length, s.rows.length]).toEqual([1, 0]);
  });
  it('se a novidade falhar, a posição continua salva', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    s.db.$executeRaw = vi.fn(async () => { throw new Error('banco fora'); });
    expect((await put({ levelId: L1 })).status).toBe(200);
    expect(s.updates).toHaveLength(1);
    log.mockRestore();
  });
});

describe('posição da pessoa · novidade e dados pessoais', () => {
  const n = { type: 'POSICAO', projectId: 'p1', actorName: 'Ana', personId: 'pe1', targetId: null, title: null, meta: {}, count: 1 };
  it.each([1, 3])('a carta leva ao perfil (%i)', (count) => {
    expect(present({ ...n, count })).toEqual({ title: 'Ana atualizou a sua posição e o seu nível', detail: 'Abra o seu perfil para ver.', href: '/p/p1/pessoas/pe1' });
  });
  it('sem a pessoa, a carta abre o time', () => { expect(present({ ...n, personId: null }).href).toBe('/p/p1/time'); });
  it('"Baixar meus dados" mostra os dois com rótulo', () => {
    const html = toHtml({ geradoEm: new Date(), conta: {}, projetos: [{ nome: 'P', cartas: [{ posicao: 'Product Designer', nivel: 'Pleno' }] }] } as unknown as MyData);
    expect(html).toContain('<dt>Posição</dt><dd>Product Designer</dd><dt>Nível</dt><dd>Pleno</dd>');
  });
  it('a exclusão que guarda registros limpa os dois', async () => {
    const calls: any[] = [];
    const model = (name: string) => new Proxy({}, { get: (_, op: string) => async (arg: any) => {
      calls.push([name, op, arg]);
      if (name === 'user' && op === 'findUniqueOrThrow') return { name: 'Bia', email: 'b@x.com', deletion: null };
      if (name === 'person' && op === 'findMany') return [{ id: 'pe1', projectId: 'p1', name: 'Bia', email: null, deletedAt: null }];
      return op === 'findMany' ? [] : { count: 0 };
    } });
    await eraseAccount(new Proxy({}, { get: (_, name: string) => model(name) }) as any, 'designer', new Set(['p1']));
    expect(calls.find(([m, op]) => m === 'person' && op === 'updateMany')[2]).toMatchObject({ where: { id: { in: ['pe1'] } }, data: { positionId: null, levelId: null } });
  });
});
