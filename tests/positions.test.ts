import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';
import sugestoes from '../docs/iniciativas/posicoes-e-niveis/sugestoes.json';

const m = vi.hoisted(() => ({
  guard: vi.fn(),
  db: {
    jobPosition: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
    jobLevel: { deleteMany: vi.fn(), update: vi.fn(), create: vi.fn() },
    draft: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock('@/lib/db', () => ({ db: m.db }));
vi.mock('@/lib/team', () => ({ requireManagerOfProject: m.guard }));

import { DEFAULT_LEVELS, insertIndex, LEVEL_SUGGESTIONS, levelSuggestion, matchLevelIds, POSITION_SUGGESTIONS, SUGGESTED_LEVELS } from '@/lib/positions';
import { positionSchema } from '@/lib/validation';
import { POST } from '@/app/api/projects/[id]/positions/route';
import { DELETE, PATCH } from '@/app/api/projects/[id]/positions/[pid]/route';

const names = (...n: string[]) => n.map((name) => ({ name }));
const body = (over: object = {}) => ({ name: 'Product Designer', responsibilities: '', levels: names('Júnior', 'Pleno'), ...over });
const messageOf = (v: unknown) => { const r = positionSchema.safeParse(v); return r.success ? null : r.error.issues[0].message; };

describe('posições · regras', () => {
  it('usa os textos de sugestoes.json', () => {
    const { _outro, ...niveis } = sugestoes.sugestoesNivel;
    expect(POSITION_SUGGESTIONS).toEqual(sugestoes.sugestoesPosicao);
    expect(LEVEL_SUGGESTIONS).toEqual(niveis);
    expect(Object.keys(LEVEL_SUGGESTIONS)).toEqual([...SUGGESTED_LEVELS]);
    expect(levelSuggestion('pleno')).toBe(niveis.Pleno);
    expect(levelSuggestion(' Staff ')).toBe(_outro.replace('{nivel}', 'Staff'));
  });
  it('põe o nível sugerido na ordem canônica e o personalizado no fim', () => {
    const base = names(...DEFAULT_LEVELS);
    expect(insertIndex(base, 'Estágio')).toBe(0);
    expect(insertIndex(names('Júnior', 'Sênior'), 'pleno')).toBe(1);
    expect(insertIndex(base, 'Principal')).toBe(3);
    expect(insertIndex(base, 'Staff')).toBe(3);
    expect(insertIndex([], 'Pleno')).toBe(0);
  });
  it('casa níveis por id e, sem id, por nome; recusa id de fora ou repetido', () => {
    const has = [{ id: 'a', name: 'Júnior' }, { id: 'b', name: 'Pleno' }];
    expect(matchLevelIds(has, [{ name: 'PLENO' }, { id: 'a', name: 'Júnior' }, { name: 'Staff' }])).toEqual(['b', 'a', null]);
    expect(matchLevelIds(has, [{ id: 'a', name: 'Trainee' }, { name: 'Júnior' }])).toEqual(['a', null]);
    expect(matchLevelIds(has, [{ id: 'z', name: 'Júnior' }])).toBeNull();
    expect(matchLevelIds(has, [{ id: 'a', name: 'Júnior' }, { id: 'a', name: 'Pleno' }])).toBeNull();
  });
});

describe('posições · validação', () => {
  it('aceita descrições vazias e apara os espaços', () => {
    expect(positionSchema.parse({ name: ' UX Writer ', levels: names(' Pleno ') })).toEqual({ name: 'UX Writer', responsibilities: '', levels: [{ name: 'Pleno', responsibilities: '' }] });
  });
  it('recusa com mensagem em português', () => {
    expect(messageOf(body({ name: '  ' }))).toBe('Escreva o nome da posição para seguir.');
    expect(messageOf(body({ name: undefined }))).toBe('Escreva o nome da posição para seguir.');
    expect(messageOf(body({ levels: [] }))).toBe('Escolha pelo menos um nível para seguir.');
    expect(messageOf(body({ levels: undefined }))).toBe('Escolha pelo menos um nível para seguir.');
    expect(messageOf(body({ levels: names('Pleno', ' PLENO') }))).toBe('Já existe um nível com esse nome.');
  });
  it('respeita os limites', () => {
    const levels = (n: number) => names(...Array.from({ length: n }, (_, i) => `N${i}`));
    expect(messageOf(body({ name: 'x'.repeat(80), responsibilities: 'x'.repeat(2000), levels: levels(12) }))).toBeNull();
    expect(messageOf(body({ name: 'x'.repeat(81) }))).toMatch(/máximo 80/);
    expect(messageOf(body({ responsibilities: 'x'.repeat(2001) }))).toMatch(/máximo 2000/);
    expect(messageOf(body({ levels: names('x'.repeat(41)) }))).toMatch(/máximo 40/);
    expect(messageOf(body({ levels: levels(13) }))).toMatch(/máximo 12/);
  });
});

describe('posições · rotas', () => {
  const req = (b: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(b) });
  const post = (b: unknown) => POST(req(b), { params: Promise.resolve({ id: 'p1' }) });
  const ctx = { params: Promise.resolve({ id: 'p1', pid: 'pos1' }) };
  beforeEach(() => {
    vi.resetAllMocks();
    m.guard.mockResolvedValue({ user: { id: 'u1' }, project: { id: 'p1', name: 'Nimbo' } });
    m.db.jobPosition.findMany.mockResolvedValue([]);
    m.db.jobPosition.create.mockResolvedValue({ id: 'nova' });
    m.db.jobPosition.findFirst.mockResolvedValue({ id: 'pos1', levels: [{ id: 'a', name: 'Júnior' }, { id: 'b', name: 'Pleno' }] });
    m.db.$transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(m.db));
  });

  it('quem não é manager do projeto não cria, edita nem remove', async () => {
    m.guard.mockImplementation(async () => NextResponse.json({ error: 'x' }, { status: 403 }));
    for (const r of [await post(body()), await PATCH(req(body()), ctx), await DELETE(req({}), ctx)]) expect(r.status).toBe(403);
    expect(m.db.jobPosition.create).not.toHaveBeenCalled();
    expect(m.db.$transaction).not.toHaveBeenCalled();
    expect(m.db.jobPosition.deleteMany).not.toHaveBeenCalled();
  });
  it('cria com os níveis na ordem e apaga o rascunho', async () => {
    const r = await post(body());
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ position: { id: 'nova' } });
    expect(m.db.jobPosition.create.mock.calls[0][0].data.levels.create.map((l: { name: string; order: number }) => [l.name, l.order])).toEqual([['Júnior', 0], ['Pleno', 1]]);
    expect(m.db.draft.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', scope: 'position', entityId: 'p1' } });
  });
  it('recusa nome repetido sem diferenciar maiúsculas', async () => {
    m.db.jobPosition.findMany.mockResolvedValue([{ name: 'product designer' }]);
    for (const r of [await post(body()), await PATCH(req(body()), ctx)]) {
      expect(r.status).toBe(409);
      expect((await r.json()).error).toBe('Já existe uma posição com esse nome.');
    }
  });
  it('ao editar, mantém os ids mesmo reordenando e só cria o que é novo', async () => {
    const r = await PATCH(req(body({ levels: [{ id: 'b', name: 'Pleno' }, { name: 'Staff' }, { name: 'júnior' }] })), ctx);
    expect(r.status).toBe(200);
    expect(m.db.jobLevel.update.mock.calls.map(([c]) => [c.where.id, c.data.order])).toEqual([['b', 0], ['a', 2]]);
    expect(m.db.jobLevel.create).toHaveBeenCalledTimes(1);
    expect(m.db.jobLevel.deleteMany).toHaveBeenCalledWith({ where: { positionId: 'pos1', id: { notIn: ['b', 'a'] } } });
  });
  it('recusa nível de outra posição e posição de outro projeto', async () => {
    expect((await PATCH(req(body({ levels: [{ id: 'z', name: 'Pleno' }] })), ctx)).status).toBe(400);
    m.db.jobPosition.findFirst.mockResolvedValue(null);
    m.db.jobPosition.deleteMany.mockResolvedValue({ count: 0 });
    expect((await PATCH(req(body()), ctx)).status).toBe(404);
    expect((await DELETE(req({}), ctx)).status).toBe(404);
    expect(m.db.jobPosition.deleteMany).toHaveBeenCalledWith({ where: { id: 'pos1', projectId: 'p1' } });
    expect(m.db.$transaction).not.toHaveBeenCalled();
  });
});
