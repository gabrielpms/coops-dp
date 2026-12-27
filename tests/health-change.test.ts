import { beforeEach, describe, expect, it, vi } from 'vitest';

const s = vi.hoisted(() => ({ people: [] as any[], saved: [] as any[], broken: 0, reads: 0 }));
vi.mock('@/lib/db', () => ({ db: { person: { findMany: vi.fn(async () => { if (++s.reads === s.broken) throw new Error('banco fora'); return s.people; }) } } }));
vi.mock('@/lib/notifications/notify', () => ({ notify: vi.fn(async (build: any) => { s.saved.push(await build()); }) }));
import { watchHealthAccess } from '@/lib/notifications/healthChange';
import { present } from '@/lib/notifications/present';

const owner = { id: 'u-dona', name: 'Dona' };
const lead = (id: string, userId: string | null = `u-${id}`) => ({ leadership: { deletedAt: null, person: { id: `p-${id}`, name: id, userId, deletedAt: null } } });
const person = (id: string, reportsTo: any[] = [], userId = `u-${id}`) => ({ id: `p-${id}`, userId, reportsTo, squads: [], project: { owner } });
const change = async (before: any[], after: any[]) => { s.people = before; const tell = await watchHealthAccess('p1'); s.people = after; await tell(owner); return s.saved.map((n) => [n.userId, n.title]); };
beforeEach(() => { Object.assign(s, { people: [], saved: [], broken: 0, reads: 0 }); });

describe('aviso de quem vê a saúde', () => {
  it('avisa só quem teve mudança', async () => {
    expect(await change([person('Ana'), person('Beto')], [person('Ana', [lead('Bia')]), person('Beto')])).toEqual([['u-Ana', 'Bia']]);
    expect(s.saved[0]).toMatchObject({ type: 'SAUDE', projectId: 'p1', personId: 'p-Ana', groupKey: 'saude:p-Ana' });
  });
  it('liderança sem conta: só a pessoa vê; trocar uma sem conta por outra não muda nada', async () => {
    expect(await change([person('Ana')], [person('Ana', [lead('Bia', null)])])).toEqual([['u-Ana', null]]);
    s.saved = [];
    expect(await change([person('Ana', [lead('Bia', null)])], [person('Ana', [lead('Caio', null)])])).toEqual([]);
  });
  it('mudar só o nome da liderança não avisa', async () => {
    expect(await change([person('Ana', [lead('Bia')])], [person('Ana', [{ leadership: { ...lead('Bia').leadership, person: { ...lead('Bia').leadership.person, name: 'Beatriz' } } }])])).toEqual([]);
  });
  it('quem entrou na mesma ação e quem saiu não recebem', async () => {
    expect(await change([person('Ana')], [person('Beto', [lead('Bia')])])).toEqual([]);
  });
  it.each([1, 2])('se a leitura %i falhar, a ação segue sem aviso', async (n) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    s.broken = n;
    expect(await change([person('Ana')], [person('Ana', [lead('Bia')])])).toEqual([]);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
  it('a carta diz quem vê agora, mesmo juntando mudanças', () => {
    const card = { type: 'SAUDE', projectId: 'p1', actorName: 'Dona', personId: 'pe1', targetId: null, meta: {} };
    for (const count of [1, 3]) expect(present({ ...card, title: 'Bia', count })).toEqual({ title: 'Agora Bia vê as suas respostas de saúde', detail: 'Inclui as que você já deu. Mudança feita por Dona.', href: '/p/p1/pessoas/pe1/saude' });
    expect(present({ ...card, title: null, count: 1 })).toMatchObject({ title: 'Agora só você vê as suas respostas de saúde', detail: 'Mudança feita por Dona.' });
  });
});
