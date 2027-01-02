import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';

const s = vi.hoisted(() => ({ denied: null as any, person: null as any, count: 1, updates: [] as any[], db: {} as any }));
vi.mock('@/lib/db', () => ({ db: s.db }));
vi.mock('@/lib/team', () => ({ requireManagerOfProject: vi.fn(async () => s.denied ?? { user: { id: 'gestor', name: 'Ana' }, project: { id: 'p1', name: 'Nimbo' } }) }));

import { PUT } from '@/app/api/projects/[id]/people/[personId]/joined/route';
import { tenureFull, tenureTag } from '@/lib/format';
import { personJoinedSchema } from '@/lib/validation';

afterEach(() => vi.useRealTimers());
const em = (iso: string) => vi.useFakeTimers({ now: new Date(iso), toFake: ['Date'] });

describe('tempo de empresa · textos', () => {
  it.each([
    ['2027-01-02', '1º mês', 'menos de 1 mês'],
    ['2026-12-03', '1º mês', 'menos de 1 mês'],
    ['2026-12-02', '1 mês', '1 mês'],
    ['2026-05-02', '8 meses', '8 meses'],
    ['2026-01-03', '11 meses', '11 meses'],
    ['2026-01-02', '1 ano', '1 ano'],
    ['2025-08-02', '1 ano', '1 ano e 5 meses'],
    ['2025-08-04', '1 ano', '1 ano e 4 meses'], // falta o dia para o quinto mês
    ['2024-12-01', '2 anos', '2 anos e 1 mês'],
    ['2015-06-10', '11 anos', '11 anos e 6 meses'],
    ['2027-03-01', '1º mês', 'menos de 1 mês'], // data no futuro não dá tempo negativo
  ])('entrou em %s: %s / %s', (day, tag, full) => {
    expect([tenureTag(day, '2027-01-02'), tenureFull(day, '2027-01-02')]).toEqual([`${tag} de empresa`, full]);
  });
  it('sem data, nada', () => { for (const v of [null, undefined, '']) expect([tenureTag(v), tenureFull(v)]).toEqual(['', '']); });
  it('entrou no dia 31: completa o mês no último dia dos meses curtos', () => {
    expect(['2026-02-27', '2026-02-28', '2026-03-30', '2026-03-31'].map((d) => tenureFull('2026-01-31', d))).toEqual(['menos de 1 mês', '1 mês', '1 mês', '2 meses']);
  });
  it('entrou em 29 de fevereiro: faz ano em 28 fora do bissexto e em 29 no bissexto', () => {
    expect(['2025-02-27', '2025-02-28', '2028-02-28', '2028-02-29'].map((d) => tenureFull('2024-02-29', d))).toEqual(['11 meses', '1 ano', '3 anos e 11 meses', '4 anos']);
  });
  it('o dia de hoje é o de Brasília, não o de UTC', () => {
    em('2027-02-01T02:59:59Z'); expect(tenureTag('2027-01-01')).toBe('1º mês de empresa');
    em('2027-02-01T03:00:00Z'); expect(tenureTag('2027-01-01')).toBe('1 mês de empresa');
  });
  it.each(['America/Los_Angeles', 'America/Sao_Paulo', 'Pacific/Kiritimati'])('o fuso de quem lê não muda o resultado: %s', (tz) => {
    vi.stubEnv('TZ', tz);
    expect([tenureTag('2026-12-01', '2027-01-01'), tenureFull('2026-12-02', '2027-01-01')]).toEqual(['1 mês de empresa', 'menos de 1 mês']);
    vi.unstubAllEnvs();
  });
});

describe('data de entrada na empresa · regras', () => {
  const erro = (joinedAt: unknown) => personJoinedSchema.safeParse({ joinedAt }).error?.issues[0].message;
  it.each(['2026-02-31', '2026-02-29', '2026-13-01', '2026-00-10', '2026-04-00', '1949-12-31', '0000-01-01', '9999-02-31', '04/08/2025', '2025-8-4', '2025-08-04T00:00:00Z', ' 2025-08-04', '', 20250804, undefined, ['2025-08-04']])('recusa %j', (v) => expect(erro(v)).toBe('Data inválida'));
  it.each(['2024-02-29', '2025-08-04', '1950-01-01', null])('aceita %j', (v) => expect(personJoinedSchema.parse({ joinedAt: v })).toEqual({ joinedAt: v }));
  it('aceita até hoje em Brasília, também depois das 21h', () => {
    em('2027-02-01T02:59:59Z'); expect([erro('2027-01-31'), erro('2027-02-01')]).toEqual([undefined, 'Escolha uma data até hoje.']);
    em('2027-02-01T03:00:00Z'); expect([erro('2027-02-01'), erro('2027-02-02')]).toEqual([undefined, 'Escolha uma data até hoje.']);
  });
});

describe('data de entrada na empresa · rota', () => {
  const put = (body: unknown, personId = 'pe1') => PUT(new Request('http://x', { method: 'PUT', body: JSON.stringify(body) }), { params: Promise.resolve({ id: 'p1', personId }) });
  const answer = async (r: Response) => [r.status, (await r.json()).error];
  beforeEach(() => {
    Object.assign(s, { denied: null, person: { id: 'pe1', userId: 'designer' }, count: 1, updates: [] });
    // Só existe o que a rota pode usar: gravar uma novidade quebraria o teste.
    s.db.person = {
      findFirst: vi.fn(async ({ where }: any) => (where.id === s.person.id && where.projectId === 'p1' && where.deletedAt === null ? s.person : null)),
      updateMany: vi.fn(async (q: any) => { s.updates.push(q); return { count: s.count }; }),
    };
  });
  it('sem sessão, IC ou de fora do projeto: nada é gravado', async () => {
    for (const status of [401, 403, 404]) { s.denied = NextResponse.json({ error: 'x' }, { status }); expect((await put({ joinedAt: '2025-08-04' })).status).toBe(status); }
    expect(s.updates).toEqual([]);
  });
  it('grava o dia escolhido e tira com null, só nesta pessoa deste projeto', async () => {
    for (const joinedAt of ['2025-08-04', null]) { const r = await put({ joinedAt }); expect([r.status, await r.json()]).toEqual([200, { ok: true }]); }
    const where = { id: 'pe1', projectId: 'p1', deletedAt: null };
    expect(s.updates).toEqual([{ where, data: { joinedAt: new Date('2025-08-04T00:00:00.000Z') } }, { where, data: { joinedAt: null } }]);
  });
  it('ninguém muda a própria data, nem para tirar', async () => {
    s.person.userId = 'gestor';
    for (const joinedAt of ['2025-08-04', null]) expect(await answer(await put({ joinedAt }))).toEqual([403, 'Outro manager define a sua data de entrada na empresa.']);
    expect(s.updates).toEqual([]);
  });
  it('pessoa de outro projeto ou removida, inclusive no meio do caminho: 404', async () => {
    expect(await answer(await put({ joinedAt: null }, 'outra'))).toEqual([404, 'Pessoa não encontrada neste projeto.']);
    expect(s.updates).toEqual([]);
    s.count = 0;
    expect(await answer(await put({ joinedAt: null }))).toEqual([404, 'Pessoa não encontrada neste projeto.']);
  });
  it.each([[{}, 'Data inválida'], [{ joinedAt: '2026-02-31' }, 'Data inválida'], [{ joinedAt: '2999-01-01' }, 'Escolha uma data até hoje.']])('corpo inválido, 400: %j', async (b, msg) => {
    expect(await answer(await put(b))).toEqual([400, msg]);
    expect(s.updates).toEqual([]);
  });
  it('corpo vazio, 400 em português', async () => { const [status, error] = await answer(await put(null)); expect(status).toBe(400); expect(error).not.toMatch(/invalid/i); });
});
