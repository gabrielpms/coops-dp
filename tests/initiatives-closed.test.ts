import { beforeEach, describe, expect, it, vi } from 'vitest';

// Trava da iniciativa encerrada: as rotas reais contra um banco falso que registra toda gravação.
const s = vi.hoisted(() => ({ user: null as any, status: 'ENCERRADA', deck: false, summary: '', writes: [] as { name: string; data: any }[], messages: [] as { role: string; text: string }[] }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/storage', async (orig) => {
  const w = (name: string) => async () => { s.writes.push({ name, data: null }); };
  return { ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, objectSize: async () => 10, removeObject: w('storage.remove'), putObject: w('storage.put'), presignUpload: async () => 'http://up', presignDownload: async () => 'http://down/' };
});
vi.mock('@/lib/agent/runs', async (orig) => ({
  ...(await orig<typeof import('@/lib/agent/runs')>()),
  engineFor: async () => ({ ok: true, deps: { model: 'm' } }), latestRun: async () => null,
  startRun: async () => { s.writes.push({ name: 'startRun', data: null }); return { id: 'run' }; },
  advanceRun: async () => { s.writes.push({ name: 'advanceRun', data: null }); return { run: {} }; },
}));
vi.mock('@/lib/db', () => {
  const sees = (w: any) => ['ic', 'mgr'].includes(w.OR[0].ownerId); // w vem de accessibleWhere
  const said = async () => s.messages.filter((m) => m.role === 'USER');
  const reads: Record<string, any> = {
    'initiative.findFirst': async ({ where }: any) => (sees(where.project) ? { id: 'i1', projectId: 'p1', product: 'X', status: s.status, tableOpenedAt: new Date() } : null),
    'initiative.findUnique': async () => ({ projectId: 'p1', status: s.status, product: 'X', project: { name: 'P', segment: 'S', indicators: [], competitors: [] }, contextCards: [], attachments: [], doubts: [{ question: 'Q?', summary: s.summary, messages: await said() }] }),
    'initiative.updateMany': async ({ where, data }: any) => { if (where.status && where.status !== s.status) return { count: 0 }; s.status = data.status; s.writes.push({ name: 'initiative.updateMany', data }); return { count: 1 }; },
    'initiative.update': async ({ data }: any) => { if (data.status) s.status = data.status; s.writes.push({ name: 'initiative.update', data }); return {}; },
    'attachment.findFirst': async ({ where }: any) => (sees(where.initiative.project) ? { id: 'a1', key: 'k', name: 'n', uploaded: true, initiative: { status: s.status } } : null),
    'toolPlay.findFirst': async ({ where }: any) => (sees(where.initiative.project) ? { id: 'd1', initiative: { status: s.status } } : null),
    'toolPlay.findUnique': async () => (s.deck ? { id: 'd1' } : null),
    'responseCard.findFirst': async ({ where }: any) => (sees(where.play.initiative.project) ? { id: 'r1', play: { initiative: { status: s.status } } } : null),
    'person.findMany': async ({ where }: any) => (where.id?.in ?? []).map((id: string) => ({ id, userId: null })),
    'initiativeComment.findFirst': async () => ({ authorId: s.user.id }),
    'initiativeComment.create': async ({ data }: any) => { s.writes.push({ name: 'initiativeComment.create', data }); return { id: 'c1', createdAt: new Date(), ...data }; },
    'agentDoubt.findFirst': async () => ({ id: 'q1', messages: await said() }),
    'agentMessage.findMany': said,
    'agentMessage.create': async ({ data }: any) => { s.writes.push({ name: 'agentMessage.create', data }); s.messages.push(data); return data; },
  };
  const model = (m: string) => new Proxy({}, { get: (_, op: string) => reads[`${m}.${op}`] ?? (op === 'count' ? async () => 0 : op.startsWith('find') ? async () => (op === 'findMany' ? [] : null) : async (a: any) => { s.writes.push({ name: `${m}.${op}`, data: a?.data }); return { id: 'n1', count: 1 }; }) });
  // transação com função: uma por vez, como a trava da linha no banco de verdade
  let last: Promise<unknown> = Promise.resolve();
  const transaction = (ops: Promise<unknown>[] | ((tx: unknown) => Promise<unknown>)) => (typeof ops === 'function' ? (last = last.catch(() => {}).then(() => ops(db))) : Promise.all(ops));
  const db: object = new Proxy({}, { get: (_, m: string) => (m === '$transaction' ? transaction : m === '$queryRaw' ? async (q: string[]) => (q[0].includes('"Throttle"') ? [{ count: 1, resetAt: new Date() }] : []) : model(m)) });
  return { db };
});

import * as context from '@/app/api/initiatives/[id]/context/[kind]/route';
import * as attachments from '@/app/api/initiatives/[id]/attachments/route';
import * as figma from '@/app/api/initiatives/[id]/figma/route';
import * as attachment from '@/app/api/attachments/[id]/route';
import * as messages from '@/app/api/initiatives/[id]/doubts/[doubtId]/messages/route';
import * as resolve from '@/app/api/initiatives/[id]/doubts/[doubtId]/resolve/route';
import * as table from '@/app/api/initiatives/[id]/table/route';
import * as moment from '@/app/api/initiatives/[id]/moment/route';
import * as analysis from '@/app/api/initiatives/[id]/analysis/route';
import * as advance from '@/app/api/initiatives/[id]/analysis/[runId]/advance/route';
import * as plays from '@/app/api/initiatives/[id]/plays/route';
import * as play from '@/app/api/plays/[id]/route';
import * as card from '@/app/api/response-cards/[id]/route';
import * as participants from '@/app/api/initiatives/[id]/participants/route';
import * as comments from '@/app/api/initiatives/[id]/comments/route';
import * as comment from '@/app/api/initiatives/[id]/comments/[commentId]/route';
import * as close from '@/app/api/initiatives/[id]/close/route';
import { TOOLS } from '@/lib/tools';
import { contextText, loadRunInput } from '@/lib/agent/context';

const req = (body: unknown = {}) => new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const p = <T extends object>(v: T) => ({ params: Promise.resolve(v) });
const i1 = p({ id: 'i1' }), doubt = p({ id: 'i1', doubtId: 'q1' });
const finish = () => close.POST(req({ outcome: 'ENTREGUE', result: 'CEDO' }), i1);
const PESSOA = '3f2b8c1e-6d4a-4b7e-9c55-0a1b2c3d4e5f';
const newDeck = () => plays.POST(req({ toolId: TOOLS[0].id }), i1);
const locked: [string, () => Promise<Response>][] = [
  ['PUT context', () => context.PUT(req({ text: 'a' }), p({ id: 'i1', kind: 'FLUXO' }))],
  ['DELETE context', () => context.DELETE(req(), p({ id: 'i1', kind: 'FLUXO' }))],
  ['POST attachments', () => attachments.POST(req({ kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 10 }), i1)],
  ['PATCH attachment', () => attachment.PATCH(req(), p({ id: 'a1' }))],
  ['DELETE attachment', () => attachment.DELETE(req(), p({ id: 'a1' }))],
  ['POST messages', () => messages.POST(req({ text: 'a' }), doubt)],
  ['POST resolve', () => resolve.POST(req(), doubt)],
  ['DELETE resolve', () => resolve.DELETE(req(), doubt)],
  ['POST table', () => table.POST(req(), i1)],
  ['POST moment', () => moment.POST(req(), i1)],
  ['POST analysis', () => analysis.POST(req(), i1)],
  ['POST advance', () => advance.POST(req(), p({ id: 'i1', runId: 'run' }))],
  ['POST plays, deck novo', newDeck],
  ['DELETE play', () => play.DELETE(req(), p({ id: 'd1' }))],
  ['PATCH response-card', () => card.PATCH(req({ decision: 'KEPT' }), p({ id: 'r1' }))],
  ['PATCH participants', () => participants.PATCH(req({ add: [PESSOA], remove: [] }), i1)],
  ['POST comments', () => comments.POST(req({ thread: 'INICIATIVA', text: 'oi' }), i1)],
  ['DELETE comment', () => comment.DELETE(req(), p({ id: 'i1', commentId: 'c1' }))],
  ['POST close', finish],
];
const withFigma: typeof locked = [...locked, ['POST figma', () => figma.POST(req({ kind: 'FLUXO', url: 'https://figma.com/design/abc/x' }), i1)]];
const names = () => s.writes.map((w) => w.name);
beforeEach(() => { s.user = { id: 'ic', role: 'IC' }; s.status = 'ENCERRADA'; s.deck = false; s.writes = []; s.messages = [{ role: 'USER', text: 'oi' }]; });

describe('iniciativa encerrada', () => {
  it.each(withFigma)('%s: 409 CLOSED para IC e manager, sem gravar', async (_, run) => {
    for (const u of [{ id: 'ic', role: 'IC' }, { id: 'mgr', role: 'MANAGER' }]) {
      s.user = u;
      const r = await run();
      expect(r.status).toBe(409);
      expect(await r.json()).toEqual({ error: 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.', code: 'CLOSED' });
    }
    expect(s.writes).toEqual([]);
  });
  it.each(withFigma)('%s: 401 e 404 vêm antes do 409', async (_, run) => {
    s.user = null; expect((await run()).status).toBe(401);
    s.user = { id: 'x', role: 'MANAGER' }; expect((await run()).status).toBe(404);
    expect(s.writes).toEqual([]);
  });
  it.each(locked)('%s: aberta, volta a gravar', async (_, run) => { // o Figma sai: depende da rede
    s.status = 'ABERTA';
    expect((await run()).status).toBeLessThan(300);
    expect(s.writes.length).toBeGreaterThan(0);
  });
  it('deck já jogado, anexo e análise continuam abrindo', async () => {
    s.deck = true;
    const r = await newDeck();
    expect([r.status, await r.json()]).toEqual([200, { play: { id: 'd1' } }]);
    expect((await attachment.GET(req(), p({ id: 'a1' }))).status).toBe(302);
    expect((await analysis.GET(req(), i1)).status).toBe(200);
    expect((await comments.GET(new Request('http://x/api?thread=INICIATIVA'), i1)).status).toBe(200);
    expect(s.writes).toEqual([]);
  });
  it('duas pessoas finalizando ao mesmo tempo: só a primeira vale', async () => {
    s.status = 'ABERTA';
    expect((await Promise.all([finish(), finish()])).map((r) => r.status).sort()).toEqual([200, 409]);
    expect(names().filter((n) => n.startsWith('initiative.'))).toEqual(['initiative.update']);
  });
  it('reabrir funciona e libera as mudanças', async () => {
    expect((await close.DELETE(req(), i1)).status).toBe(200);
    expect((await finish()).status).toBe(200);
  });
});

describe('explicações da dúvida', () => {
  beforeEach(() => { s.status = 'ABERTA'; s.messages = []; });
  const say = async (text: string) => (await (await messages.POST(req({ text }), doubt)).json()).reply;
  const summary = async () => { await resolve.POST(req(), doubt); return s.writes.filter((w) => w.name === 'agentDoubt.update').at(-1)!.data.summary; };
  it('todas entram na resposta e no resumo, em ordem e inteiras, também depois de reabrir', async () => {
    const long = `${'palavra '.repeat(249)}fimtexto`;
    await say(long);
    expect(await say('Entendi assim: é outra. Entendi certo?')).toBe(`Entendi assim: ${long}.\n\nEntendi assim: é outra. Entendi certo? Entendi certo?`);
    expect(await summary()).toBe(`${long}.\n\nEntendi assim: é outra. Entendi certo?`);
    await resolve.DELETE(req(), doubt);
    await say('mais uma');
    expect(await summary()).toBe(`${long}.\n\nEntendi assim: é outra. Entendi certo?\n\nmais uma.`);
  });
  it('o contexto da análise leva a mensagem inteira quando o resumo guardado foi cortado pela regra antiga', async () => {
    const long = `${'palavra '.repeat(249)}fimtexto`;
    s.messages = [{ role: 'USER', text: long }]; s.summary = `${long.slice(0, 277)}….`;
    expect(contextText((await loadRunInput('i1'))!)).toContain(`- Q? → ${long}\n`);
  });
  it('sem explicação não resolve; texto vazio é recusado', async () => {
    expect((await resolve.POST(req(), doubt)).status).toBe(400);
    expect((await messages.POST(req({ text: ' ' }), doubt)).status).toBe(400);
    expect(s.writes).toEqual([]);
  });
});
