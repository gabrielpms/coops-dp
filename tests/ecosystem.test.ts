import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const s = vi.hoisted(() => ({ user: null as any, product: null as any, card: null as any, names: [] as string[], project: null as any }));
const db = vi.hoisted(() => {
  const d: any = {
    project: { findFirst: vi.fn(async () => s.project), findUnique: vi.fn(async () => ({ cycleMonths: 6 })) },
    draft: { deleteMany: vi.fn(async () => ({})) },
    ecoProduct: { findFirst: vi.fn(async () => s.product), findMany: vi.fn(async () => s.names.map((name) => ({ name }))), create: vi.fn(async () => ({ id: 'novo' })), update: vi.fn(async () => ({})) },
    ecoCard: { findFirst: vi.fn(async () => s.card), create: vi.fn(async () => ({ id: 'c1' })), update: vi.fn(async () => ({})), updateMany: vi.fn(async () => ({ count: s.card ? 1 : 0 })) },
    ecoDeckSeen: { upsert: vi.fn(async () => ({})) },
    $queryRaw: vi.fn(async () => []),
  };
  d.$transaction = vi.fn(async (f: any) => f(d));
  return d;
});
vi.mock('@/lib/db', () => ({ db }));
vi.mock('@/lib/session', () => ({ sessionUser: vi.fn(async () => s.user) }));

import { ECO_DECKS, ECO_RULES } from '@/lib/ecosystem';
import { ecoCardSchema, ecoProductSchema } from '@/lib/validation';
import { loadProduct } from '@/lib/ecosystemData';
import { currentCycleFor } from '@/lib/cycles';
import { POST as createProduct } from '@/app/api/projects/[id]/products/route';
import { DELETE as delProduct, PATCH as editProduct } from '@/app/api/products/[productId]/route';
import { POST as createCard } from '@/app/api/products/[productId]/cards/route';
import { DELETE as delCard, PATCH as editCard } from '@/app/api/products/[productId]/cards/[cardId]/route';
import { POST as seen } from '@/app/api/products/[productId]/decks/[deck]/seen/route';

const prod = { name: 'Conta', tagline: 'Oi', stage: 'Descoberta', color: 'lilas', decks: ['dims', 'visao', 'visao'] };
const full = { title: 'T', description: 'D', kind: '', level: '', value: '42%', target: '55%', direction: 'cai', scoreNow: 3, scoreTarget: 5 };
const cardOf = (deck: (typeof ECO_DECKS)[number], over = {}) => ({ ...full, deck, kind: ECO_RULES[deck].kinds?.[0] ?? 'x', level: ECO_RULES[deck].levels?.[0] ?? 'x', ...over });
const req = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });
const ctx = (p: object) => ({ params: Promise.resolve(p) }) as any;
const message = (schema: any, v: unknown) => schema.safeParse(v).error?.issues[0].message;

beforeEach(() => {
  vi.clearAllMocks();
  s.user = { id: 'u1', role: 'MANAGER' }; s.project = { id: 'p1', name: 'P' }; s.names = [];
  s.product = { id: 'e1', projectId: 'p1', decks: ['visao', 'dims'] }; s.card = { deck: 'visao' };
});

describe('validação do ecossistema', () => {
  it('produto: decks sem repetição e na ordem; exige nome, deck, momento e cor válidos', () => {
    expect(ecoProductSchema.parse(prod).decks).toEqual(['visao', 'dims']);
    expect(message(ecoProductSchema, { ...prod, name: '  ' })).toMatch(/nome/);
    expect(message(ecoProductSchema, { ...prod, decks: [] })).toBe('Ligue pelo menos um deck.');
    for (const bad of [{ decks: ['outro'] }, { stage: 'x' }, { color: 'preto' }, { name: 'a'.repeat(81) }, { tagline: 'a'.repeat(161) }]) expect(ecoProductSchema.safeParse({ ...prod, ...bad }).success).toBe(false);
  });
  it.each(ECO_DECKS)('carta de %s guarda só os campos do deck', (deck) => {
    const r = ECO_RULES[deck], c = ecoCardSchema.parse(cardOf(deck));
    expect(c).toEqual({ deck, title: 'T', description: 'D', kind: r.kinds?.[0] ?? '', level: r.levels?.[0] ?? '', value: r.value ? '42%' : '', target: r.target ? '55%' : '', direction: deck === 'indicadores' ? 'cai' : '', scoreNow: r.score ? 3 : null, scoreTarget: r.score ? 5 : null });
  });
  it('direção: aceita sobe, cai e vazio, recusa o resto, e ausente continua ausente', () => {
    for (const direction of ['', 'sobe', 'cai']) expect(ecoCardSchema.parse(cardOf('indicadores', { direction })).direction).toBe(direction);
    for (const direction of ['desce', 'CAI', null, 1]) expect(message(ecoCardSchema, cardOf('indicadores', { direction }))).toBe('Escolha se ele melhora subindo ou caindo.');
    expect(ecoCardSchema.parse(cardOf('indicadores', { direction: undefined })).direction).toBeUndefined();
  });
  it('carta: recusa opção de outro deck, notas fora de 1 a 5 e textos longos', () => {
    expect(ecoCardSchema.safeParse(cardOf('visao', { kind: 'Gap' })).success).toBe(false);
    expect(ecoCardSchema.safeParse(cardOf('apostas', { level: 'Alto' })).success).toBe(false);
    for (const scoreNow of [0, 6, 2.5, null]) expect(ecoCardSchema.safeParse(cardOf('dims', { scoreNow })).success).toBe(false);
    expect(ecoCardSchema.safeParse(cardOf('visao', { scoreNow: 0 })).success).toBe(true);
    for (const bad of [{ title: ' ' }, { title: 'a'.repeat(141) }, { description: 'a'.repeat(2001) }, { value: 'a'.repeat(61) }, { target: 'a'.repeat(61) }]) expect(ecoCardSchema.safeParse(cardOf('indicadores', bad)).success).toBe(false);
  });
});

describe('permissões', () => {
  const calls = () => [
    createProduct(req(prod), ctx({ id: 'p1' })), editProduct(req(prod), ctx({ productId: 'e1' })), delProduct(req({}), ctx({ productId: 'e1' })),
    createCard(req(cardOf('visao')), ctx({ productId: 'e1' })), editCard(req(cardOf('visao')), ctx({ productId: 'e1', cardId: 'c1' })), delCard(req({}), ctx({ productId: 'e1', cardId: 'c1' })),
  ];
  const see = () => seen(req({}), ctx({ productId: 'e1', deck: 'visao' }));
  const statuses = async (p: Promise<Response>[]) => (await Promise.all(p)).map((r) => r.status);
  const untouched = () => { for (const f of [db.ecoProduct.create, db.ecoProduct.update, db.ecoCard.create, db.ecoCard.update, db.ecoCard.updateMany]) expect(f).not.toHaveBeenCalled(); };

  it('sem sessão: 401', async () => { s.user = null; expect(await statuses([...calls(), see()])).toEqual(Array(7).fill(401)); untouched(); });
  it('outro projeto: 404', async () => { s.project = null; s.product = null; expect(await statuses([...calls(), see()])).toEqual(Array(7).fill(404)); untouched(); });
  it('IC: 403 para escrever, mas marca o deck como visto', async () => {
    s.user = { id: 'u2', role: 'IC' };
    expect(await statuses(calls())).toEqual(Array(6).fill(403)); untouched();
    expect((await see()).status).toBe(200);
  });
  it('a busca do produto é limitada aos projetos da pessoa', async () => {
    await see();
    expect(db.ecoProduct.findFirst.mock.calls[0][0].where).toMatchObject({ id: 'e1', deletedAt: null, project: { deletedAt: null, OR: [{ ownerId: 'u1' }, { persons: { some: { userId: 'u1', deletedAt: null } } }] } });
  });
});

describe('gravação', () => {
  it('cria o produto e apaga o rascunho; nome repetido dá 409', async () => {
    const r = await createProduct(req(prod), ctx({ id: 'p1' }));
    expect(r.status).toBe(201); expect(await r.json()).toEqual({ product: { id: 'novo' } });
    expect(db.draft.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', scope: 'eco:product', entityId: 'p1' } });
    s.names = ['CONTA'];
    for (const x of [await createProduct(req(prod), ctx({ id: 'p1' })), await editProduct(req(prod), ctx({ productId: 'e1' }))]) {
      expect(x.status).toBe(409); expect((await x.json()).error).toBe('Já existe um produto com esse nome.');
    }
  });
  it('a carta nasce no ciclo do projeto e a edição não mexe nele', async () => {
    expect((await createCard(req({ ...cardOf('visao'), cycle: '1999-Q1' }), ctx({ productId: 'e1' }))).status).toBe(201);
    expect(db.ecoCard.create.mock.calls[0][0].data.cycle).toBe(currentCycleFor(6));
    expect(db.draft.deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1', scope: 'eco:visao', entityId: 'e1' } });
    expect((await editCard(req({ ...cardOf('visao'), cycle: '1999-Q1' }), ctx({ productId: 'e1', cardId: 'c1' }))).status).toBe(200);
    expect(db.ecoCard.update.mock.calls[0][0].data).not.toHaveProperty('cycle');
  });
  it('direção: grava no indicador, recusa a inválida, zera em outro deck e, ausente, não toca no campo', async () => {
    s.product.decks = ['visao', 'indicadores']; s.card = { deck: 'indicadores' };
    const post = (b: unknown) => createCard(req(b), ctx({ productId: 'e1' })), patch = (b: unknown) => editCard(req(b), ctx({ productId: 'e1', cardId: 'c1' }));
    for (const r of [await post(cardOf('indicadores', { direction: 'desce' })), await patch(cardOf('indicadores', { direction: 'desce' }))]) {
      expect(r.status).toBe(400); expect((await r.json()).error).toBe('Escolha se ele melhora subindo ou caindo.');
    }
    expect(db.ecoCard.create).not.toHaveBeenCalled(); expect(db.ecoCard.update).not.toHaveBeenCalled();
    expect((await post(cardOf('indicadores'))).status).toBe(201); expect((await post(cardOf('visao'))).status).toBe(201);
    expect((await post(cardOf('indicadores', { direction: undefined }))).status).toBe(201);
    expect(db.ecoCard.create.mock.calls.map((c: any) => c[0].data.direction)).toEqual(['cai', '', undefined]);
    expect((await patch(cardOf('indicadores', { direction: 'sobe' }))).status).toBe(200);
    expect((await patch(cardOf('indicadores', { direction: undefined }))).status).toBe(200);
    // para o Prisma, undefined é "não mexa neste campo"
    expect(db.ecoCard.update.mock.calls.map((c: any) => c[0].data.direction)).toEqual(['sobe', undefined]);
  });
  it('recusa carta em deck desligado, troca de deck, carta e deck inexistentes', async () => {
    expect((await createCard(req(cardOf('insights')), ctx({ productId: 'e1' }))).status).toBe(400);
    expect((await editCard(req(cardOf('dims')), ctx({ productId: 'e1', cardId: 'c1' }))).status).toBe(400);
    expect((await seen(req({}), ctx({ productId: 'e1', deck: 'nada' }))).status).toBe(404);
    s.card = null;
    expect((await editCard(req(cardOf('visao')), ctx({ productId: 'e1', cardId: 'c9' }))).status).toBe(404);
    expect((await delCard(req({}), ctx({ productId: 'e1', cardId: 'c9' }))).status).toBe(404);
  });
});

it('loadProduct deixa de fora as cartas de decks desligados', async () => {
  s.product = { ...s.product, name: 'Conta', cards: [{ id: 'a', deck: 'visao' }, { id: 'b', deck: 'insights' }] };
  expect((await loadProduct('p1', 'e1'))?.cards.map((c) => c.id)).toEqual(['a']);
});

it('loadProduct devolve a direção da carta', async () => {
  s.product = { ...s.product, name: 'Conta', decks: ['indicadores'], cards: [{ id: 'a', deck: 'indicadores', direction: 'cai' }, { id: 'b', deck: 'indicadores', direction: '' }] };
  expect((await loadProduct('p1', 'e1'))?.cards.map((c) => c.direction)).toEqual(['cai', '']);
});
