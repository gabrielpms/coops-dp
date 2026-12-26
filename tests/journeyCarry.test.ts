import { beforeEach, describe, expect, it, vi } from 'vitest';
import { carryTitle, pendingCarry, type CarryGoal } from '@/lib/journeyCarry';
import { journeyCarrySchema } from '@/lib/validation';
import { currentCycleFor } from '@/lib/cycles';

const goal = (id: string, over: Partial<CarryGoal> = {}): CarryGoal => ({ id, kind: 'OBJETIVO', cycle: '2026-Q4', progress: 2, activities: [], outcome: null, continuedFromId: null, ...over });
const ids = (goals: CarryGoal[], current = '2027-Q1') => pendingCarry(goals, current).goals.map((g) => g.id);

describe('pendingCarry', () => {
  it('traz objetivos em aberto e focos do ciclo anterior, na ordem recebida', () => {
    expect(pendingCarry([goal('a'), goal('f', { kind: 'FOCO', progress: 5 }), goal('n', { cycle: '2027-Q1' })], '2027-Q1')).toMatchObject({ cycle: '2026-Q4', goals: [{ id: 'a' }, { id: 'f' }] });
  });
  it('sem cartas, ou só com cartas do ciclo atual, não há pendências', () => {
    expect(pendingCarry([], '2027-Q1')).toEqual({ cycle: null, goals: [] });
    expect(pendingCarry([goal('a', { cycle: '2027-Q1' })], '2027-Q1')).toEqual({ cycle: null, goals: [] });
  });
  it('objetivo atingido fica de fora, pelas atividades ou pela nota manual', () => {
    const act = (status: 'PARCIAL' | 'ATINGIDA') => ({ title: 't', signal: 's', status });
    expect(ids([goal('manual', { progress: 5 }), goal('atingido', { activities: [act('ATINGIDA')] }), goal('aberto', { activities: [act('ATINGIDA'), act('PARCIAL')] })])).toEqual(['aberto']);
  });
  it('carta decidida sai, e os ciclos mais antigos não voltam nem depois de tudo decidido', () => {
    expect(ids([goal('velha', { cycle: '2026-Q3' }), goal('a', { outcome: 'ENCERRADA' }), goal('b')])).toEqual(['b']);
    expect(ids([goal('velha', { cycle: '2026-Q3' }), goal('a', { outcome: 'ENCERRADA' }), goal('b', { outcome: 'CONTINUADA' })])).toEqual([]);
  });
  it('a origem é o ciclo que termina por último, mesmo com durações diferentes', () => {
    const goals = [goal('q', { cycle: '2026-Q1' }), goal('s', { cycle: '2026-S1' }), goal('c', { cycle: '2026-C1' })];
    expect(pendingCarry(goals, '2026-Q3')).toMatchObject({ cycle: '2026-S1', goals: [{ id: 's' }] });
  });
  it('de 3 para 6 meses: na virada para o S1, a cópia e a carta nova do S2 são pendentes, com o nome S2', () => {
    const goals = [goal('velha', { cycle: '2026-Q3' }), goal('orig', { outcome: 'CONTINUADA' }), goal('fim', { outcome: 'ENCERRADA' }), goal('copia', { cycle: '2026-S2', continuedFromId: 'orig' }), goal('nova', { cycle: '2026-S2' })];
    const r = pendingCarry(goals, '2027-S1');
    expect(r.cycle).toBe('2026-S2');
    expect(r.goals.map((g) => g.id)).toEqual(['copia', 'nova']);
  });
  it('pendências do Q4 e do S2 vêm juntas, com o nome do que começou por último, em qualquer ordem', () => {
    const goals = [goal('s', { cycle: '2026-S2' }), goal('q'), goal('velha', { cycle: '2026-Q3' })];
    for (const list of [goals, [...goals].reverse()]) {
      expect(pendingCarry(list, '2027-S1').cycle).toBe('2026-Q4');
      expect(ids(list, '2027-S1').sort()).toEqual(['q', 's']);
    }
    expect(pendingCarry([goal('s', { cycle: '2026-S2' }), goal('q', { progress: 5 })], '2027-S1')).toMatchObject({ cycle: '2026-S2', goals: [{ id: 's' }] });
  });
  it('de 3 para 6 e de volta para 3 meses: na virada para o Q1, oferece a cópia do semestre e não a encerrada', () => {
    const goals = [goal('orig', { outcome: 'CONTINUADA' }), goal('fim', { outcome: 'ENCERRADA' }), goal('copia', { cycle: '2026-S2', continuedFromId: 'orig' })];
    expect(ids(goals, '2026-Q4')).toEqual([]);
    expect(pendingCarry(goals, '2027-Q1')).toMatchObject({ cycle: '2026-S2', goals: [{ id: 'copia' }] });
    expect(ids([...goals, goal('nova')], '2027-Q1')).toEqual(['copia', 'nova']);
  });
  it('decididas todas as cartas do Q4 e do S2, os ciclos mais antigos não voltam', () => {
    const goals = [goal('q3', { cycle: '2026-Q3' }), goal('s1', { cycle: '2026-S1' }), goal('q', { outcome: 'ENCERRADA' }), goal('s', { cycle: '2026-S2', outcome: 'CONTINUADA' })];
    for (const current of ['2027-S1', '2027-Q1']) expect(ids(goals, current)).toEqual([]);
  });
  it('de 6 para 3 meses em agosto: na virada para o Q4, as cartas em aberto do Q3 aparecem, mesmo com o S2 terminando depois', () => {
    const goals = [goal('velha', { cycle: '2026-S1' }), goal('orig', { cycle: '2026-S2', outcome: 'CONTINUADA' }), goal('copia', { cycle: '2026-Q3', continuedFromId: 'orig' }), goal('nova', { cycle: '2026-Q3' })];
    // ainda em agosto, a do S1 segue pendente como já era no S2 (os dois ciclos começam em julho); na virada, sai
    expect(ids(goals.slice(0, 2), '2026-S2')).toEqual(['velha']);
    expect(ids(goals, '2026-Q3')).toEqual(['velha']);
    expect(pendingCarry(goals, '2026-Q4')).toMatchObject({ cycle: '2026-Q3', goals: [{ id: 'copia' }, { id: 'nova' }] });
    const open = [goal('s', { cycle: '2026-S2' }), ...goals];
    for (const list of [open, [...open].reverse()]) {
      expect(pendingCarry(list, '2026-Q4').cycle).toBe('2026-Q3');
      expect(ids(list, '2026-Q4').sort()).toEqual(['copia', 'nova', 's']);
    }
  });
  it('de 3 para 4 meses em agosto: na virada para o C3, as cartas em aberto do C2 aparecem, mesmo com o Q3 terminando depois', () => {
    const goals = [goal('velha', { cycle: '2026-Q2' }), goal('orig', { cycle: '2026-Q3', outcome: 'CONTINUADA' }), goal('copia', { cycle: '2026-C2', continuedFromId: 'orig' }), goal('nova', { cycle: '2026-C2' })];
    expect(pendingCarry(goals, '2026-C3')).toMatchObject({ cycle: '2026-C2', goals: [{ id: 'copia' }, { id: 'nova' }] });
    expect(pendingCarry([...goals, goal('q', { cycle: '2026-Q3' })], '2026-C3')).toMatchObject({ cycle: '2026-Q3', goals: [{ id: 'copia' }, { id: 'nova' }, { id: 'q' }] });
  });
  it('ciclo atual com id inválido não limita o fim dos outros', () => {
    expect(pendingCarry([goal('q', { cycle: '2026-Q3' }), goal('s', { cycle: '2026-S2' })], 'zzz')).toMatchObject({ cycle: '2026-S2', goals: [{ id: 's' }] });
  });
  it('ciclo com id inválido é ignorado', () => expect(pendingCarry([goal('x', { cycle: 'zzz' })], '2027-Q1')).toEqual({ cycle: null, goals: [] }));
  it('cópia de uma carta do ciclo atual não é pendente (a duração mudou e voltou)', () => {
    const goals = [goal('orig', { outcome: 'CONTINUADA' }), goal('copia', { cycle: '2026-S2', continuedFromId: 'orig' }), goal('nova', { cycle: '2026-S2' })];
    expect(ids(goals, '2026-Q4')).toEqual(['nova']);
  });
  it('cópia de um ciclo que já passou volta a ser pendente na virada seguinte', () => {
    expect(ids([goal('orig', { outcome: 'CONTINUADA' }), goal('copia', { cycle: '2027-Q1', continuedFromId: 'orig' })], '2027-Q2')).toEqual(['copia']);
  });
});

it('carryTitle no singular e no plural', () => {
  expect(carryTitle(1, '2026-Q4')).toBe('1 carta ficou do Q4 2026');
  expect(carryTitle(2, '2026-Q4')).toBe('2 cartas ficaram do Q4 2026');
});

describe('journeyCarrySchema', () => {
  it('distingue prazo ausente de prazo vazio', () => {
    expect(journeyCarrySchema.parse({ action: 'CONTINUAR' })).toEqual({ action: 'CONTINUAR' });
    expect(journeyCarrySchema.parse({ action: 'CONTINUAR', measure: '  ' })).toEqual({ action: 'CONTINUAR', measure: '' });
  });
  it('recusa ação desconhecida, corpo vazio e prazo longo demais', () => {
    for (const b of [{}, { action: 'APAGAR' }, { action: 'CONTINUAR', measure: 'x'.repeat(2001) }]) expect(journeyCarrySchema.safeParse(b).success).toBe(false);
    expect(journeyCarrySchema.safeParse({}).error?.issues[0].message).toBe('Escolha se a carta continua ou se encerra.');
  });
});

// ---------- rota ----------
type Row = Record<string, any>;
const s = vi.hoisted(() => ({ rows: [] as Row[], user: null as any, person: null as any }));
vi.mock('@/lib/session', () => ({ currentUser: vi.fn(async () => s.user) }));
vi.mock('@/lib/db', () => {
  const match = (r: Row, where: Row) => Object.entries(where).every(([k, v]) => (r[k] ?? null) === v);
  const journeyGoal = {
    findMany: vi.fn(async ({ where }: Row) => s.rows.filter((r) => match(r, where)).map((r) => ({ ...r }))),
    updateMany: vi.fn(async ({ where, data }: Row) => { const hit = s.rows.filter((r) => match(r, where)); hit.forEach((r) => Object.assign(r, data)); return { count: hit.length }; }),
    findUniqueOrThrow: vi.fn(async ({ where }: Row) => s.rows.find((r) => r.id === where.id)),
    create: vi.fn(async ({ data }: Row) => { const r = { id: `copia${s.rows.length}`, deletedAt: null, outcome: null, ...data }; s.rows.push(r); return { id: r.id }; }),
  };
  const db = { journeyGoal, person: { findFirst: vi.fn(async () => s.person) }, project: { findUnique: vi.fn(async () => ({ cycleMonths: 3 })) } };
  return { db: { ...db, $transaction: (fn: (tx: unknown) => unknown) => fn(db) } };
});
import { POST } from '@/app/api/people/[personId]/journey/[id]/carry/route';

const now = currentCycleFor(3);
const row = (id: string, over: Row = {}): Row => ({ id, personId: 'p1', deletedAt: null, cycle: '2020-Q4', kind: 'OBJETIVO', title: 'Pesquisa', why: 'Porque sim', signal: null, activities: [{ title: 'A', signal: 'B', status: 'PARCIAL' }], measure: 'até dezembro', levelFrom: null, levelTo: null, practice: null, progress: 2, outcome: null, continuedFromId: null, ...over });
const call = async (id: string, body: unknown) => { const r = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), { params: Promise.resolve({ personId: 'p1', id }) }); return { status: r.status, data: await r.json() }; };
const find = (id: string) => s.rows.find((r) => r.id === id)!;

describe('POST /api/people/[personId]/journey/[id]/carry', () => {
  beforeEach(() => { s.user = { id: 'u1', role: 'IC' }; s.person = { id: 'p1', projectId: 'pr', userId: 'u1', name: 'Joana' }; s.rows = [row('a')]; });

  it('continuar copia a carta para o ciclo atual e deixa a original como estava', async () => {
    const before = { ...find('a') };
    const r = await call('a', { action: 'CONTINUAR' });
    expect(r.status).toBe(201);
    const { id, outcome, continuedFromId, cycle, createdById, ...copied } = find(r.data.goal.id);
    expect({ outcome, continuedFromId, cycle, createdById }).toEqual({ outcome: null, continuedFromId: 'a', cycle: now, createdById: 'u1' });
    expect(before).toMatchObject(copied);
    expect(find('a')).toEqual({ ...before, outcome: 'CONTINUADA' });
  });
  it('o prazo digitado vai só para a cópia; vazio limpa; em foco é ignorado', async () => {
    s.rows = [row('a'), row('b'), row('f', { kind: 'FOCO', activities: [], measure: null, levelFrom: 2, levelTo: 4 })];
    expect(find((await call('a', { action: 'CONTINUAR', measure: 'até março' })).data.goal.id).measure).toBe('até março');
    expect(find('a').measure).toBe('até dezembro');
    expect(find((await call('b', { action: 'CONTINUAR', measure: '' })).data.goal.id).measure).toBeNull();
    expect(find((await call('f', { action: 'CONTINUAR', measure: 'x' })).data.goal.id)).toMatchObject({ measure: null, levelFrom: 2, levelTo: 4 });
  });
  it('encerrar, desfazer e decidir de novo; decisão repetida dá 409', async () => {
    expect((await call('a', { action: 'ENCERRAR' })).status).toBe(200);
    expect(await call('a', { action: 'CONTINUAR' })).toMatchObject({ status: 409, data: { error: 'Essa carta já foi decidida.' } });
    expect((await call('a', { action: 'DESFAZER' })).status).toBe(200);
    expect((await call('a', { action: 'DESFAZER' })).status).toBe(400);
    expect((await call('a', { action: 'CONTINUAR' })).status).toBe(201);
    expect((await call('a', { action: 'DESFAZER' })).status).toBe(409);
    expect(s.rows).toHaveLength(2);
  });
  it('clique duplo gera uma cópia só', async () => {
    const r = await Promise.all([call('a', { action: 'CONTINUAR' }), call('a', { action: 'CONTINUAR' })]);
    expect(r.map((x) => x.status).sort()).toEqual([201, 409]);
    expect(s.rows).toHaveLength(2);
  });
  it('recusa carta do ciclo atual, objetivo atingido, ciclo antigo, carta removida e corpo inválido', async () => {
    s.rows = [row('a'), row('atual', { cycle: now }), row('ok', { activities: [], progress: 5 }), row('velha', { cycle: '2020-Q3' }), row('fora', { deletedAt: new Date() })];
    expect(await call('atual', { action: 'CONTINUAR' })).toMatchObject({ status: 400, data: { error: 'Essa carta já é do ciclo atual.' } });
    expect(await call('ok', { action: 'ENCERRAR' })).toMatchObject({ status: 400, data: { error: 'Esse objetivo já foi atingido.' } });
    expect((await call('velha', { action: 'CONTINUAR' })).status).toBe(400);
    expect(await call('fora', { action: 'CONTINUAR' })).toMatchObject({ status: 404, data: { error: 'Carta não encontrada' } });
    expect((await call('a', { action: 'TALVEZ' })).status).toBe(400);
    expect(s.rows).toHaveLength(5);
  });
  it('sem sessão 401, outro IC 403, outro projeto 404, e o manager decide pela pessoa', async () => {
    s.user = null; expect((await call('a', { action: 'ENCERRAR' })).status).toBe(401);
    s.user = { id: 'u2', role: 'IC' }; expect((await call('a', { action: 'ENCERRAR' })).status).toBe(403);
    expect(find('a').outcome).toBeNull();
    s.user = { id: 'u3', role: 'MANAGER' }; expect((await call('a', { action: 'ENCERRAR' })).status).toBe(200);
    s.person = null; expect((await call('a', { action: 'DESFAZER' })).status).toBe(404);
  });
});
