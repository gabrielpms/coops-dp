import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

// Quem conduz iniciativas: qualquer papel com acesso ao projeto. As rotas reais rodam contra um banco falso que só conhece os membros de p1.
const s = vi.hoisted(() => ({ user: null as any, members: ['ic', 'mgr'], writes: [] as string[], tokenWhere: null as any }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/storage', async (orig) => ({ ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, objectSize: async () => 10, removeObject: async () => {} }));
vi.mock('@/lib/notifications/events', () => ({ notifyInitiative: async () => {}, notifyParticipants: async () => {} })); // quem recebe é testado em notifications.test.ts
vi.mock('@/lib/db', () => {
  const sees = (w: any) => s.members.includes(w.OR[0].ownerId); // w vem de accessibleWhere
  const write = (name: string, out: unknown = {}) => async () => { s.writes.push(name); return out; };
  const db: any = {
      project: { findFirst: async ({ where }: any) => (where.id === 'p1' && sees(where) ? { id: 'p1', name: 'Projeto' } : null) },
      initiative: { findFirst: async ({ where }: any) => (sees(where.project) ? { id: 'i1', projectId: 'p1', product: 'X', status: 'ABERTA', tableOpenedAt: new Date() } : null), findUnique: async () => ({ status: 'ABERTA' }), create: write('initiative.create', { id: 'i9' }) },
      person: { findMany: async () => [] },
      draft: { deleteMany: write('draft.deleteMany') },
      contextCard: { upsert: write('contextCard.upsert') },
      toolPlay: { findFirst: async ({ where }: any) => (sees(where.initiative.project) ? { id: 'd1', initiative: { status: 'ABERTA' } } : null) },
      responseCard: { findFirst: async ({ where }: any) => (sees(where.play.initiative.project) ? { id: 'r1', play: { initiative: { status: 'ABERTA' } } } : null), update: write('responseCard.update'), updateMany: write('responseCard.updateMany') },
      attachment: { findFirst: async ({ where }: any) => (sees(where.initiative.project) ? { id: 'a1', key: 'k', name: 'n.png', uploaded: true, initiative: { status: 'ABERTA' } } : null), update: write('attachment.update'), delete: write('attachment.delete') },
      mcpToken: { count: async () => 0, create: write('mcpToken.create', { id: 't1' }), findMany: async ({ where }: any) => { s.tokenWhere = where; return []; }, updateMany: async ({ where }: any) => { s.tokenWhere = where; return { count: where.id === `t-${where.userId}` ? 1 : 0 }; } },
      oAuthClient: { findUnique: async () => ({ id: CLIENT, name: 'Claude', redirectUris: [REDIRECT] }) },
      oAuthCode: { create: write('oAuthCode.create') },
      user: { update: write('user.update') },
      $transaction: (f: any) => f(db),
      $queryRaw: async () => [],
  };
  return { db };
});
const { CLIENT, REDIRECT } = vi.hoisted(() => ({ CLIENT: '00000000-0000-4000-8000-000000000001', REDIRECT: 'https://claude.ai/api/mcp/auth_callback' }));

import { requireManagerOfProject } from '@/lib/team';
import { POST as createInitiative } from '@/app/api/projects/[id]/initiatives/route';
import { PUT as putCard } from '@/app/api/initiatives/[id]/context/[kind]/route';
import { DELETE as resetPlay } from '@/app/api/plays/[id]/route';
import { PATCH as patchResponse } from '@/app/api/response-cards/[id]/route';
import { DELETE as deleteAttachment, PATCH as confirmAttachment } from '@/app/api/attachments/[id]/route';
import { DELETE as revokeToken, GET as listTokens, POST as createToken } from '@/app/api/me/integrations/mcp/route';
import { POST as authorize } from '@/app/api/oauth/authorize/route';
import { DELETE as deleteFigma, PUT as putFigma } from '@/app/api/me/integrations/figma/route';
import * as anthropic from '@/app/api/me/integrations/anthropic/route';
import * as anthropicSkills from '@/app/api/me/integrations/anthropic/skills/route';
import * as anthropicTest from '@/app/api/me/integrations/anthropic/test/route';

const ic = { id: 'ic', role: 'IC' }, mgr = { id: 'mgr', role: 'MANAGER' };
const req = (body: unknown = {}, method = 'POST') => new Request('http://x/api', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const p = <T extends object>(v: T) => ({ params: Promise.resolve(v) });
const conduct: [string, number, () => Promise<Response>][] = [
  ['criar iniciativa', 201, () => createInitiative(req({ product: 'Cadastro', problem: 'Abandono', need: '' }), p({ id: 'p1' }))],
  ['editar carta da mesa', 200, () => putCard(req({ text: 'Contexto' }), p({ id: 'i1', kind: 'FLUXO' }))],
  ['revisar o deck de novo', 200, () => resetPlay(req(), p({ id: 'd1', initiative: { status: 'ABERTA' } }))],
  ['decidir carta de resposta', 200, () => patchResponse(req({ decision: 'KEPT' }), p({ id: 'r1', play: { initiative: { status: 'ABERTA' } } }))],
  ['confirmar anexo', 200, () => confirmAttachment(req(), p({ id: 'a1' }))],
  ['remover anexo', 200, () => deleteAttachment(req(), p({ id: 'a1' }))],
];
beforeEach(() => { s.user = null; s.writes = []; s.tokenWhere = null; });

describe('conduzir iniciativas', () => {
  it.each(conduct)('%s: IC e manager do projeto podem', async (_, status, run) => {
    for (const u of [ic, mgr]) {
      s.user = u; s.writes = [];
      expect((await run()).status).toBe(status);
      expect(s.writes.length).toBeGreaterThan(0);
    }
  });
  it.each(conduct)('%s: quem é de fora recebe 404 e quem não entrou, 401, sem gravar nada', async (_, __, run) => {
    for (const [u, status] of [[{ id: 'x', role: 'IC' }, 404], [{ id: 'x', role: 'MANAGER' }, 404], [null, 401]] as const) {
      s.user = u;
      expect((await run()).status).toBe(status);
    }
    expect(s.writes).toEqual([]);
  });
  it('dado inválido continua 400 para o IC', async () => {
    s.user = ic;
    expect((await createInitiative(req({ product: '' }), p({ id: 'p1' }))).status).toBe(400);
    expect((await patchResponse(req({ decision: 'TALVEZ' }), p({ id: 'r1', play: { initiative: { status: 'ABERTA' } } }))).status).toBe(400);
    expect(s.writes).toEqual([]);
  });
});

describe('conectar o próprio Claude', () => {
  it('o IC cria, lista e revoga só os próprios tokens', async () => {
    s.user = ic;
    expect((await createToken(req({ name: 'Meu Claude' }))).status).toBe(201);
    expect((await listTokens(new Request('http://x/api'))).status).toBe(200);
    expect(s.tokenWhere.userId).toBe('ic');
    expect((await revokeToken(req({ id: 't-ic' }))).status).toBe(200);
    expect((await revokeToken(req({ id: 't-mgr' }))).status).toBe(404);
    expect((await createToken(req({ name: ' ' }))).status).toBe(400);
  });
  it('o IC autoriza por OAuth; sem sessão, 401', async () => {
    const body = { client_id: CLIENT, redirect_uri: REDIRECT, code_challenge: 'c'.repeat(43), approve: true };
    s.user = ic;
    const r = await authorize(req(body));
    expect(r.status).toBe(200);
    expect(new URL((await r.json()).redirect).searchParams.get('code')).toBeTruthy();
    s.user = null;
    expect((await authorize(req(body))).status).toBe(401);
    expect((await listTokens(new Request('http://x/api'))).status).toBe(401);
  });
});

describe('o que continua só com o manager', () => {
  it('chave da Anthropic, skills do motor e token do Figma respondem 403 ao IC', async () => {
    s.user = ic;
    const handlers = [putFigma, deleteFigma, ...[anthropic, anthropicSkills, anthropicTest].flatMap((m) => Object.entries(m).filter(([k]) => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(k)).map(([, h]) => h))] as ((r: Request) => Promise<Response>)[];
    expect(handlers.length).toBeGreaterThanOrEqual(5);
    for (const h of handlers) expect((await h(req())).status).toBe(403);
    expect(s.writes).toEqual([]);
  });
  it('as rotas de time e projeto seguem barrando o IC', async () => {
    s.user = ic;
    expect(((await requireManagerOfProject('p1')) as Response).status).toBe(403);
    s.user = mgr;
    expect(await requireManagerOfProject('p1')).toMatchObject({ project: { id: 'p1' } });
  });
});
