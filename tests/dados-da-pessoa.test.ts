import { beforeEach, describe, expect, it, vi } from 'vitest';
import { again } from '@/lib/privacy/retry';

process.env.SESSION_SECRET = 'a'.repeat(40);
const s = vi.hoisted(() => ({ user: null as any, consent: false, saved: [] as string[], exported: [] as string[], deleted: 0, person: { id: 'p1', projectId: 'pr1', userId: 'u1', name: 'Bia' } }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user, destroySession: async () => {} }));
vi.mock('@/lib/db', () => {
  const db: any = {
    $queryRaw: async (q: string[]) => (q[0].includes('"Person"') && s.consent ? [{ id: 'p1' }] : []),
    $transaction: (f: any) => f(db),
    person: { findFirst: async () => s.person },
    project: { findUnique: async () => ({ cycleMonths: 3 }) },
    healthCheckin: { create: async () => { s.saved.push('checkin'); return { id: 'h1' }; } },
    draft: { upsert: async ({ create }: any) => { s.saved.push(create.scope); return {}; } },
    wishlistEntry: { deleteMany: async () => ({ count: s.deleted }) },
  };
  return { db };
});
vi.mock('@/lib/privacy/export', async (orig) => ({ ...(await orig<typeof import('@/lib/privacy/export')>()), loadMyData: async (id: string) => { s.exported.push(id); return { geradoEm: new Date('2026-12-29T12:00:00Z'), conta: { nome: '<b>Bia</b>' }, projetos: [] }; } }));

import { POST as answer } from '@/app/api/people/[personId]/health/route';
import { DELETE as withdraw } from '@/app/api/people/[personId]/health/consent/route';
import { PUT as saveDraft } from '@/app/api/drafts/route';
import { GET as download } from '@/app/api/me/export/route';
import { DELETE as leaveList } from '@/app/api/wishlist/route';
import { OWNER_DAYS, pickApprovers } from '@/lib/healthAccess';
import { present } from '@/lib/notifications/present';
import { cleanDraft, type MyData } from '@/lib/privacy/export';
import { toHtml } from '@/lib/privacy/exportHtml';
import { deletionAnswerSchema, deletionSchema } from '@/lib/validation';

const req = (body: unknown, method = 'POST') => new Request('http://x/api', { method, body: JSON.stringify(body) });
const p = { params: Promise.resolve({ personId: 'p1' }) };
beforeEach(() => { s.user = { id: 'u1', role: 'IC', name: 'Bia' }; s.consent = false; s.saved = []; s.exported = []; s.deleted = 0; });

describe('quem aprova a exclusão', () => {
  const bia = { id: 'bia', name: 'Bia' }, dona = { id: 'dona', name: 'Dona' }, all = () => true;
  it('a liderança; quem criou o projeto entra só depois do prazo', () => {
    expect(pickApprovers(bia, dona, OWNER_DAYS - 1, all)).toEqual([bia]);
    expect(pickApprovers(bia, dona, OWNER_DAYS, all)).toEqual([bia, dona]);
    expect(pickApprovers(dona, dona, OWNER_DAYS, all)).toEqual([dona]);
  });
  it('sem liderança que possa responder, quem criou o projeto responde desde o começo', () => {
    expect(pickApprovers(null, dona, 0, all)).toEqual([dona]);
    expect(pickApprovers(bia, dona, 0, (id) => id !== 'bia')).toEqual([dona]);
  });
  it('a própria pessoa nunca aprova: sem mais ninguém, a lista fica vazia', () => {
    expect(pickApprovers(null, dona, 90, (id) => id !== 'dona')).toEqual([]);
  });
});

describe('resposta ao pedido', () => {
  const projectId = '6f1c1f0e-7b1e-4d0c-9a51-0d6c1c1f0e7b';
  it('recusa sem motivo não passa', () => {
    for (const reason of [undefined, '', '   ']) expect(deletionAnswerSchema.safeParse({ projectId, approve: false, reason }).success).toBe(false);
    expect(deletionAnswerSchema.safeParse({ projectId, approve: false, reason: 'Fale comigo antes.' }).success).toBe(true);
  });
  it('aprovar exige dizer o que fazer com os registros', () => {
    expect(deletionAnswerSchema.safeParse({ projectId, approve: true }).success).toBe(false);
    expect(deletionAnswerSchema.safeParse({ projectId, approve: true, keepRecords: false }).success).toBe(true);
  });
  it('pedir exige a senha', () => { expect(deletionSchema.safeParse({}).success).toBe(false); });
});

describe('acordo da saúde', () => {
  const notes = { saude: 3, design: 3, produto: 3, negocio: 3 };
  it('sem o acordo, nem a resposta nem o rascunho são guardados', async () => {
    const r = await answer(req(notes), p), d = await saveDraft(req({ scope: 'health', entityId: 'p1', payload: {} }, 'PUT'));
    expect([r.status, d.status]).toEqual([409, 409]);
    expect((await r.json()).code).toBe('NO_CONSENT');
    expect(s.saved).toEqual([]);
  });
  it('com ele, os dois são guardados; os outros rascunhos não dependem dele', async () => {
    await saveDraft(req({ scope: 'study', entityId: 'p1', payload: {} }, 'PUT'));
    s.consent = true;
    expect((await answer(req(notes), p)).status).toBe(201);
    expect((await saveDraft(req({ scope: 'health', entityId: 'p1', payload: {} }, 'PUT'))).status).toBe(200);
    expect(s.saved).toEqual(['study', 'checkin', 'health']);
  });
  it('o manager não retira o acordo de outra pessoa', async () => {
    s.user = { id: 'u2', role: 'MANAGER', name: 'Caio' };
    expect((await withdraw(req({}, 'DELETE'), p)).status).toBe(403);
  });
});

describe('baixar meus dados', () => {
  it('só os da sessão, em anexo e fora de cache, mesmo com outro id no endereço', async () => {
    const r = await download(new Request('http://x/api/me/export?formato=json&userId=u9'));
    expect(s.exported).toEqual(['u1']);
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('content-disposition')).toBe('attachment; filename="coops-meus-dados-2026-12-29.json"');
  });
  it('sem sessão, com a senha provisória ou com formato desconhecido, não baixa', async () => {
    expect((await download(new Request('http://x/api/me/export?formato=xml'))).status).toBe(400);
    s.user = { id: 'u1', passwordProvisional: true };
    expect((await download(new Request('http://x/api/me/export'))).status).toBe(403);
    s.user = null;
    expect((await download(new Request('http://x/api/me/export'))).status).toBe(401);
    expect(s.exported).toEqual([]);
  });
  it('todo texto do HTML é escapado, inclusive nome de projeto e chave de conteúdo', () => {
    const bad = '<img src=x onerror="alert(1)">&\'';
    const html = toHtml({ geradoEm: new Date(), conta: { nome: bad }, projetos: [{ nome: bad, cartas: [{ registros: [{ tipo: bad, conteudo: { [bad]: [bad] } }] }] }] } as unknown as MyData);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('onerror="');
    expect(html.match(/&#60;img/g)?.length).toBe(5);
  });
  it('datas saem em português, e o vazio não aparece', () => {
    const html = toHtml({ geradoEm: new Date('2026-12-29T12:00:00Z'), conta: { nome: 'Bia', telefone: null }, projetos: [{ nome: 'P', cartas: [{ entregas: [{ titulo: 'Fluxo', data: '2026-03-01', situacao: 'EM_ANDAMENTO' }] }] }] } as unknown as MyData);
    expect(html).toContain('01/03/2026');
    expect(html).toContain('Em andamento');
    expect(html).not.toContain('Telefone');
  });
  it('rascunho sai sem segredo e sem participantes', () => {
    expect(cleanDraft({ texto: 'oi', currentPassword: 'x', a: [{ apiKey: 'y', b: 1 }], participants: ['p9'] })).toEqual({ texto: 'oi', a: [{ b: 1 }] });
  });
});

describe('sair da lista de espera', () => {
  const leave = (token?: string) => leaveList(new Request('http://x', { method: 'DELETE', headers: token ? { 'x-wishlist-token': token } : {} }));
  it('sem o token, ou com um que não é de ninguém, 404', async () => {
    s.deleted = 1;
    expect((await leave()).status).toBe(404);
    s.deleted = 0;
    expect((await leave('errado')).status).toBe(404);
  });
  it('com o token, sai', async () => { s.deleted = 1; expect((await leave('certo')).status).toBe(200); });
});

describe('novidade CONTA', () => {
  const n = { type: 'CONTA', projectId: 'pr1', actorName: 'Bia', personId: null, targetId: 'r1', title: null, count: 1 };
  it.each([['PEDIDO', 'Bia pediu a exclusão da conta', '/admin/exclusao/r1'], ['DESISTENCIA', 'Bia desistiu de excluir a conta', '/p/pr1/time'], ['RECUSA', 'Bia recusou o pedido de exclusão da sua conta', '/admin?dados=1']])('%s', (kind, title, href) => {
    expect(present({ ...n, meta: { kind } })).toMatchObject({ title, href });
  });
  it('a novidade sobre o deck de uma conta excluída abre o time', () => {
    expect(present({ ...n, type: 'ENTREGA', actorName: 'Conta excluída', meta: null }).href).toBe('/p/pr1/time');
  });
});

describe('impasse no banco', () => {
  it('repete o que o banco desfez', async () => {
    let n = 0;
    expect(await again(async () => { if (++n < 3) throw { code: 'P2010', meta: { code: '40P01' } }; return 'ok'; })).toBe('ok');
    expect(n).toBe(3);
  });
  it('desiste depois de quatro vezes, e outros erros sobem na hora', async () => {
    let n = 0;
    await expect(again(async () => { n++; throw { code: 'P2034' }; })).rejects.toEqual({ code: 'P2034' });
    expect(n).toBe(4);
    n = 0;
    await expect(again(async () => { n++; throw new Error('x'); })).rejects.toThrow('x');
    expect(n).toBe(1);
  });
});
