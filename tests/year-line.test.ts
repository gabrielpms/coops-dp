import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
type Row = Record<string, any>;
const s = vi.hoisted(() => ({ me: null as any, consent: true, study: null as any, calls: [] as [string, any][], rows: {} as Record<string, any[]> }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.me }));
vi.mock('@/lib/db', () => {
  const call = (name: string, out: (a: Row) => unknown) => async (a: Row) => { s.calls.push([name, a]); return out(a); };
  const db: any = {
    $transaction: (f: any) => f(db),
    $queryRaw: async () => (s.study ? [{ ...s.study }] : []),
    person: { findFirst: call('person', (a) => ('healthConsentAt' in a.where ? (s.consent ? { id: 'p1' } : null) : { id: 'p1', projectId: 'pr1', userId: 'bia', name: 'Bia' })) },
    draft: { deleteMany: async () => ({}) },
    healthCheckin: { findMany: call('health', () => s.rows.health ?? []) },
    powerUp: { findMany: async () => [], create: call('powerUp.create', () => ({ id: 'pu1' })), updateMany: call('powerUp.update', () => ({ count: 1 })) },
    studyItem: { findMany: async () => [], create: call('study.create', () => ({ id: 's1' })), update: call('study.update', (a) => Object.assign(s.study, a.data)) },
    personEvent: { findMany: async (a: Row) => { const n = a.where.type === 'CHECKIN' ? 'checkins' : 'promotions'; s.calls.push([n, a]); return s.rows[n] ?? []; } },
  };
  return { db };
});

import { POST as createPowerUp } from '@/app/api/people/[personId]/powerups/route';
import { PATCH } from '@/app/api/people/[personId]/study/[id]/route';
import { yearLine, yearMonths, type YearSource } from '@/lib/yearLine';
import { personYear } from '@/lib/yearLineData';

const NOW = new Date('2027-01-15T15:00:00Z'), at = (iso: string) => new Date(iso);
const none: YearSource = { health: [], powerUps: [], studies: [], promotions: [], checkins: [] };
const line = (src: Partial<YearSource>, now = NOW) => yearLine({ ...none, ...src }, now);
const study = (o: Row = {}) => ({ id: 's', createdAt: at('2026-05-04T15:00:00Z'), completedAt: null, progress: 6, total: 10, type: 'LIVRO' as const, title: 'Livro A', powerUpId: null, ...o });
const power = (o: Row = {}) => ({ id: 'p', createdAt: at('2026-05-04T15:00:00Z'), completedAt: null, progress: 20, type: 'PROJETO', name: 'Guilda', frequency: null, ...o });
const health = (o: Row = {}) => ({ id: 'h', createdAt: at('2026-11-16T15:00:00Z'), ...o });
/** data informada: meia-noite UTC; sem `createdAt`, criado ao meio-dia daquele dia */
const talk = (date: string, o: Row = {}) => ({ id: 'c', type: 'CHECKIN', date: at(date), createdAt: at(`${date.slice(0, 10)}T15:00:00Z`), archivedAt: null, data: {}, ...o });
const promo = (o: Row = {}) => ({ id: 'e', date: at('2026-12-01'), createdAt: at('2026-12-01T15:00:00Z'), title: 'Virou sênior', data: { de: 'Pleno', para: 'Sênior' }, ...o });
const brief = (l: ReturnType<typeof line>) => l.items.map((i) => [i.day, i.step, i.detail]);

beforeEach(() => { Object.assign(s, { me: { id: 'bia', role: 'IC', name: 'Bia' }, consent: true, study: null, calls: [], rows: {} }); });

describe('os 12 meses', () => {
  it('terminam no mês atual de Brasília, e não no de UTC', () => {
    expect(yearMonths(NOW)).toEqual(['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
    expect(yearMonths(at('2027-02-01T02:59:59Z')).at(-1)).toBe('2027-01');
    expect(yearMonths(at('2027-02-01T03:00:00Z')).at(-1)).toBe('2027-02');
  });
  it('instantes nas bordas do mês ficam no dia de Brasília; antes do primeiro mês, fora', () => {
    expect(brief(line({ studies: [study({ createdAt: at('2026-09-01T02:30:00Z'), completedAt: at('2026-10-01T03:00:00Z'), progress: 10 })] }))).toEqual([['2026-10-01', 'CONCLUSAO', 'Livro'], ['2026-08-31', 'ENTRADA', 'Livro']]);
    expect(line({ studies: [study({ createdAt: at('2026-02-01T02:59:00Z') })] }).items).toEqual([]);
    expect(line({ studies: [study({ createdAt: at('2026-02-01T03:00:00Z') })] }).items).toHaveLength(1);
  });
  it('promoção: o dia gravado, sem passar para o anterior; data futura fora; a das 21h às 24h vale no dia de Brasília, também depois', () => {
    const days = (o: Row, now = NOW) => line({ promotions: [promo(o)] }, now).items.map((i) => i.day);
    expect(days({})).toEqual(['2026-12-01']);
    expect(days({ date: at('2027-01-16'), createdAt: NOW })).toEqual([]);
    const late = { date: at('2027-01-15'), createdAt: at('2027-01-15T01:00:00Z') };
    expect([days(late, at('2027-01-15T01:30:00Z')), days(late)]).toEqual([['2027-01-14'], ['2027-01-14']]);
  });
});

describe('a última conversa', () => {
  it('dias do calendário de Brasília, de qualquer época', () => {
    const days = (date: string, now = NOW) => line({ checkins: [talk(date)] }, now).talk?.days;
    expect([days('2027-01-15'), days('2027-01-14'), days('2026-11-20'), days('2025-01-15')]).toEqual([0, 1, 56, 730]);
    expect([days('2027-01-14', at('2027-01-15T02:59:00Z')), days('2027-01-14', at('2027-01-15T03:00:00Z'))]).toEqual([0, 1]);
    expect(line({})).toEqual({ items: [], talk: null, news: [] });
  });
  it('registrada depois das 21h: hoje até a meia-noite daqui, ontem no dia seguinte, com ou sem data informada', () => {
    for (const date of ['2027-01-15', '2027-01-15T01:00:00Z']) {
      const c = [talk(date, { createdAt: at('2027-01-15T01:00:00Z') })];
      expect(line({ checkins: c }, at('2027-01-15T01:30:00Z')).talk).toMatchObject({ day: '2027-01-14', days: 0 });
      expect(line({ checkins: c }).talk).toMatchObject({ day: '2027-01-14', days: 1 });
    }
  });
  it('data futura não conta, nem quando em UTC já é aquele dia; vale a anterior', () => {
    const future = talk('2027-01-16', { id: 'f', createdAt: at('2027-01-10T15:00:00Z'), data: { pedidos: ['Futuro'] } });
    expect(line({ checkins: [future] }, at('2027-01-16T01:00:00Z')).talk).toBeNull();
    expect(line({ checkins: [future, talk('2027-01-10', { data: { combinados: ['A'] } })] }).talk).toEqual({ day: '2027-01-10', days: 5, combinados: 1, pedidos: 0 });
  });
  it('em aberto: só os do último check-in; no mesmo dia, o gravado por último, mesmo sem nada em aberto; arquivado não conta', () => {
    const a = talk('2027-01-10T18:00:00Z', { id: 'a', data: { pedidos: ['P'], combinados: ['C', 'D', ' '] } });
    const b = (data: Row, o: Row = {}) => talk('2027-01-10', { id: 'b', createdAt: at('2027-01-10T20:00:00Z'), data, ...o });
    const open = (...checkins: YearSource['checkins']) => { const t = line({ checkins }).talk!; return [t.combinados, t.pedidos]; };
    expect(open(a)).toEqual([2, 1]);
    expect([open(a, b({ pedidos: ['Q', 'R'] })), open(b({ pedidos: ['Q', 'R'] }), a)]).toEqual([[0, 2], [0, 2]]);
    expect(open(a, b({}))).toEqual([0, 0]);
    expect(open(a, b({}, { archivedAt: NOW }))).toEqual([2, 1]);
  });
  it('novo é o que veio em dia posterior; o do mesmo dia não', () => {
    const l = line({ checkins: [talk('2026-12-01')], promotions: [promo(), promo({ id: 'nova', date: at('2026-12-02') })], studies: [study({ createdAt: at('2026-12-10T15:00:00Z') }), study({ id: 'y', createdAt: at('2026-12-11T15:00:00Z') })], powerUps: [power()], health: [health({ createdAt: at('2026-12-20T15:00:00Z') })] });
    expect(l.items.map((i) => [i.id, i.isNew])).toEqual([['h', true], ['y:entrada', true], ['s:entrada', true], ['nova', true], ['e', false], ['p:entrada', false]]);
    expect(l.news).toEqual(['PROMOCAO', 'ESTUDO']);
  });
  it('sem conversa nada é novo; com uma de antes dos 12 meses, tudo é; a saúde sozinha não vira novidade', () => {
    const src = { powerUps: [power()], studies: [study()], promotions: [promo()], health: [health()] };
    const none = line(src), old = line({ ...src, checkins: [talk('2025-06-01')] });
    expect([none.items.some((i) => i.isNew), none.news]).toEqual([false, []]);
    expect([old.items.every((i) => i.isNew), old.news]).toEqual([true, ['PROMOCAO', 'POWERUP', 'ESTUDO']]);
    expect(line({ health: [health()], checkins: [talk('2026-10-01')] }).news).toEqual([]);
  });
});

describe('os fatos', () => {
  it('power ups e estudos: entrada, conclusão e o texto de cada tipo', () => {
    const items = line({
      powerUps: [power(), power({ id: 'm', type: 'MENTORIA', frequency: 'Quinzenal', progress: 0 }), power({ id: 'n', type: 'MENTORIA', progress: 0 })],
      studies: [study(), study({ id: 'fim', total: 60, progress: 59 }), study({ id: 'antigo', progress: 10 })],
    }).items;
    expect(items.map((i) => [i.id, i.detail])).toEqual(expect.arrayContaining([['p:entrada', 'Projeto paralelo · 20% hoje'], ['m:entrada', 'Mentoria · a cada 15 dias'], ['n:entrada', 'Mentoria'], ['s:entrada', 'Livro · 60% hoje'], ['fim:entrada', 'Livro · 98% hoje'], ['antigo:entrada', 'Livro']]));
    expect(new Set(items.map((i) => i.step))).toEqual(new Set(['ENTRADA']));
  });
  it('entrada e conclusão no mesmo mês: só a conclusão; entrada antes dos 12 meses: só a conclusão', () => {
    expect(brief(line({ powerUps: [power({ completedAt: at('2026-05-20T15:00:00Z'), progress: 100 })] }))).toEqual([['2026-05-20', 'CONCLUSAO', 'Projeto paralelo']]);
    expect(brief(line({ powerUps: [power({ createdAt: at('2025-05-04T15:00:00Z'), completedAt: at('2026-05-20T15:00:00Z'), progress: 100 })] }))).toEqual([['2026-05-20', 'CONCLUSAO', 'Projeto paralelo']]);
  });
  it('o curso ligado a um power up aparece uma vez, em Power ups', () => {
    expect(line({ powerUps: [power({ type: 'CURSO' })], studies: [study({ type: 'CURSO', powerUpId: 'p' })] }).items.map((i) => i.kind)).toEqual(['POWERUP']);
  });
  it('saúde: a última resposta do mês, sem nota nem observação, mesmo que cheguem aqui', () => {
    const l = line({ health: [health({ id: 'b', createdAt: at('2026-11-20T15:00:00Z'), note: 'segredo', saude: 1 }), health({ id: 'a' }), health({ id: 'c', createdAt: at('2026-12-01T02:00:00Z') }), health({ id: 'd', createdAt: at('2026-12-02T15:00:00Z') })] });
    const item = { kind: 'SAUDE', step: null, title: 'Check-in de saúde', detail: null, isNew: false };
    expect(l.items).toEqual([{ id: 'd', day: '2026-12-02', ...item }, { id: 'c', day: '2026-11-30', ...item }]);
  });
  it('promoção: "de" e "para", com o que houver', () => {
    const detail = (data: unknown) => line({ promotions: [promo({ data })] }).items[0].detail;
    expect([detail({ de: 'Pleno', para: 'Sênior' }), detail({ de: '', para: 'Sênior' }), detail({ de: 'Pleno' }), detail({})]).toEqual(['De Pleno para Sênior', 'Para Sênior', 'De Pleno', null]);
  });
  it('do mais novo ao mais antigo; no mesmo dia, pela hora', () => {
    expect(line({ powerUps: [power({ createdAt: at('2026-05-04T18:00:00Z') })], studies: [study(), study({ id: 'z', createdAt: at('2026-03-04T15:00:00Z') })], promotions: [promo()] }).items.map((i) => i.id)).toEqual(['e', 'p:entrada', 's:entrada', 'z:entrada']);
  });
});

describe('sigilo da saúde', () => {
  const asked = () => s.calls.filter(([n]) => n === 'health').length;
  beforeEach(() => { s.rows.health = [health({ createdAt: new Date(), note: 'segredo' })]; });
  it('quem não pode ver: a consulta nem acontece, e o assunto não aparece', async () => {
    const y = await personYear('p1', { isOwn: false, canSeeHealth: false });
    expect([asked(), y]).toEqual([0, { items: [], talk: null, news: [] }]);
  });
  it('liderança: só com o acordo da pessoa, conferido também na própria consulta', async () => {
    s.consent = false;
    expect((await personYear('p1', { isOwn: false, canSeeHealth: true })).items).toEqual([]);
    expect(asked()).toBe(0);
    s.consent = true;
    expect((await personYear('p1', { isOwn: false, canSeeHealth: true })).items).toMatchObject([{ kind: 'SAUDE', detail: null }]);
    const q = s.calls.find(([n]) => n === 'health')![1];
    expect(q.where).toMatchObject({ personId: 'p1', person: { healthConsentAt: { not: null } } });
    expect(q.select).toEqual({ id: true, createdAt: true });
  });
  it('a própria pessoa vê as suas, mesmo sem o acordo', async () => {
    s.consent = false;
    expect((await personYear('p1', { isOwn: true, canSeeHealth: true })).items).toHaveLength(1);
  });
  it('promoções e check-ins arquivados ou futuros ficam fora da consulta', async () => {
    await personYear('p1', { isOwn: true, canSeeHealth: true });
    for (const n of ['promotions', 'checkins']) expect(s.calls.find(([x]) => x === n)![1].where).toMatchObject({ archivedAt: null, date: { lte: expect.any(Date) } });
  });
});

describe('data de conclusão', () => {
  const req = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });
  const patch = (body: unknown) => PATCH(req(body), { params: Promise.resolve({ personId: 'p1', id: 's1' }) });
  const last = (n: string) => s.calls.filter(([x]) => x === n).at(-1)?.[1].data;
  const create = async (body: Row) => { await createPowerUp(req({ name: 'X', ...body }), { params: Promise.resolve({ personId: 'p1' }) }); return [last('powerUp.create'), last('study.create')]; };

  it('entra ao chegar ao total, no conteúdo e no power up; não muda depois; sai se o progresso voltar', async () => {
    s.study = { progress: 9, total: 10, powerUpId: 'pu1', completedAt: null };
    await patch({ progress: 60 });
    const first = last('study.update').completedAt;
    expect(first).toBeInstanceOf(Date);
    expect(last('powerUp.update')).toEqual({ progress: 100, completedAt: first });
    await patch({ progress: 10 }); expect(s.study.completedAt).toBe(first); expect(last('powerUp.update')).not.toHaveProperty('completedAt');
    await patch({ notes: 'oi' }); expect(last('study.update')).toEqual({ notes: 'oi' });
    await patch({ progress: 9 });
    expect([last('study.update'), last('powerUp.update')]).toEqual([{ progress: 9, completedAt: null }, { progress: 90, completedAt: null }]);
  });
  it('o que já estava concluído sem data continua sem data inventada', async () => {
    s.study = { progress: 10, total: 10, powerUpId: null, completedAt: null };
    await patch({ progress: 10, notes: 'x' });
    expect(s.study.completedAt).toBeNull();
  });
  it('conteúdo que não existe 404; dado inválido 400; manager 403', async () => {
    expect((await patch({ progress: 1 })).status).toBe(404);
    s.study = { progress: 0, total: 10, powerUpId: null };
    expect((await patch({ progress: -1 })).status).toBe(400);
    s.me = { id: 'ana', role: 'MANAGER', name: 'Ana' };
    expect((await patch({ progress: 10 })).status).toBe(403);
    expect(s.study.progress).toBe(0);
  });
  it('power up criado em 100% nasce concluído, com o curso ligado; abaixo disso, nenhum dos dois; mentoria nunca', async () => {
    const [p, c] = await create({ type: 'CURSO', progress: 100 });
    expect(p.completedAt).toBeInstanceOf(Date);
    expect(c).toMatchObject({ progress: 10, completedAt: p.completedAt });
    const [p95, c95] = await create({ type: 'CURSO', progress: 95 });
    expect([p95.completedAt, c95.completedAt, c95.progress]).toEqual([null, null, 9]);
    expect((await create({ type: 'MENTORIA', progress: 100 }))[0]).toMatchObject({ progress: 0, completedAt: null });
  });
});
