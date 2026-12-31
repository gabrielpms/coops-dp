import { beforeEach, describe, expect, it, vi } from 'vitest';

const s = vi.hoisted(() => ({ people: [] as any[], checkins: [] as any[], answers: [] as any[], months: 3, health: [] as any[] }));
vi.mock('@/lib/db', () => ({ db: {
  person: { findMany: async ({ where }: any) => (where.userId ? s.people.filter((p) => p.userId) : s.people) },
  personEvent: { groupBy: async () => s.checkins },
  project: { findUnique: async () => ({ cycleMonths: s.months }) },
  // como o banco: aplica o filtro de pessoa e de acordo e devolve a resposta mais recente de cada uma
  healthCheckin: { findMany: async (q: any) => {
    s.health.push(q);
    const agreed = (id: string) => q.where.person?.healthConsentAt?.not !== null || !!s.people.find((p) => p.id === id).healthConsentAt;
    const rows = s.answers.filter((a) => q.where.personId.in.includes(a.personId) && agreed(a.personId)).sort((a, b) => b.createdAt - a.createdAt);
    return rows.filter((a, i) => rows.findIndex((b) => b.personId === a.personId) === i);
  } },
} }));
import { byAttention, cardName, checkinSignal, healthSignal, lowHealth, type Signal } from '@/lib/signals';
import { teamSignals } from '@/lib/teamSignals';

const now = new Date(2026, 11, 30, 12), DAY = 86_400_000;
const ago = (days: number, from = now) => new Date(from.getTime() - days * DAY);
const notas = (saude = 5, design = 5, produto = 5, negocio = 5) => ({ saude, design, produto, negocio });

describe('nota baixa', () => {
  it('só 1 e 2 contam; mostra a mais baixa e, no empate, a primeira', () => {
    expect(lowHealth(notas(3, 3, 3, 3))).toBeNull();
    expect(lowHealth(notas(2))).toBe('Saúde em baixa');
    expect(lowHealth(notas(2, 5, 1))).toBe('Clareza de produto em baixa');
    expect(lowHealth(notas(5, 2, 2, 2))).toBe('Clareza de design em baixa');
  });
});

describe('sinal de check-in', () => {
  it('com 29 dias não há sinal; com 30, há', () => {
    expect(checkinSignal(ago(29), ago(400), now)).toBeNull();
    expect(checkinSignal(ago(30), ago(400), now)).toEqual({ kind: 'CHECKIN', days: 30 });
  });
  it('conta o dia, não a hora', () => {
    expect(checkinSignal(new Date('2026-11-30T23:50:00Z'), ago(400), new Date('2026-12-30T00:10:00Z'))).toEqual({ kind: 'CHECKIN', days: 30 });
  });
  it('sem nenhum, conta desde a entrada na Coops', () => {
    expect(checkinSignal(null, ago(29), now)).toBeNull();
    expect(checkinSignal(null, ago(30), now)).toEqual({ kind: 'CHECKIN', days: null });
  });
  it('data futura conta como 0 dias', () => expect(checkinSignal(ago(-40), ago(400), now)).toBeNull());
});

describe('sinal de saúde', () => {
  const low = (cycle: string, months: 3 | 4 | 6 = 3, at = now) => !!healthSignal({ ...notas(1), cycle }, months, at);
  it('vale o ciclo atual e o anterior', () => {
    expect(healthSignal({ ...notas(2), cycle: '2026-Q4' }, 3, now)).toEqual({ kind: 'SAUDE', text: 'Saúde em baixa', cycle: '2026-Q4' });
    expect([low('2026-Q3'), low('2026-Q2'), low('2025-Q4')]).toEqual([true, false, false]);
  });
  it('na virada do ano, o anterior é do ano passado', () => {
    const jan = new Date(2027, 0, 1);
    expect([low('2026-Q4', 3, jan), low('2026-Q3', 3, jan), low('2026-S2', 6, jan), low('2026-S1', 6, jan), low('2026-C3', 4, jan)]).toEqual([true, false, true, false, true]);
  });
  it('se a duração do ciclo mudou depois da resposta, decide pelas datas', () => {
    expect([low('2026-S2', 3), low('2026-S1', 3), low('2026-Q1', 6), low('2025-Q4', 6)]).toEqual([true, false, true, false]);
  });
  it('sem resposta, sem nota baixa ou com ciclo inválido, não há sinal', () => {
    expect([healthSignal(null, 3, now), healthSignal({ ...notas(3), cycle: '2026-Q4' }, 3, now), healthSignal({ ...notas(1), cycle: 'x' }, 3, now)]).toEqual([null, null, null]);
  });
});

describe('filtro e nome da carta', () => {
  const S: Signal = { kind: 'SAUDE', text: 'Saúde em baixa', cycle: '2026-Q4' }, C = (days: number | null): Signal => ({ kind: 'CHECKIN', days });
  it('saúde primeiro, depois quem está há mais tempo sem check-in', () => {
    const list = [['c31', C(31)], ['nunca', C(null)], ['s', S], ['c90', C(90)], ['s+c', S, C(40)], ['nunca2', C(null)]].map(([id, ...signals]) => ({ id, signals: signals as Signal[] }));
    expect(list.sort(byAttention).map((x) => x.id)).toEqual(['s+c', 's', 'nunca', 'nunca2', 'c90', 'c31']);
  });
  it('o nome começa com "Abrir" e leva os sinais', () => {
    expect(cardName('Ana', [])).toBe('Abrir Ana');
    expect(cardName('Ana', [S, C(42)])).toBe('Abrir Ana. Saúde em baixa · Q4 2026 · Só você vê. Sem check-in há 42 dias');
    expect(cardName('Ana', [C(null)])).toBe('Abrir Ana. Nenhum check-in ainda');
  });
});

describe('sinais do time para quem está olhando', () => {
  const owner = { id: 'u-dona', name: 'Dona' }, today = new Date(), cycle = `${today.getFullYear()}-Q${Math.floor(today.getMonth() / 3) + 1}`;
  const lead = (id: string) => ({ leadership: { deletedAt: null, person: { id: `p-${id}`, name: id, userId: `u-${id}`, deletedAt: null } } });
  const person = (id: string, o: object = {}) => ({ id: `p-${id}`, userId: `u-${id}`, createdAt: today, healthConsentAt: today, reportsTo: [], squads: [], project: { owner }, ...o });
  const answer = (id: string, n: ReturnType<typeof notas>, days = 0) => ({ personId: `p-${id}`, cycle, createdAt: ago(days, today), ...n });
  const seen = async (viewer: string) => Object.fromEntries([...(await teamSignals('p1', viewer))].map(([id, l]) => [id, l.map((x) => x.kind)]));
  beforeEach(() => { Object.assign(s, { people: [person('ana', { reportsTo: [lead('bia')] }), person('bia'), person('caio')], checkins: [], answers: [answer('ana', notas(1))], months: 3, health: [] }); });

  it('só a liderança direta recebe a saúde', async () => {
    expect(await seen('u-bia')).toEqual({ 'p-ana': ['SAUDE'] });
    s.health = [];
    for (const u of ['u-dona', 'u-caio', 'u-ana']) expect(await seen(u)).toEqual({});
    expect(s.health.flatMap((q) => q.where.personId.in)).not.toContain('p-ana'); // nem chega a ser buscada
  });
  it('trocar a liderança muda quem vê', async () => {
    s.people[0].reportsTo = [lead('caio')];
    expect([await seen('u-bia'), await seen('u-caio')]).toEqual([{}, { 'p-ana': ['SAUDE'] }]);
  });
  it('sem o acordo, não há sinal', async () => {
    s.people[0].healthConsentAt = null;
    expect(await seen('u-bia')).toEqual({});
  });
  it('a última resposta boa apaga a baixa anterior', async () => {
    s.answers = [answer('ana', notas(1), 3), answer('ana', notas(4), 1)];
    expect(await seen('u-bia')).toEqual({});
  });
  it('todo manager vê o check-in, com a saúde antes, e a própria carta fica sem sinal', async () => {
    s.people.forEach((p) => { p.createdAt = ago(90, today); });
    s.checkins = [{ personId: 'p-ana', _max: { date: ago(42, today) } }, { personId: 'p-caio', _max: { date: today } }];
    expect(await seen('u-bia')).toEqual({ 'p-ana': ['SAUDE', 'CHECKIN'] });
    expect(await seen('u-caio')).toEqual({ 'p-ana': ['CHECKIN'], 'p-bia': ['CHECKIN'] });
  });
});
