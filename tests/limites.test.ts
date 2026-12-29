import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

// As rotas reais contra um banco em memória. Os contadores seguem a conta de lib/throttle.ts, e a transação roda uma por vez, como a trava da linha.
const H = 60 * 60_000;
const s = vi.hoisted(() => ({
  user: { id: 'u1', role: 'IC', name: 'Bia' } as any, count: new Map<string, { count: number; resetAt: Date }>(), runs: [] as any[], files: [] as any[], removed: [] as string[], stuck: false,
  owner: { anthropicKey: '', anthropicModel: null, anthropicSkills: {}, anthropicSkillsOff: [] as string[], figmaToken: '' }, figma: 0, steps: 0,
}));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/storage', async (orig) => ({ ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, presignUpload: async () => 'http://up', removeObject: async (key: string) => { if (s.stuck) throw new Error('fora'); s.removed.push(key); } }));
vi.mock('@/lib/figma', async (orig) => ({ ...(await orig<typeof import('@/lib/figma')>()), listFrames: async () => { s.figma++; return { ok: true, data: [] }; } }));
vi.mock('@/lib/agent/context', async (orig) => ({ ...(await orig<typeof import('@/lib/agent/context')>()), loadRunInput: async () => ({}) }));
vi.mock('@/lib/agent/orchestrator', async (orig) => ({ ...(await orig<typeof import('@/lib/agent/orchestrator')>()), advance: async (state: any) => { s.steps++; return { state, finished: false, failed: false }; } }));
vi.mock('@/lib/db', () => {
  const initiative = (id: string) => ({ id, projectId: id.startsWith('b') ? 'p2' : 'p1', product: 'X', status: 'ABERTA', tableOpenedAt: new Date() });
  const fits = (r: any, w: any) => Object.entries(w).every(([k, v]: any) => (v?.not ? r[k] !== v.not : k === 'OR' ? v.some((x: any) => fits(r, x)) : v?.in ? v.in.includes(r[k]) : v?.lt ? !!r[k] && r[k] < v.lt : k === 'initiative' ? initiative(r.initiativeId).projectId === v.projectId : r[k] === v));
  let last: Promise<unknown> = Promise.resolve();
  const db: any = {
    $queryRaw: async (q: string[], ...v: any[]) => {
      if (!q[0].includes('"Throttle"')) return [];
      const [key, end, at] = v, cur = s.count.get(key), live = cur && cur.resetAt > new Date(`${at}Z`);
      const row = live ? { ...cur, count: cur.count + 1 } : { count: 1, resetAt: new Date(`${end}Z`) };
      s.count.set(key, row); return [row];
    },
    $transaction: (f: any) => (last = last.catch(() => {}).then(() => f(db))),
    project: { findUnique: async () => ({ owner: s.owner }) },
    initiative: { findFirst: async ({ where }: any) => initiative(where.id), findUnique: async ({ where }: any) => initiative(where.id), update: async () => ({}) },
    agentRun: {
      findFirst: async ({ where }: any) => { const r = s.runs.find((x) => fits(x, where)); return r && { ...r, initiative: initiative(r.initiativeId) }; },
      create: async ({ data }: any) => { const r = { id: `r${s.runs.length + 1}`, source: 'API', status: 'QUEUED', error: null, lockedAt: null, createdAt: new Date(), ...data }; s.runs.push(r); return r; },
      update: async ({ where, data }: any) => Object.assign(s.runs.find((x) => x.id === where.id), data),
      updateMany: async ({ where, data }: any) => { const hit = s.runs.filter((r) => fits(r, where)); hit.forEach((r) => Object.assign(r, data)); return { count: hit.length }; },
    },
    attachment: {
      create: async ({ data }: any) => { const a = { id: `a${s.files.length + 1}`, uploaded: false, createdAt: new Date(), ...data }; s.files.push(a); return a; },
      findMany: async ({ where }: any) => s.files.filter((a) => fits(a, where)),
      deleteMany: async ({ where }: any) => { s.files = s.files.filter((a) => !fits(a, where)); return {}; },
    },
    mcpToken: { findMany: async () => [] },
    oAuthClient: { deleteMany: async () => ({}), create: async ({ data }: any) => ({ id: 'c1', ...data }) },
  };
  return { db };
});

import { POST as analyse } from '@/app/api/initiatives/[id]/analysis/route';
import { POST as step } from '@/app/api/initiatives/[id]/analysis/[runId]/advance/route';
import { POST as importFigma } from '@/app/api/initiatives/[id]/figma/route';
import { POST as attach } from '@/app/api/initiatives/[id]/attachments/route';
import { POST as register } from '@/app/api/oauth/register/route';
import { ENGINE_SKILLS } from '@/lib/agent/catalog';
import { sealSecret } from '@/lib/secret';
import { LIMITS, throttleKey, throttled, waitText } from '@/lib/throttle';

const req = (body: unknown = {}, headers = {}) => new Request('http://x/api', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const p = <T extends object>(v: T) => ({ params: Promise.resolve(v) });
/** Deixa o contador no limite, faltando `ms` para zerar. */
const full = (kind: keyof typeof LIMITS, who: string, ms: number) => s.count.set(throttleKey(kind, who), { count: LIMITS[kind].max, resetAt: new Date(Date.now() + ms) });
const used = (kind: keyof typeof LIMITS, who: string) => s.count.get(throttleKey(kind, who))?.count ?? 0;
beforeEach(() => {
  s.user = { id: 'u1', role: 'IC', name: 'Bia' }; s.count.clear(); s.runs = []; s.files = []; s.removed = []; s.stuck = false; s.figma = s.steps = 0;
  Object.assign(s.owner, { anthropicKey: sealSecret('sk-ant-x'), figmaToken: sealSecret('figd_x'), anthropicSkills: Object.fromEntries(ENGINE_SKILLS.map((k) => [k.key, { skillId: k.key }])) });
});

describe('tempo de espera', () => {
  it.each([[1, '1 minuto'], [60_000, '1 minuto'], [60_001, '2 minutos'], [H, '60 minutos'], [H + 1, '2 horas'], [5 * H, '5 horas'], [24 * H, '24 horas']])('%i ms: %s', (ms, text) => expect(waitText(ms)).toBe(text));
  it('os limites que já existiam continuam com a mesma frase', async () => {
    full('password', 'u1', 5 * 60_000);
    const r = (await throttled([['password', 'u1']]))!;
    expect([r.status, (await r.json()).error, r.headers.get('Retry-After')]).toEqual([429, 'Muitas tentativas. Espere 5 minutos e tente de novo.', '300']);
  });
});

describe('análise pela chave do dono', () => {
  const start = (id = 'a1') => analyse(req(), p({ id }));
  it('uma aberta por iniciativa: pedidos juntos recebem a mesma, e só a nova conta', async () => {
    const all = await Promise.all([start(), start(), start()]);
    expect(all.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(new Set(await Promise.all(all.map(async (r) => (await r.json()).id)))).toEqual(new Set(['r1']));
    expect([s.runs.length, used('analysis', 'p1')]).toEqual([1, 1]);
    s.runs[0].status = 'RUNNING'; expect((await start()).status).toBe(200);
    for (const status of ['DONE', 'FAILED']) { s.runs.forEach((r) => { r.status = status; }); expect((await start()).status).toBe(201); }
  });
  it('a análise do Claude da pessoa não ocupa o lugar', async () => {
    s.runs = [{ id: 'm', source: 'MCP', status: 'RUNNING', initiativeId: 'a1' }];
    expect((await start()).status).toBe(201);
  });
  it('no limite do projeto: 429 com o tempo de volta; a já aberta e outro projeto seguem', async () => {
    await start('a1'); full('analysis', 'p1', 3 * H - 1000);
    const r = await start('a2');
    expect([r.status, (await r.json()).error]).toEqual([429, 'Este projeto já começou 20 análises em 24 horas. Espere 3 horas e tente de novo.']);
    expect(s.runs).toHaveLength(1);
    expect((await start('a1')).status).toBe(200);
    expect((await start('b1')).status).toBe(201);
  });
  it('a que falhou não é retomada com outra aberta na mesma iniciativa', async () => {
    await start(); s.runs[0].status = 'FAILED'; const go = () => step(req(), p({ id: 'a1', runId: 'r1' }));
    await start(); expect((await go()).status).toBe(409); expect(s.runs[0].status).toBe('FAILED');
    s.runs[1].status = 'DONE'; expect((await go()).status).toBe(200);
  });
  it('só o passo que executa conta; no limite, a análise fica como estava', async () => {
    await start(); const go = () => step(req(), p({ id: 'a1', runId: 'r1' }));
    expect((await go()).status).toBe(200);
    s.runs[0].lockedAt = new Date(); await go(); // outro passo em andamento
    s.runs[0].lockedAt = null; s.runs[0].status = 'DONE'; await go();
    expect([s.steps, used('analysisStep', 'p1')]).toEqual([1, 1]);
    Object.assign(s.runs[0], { status: 'FAILED', error: 'antes' }); full('analysisStep', 'p1', 2 * H - 1000);
    const r = await go();
    expect([r.status, (await r.json()).error]).toEqual([429, 'As análises deste projeto já usaram os 200 passos de 24 horas. Espere 2 horas e tente de novo.']);
    expect(s.runs[0]).toMatchObject({ status: 'FAILED', error: 'antes', lockedAt: null });
    expect(s.steps).toBe(1);
  });
});

describe('importação do Figma', () => {
  const go = (url = 'https://www.figma.com/design/AbC123xyz90/Nome') => importFigma(req({ kind: 'FLUXO', url }), p({ id: 'a1' }));
  it('conta só quando chama o Figma, e no limite não chama', async () => {
    expect((await go('https://exemplo.com')).status).toBe(400);
    expect(used('figma', 'p1')).toBe(0);
    await go(); expect([s.figma, used('figma', 'p1')]).toEqual([1, 1]);
    full('figma', 'p1', 20 * H - 1000);
    const r = await go();
    expect([r.status, (await r.json()).error, s.figma]).toEqual([429, 'Este projeto já fez 60 importações do Figma em 24 horas. Espere 20 horas e tente de novo.', 1]);
  });
});

describe('envio de arquivos', () => {
  const send = (name = 'a.png', mime = 'image/png') => attach(req({ kind: 'FLUXO', name, mime, size: 10 }), p({ id: 'a1' }));
  const old = new Date(Date.now() - 25 * H);
  const file = (id: string, over = {}) => ({ id, key: `k-${id}`, initiativeId: 'a2', uploaded: false, createdAt: old, ...over });
  const ids = () => s.files.map((f) => f.id);
  it('um envio novo tira do projeto os não confirmados há mais de 24 h, linha e objeto', async () => {
    s.files = [file('velho'), file('confirmado', { uploaded: true }), file('recente', { createdAt: new Date() }), file('outro', { initiativeId: 'b1' })];
    expect((await send()).status).toBe(201);
    expect(s.removed).toEqual(['k-velho']);
    expect(ids()).toEqual(['confirmado', 'recente', 'outro', 'a4']);
  });
  it('armazenamento fora: o envio segue e a linha fica para a próxima', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    s.files = [file('velho')]; s.stuck = true;
    expect((await send()).status).toBe(201);
    expect(ids()).toContain('velho');
    s.stuck = false; await send();
    expect(ids()).not.toContain('velho');
    log.mockRestore();
  });
  it('200 pedidos por pessoa; pedido recusado não conta', async () => {
    expect((await send('a.zip', 'application/zip')).status).toBe(400); expect(used('upload', 'u1')).toBe(0);
    full('upload', 'u1', H);
    const r = await send();
    expect([r.status, (await r.json()).error]).toEqual([429, 'Você já enviou 200 arquivos em 24 horas. Espere 60 minutos e tente de novo.']);
    s.user = { ...s.user, id: 'u2' }; expect((await send()).status).toBe(201);
  });
});

describe('registro de aplicativo', () => {
  const go = (ip = '203.0.113.7') => register(req({ client_name: 'Claude', redirect_uris: ['https://claude.ai/cb'] }, { 'x-real-ip': ip }));
  it('100 por endereço por hora; o 429 segue o formato OAuth, com CORS', async () => {
    expect((await go()).status).toBe(201);
    full('oauthClient', '203.0.113.7', 10 * 60_000);
    const r = await go();
    expect([r.status, await r.json()]).toEqual([429, { error: 'temporarily_unavailable', error_description: 'Muitas tentativas. Espere 10 minutos e tente de novo.' }]);
    expect([r.headers.get('Access-Control-Allow-Origin'), r.headers.get('Retry-After')]).toEqual(['*', '600']);
    expect((await go('203.0.113.8')).status).toBe(201);
  });
});
