import { beforeEach, describe, expect, it, vi } from 'vitest';

// A iniciativa (ou a dúvida) muda entre a leitura do acesso e a gravação: as rotas reais contra um banco falso em que a mudança acontece na hora da trava.
const s = vi.hoisted(() => ({ user: null as any, status: 'ABERTA' as string | null, noMeio: undefined as string | null | undefined, duvida: true, falas: 1, abertas: 0, gravou: [] as string[], tamanho: 10, arquivos: 0, travas: [] as string[] }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/storage', async (orig) => ({ ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, presignUpload: async () => 'http://up', objectSize: async () => { if (s.tamanho < 0) { if (s.noMeio !== undefined) s.status = s.noMeio; throw new Error('não está lá'); } return s.tamanho; }, removeObject: async () => { s.arquivos++; } }));
vi.mock('@/lib/throttle', () => ({ throttled: async () => null }));
vi.mock('@/lib/staleUploads', () => ({ dropStaleUploads: async () => {} }));
// os hooks fora do React: uma renderização só, com o efeito rodando na hora
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useState: (v: any) => [typeof v === 'function' ? v() : v, () => {}], useRef: (v: any) => ({ current: v }), useCallback: (f: any) => f, useEffect: (f: any) => { f(); } }));
vi.mock('@/lib/db', () => {
  const row = () => (s.status ? { id: 'i1', projectId: 'p1', product: 'X', status: s.status, tableOpenedAt: new Date() } : null);
  const grava = (nome: string) => async () => { if (!s.status) throw Object.assign(new Error(nome), { code: 'P2025' }); s.gravou.push(nome); return { id: 'n1' }; };
  const db: any = {
    $transaction: (f: any) => f(db),
    $queryRaw: async (q: string[]) => { s.travas.push(q.join('?')); if (s.noMeio !== undefined) s.status = s.noMeio; return []; },
    initiative: { findFirst: async ({ where }: any) => (where.project.OR[0].ownerId === 'ana' && where.id === 'i1' ? row() : null), findUnique: async () => row(), update: grava('initiative') },
    agentDoubt: {
      findFirst: async () => (s.duvida ? { id: 'q1', messages: Array(s.falas).fill({ text: 'oi' }) } : null), count: async () => s.abertas,
      update: grava('agentDoubt'), updateMany: async () => { if (s.duvida) s.gravou.push('agentDoubt'); return { count: s.duvida ? 1 : 0 }; },
    },
    agentMessage: { create: grava('agentMessage') }, contextCard: { upsert: grava('contextCard') }, attachment: { create: grava('attachment'), update: grava('attachment.update'), delete: grava('attachment.delete'), findFirst: async () => (s.status ? { id: 'a1', key: 'k', initiativeId: 'i1', initiative: { status: s.status } } : null) },
    draft: { upsert: async ({ create }: any) => { s.gravou.push(`${create.scope} ${create.entityId}`); return {}; } },
  };
  return { db };
});

import { PUT as rascunho } from '@/app/api/drafts/route';
import { DELETE as tirarAnexo, PATCH as confirmarAnexo } from '@/app/api/attachments/[id]/route';
import { POST as anexar } from '@/app/api/initiatives/[id]/attachments/route';
import { PUT as contexto } from '@/app/api/initiatives/[id]/context/[kind]/route';
import { POST as responder } from '@/app/api/initiatives/[id]/doubts/[doubtId]/messages/route';
import { DELETE as reabrir, POST as resolver } from '@/app/api/initiatives/[id]/doubts/[doubtId]/resolve/route';
import { POST as abrirMesa } from '@/app/api/initiatives/[id]/table/route';
import { useDeckDraft } from '@/components/wizard/useDeckDraft';
import { useKeptDrafts } from '@/components/initiative/useKeptDrafts';
import { eventSchema } from '@/lib/validation';

const req = (body: unknown = {}) => new Request('http://x/api', { method: 'POST', body: JSON.stringify(body) });
const ctx = { params: Promise.resolve({ id: 'i1', kind: 'FLUXO', doubtId: 'q1' }) };
const SUMIU = { error: 'Iniciativa não encontrada. Ela pode ter sido excluída.' };
const duvidas: [string, () => Promise<Response>][] = [
  ['responder a dúvida', () => responder(req({ text: 'oi' }), ctx)], ['resolver a dúvida', () => resolver(req(), ctx)], ['reabrir a dúvida', () => reabrir(req(), ctx)],
];
const rotas: typeof duvidas = [
  ...duvidas, ['abrir a mesa', () => abrirMesa(req(), ctx)], ['salvar a carta de contexto', () => contexto(req({ text: 'a' }), ctx)],
  ['enviar arquivo', () => anexar(req({ kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 1 }), ctx)],
  ['confirmar o envio', () => confirmarAnexo(req(), ctx)], ['tirar o arquivo', () => tirarAnexo(req(), ctx)],
];
beforeEach(() => { Object.assign(s, { user: { id: 'ana', role: 'IC' }, status: 'ABERTA', noMeio: undefined, duvida: true, falas: 1, abertas: 0, gravou: [], tamanho: 10, arquivos: 0, travas: [] }); });

describe('a iniciativa muda entre a leitura e a gravação', () => {
  it.each(rotas)('%s: excluída no meio responde 404, sem gravar', async (_, run) => {
    s.noMeio = null;
    const r = await run();
    expect([r.status, await r.json(), s.gravou, s.arquivos]).toEqual([404, SUMIU, [], 0]);
  });
  it.each(rotas)('%s: encerrada no meio responde 409 CLOSED, sem gravar', async (_, run) => {
    s.noMeio = 'ENCERRADA';
    const r = await run();
    expect([r.status, (await r.json()).code, s.gravou, s.arquivos]).toEqual([409, 'CLOSED', [], 0]);
  });
  it.each(rotas)('%s: sem mudança no meio, grava', async (_, run) => {
    expect((await run()).status).toBeLessThan(300);
    expect(s.gravou.length).toBeGreaterThan(0);
  });
  it('arquivo vazio: recusado e removido; com a iniciativa excluída no meio, a resposta é a dela', async () => {
    s.tamanho = 0;
    expect([(await confirmarAnexo(req(), ctx)).status, s.gravou, s.arquivos]).toEqual([400, ['attachment.delete'], 1]);
    s.noMeio = null;
    expect([(await confirmarAnexo(req(), ctx)).status, s.gravou.length, s.arquivos]).toEqual([404, 1, 1]);
  });
  it('arquivo fora do armazenamento: pede para enviar de novo, a não ser que a iniciativa tenha sido excluída', async () => {
    s.tamanho = -1;
    expect((await confirmarAnexo(req(), ctx)).status).toBe(409);
    s.noMeio = null;
    const r = await confirmarAnexo(req(), ctx);
    expect([r.status, await r.json(), s.gravou]).toEqual([404, SUMIU, []]);
  });
  it('a mesa não abre com uma dúvida reaberta no meio', async () => {
    s.abertas = 1;
    const r = await abrirMesa(req(), ctx);
    expect([r.status, (await r.json()).error, s.gravou]).toEqual([409, 'Faltam resolver 1 dúvida.', []]);
  });
});

describe('dúvida que já saiu, com a iniciativa aberta', () => {
  it.each(duvidas)('%s: 404 DOUBT_GONE, sem gravar', async (_, run) => {
    s.duvida = false;
    const r = await run();
    expect([r.status, await r.json(), s.gravou]).toEqual([404, { error: 'Esta dúvida já foi respondida: alguém preencheu o problema em “Editar”.', code: 'DOUBT_GONE' }, []]);
  });
  it('dúvida que existe e ninguém respondeu continua pedindo a resposta', async () => {
    s.falas = 0;
    const r = await resolver(req(), ctx);
    expect([r.status, (await r.json()).error]).toEqual([400, 'Responda a dúvida antes de resolver.']);
  });
});

describe('rascunho da iniciativa', () => {
  const guardar = (scope: string, entityId = 'i1') => rascunho(req({ scope, entityId, payload: { a: 1 } }));
  const daIniciativa = ['initiative-edit', 'initiative-close', 'initiative:doubts', 'initiative:context', 'initiative:comments'];
  it.each(daIniciativa)('%s: grava com a iniciativa travada; excluída no meio, de outro projeto ou inexistente, 404 sem gravar', async (scope) => {
    expect((await guardar(scope)).status).toBe(200);
    expect(s.gravou).toEqual([`${scope} i1`]);
    expect(s.travas).toEqual([expect.stringMatching(/"Initiative".*FOR KEY SHARE/)]);
    s.gravou = [];
    for (const antes of [() => { s.user = { id: 'fora', role: 'MANAGER' }; }, () => { s.user = { id: 'ana', role: 'IC' }; s.noMeio = null; }]) {
      antes();
      const r = await guardar(scope);
      expect([r.status, await r.json()]).toEqual([404, SUMIU]);
    }
    expect((await guardar(scope, '')).status).toBe(404);
    expect(s.gravou).toEqual([]);
  });
  it('o rascunho da encerrada continua sendo guardado', async () => {
    s.status = 'ENCERRADA';
    expect((await guardar('initiative:context')).status).toBe(200);
  });
  it('o da criação leva o id do projeto, e os outros decks não mudam', async () => {
    s.status = null;
    for (const scope of ['initiative', 'study', 'event:CHECKIN', 'project']) expect((await guardar(scope, 'p1')).status).toBe(200);
    expect(s.travas).toEqual([]);
  });
});

describe('a tela para de gravar o rascunho depois do 404', () => {
  const gravacoes = async (status: number, usar: (puts: () => number) => Promise<void>) => {
    let puts = 0;
    vi.useFakeTimers();
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => { if (init?.method === 'PUT') { puts++; return new Response('{}', { status }); } return new Response('{"draft":null}'); });
    try { await usar(() => puts); } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
    return puts;
  };
  const passa = () => vi.advanceTimersByTimeAsync(30_000);
  const mesa = async () => { const k = useKeptDrafts<string>('initiative:context', 'i1'); k.put('FLUXO', 'a'); await passa(); k.put('FLUXO', 'ab'); await passa(); k.release(); await passa(); };
  const deck = async () => { const d = useDeckDraft({ scope: 'initiative-edit', entityId: 'i1', empty: { a: '' }, last: 3 }); d.goTo(1); await passa(); d.goTo(2); await passa(); d.release(); await passa(); };
  it('o texto da mesa: uma tentativa; com outro erro, tenta de novo', async () => {
    expect(await gravacoes(404, mesa)).toBe(1);
    expect(await gravacoes(500, mesa)).toBeGreaterThan(3);
  });
  it('o deck: uma tentativa; gravando, todas', async () => {
    expect(await gravacoes(404, deck)).toBe(1);
    expect(await gravacoes(200, deck)).toBe(3);
  });
});

describe('limite das listas do check-in', () => {
  it.each([['pedidos', 'Pedidos'], ['radar', 'Radar'], ['combinados', 'Combinados'], ['proximo', 'Próximo encontro']])('%s: 20 passam; 21, a mensagem diz qual lista', (campo, nome) => {
    const com = (n: number) => eventSchema.safeParse({ type: 'CHECKIN', title: 'Conversa', [campo]: Array(n).fill('a') });
    expect(com(20).success).toBe(true);
    expect(com(21).error?.issues[0].message).toBe(`A lista “${nome}” aceita até 20 itens.`);
  });
});
