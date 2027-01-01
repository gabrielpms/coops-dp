import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const s = vi.hoisted(() => ({ calls: {} as Record<string, any> }));
vi.mock('@/lib/db', () => {
  const read = (name: string, rows: any[] = []) => async (q: any) => { s.calls[name] = q; return rows; };
  return { db: {
    project: { findMany: read('project', [{ id: 'p1', ownerId: 'dona' }]) },
    person: { findMany: read('person') },
    personEvent: { findMany: read('checkins'), groupBy: read('last') },
    initiative: { findMany: read('initiative', [{ closedAt: new Date('2026-12-10T12:00:00Z'), closeOutcome: 'ENTREGUE', closeResult: 'VEIO', _count: { participants: 2 } }]) },
  } };
});
import { computeUsage, isCoopsTeam, usageFor, usageMonths, type UsageRows } from '@/lib/usage';

const now = new Date('2027-01-15T15:00:00Z'), at = (iso: string) => new Date(iso);
const person = (id: string, o: Partial<UsageRows['people'][number]> = {}) => ({ id, projectId: 'p1', userId: `u-${id}`, createdAt: at('2026-01-10T12:00:00Z'), deletedAt: null, ...o });
const checkin = (personId: string, date: string, data: unknown = {}) => ({ personId, date: at(date), data });
const ended = (closedAt: string, people: number, closeResult: string | null, closeOutcome: string | null = 'ENTREGUE') => ({ closedAt: at(closedAt), people, closeResult, closeOutcome });
const usage = (o: Partial<UsageRows>, when = now) => computeUsage({ projects: [{ id: 'p1', ownerId: 'dona' }], people: [], checkins: [], last: [], initiatives: [], ...o }, when);
const month = (u: ReturnType<typeof usage>, m: string) => u.months.find((x) => x.month === m)!;

describe('os seis meses', () => {
  it('vão do mais antigo ao atual e atravessam o ano', () => expect(usageMonths(now)).toEqual(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']));
  it('o mês vira à meia-noite de Brasília, e não à de UTC', () => {
    expect(usageMonths(at('2027-01-01T02:59:59Z')).at(-1)).toBe('2026-12');
    expect(usageMonths(at('2027-01-01T03:00:00Z')).at(-1)).toBe('2027-01');
  });
  it('sem dados, tudo é zero', () => {
    const u = usage({ projects: [] });
    expect([u.stale, u.projects, u.months.length]).toEqual([0, 0, 6]);
    expect(u.months[0]).toEqual({ month: '2026-08', checkins: { n: 0, total: 0 }, items: { n: 0, total: 0, dropped: 0, open: 0 }, initiatives: { n: 0, total: 0, shared: 0, withResult: 0 }, activeProjects: 0 });
  });
});

describe('check-in no mês', () => {
  it('dois check-ins da mesma pessoa contam uma vez', () => {
    const u = usage({ people: [person('ana'), person('bia')], checkins: [checkin('ana', '2026-12-02'), checkin('ana', '2026-12-20')] });
    expect(month(u, '2026-12').checkins).toEqual({ n: 1, total: 2 });
    expect(month(u, '2027-01').checkins).toEqual({ n: 0, total: 2 });
  });
  it('a data informada no dia 1º fica no mês dela', () => {
    const u = usage({ people: [person('ana')], checkins: [checkin('ana', '2026-12-01')] });
    expect([month(u, '2026-11').checkins.n, month(u, '2026-12').checkins.n]).toEqual([0, 1]);
  });
  it('o total inclui quem passou pelo projeto no mês, com entrada e saída em Brasília', () => {
    const u = usage({ people: [
      person('saiu', { deletedAt: at('2026-12-01T02:30:00Z') }), // 30 de novembro, 23h30
      person('entrou', { createdAt: at('2026-12-01T02:30:00Z') }),
      person('passou', { createdAt: at('2026-12-05T12:00:00Z'), deletedAt: at('2026-12-06T12:00:00Z') }),
    ] });
    expect(u.months.map((m) => m.checkins.total)).toEqual([1, 1, 1, 2, 2, 1]);
  });
  it('quem teve check-in no mês entra no total, mesmo com a entrada registrada depois', () => {
    const u = usage({ people: [person('ana', { createdAt: now })], checkins: [checkin('ana', '2026-11-10')] });
    expect(u.months.map((m) => m.checkins)).toEqual([0, 0, 0, 1, 0, 1].map((total, i) => ({ n: i === 3 ? 1 : 0, total })));
  });
  it('o dono não entra em nada, mas conta como pessoa no projeto de outro dono', () => {
    const data = { retomados: [{ estado: 'FEITO' }] };
    const u = usage({
      projects: [{ id: 'p1', ownerId: 'dona' }, { id: 'p2', ownerId: 'outra' }],
      people: [person('a', { userId: 'dona' }), person('b', { userId: 'dona', projectId: 'p2' }), person('convidada', { userId: null })],
      checkins: [checkin('a', '2026-12-10', data), checkin('b', '2026-12-10', data)],
    });
    expect(month(u, '2026-12')).toMatchObject({ checkins: { n: 1, total: 2 }, items: { n: 1, total: 1 }, activeProjects: 1 });
    expect([u.stale, u.projects]).toEqual([2, 2]);
  });
  it('pessoa de projeto fora do recorte não conta', () => {
    const u = usage({ people: [person('x', { projectId: 'apagado' })], checkins: [checkin('x', '2026-12-10')] });
    expect(month(u, '2026-12')).toMatchObject({ checkins: { n: 0, total: 0 }, activeProjects: 0 });
  });
  it('30 dias ou mais: só quem está hoje, pelo último check-in ou pela entrada', () => {
    const u = usage({
      people: [person('d29'), person('d30'), person('nunca'), person('nova', { createdAt: now }), person('saiu', { deletedAt: now })],
      last: [{ personId: 'd29', date: at('2026-12-17') }, { personId: 'd30', date: at('2026-12-16') }],
    });
    expect(u.stale).toBe(2);
  });
});

describe('combinados retomados', () => {
  const r = (...estado: unknown[]) => ({ retomados: estado.map((e) => ({ lista: 'PEDIDO', texto: 'x', desde: '2026-12-01', estado: e })) });
  const items = (...data: unknown[]) => month(usage({ people: [person('ana')], checkins: data.map((d) => checkin('ana', '2026-12-10', d)) }), '2026-12').items;
  it('5 retomados, 2 feitos, 1 que não vale mais e 2 que continuam', () => {
    expect(items(r('FEITO', 'CONTINUA', 'NAO_VALE', 'FEITO', 'CONTINUA'))).toEqual({ n: 2, total: 5, dropped: 1, open: 2 });
  });
  it('JSON antigo ou fora do formato não quebra nem conta', () => {
    expect(items(null, 'x', 3, [], {}, { combinados: ['a'] }, { retomados: null }, { retomados: 'FEITO' }, { retomados: { estado: 'FEITO' } }, { retomados: [null, 1, 'FEITO', {}, []] }, r('OUTRO', null), r('FEITO')))
      .toEqual({ n: 1, total: 1, dropped: 0, open: 0 });
  });
});

describe('iniciativas', () => {
  const dec = (...initiatives: UsageRows['initiatives']) => month(usage({ initiatives }), '2026-12').initiatives;
  const d = '2026-12-10T12:00:00Z';
  it.each(['VEIO', 'PARTE', 'NAO'])('duas pessoas e %s: conta', (x) => expect(dec(ended(d, 2, x))).toEqual({ n: 1, total: 1, shared: 1, withResult: 1 }));
  it('com uma pessoa, "Ainda é cedo" ou sem resposta, só entra na parte que cumpre', () => {
    expect(dec(ended(d, 1, 'VEIO'))).toEqual({ n: 0, total: 1, shared: 0, withResult: 1 });
    expect(dec(ended(d, 3, 'CEDO'), ended(d, 2, null, null))).toEqual({ n: 0, total: 2, shared: 2, withResult: 0 });
    expect(dec(ended(d, 0, 'CEDO'))).toEqual({ n: 0, total: 1, shared: 0, withResult: 0 });
  });
  it('cancelada não entra', () => expect(dec(ended(d, 2, null, 'CANCELADA')).total).toBe(0));
  it('o mês do encerramento é o de Brasília', () => {
    const u = usage({ initiatives: [ended('2027-01-01T02:59:00Z', 2, 'VEIO'), ended('2027-01-01T03:00:00Z', 2, 'VEIO'), ended('2026-08-01T01:00:00Z', 2, 'VEIO')] });
    expect(u.months.map((m) => m.initiatives.n)).toEqual([0, 0, 0, 0, 1, 1]);
  });
});

describe('leitura do banco', () => {
  beforeEach(() => { s.calls = {}; });
  it('o recorte e "não excluído" valem em toda busca', async () => {
    const u = await usageFor({ kind: 'projects', ids: ['p1'] }, now), p = { deletedAt: null, id: { in: ['p1'] } };
    const { project, person: pe, checkins, last, initiative } = s.calls;
    expect([project.where, pe.where.project, checkins.where.person.project, last.where.person.project, initiative.where.project]).toEqual([p, p, p, p, p]);
    expect([checkins.where.archivedAt, last.where.archivedAt]).toEqual([null, null]);
    expect(month(u, '2026-12').initiatives.n).toBe(1);
  });
  it('sem projeto, o filtro continua vazio, e não vira a plataforma inteira', async () => {
    await usageFor({ kind: 'projects', ids: [] }, now);
    expect(s.calls.project.where.id).toEqual({ in: [] });
  });
  it('toda a Coops: sem filtro de projeto, só o período e sem nomes', async () => {
    await usageFor({ kind: 'all' }, now);
    expect(s.calls.project.where).toEqual({ deletedAt: null });
    expect(s.calls.checkins.where.date).toEqual({ gte: at('2026-08-01'), lt: at('2027-02-01') });
    expect(JSON.stringify(Object.values(s.calls).map((q) => q.select))).not.toMatch(/name|email|title|health/i);
  });
});

describe('equipe da Coops', () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  const is = (list: string | undefined, email: string, managedLogin = false) => { vi.stubEnv('COOPS_EQUIPE', list); return isCoopsTeam({ email, managedLogin }); };
  it('ignora maiúsculas e espaços', () => {
    expect(is(' Gabi@Coops.test , leo@coops.test', 'gabi@coops.test')).toBe(true);
    expect(is('gabi@coops.test', ' GABI@coops.test ')).toBe(true);
  });
  it('e-mail fora da lista, ou só parecido, não entra', () => {
    expect(is('gabi@coops.test', 'ana@coops.test')).toBe(false);
    expect(is('gabi@coops.test', 'abi@coops.test')).toBe(false);
  });
  it('variável vazia ou ausente nunca libera, nem conta sem e-mail', () => {
    for (const v of [undefined, '', ' ', ',', ' , ,']) for (const e of ['gabi@coops.test', '', ' ']) expect(is(v, e)).toBe(false);
  });
  it('conta criada pela liderança nunca vale', () => expect(is('gabi@coops.test', 'gabi@coops.test', true)).toBe(false));
});
