import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

// As páginas e rotas reais contra um banco em memória que aplica o `where` e o `select` da consulta.
const s = vi.hoisted(() => ({ user: null as any, cards: [] as any[], drafts: [] as any[], author: null as string | null, need: null as string | null, done: false, gone: false, deliveries: [] as any[], plays: [] as any[], created: [] as any[], stored: [] as string[], updates: [] as any[], removed: 0, closed: false, dbDown: false, race: false, tableOpen: true }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user, currentUser: async () => s.user }));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); }, notFound: () => { throw new Error('404'); } }));
vi.mock('@/app/p/[projectId]/iniciativas/[id]/mesa/MesaClient', () => ({ MesaClient: () => null }));
vi.mock('@/app/p/[projectId]/iniciativas/[id]/momento/MomentoClient', () => ({ MomentoClient: () => null }));
vi.mock('@/lib/agent/readiness', () => ({ projectReadiness: async () => ({}) }));
vi.mock('@/lib/storage', async (orig) => ({ ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, removeObject: async () => { s.removed++; }, presignUpload: async (_: string, mime: string) => `http://up/${mime}`, putObject: async (key: string, mime: string) => { s.stored.push(`${mime} ${key.split('.').at(-1)}`); } }));
vi.mock('@/lib/figma', async (orig) => ({ ...(await orig<typeof import('@/lib/figma')>()), listFrames: async () => ({ ok: true, data: [{ id: '1', name: 'Leve' }, { id: '2', name: 'Pesada' }, { id: '3', name: 'Antiga' }] }), renderFrames: async (_: string, __: string, frames: any[]) => ({ ok: true, data: frames.map((f) => ({ name: f.name, mime: f.name === 'Pesada' ? 'image/jpeg' : 'image/png', bytes: new Uint8Array([1]), tall: f.name === 'Pesada' })) }) }));
vi.mock('@/lib/db', () => {
  const fits = (row: any, where: any): boolean => Object.entries(where).every(([k, v]) => (v && typeof v === 'object' ? fits(row[k], v) : row[k] === v));
  const pick = (row: any, select: any): any => Object.fromEntries(Object.keys(select).map((k) => [k, select[k] === true ? row[k] : pick(row[k], select[k].select)]));
  const find = (rows: () => any[]) => async ({ where, select }: any) => rows().filter((r) => fits(r, where)).map((r) => pick(r, select));
  return { db: {
    agentMessage: { findFirst: async () => (s.done ? { id: 'm1' } : null) },
    agentRun: { findFirst: async () => (s.done ? { id: 'r1' } : null) }, contextCard: { findMany: async () => [{ kind: 'FLUXO' }, { kind: 'METRICAS' }] },
    person: { findMany: async () => [{ id: 'p9', name: 'Bia', userId: 'u9' }] }, draft: { findMany: async () => s.drafts },
    project: { findUnique: async () => ({ ownerId: 'u1', owner: { figmaToken: s.user.figmaToken } }) },
    initiative: { findFirst: async ({ where }: any) => (where.project.OR[0].ownerId === 'fora' ? null : { id: 'i1', projectId: 'p1', product: 'X', need: s.need, deducedNeed: 'Deduzida', createdById: s.author, status: 'ABERTA', moment: 1, tableOpenedAt: s.tableOpen ? new Date() : null, contextCards: [], doubts: [], attachments: [{ id: 'a', kind: 'FLUXO', name: 'n.md', mime: 'text/markdown', size: 3 }], plays: s.plays }), findUnique: async () => (s.gone ? null : { id: 'i1' }) },
    responseCard: { findMany: find(() => s.cards), findFirst: async (q: any) => (await find(() => s.cards)(q))[0] ?? null, count: async ({ where }: any) => s.cards.filter((r) => fits(r, where)).length }, delivery: { findMany: find(() => s.deliveries) },
    toolPlay: { findUnique: async () => s.plays[0] ?? null, create: async ({ data }: any) => { if (s.race || s.plays.length) { s.plays = [{ id: 'dela' }]; throw Object.assign(new Error('unique'), { code: 'P2002' }); } s.plays = [{ id: 'd1', ...data }]; return s.plays[0]; } },
    $transaction: async (fn: any) => fn({ $queryRaw: async () => [], initiative: { findUnique: async () => ({ status: 'ABERTA' }), updateMany: async () => ({ count: s.closed ? 0 : 1 }) }, attachment: { create: async ({ data }: any) => { s.created.push(data); return { id: 'n1' }; }, createMany: async ({ data }: any) => { if (s.dbDown) throw new Error('fora'); s.created.push(...data); } } }),
    attachment: { findMany: async ({ where }: any) => (where.uploaded ? [{ kind: 'FLUXO', name: 'Antiga.jpg' }] : []) },
    $queryRaw: async () => [{ count: 1, resetAt: new Date() }], // limites: testados em limites.test.ts
    initiativeParticipant: { findMany: async () => [{ person: { id: 'p9', name: 'Bia', avatar: null, email: 'b@x.com' } }] }, initiativeComment: { groupBy: async () => [{ thread: 'INICIATIVA', _count: { _all: 2 } }] },
    user: { findMany: async ({ where }: any) => where.id.in.map((id: string) => ({ id, name: `Conta ${id}` })), update: async ({ data }: any) => { s.updates.push(data); return { ...s.user, ...data, anthropicSkills: null }; } },
  } };
});

import MesaPage from '@/app/p/[projectId]/iniciativas/[id]/mesa/page';
import MomentoPage from '@/app/p/[projectId]/iniciativas/[id]/momento/page';
import { POST as attach } from '@/app/api/initiatives/[id]/attachments/route';
import { POST as importFigma } from '@/app/api/initiatives/[id]/figma/route';
import { POST as play } from '@/app/api/initiatives/[id]/plays/route';
import * as anthropic from '@/app/api/me/integrations/anthropic/route';
import { PATCH as toggle } from '@/app/api/me/integrations/anthropic/skills/route';
import { contextCount } from '@/lib/initiativeLinks';
import { sealSecret } from '@/lib/secret';

const params = Promise.resolve({ projectId: 'p1', id: 'i1' });
const req = (body: unknown) => new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const mesa = async (q: { conversa?: string | string[] } = {}) => ((await MesaPage({ params, searchParams: Promise.resolve(q) })) as any).props;
beforeEach(() => { s.user = { id: 'u2', role: 'IC', name: 'Ana', email: 'a@x.com' }; s.author = s.need = null; s.done = s.gone = false; for (const k of ['drafts', 'cards', 'deliveries', 'plays', 'created', 'stored', 'updates'] as const) s[k] = []; s.removed = 0; s.closed = s.dbDown = s.race = false; s.tableOpen = true; });

describe('o que foi para a mesa', () => {
  const card = (id: string, over: object = {}) => ({ id, title: `T${id}`, nextStep: 'passo', note: null, decision: 'KEPT', decidedById: null, description: 'não vai', play: { initiativeId: 'i1', toolId: 'jtbd' }, ...over });
  const delivery = (id: string, over: object = {}) => ({ id, title: `E${id}`, status: 'ENTREGUE', impact: 'segredo', role: 'papel', links: ['l'], initiativeId: 'i1', deletedAt: null, person: { id: 'p9', name: 'Bia', email: 'b@x.com', userId: 'u9', projectId: 'p1', deletedAt: null }, ...over });
  it('mostra só os caminhos com decisão "para a mesa" desta iniciativa', async () => {
    s.cards = [card('1', { note: 'n', decidedById: 'u9' }), card('6'), card('2', { decision: 'DISCARDED' }), card('3', { decision: null }), card('4', { play: { initiativeId: 'outra', toolId: 'jtbd' } }), card('5', { play: { initiativeId: 'i1', toolId: 'sumiu' } })];
    expect((await mesa()).paths).toEqual([{ toolId: 'jtbd', tool: 'Jobs to be done', id: '1', title: 'T1', nextStep: 'passo', note: 'n', decidedBy: 'Conta u9' }, { toolId: 'jtbd', tool: 'Jobs to be done', id: '6', title: 'T6', nextStep: 'passo', note: '', decidedBy: null }]);
  });
  it('mostra as entregas ligadas só com os campos do contrato; apagada, de outra iniciativa ou de quem saiu do projeto não aparece', async () => {
    s.user.role = 'MANAGER';
    const person = delivery('0').person;
    s.deliveries = [delivery('1'), delivery('2', { deletedAt: new Date() }), delivery('3', { initiativeId: 'outra' }), delivery('4', { person: { ...person, projectId: 'p2' } }), delivery('5', { person: { ...person, deletedAt: new Date() } })];
    const props = await mesa();
    expect(props.deliveries).toEqual([{ id: '1', title: 'E1', status: 'ENTREGUE', personId: 'p9', person: 'Bia' }]);
    expect(JSON.stringify(props)).not.toMatch(/segredo|papel|b@x\.com|u9/);
    expect(props.attachments[0].mime).toBe('text/markdown');
  });
  it('o IC recebe só a própria entrega, e o manager, todas', async () => {
    const by = (id: string, userId: string | null) => delivery(id, { person: { ...delivery('0').person, userId } });
    s.deliveries = [by('1', 'u9'), by('2', 'u2'), by('3', null)];
    const ids = async () => (await mesa()).deliveries.map((d: any) => d.id);
    expect(await ids()).toEqual(['2']);
    s.user.role = 'MANAGER';
    expect(await ids()).toEqual(['1', '2', '3']);
  });
  it('a contagem de contextos junta carta e arquivo do mesmo tipo e ignora tipo desconhecido', () => {
    const k = (...kinds: string[]) => kinds.map((kind) => ({ kind }));
    expect(contextCount(k('FLUXO', 'IMPACTO'), k('FLUXO', 'FLUXO', 'METRICAS', 'X'))).toBe(3);
    expect(contextCount([], [])).toBe(0);
  });
  it('quem é de fora do projeto recebe 404', async () => {
    s.user.id = 'fora';
    await expect(mesa()).rejects.toThrow('404');
  });
});

describe('editar e excluir na mesa', () => {
  it('diz quem pode excluir, o que some junto e a necessidade escrita, sem a deduzida', async () => {
    s.cards = [{ id: 'c1', title: 'T', nextStep: '', note: null, decision: 'KEPT', decidedById: null, play: { initiativeId: 'i1', toolId: 'jtbd' } }];
    s.drafts = [{ scope: 'initiative-edit', entityId: 'i1', payload: { form: { problem: 'P' }, step: 1 } }];
    expect(await mesa()).toMatchObject({ canDelete: false, closeDraft: null, editDraft: { form: { problem: 'P' }, step: 1 }, holds: { cards: 2, files: 1, paths: 1, comments: 2, analysis: false }, initiative: { need: 'Deduzida', writtenNeed: '' } });
    s.author = 'u2'; s.need = 'Escrita'; s.done = true;
    expect(await mesa()).toMatchObject({ canDelete: true, hasAnalysis: true, holds: { analysis: true }, initiative: { need: 'Escrita', writtenNeed: 'Escrita' } });
    s.author = null; s.user.role = 'MANAGER';
    expect((await mesa()).canDelete).toBe(true);
  });
});

describe('abrir uma conversa pelo endereço', () => {
  const card = (decision: string | null) => { s.cards = [{ id: 'c1', title: 'T', nextStep: '', note: null, decision, decidedById: null, play: { initiativeId: 'i1', toolId: 'jtbd' } }]; };
  it('na mesa: a geral, a de contexto e a do caminho que está nela, com quem participa e as contagens', async () => {
    card('KEPT');
    for (const conversa of ['INICIATIVA', 'CONTEXTO:FLUXO', 'CAMINHO:c1']) expect((await mesa({ conversa })).openThread).toBe(conversa);
    expect(await mesa()).toMatchObject({ openThread: null, team: [{ id: 'p9', name: 'Bia', avatar: null }], counts: { INICIATIVA: 2 } });
  });
  it('caminho fora da mesa abre no deck, na aba da conversa', async () => {
    for (const d of [null, 'DISCARDED']) { card(d); await expect(mesa({ conversa: 'CAMINHO:c1' })).rejects.toThrow('redirect /p/p1/iniciativas/i1/momento?deck=jtbd&carta=c1&aba=conversa'); }
  });
  it('sem mesa aberta vai ao Confere com a mesma conversa; a desconhecida é ignorada', async () => {
    for (const conversa of ['CAMINHO:outro', 'CONTEXTO:X', '//x.com', ['INICIATIVA', 'INICIATIVA']]) expect((await mesa({ conversa })).openThread).toBeNull();
    s.tableOpen = false;
    await expect(mesa({ conversa: 'INICIATIVA' })).rejects.toThrow('redirect /p/p1/iniciativas/i1?conversa=INICIATIVA');
    await expect(mesa({ conversa: '&x=1' })).rejects.toThrow(/iniciativas\/i1$/);
  });
});

describe('abrir um deck pelo endereço', () => {
  const deck = async (q: { deck?: string | string[] }) => ((await MomentoPage({ params, searchParams: Promise.resolve(q) })) as any).props.initialDeck;
  it('só abre o deck que já foi jogado', async () => {
    s.plays = [{ id: 'd1', toolId: 'jtbd', cards: [] }];
    expect(await deck({ deck: 'jtbd' })).toBe('jtbd');
    for (const q of [{}, { deck: 'dados' }, { deck: '<x>' }, { deck: ['jtbd', 'dados'] }]) expect(await deck(q)).toBeNull();
  });
});

describe('anexos', () => {
  const ctx = { params: Promise.resolve({ id: 'i1' }) };
  it('texto que o navegador manda sem tipo é aceito e guardado com o tipo certo; tipo desconhecido é recusado', async () => {
    const send = (name: string, mime: string) => attach(req({ kind: 'FLUXO', name, mime, size: 10 }), ctx);
    expect((await send('notas.md', 'application/octet-stream')).status).toBe(201);
    expect((await send('dados.csv', 'application/vnd.ms-excel')).status).toBe(201);
    expect(s.created.map((a) => a.mime)).toEqual(['text/markdown', 'text/csv']);
    expect((await send('a.zip', 'application/zip')).status).toBe(400);
    expect(s.created).toHaveLength(2);
  });
  it('tela do Figma em JPG é guardada como JPG, e a já importada não repete', async () => {
    s.user.figmaToken = sealSecret('figd_x');
    const r = await importFigma(req({ kind: 'FLUXO', url: 'https://www.figma.com/design/AbC123xyz90/Nome' }), ctx);
    expect(await r.json()).toMatchObject({ imported: 2, skipped: 1, tall: ['Pesada'] });
    expect(s.created.map((a) => [a.name, a.mime])).toEqual([['Leve.png', 'image/png'], ['Pesada.jpg', 'image/jpeg']]);
    expect(s.stored).toEqual(['image/png png', 'image/jpeg jpg']);
  });
});

describe('duas pessoas ao mesmo tempo', () => {
  const ctx = { params: Promise.resolve({ id: 'i1' }) };
  const link = () => importFigma(req({ kind: 'FLUXO', url: 'https://www.figma.com/design/AbC123xyz90/Nome' }), ctx);
  beforeEach(() => { s.user.figmaToken = sealSecret('figd_x'); });
  it('10 pedidos da mesma ferramenta recebem o mesmo deck, sem erro', async () => {
    const all = await Promise.all(Array.from({ length: 10 }, () => play(req({ toolId: 'jtbd' }), ctx)));
    expect(all.map((r) => r.status).sort()).toEqual([...Array(9).fill(200), 201]);
    s.plays = []; s.race = true;
    const r = await play(req({ toolId: 'jtbd' }), ctx);
    expect([r.status, await r.json()]).toEqual([200, { play: { id: 'dela' } }]);
    for (const bad of [null, {}, { toolId: 1 }, { toolId: 'x' }]) expect((await play(req(bad), ctx)).status).toBe(400);
  });
  it('finalizada no meio da importação do Figma: nenhuma tela entra, os arquivos são apagados e a resposta é o 409 da encerrada', async () => {
    s.closed = true;
    const r = await link();
    expect([r.status, (await r.json()).code]).toEqual([409, 'CLOSED']);
    expect([s.created.length, s.removed]).toEqual([0, 2]);
  });
  it('excluída no meio da importação do Figma: os arquivos são apagados e a resposta é a da iniciativa que não existe', async () => {
    s.closed = s.gone = true;
    const r = await link();
    expect([r.status, (await r.json()).error, s.removed]).toEqual([404, 'Iniciativa não encontrada. Ela pode ter sido excluída.', 2]);
  });
  it('banco fora na hora de gravar as telas: os arquivos são apagados e a mensagem diz o que fazer', async () => {
    s.dbDown = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await link();
    expect([r.status, (await r.json()).error, s.removed]).toEqual([502, 'Não deu para guardar as telas. Tente de novo.', 2]);
    log.mockRestore();
  });
});

describe('Integrações', () => {
  beforeEach(() => { s.user = { ...s.user, role: 'MANAGER', anthropicKey: sealSecret(`sk-ant-api03-${'x'.repeat(30)}`), anthropicModel: null, anthropicSkills: null, anthropicSkillsOff: ['metricas'] }; });
  it('remover a chave continua funcionando e não mexe nas frentes desligadas', async () => {
    const r = await anthropic.DELETE();
    expect(r.status).toBe(200);
    const state = await r.json();
    expect(state).toMatchObject({ configured: false, last4: null });
    expect(state.skills.find((k: any) => k.key === 'metricas').enabled).toBe(false);
    expect(s.updates).toHaveLength(1);
    expect(s.updates[0]).toMatchObject({ anthropicKey: null });
    expect(s.updates[0]).not.toHaveProperty('anthropicSkillsOff');
  });
  it('ligar e desligar frentes não depende de chave', async () => {
    s.user.anthropicKey = null;
    expect((await toggle(req({ key: 'metricas', enabled: true }))).status).toBe(200);
    expect(s.updates).toEqual([{ anthropicSkillsOff: [] }]);
  });
});
