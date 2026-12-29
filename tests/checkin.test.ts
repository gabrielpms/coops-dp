import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const s = vi.hoisted(() => ({ me: null as any, rows: [] as any[], seq: 0, ordem: [] as string[] }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.me }));
vi.mock('@/lib/notifications/events', () => ({ notifyEvent: async () => {} }));
vi.mock('@/lib/db', () => {
  const db: any = {
    $transaction: async (f: any) => f(db),
    $queryRaw: async () => { s.ordem.push('trava'); return [{ id: 'pe1' }]; },
    person: { findFirst: async ({ where }: any) => (['ana', 'bia', 'teo'].includes(where.project.OR[0].ownerId) ? { id: 'pe1', projectId: 'p1', userId: 'bia', name: 'Bia' } : null) },
    personEvent: {
      findMany: async () => { s.ordem.push('leitura'); return s.rows; },
      create: async ({ data }: any) => { const e = { id: `c${++s.seq}`, archivedAt: null, createdAt: new Date(), ...data }; s.rows.push(e); return e; },
    },
    draft: { deleteMany: async () => ({}) },
  };
  return { db };
});

import { POST } from '@/app/api/people/[personId]/events/route';
import { aplicarMarcas, continuam, retomadaDe } from '@/lib/checkin';

const row = (id: string, date: string, data: unknown = {}, extra: object = {}) => ({ id, type: 'CHECKIN', date: new Date(date), createdAt: new Date(date), archivedAt: null, data, ...extra });
const cheio = { pedidos: ['Mentoria'], combinados: ['Testar', 'Escrever'], proximo: ['Férias'] };

describe('retomadaDe', () => {
  it('traz pedidos, combinados e o próximo encontro do último check-in, com a data dele', () => {
    expect(retomadaDe([row('a', '2026-11-01', { pedidos: ['Velho'] }), row('b', '2026-12-14', cheio)])).toEqual({
      eventId: 'b', date: '2026-12-14', proximo: ['Férias'],
      itens: [
        { lista: 'PEDIDO', i: 0, texto: 'Mentoria', desde: '2026-12-14' },
        { lista: 'COMBINADO', i: 0, texto: 'Testar', desde: '2026-12-14' },
        { lista: 'COMBINADO', i: 1, texto: 'Escrever', desde: '2026-12-14' },
      ],
    });
  });
  it('nulo sem check-in, com o último vazio (mesmo que o anterior tenha itens) ou só com outros tipos', () => {
    expect(retomadaDe([])).toBeNull();
    expect(retomadaDe([row('a', '2026-12-01', cheio), row('b', '2026-12-14', { pedidos: [], radar: ['x'] })])).toBeNull();
    expect(retomadaDe([row('a', '2026-12-14', cheio, { type: 'FEEDBACK' })])).toBeNull();
  });
  it('só com itens para o próximo encontro, volta só com eles', () => {
    expect(retomadaDe([row('a', '2026-12-14', { proximo: ['Férias'] })])).toMatchObject({ itens: [], proximo: ['Férias'] });
  });
  it('ignora o arquivado', () => {
    expect(retomadaDe([row('a', '2026-12-01', cheio), row('b', '2026-12-14', cheio, { archivedAt: new Date() })])?.eventId).toBe('a');
  });
  it('no mesmo dia vale o registrado por último, mesmo que um tenha hora e o outro não', () => {
    const a = row('a', '2026-12-14T15:00:00Z', cheio), b = row('b', '2026-12-14', cheio, { createdAt: new Date('2026-12-14T18:00:00Z') });
    expect(retomadaDe([a, b])?.eventId).toBe('b');
    expect(retomadaDe([b, a])?.eventId).toBe('b');
  });
  it('quem já vinha de antes guarda a primeira data; o novo usa a do check-in', () => {
    const retomados = [
      { lista: 'PEDIDO', texto: 'P', desde: '2026-10-01', estado: 'CONTINUA' }, { lista: 'COMBINADO', texto: 'feito', desde: '2026-09-01', estado: 'FEITO' },
      { lista: 'COMBINADO', texto: 'C', desde: '2026-11-01', estado: 'CONTINUA' },
    ];
    expect(retomadaDe([row('a', '2026-12-14', { pedidos: ['P'], combinados: ['C', 'novo'], retomados })])?.itens.map((x) => x.desde)).toEqual(['2026-10-01', '2026-11-01', '2026-12-14']);
  });
  it('dado antigo ou estranho não quebra', () => {
    expect(retomadaDe([row('a', '2026-12-14', null)])).toBeNull();
    expect(retomadaDe([row('a', '2026-12-14', { pedidos: 'x', combinados: [null, ' ', 'ok'] })])?.itens).toEqual([{ lista: 'COMBINADO', i: 2, texto: 'ok', desde: '2026-12-14' }]);
  });
});

describe('aplicarMarcas', () => {
  const itens = retomadaDe([row('b', '2026-12-14', cheio)])!.itens;
  it('sem marca, tudo continua', () => {
    const r = aplicarMarcas(itens, [])!;
    expect(r.every((x) => x.estado === 'CONTINUA')).toBe(true);
    expect(continuam(r, 'COMBINADO')).toEqual(['Testar', 'Escrever']);
  });
  it('recusa item que não existe e item repetido', () => {
    expect(aplicarMarcas(itens, [{ lista: 'PEDIDO', i: 1, estado: 'FEITO' }])).toBeNull();
    expect(aplicarMarcas(itens, [{ lista: 'PEDIDO', i: 0, estado: 'FEITO' }, { lista: 'PEDIDO', i: 0, estado: 'CONTINUA' }])).toBeNull();
  });
});

describe('POST /api/people/[personId]/events · check-in', () => {
  const post = (extra: object = {}) => POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ type: 'CHECKIN', title: 'Conversa', date: '2026-12-28', ...extra }) }), { params: Promise.resolve({ personId: 'pe1' }) });
  beforeEach(() => { s.me = { id: 'ana', role: 'MANAGER' }; s.rows = [row('b', '2026-12-14', cheio)]; s.seq = 0; s.ordem = []; });

  it('C2 e C3: grava o resultado de cada item, e só o que continua volta no seguinte', async () => {
    const r = await post({ pedidos: ['Novo'], retoma: { eventId: 'b', itens: [{ lista: 'COMBINADO', i: 0, estado: 'FEITO' }, { lista: 'COMBINADO', i: 1, estado: 'NAO_VALE' }] } });
    expect(r.status).toBe(201);
    const { data } = s.rows.at(-1);
    expect(data).toMatchObject({ retomaDe: 'b', pedidos: ['Mentoria', 'Novo'], combinados: [] });
    expect(data.retomados.map((x: any) => x.estado)).toEqual(['CONTINUA', 'FEITO', 'NAO_VALE']);
    expect(data).not.toHaveProperty('retoma');
    expect(retomadaDe(s.rows)?.itens.map((x) => [x.texto, x.desde])).toEqual([['Mentoria', '2026-12-14'], ['Novo', '2026-12-28']]);
  });
  it('sem `retoma` tudo continua; o limite de 20 conta só os novos', async () => {
    const novos = Array.from({ length: 20 }, (_, i) => `n${i}`);
    expect((await post({ combinados: novos })).status).toBe(201);
    expect(s.rows.at(-1).data.combinados).toEqual(['Testar', 'Escrever', ...novos]);
    expect((await post({ combinados: [...novos, 'x'] })).status).toBe(400);
  });
  it('sem nada a retomar, o check-in é gravado como antes', async () => {
    s.rows = [];
    expect((await post({ pedidos: ['P'] })).status).toBe(201);
    expect(s.rows[0].data).toEqual({ body: '', pedidos: ['P'], radar: [], combinados: [], proximo: [] });
  });
  it('409 se saiu outro check-in; 400 em item inexistente, repetido ou estado inválido; nada é gravado', async () => {
    const r = await post({ retoma: { eventId: 'antigo', itens: [] } });
    expect([r.status, (await r.json()).error]).toEqual([409, 'Saiu um check-in novo enquanto você escrevia. Confira o que ficou em aberto.']);
    const feito = { lista: 'PEDIDO', i: 0, estado: 'FEITO' };
    for (const itens of [[{ ...feito, i: 9 }], [feito, feito], [{ ...feito, estado: 'X' }], [{ ...feito, i: -1 }]]) expect((await post({ retoma: { eventId: 'b', itens } })).status).toBe(400);
    expect(s.rows).toHaveLength(1);
  });
  it('trava a pessoa antes de ler o último check-in', async () => {
    await post();
    expect(s.ordem).toEqual(['trava', 'leitura']);
  });
  it('a própria pessoa e outro IC recebem 403; de fora, 404; sem sessão, 401', async () => {
    for (const [me, status] of [[{ id: 'bia', role: 'IC' }, 403], [{ id: 'teo', role: 'IC' }, 403], [{ id: 'fora', role: 'MANAGER' }, 404], [null, 401]] as const) {
      s.me = me;
      expect((await post()).status).toBe(status);
    }
    expect(s.rows).toHaveLength(1);
  });
});
