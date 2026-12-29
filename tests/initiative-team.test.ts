import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Participantes, conversa e encerramento: as rotas reais contra um banco em memória, com uma transação por vez.
const s = vi.hoisted(() => ({ user: null as any, t: {} as Record<string, any[]>, seq: 0, notas: [] as any[] }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/notifications/notify', () => ({ notify: async (build: any) => { const n = await build(); if (n?.userId && n.userId !== n.actor.id) s.notas.push(n); } }));
vi.mock('@/lib/db', () => {
  const rel: Record<string, (r: any) => any> = {
    person: (r) => s.t.person.find((p) => p.id === r.personId), project: (r) => ({ id: r.projectId, ownerId: 'dono', deletedAt: null, persons: s.t.person.filter((p) => p.projectId === r.projectId) }),
    play: (r) => r.play, projectsOwned: (r) => (r.id === 'dono' ? [{ id: 'p1' }] : []), persons: (r) => r.persons ?? s.t.person.filter((p) => (r.ownerId ? p.projectId === r.id : p.userId === r.id)),
  };
  const get = (r: any, k: string) => (r[k] !== undefined ? r[k] : rel[k]?.(r) ?? null);
  const fits = (r: any, w: any): boolean => !!r && Object.entries(w ?? {}).every(([k, v]: any) => {
    if (v === undefined) return true;
    if (k === 'OR') return v.some((x: any) => fits(r, x));
    const x = get(r, k);
    if (v === null || typeof v !== 'object') return x === v;
    if ('in' in v) return v.in.includes(x);
    if ('not' in v) return x !== v.not;
    if ('some' in v) return x.some((y: any) => fits(y, v.some));
    return fits(x, v);
  });
  const out = (r: any) => ({ reportsTo: [], ...r, ...(r.personId && { person: rel.person(r) }), _count: { links: r.links ?? 0 } });
  const model = (m: string) => {
    const rows = () => (s.t[m] ??= []);
    const add = (data: any) => { const { participants, doubts: _, ...d } = data; const r = { id: `${m}-${++s.seq}`, createdAt: new Date(2026, 0, 1, 0, 0, s.seq), ...d }; if (m !== 'person') r.deletedAt ??= null; rows().push(r); for (const p of participants?.create ?? []) s.t.initiativeParticipant.push({ initiativeId: r.id, deliveryId: null, ...p }); return r; };
    const set = (w: any, data: any) => { const hit = rows().filter((r) => fits(r, w)); hit.forEach((r) => Object.assign(r, data)); return { count: hit.length }; };
    return {
      findMany: async ({ where, take, distinct }: any) => rows().filter((r) => fits(r, where)).filter((r, i, a) => !distinct || a.findIndex((x) => x[distinct[0]] === r[distinct[0]]) === i).slice(0, take).map(out),
      findFirst: async ({ where }: any) => { const r = rows().find((x) => fits(x, where)); return r ? out(r) : null; },
      findUnique: async ({ where }: any) => { const r = rows().find((x) => fits(x, where)); return r ? out(r) : null; },
      create: async ({ data }: any) => add(data), createMany: async ({ data }: any) => { data.forEach(add); },
      update: async ({ where, data }: any) => set(where, data), updateMany: async ({ where, data }: any) => set(where, data),
      deleteMany: async ({ where }: any) => { s.t[m] = rows().filter((r) => !fits(r, where)); },
    };
  };
  let last: Promise<unknown> = Promise.resolve();
  const db: any = new Proxy({}, { get: (_, k: string) => {
    if (k === '$transaction') return (f: any) => (last = last.catch(() => {}).then(() => f(db)));
    if (k === '$queryRaw') return async () => [];
    // a única gravação direta: a entrega entra na linha que já existia
    if (k === '$executeRaw') return async (_sql: any, people: string[], ids: string[], initiativeId: string) => people.forEach((p, n) => { Object.assign(s.t.initiativeParticipant.find((l) => l.initiativeId === initiativeId && l.personId === p)!, { deliveryId: ids[n], deliveryDate: null }); });
    return model(k);
  } });
  return { db };
});

import { POST as criar } from '@/app/api/projects/[id]/initiatives/route';
import * as close from '@/app/api/initiatives/[id]/close/route';
import { PATCH as participantes } from '@/app/api/initiatives/[id]/participants/route';
import * as comments from '@/app/api/initiatives/[id]/comments/route';
import { DELETE as apagar } from '@/app/api/initiatives/[id]/comments/[commentId]/route';
import { renomearEntregas, soltarEntregas } from '@/lib/initiativeDelivery';
import { db } from '@/lib/db';
import { conversaDoCaminho, conversaDoContexto, lerConversa } from '@/lib/initiativeThreads';

const uid = (n: number) => `3f2b8c1e-6d4a-4b7e-9c55-0a1b2c3d4e0${n}`;
const ANA = uid(1), BRUNO = uid(2), CAIO = uid(3), FORA = uid(4), SAIU = uid(5);
const req = (body: unknown = {}, url = 'http://x/api') => new Request(url, { method: 'POST', body: JSON.stringify(body) });
const at = <T extends object>(v: T) => ({ params: Promise.resolve(v) });
const como = (id: string, name = id) => { s.user = { id, name, role: 'IC' }; };
const i1 = at({ id: 'i1' });
/** Cada pedido acontece em um instante próprio, como na vida real. */
const passa = (ms = 1000) => vi.setSystemTime(Date.now() + ms);
const editar = async (add: string[], remove: string[] = []) => { passa(); const r = await participantes(req({ add, remove }), i1); return [r.status, (await r.json()).error]; };
const fechar = async (participants: string[], x: object = {}) => { passa(); return (await close.POST(req({ outcome: 'ENTREGUE', participants, delivery: 'Cadastro', result: 'VEIO', impact: '+10%', ...x }), i1)).status; };
const reabrir = () => { passa(); return close.DELETE(req(), i1); };
const linhas = (id = 'i1') => s.t.initiativeParticipant.filter((l) => l.initiativeId === id).map((l) => l.personId).sort();
const ativas = (personId: string) => s.t.delivery.filter((d) => d.personId === personId && !d.deletedAt);
const comentar = async (text: string, thread = 'INICIATIVA', id = 'i1') => { const r = await comments.POST(req({ thread, text }), at({ id })); return { status: r.status, ...(await r.json()) }; };
const recebeu = (kind: string) => s.notas.filter((n) => n.meta?.kind === kind).map((n) => n.userId).sort();

afterEach(() => { vi.useRealTimers(); });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-29T12:00:00Z') });
  const pessoa = (id: string, userId: string | null, projectId = 'p1', deletedAt: Date | null = null) => ({ id, userId, projectId, deletedAt, name: userId ?? id, avatar: null });
  Object.assign(s, { seq: 0, notas: [], t: {
    person: [pessoa(ANA, 'ana'), pessoa(BRUNO, 'bruno'), pessoa(CAIO, null), pessoa(FORA, 'fora', 'p2'), pessoa(SAIU, 'saiu', 'p1', new Date())],
    user: ['ana', 'bruno', 'fora', 'saiu', 'dono'].map((id) => ({ id, name: id, blockedAt: null })), project: [{ id: 'p1', ownerId: 'dono', deletedAt: null }],
    initiative: [{ id: 'i1', projectId: 'p1', product: 'X', status: 'ABERTA', closeOutcome: null, closeDelivery: null, closeImpact: null, createdById: 'dono' }, { id: 'i2', projectId: 'p1', product: 'Y', status: 'ABERTA' }],
    responseCard: [{ id: 'c1', decision: null, play: { initiativeId: 'i1', toolId: 'jtbd' } }],
    initiativeParticipant: [], delivery: [], initiativeComment: [], draft: [],
  } });
  como('ana');
});

describe('chave da conversa', () => {
  it('monta e lê; o que não existe é nulo', () => {
    expect(lerConversa('INICIATIVA')).toEqual({ tipo: 'INICIATIVA' });
    expect(lerConversa(conversaDoContexto('FLUXO'))).toEqual({ tipo: 'CONTEXTO', kind: 'FLUXO' });
    expect(lerConversa(conversaDoCaminho('c-1'))).toEqual({ tipo: 'CAMINHO', cardId: 'c-1' });
    for (const x of [null, '', 'OUTRA', 'CONTEXTO:X', 'CONTEXTO:', 'CAMINHO:', 'CAMINHO:a b', 'CAMINHO:a&x=1', 'CAMINHO:a\n', ['INICIATIVA']]) expect(lerConversa(x)).toBeNull();
  });
});

describe('criar com participantes', () => {
  const nova = async (body: object) => { const r = await criar(req({ product: 'Z', ...body }), at({ id: 'p1' })); return { status: r.status, d: await r.json() }; };
  it('sem o campo, entra quem cria; lista vazia é respeitada; dono sem carta no time não entra', async () => {
    expect(linhas((await nova({})).d.initiative.id)).toEqual([ANA]);
    expect(linhas((await nova({ participants: [] })).d.initiative.id)).toEqual([]);
    como('dono'); expect(linhas((await nova({})).d.initiative.id)).toEqual([]);
  });
  it('avisa quem foi chamado, menos quem cria; o manager chamado recebe só esse aviso', async () => {
    s.t.person.push({ id: uid(6), userId: 'dono', projectId: 'p1', deletedAt: null, name: 'Dono' });
    await nova({ participants: [ANA, BRUNO, uid(6)] });
    expect(s.notas.map((n) => [n.userId, n.meta?.kind])).toEqual([['bruno', 'PARTICIPANTE'], ['dono', 'PARTICIPANTE']]);
    s.notas = []; await nova({ participants: [ANA, BRUNO] });
    expect(s.notas.map((n) => [n.userId, n.meta?.kind])).toEqual([['bruno', 'PARTICIPANTE'], ['dono', undefined]]);
  });
  it('alguém de outro projeto, ou que saiu: 400 sem gravar', async () => {
    for (const x of [FORA, SAIU]) expect(await nova({ participants: [ANA, x] })).toEqual({ status: 400, d: { error: 'Alguém da lista não está mais no projeto. Confira quem participa.' } });
    expect((await nova({ participants: [ANA, ANA] })).status).toBe(400);
    expect([s.t.initiative.length, s.t.initiativeParticipant.length, s.notas.length]).toEqual([2, 0, 0]);
  });
});

describe('editar participantes', () => {
  it('só avisa quem entrou agora, e nunca quem salva', async () => {
    await editar([ANA]); await editar([ANA, BRUNO, CAIO]);
    expect(linhas()).toEqual([ANA, BRUNO, CAIO]);
    expect(recebeu('PARTICIPANTE')).toEqual(['bruno']);
  });
  it('duas pessoas ao mesmo tempo não se desfazem', async () => {
    await editar([ANA]);
    await Promise.all([editar([BRUNO]), editar([CAIO], [ANA]), editar([BRUNO])]);
    expect(linhas()).toEqual([BRUNO, CAIO]);
    expect(recebeu('PARTICIPANTE')).toEqual(['bruno']);
  });
  it('recusa quem é de outro projeto sem gravar nada, e a mesma pessoa nas duas listas', async () => {
    await editar([BRUNO]);
    expect(await editar([ANA, FORA], [BRUNO])).toEqual([400, 'Alguém da lista não está mais no projeto. Confira quem participa.']);
    expect((await editar([ANA], [ANA]))[0]).toBe(400);
    expect(linhas()).toEqual([BRUNO]);
  });
  it('tirar quem não está não faz nada', async () => { expect((await editar([], [CAIO]))[0]).toBe(200); });
  it('401 sem sessão e 404 para outro projeto', async () => {
    como('fora'); expect((await editar([ANA]))[0]).toBe(404);
    s.user = null; expect((await editar([ANA]))[0]).toBe(401);
    expect(linhas()).toEqual([]);
  });
});

describe('encerrar com participantes desde o começo', () => {
  beforeEach(async () => { await editar([ANA, BRUNO]); });
  it('recebem a entrega na linha que já tinham, uma só vez', async () => {
    await fechar([ANA, BRUNO]);
    expect(linhas()).toEqual([ANA, BRUNO]);
    expect(s.t.initiativeParticipant.map((l) => l.deliveryId)).toEqual([ativas(ANA)[0].id, ativas(BRUNO)[0].id]);
    await reabrir(); await fechar([ANA, BRUNO]);
    expect([ativas(ANA).length, ativas(BRUNO).length]).toEqual([1, 1]);
  });
  it('quem já tem a sua não recebe outra', async () => {
    await editar([], [ANA]); s.t.delivery.push({ id: 'minha', personId: ANA, initiativeId: 'i1', title: 'Minha', deletedAt: null });
    await editar([ANA]); await fechar([ANA, BRUNO]);
    expect([ativas(ANA).map((d) => d.title), ativas(BRUNO).length]).toEqual([['Minha'], 1]);
  });
  it('cancelar mantém os participantes, tira a entrega intocada e deixa a mexida; finalizar de novo devolve uma só', async () => {
    await fechar([ANA, BRUNO]); ativas(BRUNO)[0].role = 'Prototipei';
    await reabrir(); await fechar([], { outcome: 'CANCELADA' });
    expect(linhas()).toEqual([ANA, BRUNO]);
    expect(ativas(ANA)).toEqual([]);
    expect(ativas(BRUNO)).toMatchObject([{ role: 'Prototipei', title: 'Cadastro', impact: '+10%' }]);
    expect(s.t.initiativeParticipant.map((l) => l.deliveryId)).toEqual([null, ativas(BRUNO)[0].id]);
    await reabrir(); await fechar([ANA, BRUNO], { delivery: 'Outro', impact: 'Outro' });
    expect(ativas(ANA)).toMatchObject([{ title: 'Outro' }]);
    expect(ativas(BRUNO)).toMatchObject([{ role: 'Prototipei', title: 'Cadastro', impact: '+10%' }]);
  });
  it('cancelar de primeira tira as entregas em andamento e ninguém da iniciativa', async () => {
    expect(await fechar([], { outcome: 'CANCELADA' })).toBe(200);
    expect([linhas(), ativas(ANA), ativas(BRUNO)]).toEqual([[ANA, BRUNO], [], []]);
  });
  it('quem tirou do perfil não recebe de novo: nem cancelando, nem saindo e voltando à mesa', async () => {
    await fechar([ANA, BRUNO]); Object.assign(ativas(ANA)[0], { deletedAt: new Date(), updatedById: 'ana' });
    await reabrir(); await fechar([], { outcome: 'CANCELADA' }); await reabrir(); await fechar([ANA, BRUNO]);
    expect(ativas(ANA)).toEqual([]);
    await reabrir(); await editar([], [ANA]); await editar([ANA]); await fechar([ANA, BRUNO]);
    expect(ativas(ANA)).toEqual([]);
  });
  it('sair dos participantes leva só a entrega intocada; voltar e finalizar devolve', async () => {
    await fechar([ANA, BRUNO]); ativas(BRUNO)[0].impact = 'Meu'; await reabrir();
    await editar([], [ANA, BRUNO]);
    expect([linhas(), ativas(ANA).length, ativas(BRUNO).length]).toEqual([[], 0, 1]);
    await editar([ANA, BRUNO]); await fechar([ANA, BRUNO]);
    expect([ativas(ANA).length, ativas(BRUNO).map((d) => d.impact)]).toEqual([1, ['Meu']]);
  });
  it('desmarcar no encerramento tira da iniciativa; quem saiu do projeto fica como estava', async () => {
    s.t.person.find((p) => p.id === BRUNO).deletedAt = new Date();
    await fechar([]);
    expect(linhas()).toEqual([BRUNO]);
  });
});

describe('a entrega em andamento, do começo ao fim', () => {
  const linha = (personId: string) => s.t.initiativeParticipant.find((l) => l.personId === personId);
  const DIA = 86_400_000, nota = (kind: string) => s.notas.filter((n) => n.type === 'ENTREGA' && n.meta?.kind === kind).map((n) => [n.userId, n.title]);
  const cancelar = () => fechar([], { outcome: 'CANCELADA' });
  it('nasce ao criar e ao ser marcado, com o nome da iniciativa e sem Novidade de entrega; marcar de novo não repete', async () => {
    const r = await criar(req({ product: 'Z', participants: [ANA, BRUNO] }), at({ id: 'p1' })), { initiative } = await r.json();
    for (const p of [ANA, BRUNO]) expect(ativas(p)).toMatchObject([{ title: 'Z', status: 'EM_ANDAMENTO', initiativeId: initiative.id }]);
    expect([ativas(CAIO), s.notas.filter((n) => n.type === 'ENTREGA')]).toEqual([[], []]);
    await Promise.all([editar([CAIO]), editar([CAIO]), editar([CAIO])]);
    expect(ativas(CAIO)).toMatchObject([{ title: 'X', status: 'EM_ANDAMENTO' }]);
  });
  it('se a entrega não pode ser criada, a rota falha dentro da transação da iniciativa', async () => {
    const antes = s.t.initiative.length; s.t.delivery = new Proxy([], { get: () => { throw new Error('banco fora'); } });
    await expect(criar(req({ product: 'Z', participants: [ANA] }), at({ id: 'p1' }))).rejects.toThrow('banco fora');
    expect([s.t.initiative.length - antes, s.notas]).toEqual([1, []]); // a volta atrás é do banco: e2e/iniciativa-como-entrega.mjs
  });
  it('finalizar completa a mesma entrega, com a data do dia, e avisa quem não finalizou, uma vez só', async () => {
    await editar([ANA, BRUNO]); const id = ativas(BRUNO)[0].id; passa(3 * DIA); await fechar([ANA, BRUNO, CAIO]);
    expect(ativas(BRUNO)).toMatchObject([{ id, status: 'ENTREGUE', title: 'Cadastro', impact: '+10%', date: new Date() }]);
    expect(linha(BRUNO).deliveryDate).toEqual(new Date()); expect(linha(CAIO).deliveryDate ?? null).toBeNull();
    expect([nota('CONCLUIDA'), nota('INICIATIVA'), ativas(CAIO).length]).toEqual([[['bruno', 'Cadastro']], [], 1]);
    await reabrir(); expect(ativas(BRUNO)[0].status).toBe('ENTREGUE'); await fechar([ANA, BRUNO, CAIO]);
    expect([nota('CONCLUIDA').length, ativas(BRUNO).length]).toEqual([1, 1]);
    await reabrir(); await editar([], [BRUNO]); expect(ativas(BRUNO)).toEqual([]); // depois de concluída, a data gravada pela Coops não conta como mexida
  });
  it('iniciativa aberta antes disto: participante sem entrega recebe a dela ao finalizar; encerrada antes disto, a intocada sai ao cancelar', async () => {
    s.t.initiativeParticipant.push({ initiativeId: 'i1', personId: BRUNO, deliveryId: null, deliveryDate: null });
    await editar([BRUNO]); expect(ativas(BRUNO)).toEqual([]);
    await fechar([BRUNO]); expect([ativas(BRUNO).length, nota('INICIATIVA')]).toEqual([1, [['bruno', 'Cadastro']]]);
    await reabrir(); await cancelar(); expect(ativas(BRUNO)).toEqual([]);
  });
  it('cancelar pausa a completada, e reabrir devolve as duas; a que a própria pessoa pausou segue pausada', async () => {
    await editar([ANA, BRUNO, CAIO]); ativas(BRUNO)[0].role = 'Pesquisa'; Object.assign(ativas(CAIO)[0], { status: 'PAUSADA', updatedById: 'caio' });
    await cancelar(); expect([ativas(ANA).length, ativas(BRUNO)[0].status, ativas(CAIO)[0].status]).toEqual([0, 'PAUSADA', 'PAUSADA']);
    await Promise.all([reabrir(), reabrir()]);
    expect([ativas(ANA), ativas(BRUNO), ativas(CAIO)].map((l) => l.map((d) => d.status))).toEqual([['EM_ANDAMENTO'], ['EM_ANDAMENTO'], ['PAUSADA']]);
    await cancelar(); await reabrir(); expect(ativas(ANA)).toHaveLength(1);
  });
  it('editar a entrega que o cancelamento pausou não a prende: reabrir devolve, e finalizar conclui', async () => {
    await editar([BRUNO]); ativas(BRUNO)[0].role = 'Pesquisa'; await cancelar(); expect(linha(BRUNO).deliveryPaused).toBe(true);
    Object.assign(ativas(BRUNO)[0], { impact: 'Aprendi', updatedById: 'bruno' }); await reabrir();
    expect([ativas(BRUNO)[0], linha(BRUNO).deliveryPaused]).toMatchObject([{ status: 'EM_ANDAMENTO', impact: 'Aprendi', role: 'Pesquisa' }, false]);
    await fechar([BRUNO]); expect(ativas(BRUNO)).toMatchObject([{ status: 'ENTREGUE', impact: 'Aprendi' }]);
  });
  it('a marca de pausada vale para um cancelamento só, e não muda o estado que a pessoa escolheu', async () => {
    await editar([ANA, BRUNO]); for (const p of [ANA, BRUNO]) ativas(p)[0].role = 'Pesquisa';
    await cancelar(); Object.assign(ativas(ANA)[0], { status: 'ENTREGUE', updatedById: 'ana' }); await reabrir();
    expect([ativas(ANA)[0].status, linha(ANA).deliveryPaused, ativas(BRUNO)[0].status]).toEqual(['ENTREGUE', false, 'EM_ANDAMENTO']);
    Object.assign(ativas(BRUNO)[0], { status: 'PAUSADA', updatedById: 'bruno' }); await cancelar(); await reabrir(); // agora quem pausou foi ele
    expect(ativas(BRUNO)[0].status).toBe('PAUSADA');
  });
  it('quem tirou do perfil não recebe de novo ao reabrir uma cancelada', async () => {
    await editar([ANA, BRUNO]); Object.assign(ativas(ANA)[0], { deletedAt: new Date(), updatedById: 'ana' });
    await cancelar(); await reabrir(); expect([ativas(ANA).length, ativas(BRUNO).length]).toEqual([0, 1]);
  });
  it('renomearEntregas: só o título que ainda é o da iniciativa, e só em andamento', async () => {
    await editar([ANA, BRUNO, CAIO]); ativas(BRUNO)[0].title = 'Meu'; ativas(CAIO)[0].status = 'ENTREGUE'; s.t.delivery.push({ id: 'minha', personId: ANA, initiativeId: 'i1', title: 'X', status: 'EM_ANDAMENTO', deletedAt: null });
    await renomearEntregas(db as never, 'i1', 'X', 'N'.repeat(200));
    expect([ANA, BRUNO, CAIO].map((p) => ativas(p).map((d) => d.title))).toEqual([['N'.repeat(160), 'X'], ['Meu'], ['X']]);
    s.t.initiative[0].product = 'N'.repeat(200); await fechar([ANA, BRUNO, CAIO]); expect(ativas(ANA)[0].title).toBe('Cadastro'); // o nome novo segue sendo o da Coops
  });
  it('soltarEntregas: a intocada sai e volta na lista, a completada pausa, a concluída e a própria ficam', async () => {
    await editar([ANA]); await fechar([ANA]); await reabrir(); await editar([BRUNO, CAIO]); ativas(CAIO)[0].impact = 'Meu'; s.t.delivery.push({ id: 'minha', personId: BRUNO, initiativeId: 'i1', title: 'Minha', status: 'EM_ANDAMENTO', deletedAt: null });
    const id = ativas(BRUNO)[0].id;
    expect(await soltarEntregas(db as never, 'i1')).toEqual([id]);
    expect([ANA, BRUNO, CAIO].map((p) => ativas(p).map((d) => d.status))).toEqual([['ENTREGUE'], ['EM_ANDAMENTO'], ['PAUSADA']]);
    expect([ativas(BRUNO)[0].id, await soltarEntregas(db as never, 'nao-existe')]).toEqual(['minha', []]);
  });
});

describe('conversa', () => {
  it('grava, lista em ordem e conta só o necessário de quem escreveu', async () => {
    const r = await comentar('  <b>Oi</b>  ', 'CONTEXTO:FLUXO');
    expect(r).toMatchObject({ status: 201, comment: { author: 'ana', mine: true, text: '<b>Oi</b>' } });
    como('bruno'); await comentar('Concordo', 'CONTEXTO:FLUXO'); await comentar('Outra conversa');
    const lista = (await (await comments.GET(new Request('http://x/api?thread=CONTEXTO:FLUXO'), i1)).json()).comments;
    expect(lista.map((c: any) => [c.author, c.mine, c.text])).toEqual([['ana', false, '<b>Oi</b>'], ['bruno', true, 'Concordo']]);
    expect(Object.keys(lista[0]).sort()).toEqual(['author', 'createdAt', 'id', 'mine', 'text']);
  });
  it('recusa vazio, texto longo e conversa de outra iniciativa', async () => {
    expect(await comentar('  ')).toMatchObject({ status: 400, error: 'Escreva o comentário para enviar.' });
    expect(await comentar('a'.repeat(1001))).toMatchObject({ status: 400, error: 'O comentário pode ter até 1.000 caracteres.' });
    for (const [t, id] of [['CONTEXTO:X', 'i1'], ['CAMINHO:c1', 'i2'], ['CAMINHO:nao', 'i1']]) expect((await comentar('oi', t, id)).status).toBe(400);
    for (const q of ['', '?thread=CAMINHO:nao']) expect((await comments.GET(new Request(`http://x/api${q}`), i1)).status).toBe(400);
    expect((await comentar('oi', 'CAMINHO:c1')).status).toBe(201);
    expect(s.t.initiativeComment).toHaveLength(1);
  });
  it('só quem escreveu apaga; de outra iniciativa ou inexistente, 404; de fora, 404', async () => {
    const { comment } = await comentar('oi'), del = async (id: string, commentId: string) => (await apagar(req(), at({ id, commentId }))).status;
    como('bruno'); expect(await del('i1', comment.id)).toBe(403);
    como('fora'); expect([await del('i1', comment.id), (await comentar('oi')).status]).toEqual([404, 404]);
    como('ana'); expect([await del('i2', comment.id), await del('i1', 'x'), await del('i1', comment.id), await del('i1', comment.id)]).toEqual([404, 404, 200, 404]);
  });
  it('avisa participantes, quem abriu sem ser do time e quem já comentou ali; nunca com o texto', async () => {
    await editar([ANA, CAIO]); s.notas = [];
    como('bruno'); await comentar('SEGREDO');
    expect(recebeu('COMENTARIO')).toEqual(['ana', 'dono']);
    expect(JSON.stringify(s.notas)).not.toContain('SEGREDO');
    s.notas = []; como('ana'); await comentar('oi');
    expect(recebeu('COMENTARIO')).toEqual(['bruno', 'dono']);
    s.notas = []; await comentar('oi', 'CONTEXTO:FLUXO');
    expect(recebeu('COMENTARIO')).toEqual(['dono']);
    expect(s.notas[0].meta.thread).toBe('CONTEXTO:FLUXO');
  });
  it('quem abriu e é do time só recebe se participa; quem perdeu o acesso não recebe', async () => {
    s.t.initiative[0].createdById = 'bruno';
    s.t.initiativeComment.push({ id: 'c0', initiativeId: 'i1', thread: 'INICIATIVA', authorId: 'saiu', authorName: 'saiu', text: 'x', createdAt: new Date() });
    await comentar('oi');
    expect(s.notas).toEqual([]);
  });
});
