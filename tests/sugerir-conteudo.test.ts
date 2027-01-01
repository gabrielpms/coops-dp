import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const SKILL = '6f1c1f0e-7b1e-4d0c-9a51-0d6c1c1f0e7b', OUTRA = '7f1c1f0e-7b1e-4d0c-9a51-0d6c1c1f0e7b';
type Row = Record<string, any>;
const s = vi.hoisted(() => ({ me: null as any, project: true, active: true, seq: 0, locks: [] as string[], t: {} as Record<string, any[]> }));

vi.mock('@/lib/session', () => ({ sessionUser: async () => s.me, currentUser: async () => s.me }));
vi.mock('@/lib/db', () => {
  const hit = (r: Row, w: Row = {}): boolean => Object.entries(w).every(([k, v]) => (k === 'OR' ? v.some((x: Row) => hit(r, x)) : k === 'project' ? s.project : v && typeof v === 'object' && 'in' in v ? v.in.includes(r[k]) : v && typeof v === 'object' && 'not' in v ? r[k] !== v.not : v && typeof v === 'object' ? true : v === undefined || (r[k] ?? null) === v));
  const first: Row = { studySuggestion: () => ({ status: 'PENDENTE', answeredAt: null }), notification: () => ({ readAt: null, count: 1 }) };
  const table = (n: string) => {
    const rows = () => (s.t[n] ??= []), find = (w: Row) => rows().filter((r) => hit(r, w));
    const one = async ({ where }: Row) => { const r = find(where)[0]; return r ? { ...r } : null; };
    return {
      findFirst: one, findUnique: one, findUniqueOrThrow: one, count: async ({ where }: Row) => find(where).length,
      // o mais novo primeiro, como nas consultas que pedem ordem
      findMany: async ({ where, include = {} }: Row = {}) => find(where).map((r) => ({ ...r, ...Object.fromEntries(Object.entries(include as Row).filter(([k, v]) => v?.where && Array.isArray(r[k])).map(([k, v]) => [k, r[k].filter((x: Row) => hit(x, v.where))])) })).reverse(),
      create: async ({ data }: Row) => { const r = { id: `${n}${++s.seq}`, createdAt: new Date(2027, 0, 1, 0, s.seq), ...first[n]?.(), ...data }; rows().push(r); return { ...r }; },
      updateMany: async ({ where, data }: Row) => { const l = find(where); l.forEach((r) => Object.assign(r, data)); return { count: l.length }; },
      deleteMany: async ({ where }: Row) => { const l = find(where); s.t[n] = rows().filter((r) => !l.includes(r)); return { count: l.length }; },
      delete: async ({ where }: Row) => { s.t[n] = rows().filter((r) => !hit(r, where)); },
    };
  };
  const db: any = new Proxy({} as Row, {
    get: (o, k: string) => (o[k] ??= k === '$transaction' ? (f: any) => f(db) : k === '$executeRaw' ? async (_: unknown, key: string) => { s.locks.push(key); return 1; } : table(k)),
  });
  return { db };
});
vi.mock('@/lib/notifications/recipients', async (orig) => ({ ...(await orig<object>()), isActiveManager: async () => s.active }));

import SkillsPage from '@/app/p/[projectId]/pessoas/[personId]/skills/page';
import BrainGymPage from '@/app/p/[projectId]/pessoas/[personId]/brain-gym/page';
import { POST } from '@/app/api/people/[personId]/suggestions/route';
import { DELETE, PATCH } from '@/app/api/people/[personId]/suggestions/[id]/route';
import { notifySuggestion } from '@/lib/notifications/events';
import { present } from '@/lib/notifications/present';
import { eraseAccount } from '@/lib/privacy/erase';
import { loadMyData } from '@/lib/privacy/export';
import { toHtml } from '@/lib/privacy/exportHtml';
import { loadSuggestions } from '@/lib/suggestions';

const ana = { id: 'ana', name: 'Ana', role: 'MANAGER' }, caio = { id: 'caio', name: 'Caio', role: 'MANAGER' }, bia = { id: 'bia', name: 'Bia', role: 'IC' }, teo = { id: 'teo', name: 'Téo', role: 'IC' };
const as = (u: unknown) => { s.me = u; };
const ctx = (id = '', personId = 'pBia') => ({ params: Promise.resolve({ personId, id }) });
const req = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });
const suggest = (body: object = {}, personId = 'pBia') => POST(req({ type: 'LIVRO', title: 'Um livro', ...body }), ctx('', personId));
const create = async (title = 'Um livro', by: unknown = ana) => { as(by); return (await (await suggest({ title })).json()).suggestion.id as string; };
const answer = (id: string, a: unknown) => PATCH(req({ answer: a }), ctx(id));
const error = async (r: Response) => (await r.json()).error as string;
const news = (userId: string) => (s.t.notification ?? []).filter((n) => n.userId === userId);

beforeEach(() => {
  Object.assign(s, { me: ana, project: true, active: true, seq: 0, locks: [] });
  s.t = {
    user: [ana, caio, bia, teo].map((u) => ({ ...u, email: `${u.id}@x.com` })), skill: [{ id: SKILL, projectId: 'p1', name: 'Pesquisa' }, { id: OUTRA, projectId: 'p2', name: 'Outra' }],
    person: [{ id: 'pBia', projectId: 'p1', userId: 'bia', name: 'Bia' }, { id: 'pAna', projectId: 'p1', userId: 'ana', name: 'Ana' }, { id: 'pNova', projectId: 'p1', userId: null, name: 'Nova' }],
  };
});

describe('sugerir', () => {
  it('guarda tudo, apaga só o rascunho dessa sugestão e avisa a pessoa sem o motivo', async () => {
    s.t.draft = [['ana', 'study-suggestion', 'pBia'], ['ana', 'study-suggestion', 'pNova'], ['ana', 'study', 'pBia'], ['caio', 'study-suggestion', 'pBia']].map(([userId, scope, entityId]) => ({ userId, scope, entityId }));
    const r = await suggest({ url: 'exemplo.com', skillId: SKILL, total: 5, reason: 'Ajuda na entrevista' });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ suggestion: { id: s.t.studySuggestion[0].id } });
    expect(s.t.studySuggestion[0]).toMatchObject({ personId: 'pBia', url: 'exemplo.com', skillId: SKILL, total: 5, reason: 'Ajuda na entrevista', createdById: 'ana', status: 'PENDENTE' });
    expect(s.t.draft).toHaveLength(3);
    expect(s.t.studyItem ?? []).toHaveLength(0);
    expect(news('bia')).toHaveLength(1);
    expect(JSON.stringify(news('bia'))).not.toContain('entrevista');
  });
  it('só com título; pessoa sem conta recebe a sugestão, sem novidade', async () => {
    expect((await suggest({}, 'pNova')).status).toBe(201);
    expect(s.t.studySuggestion[0]).toMatchObject({ url: null, skillId: null, total: 10, reason: null });
    expect(s.t.notification ?? []).toEqual([]);
  });
  it.each([['título vazio', { title: ' ' }], ['link inválido', { url: 'nada' }], ['motivo longo', { reason: 'a'.repeat(501) }], ['tipo desconhecido', { type: 'JOGO' }], ['skill de outro projeto', { skillId: OUTRA }]])('%s: 400', async (_, body) => {
    const r = await suggest(body);
    expect(r.status).toBe(400);
    expect(await error(r)).not.toMatch(/invalid/i);
    expect(s.t.studySuggestion ?? []).toEqual([]);
  });
  it('sem sessão 401; outro projeto 404; IC, para outra pessoa ou para si, e manager para si 403', async () => {
    as(null); expect((await suggest()).status).toBe(401);
    as(teo); expect((await suggest()).status).toBe(403);
    as(bia); expect((await suggest()).status).toBe(403);
    as(ana); expect((await suggest({}, 'pAna')).status).toBe(403);
    s.project = false; expect((await suggest()).status).toBe(404);
    expect(s.t.studySuggestion ?? []).toEqual([]);
  });
});

describe('sugerir a partir da skill', () => {
  const SK2 = '8f1c1f0e-7b1e-4d0c-9a51-0d6c1c1f0e7b', own = `study-suggestion:${SKILL}`;
  it('liga à skill e apaga só o rascunho dela; pelo Brain gym, o da skill fica', async () => {
    const draft = (userId: string, scope: string, entityId = 'pBia') => ({ userId, scope, entityId });
    const rest = [draft('ana', 'study-suggestion'), draft('ana', `study-suggestion:${SK2}`), draft('ana', own, 'pNova'), draft('caio', own)];
    s.t.draft = [draft('ana', own), ...rest];
    expect((await suggest({ skillId: SKILL, fromSkill: true })).status).toBe(201);
    expect(s.t.studySuggestion[0]).toMatchObject({ skillId: SKILL, status: 'PENDENTE' });
    expect(s.t.studySuggestion[0]).not.toHaveProperty('fromSkill');
    expect(s.t.draft).toEqual(rest);
    await suggest({ skillId: SKILL });
    expect(s.t.draft).toEqual(rest.slice(1));
  });
  it.each([['sem skill', {}], ['skill nula', { skillId: null }], ['skill de outro projeto', { skillId: OUTRA }]])('%s: 400, e nada muda', async (_, body) => {
    s.t.draft = [{ userId: 'ana', scope: 'study-suggestion', entityId: 'pBia' }];
    const r = await suggest({ ...body, fromSkill: true });
    expect([r.status, await error(r)]).toEqual([400, expect.stringMatching(/skill/i)]);
    expect([s.t.studySuggestion ?? [], s.t.draft.length]).toEqual([[], 1]);
  });
  it('IC não sugere', async () => { as(teo); expect((await suggest({ skillId: SKILL, fromSkill: true })).status).toBe(403); });

  const open = async (personId = 'pBia') => ((await SkillsPage({ params: Promise.resolve({ projectId: 'p1', personId }) })) as { props: Row }).props;
  const pending = async (personId?: string) => (await open(personId)).skills[0].pending;
  it('a página leva o que espera resposta naquela skill, da mais nova para a mais antiga, e só isso', async () => {
    const send = async (by: unknown, body: object) => { as(by); return (await (await suggest({ skillId: SKILL, ...body })).json()).suggestion.id as string; };
    const a = await send(ana, { title: 'A', reason: 'Motivo' }), b = await send(caio, { title: 'B' });
    await send(ana, { title: 'Sem skill', skillId: null });
    const gone = [await send(ana, { title: 'Aceita' }), await send(ana, { title: 'Recusada' }), await send(ana, { title: 'Retirada' })];
    as(bia); await answer(gone[0], 'ACEITAR'); await answer(gone[1], 'RECUSAR'); as(ana); await DELETE(req({}), ctx(gone[2]));
    const list = (me: string) => [{ id: b, title: 'B', authorName: 'Caio', isMine: me === 'caio' }, { id: a, title: 'A', authorName: 'Ana', isMine: me === 'ana' }];
    for (const u of [ana, caio, bia]) { as(u); expect(await pending()).toEqual(list(u.id)); }
    expect((await open()).skills[0].gym).toBe(1); // só a aceita é estudo ligado
    as(teo); await expect(open()).rejects.toThrow('NEXT_REDIRECT');
  });
  it('os rascunhos por skill vão só para quem pode sugerir', async () => {
    const d = (userId: string, scope: string, entityId: string, title: string) => ({ userId, scope, entityId, payload: { form: { title }, step: 1 } });
    s.t.draft = [d('ana', own, 'pBia', 'Meu'), d('ana', own, 'pAna', 'De outra página'), d('caio', own, 'pBia', 'Do Caio')];
    as(ana); expect(await open()).toMatchObject({ canGrade: true, drafts: { [SKILL]: { form: { title: 'Meu' }, step: 1 } } });
    expect(await open('pAna')).toMatchObject({ canGrade: false, drafts: {} });
    as(bia); expect(await open()).toMatchObject({ canGrade: false, drafts: {} });
  });
});

describe('responder', () => {
  it('"Pôr na fila" cria o conteúdo com 0% e avisa quem sugeriu; duas respostas criam um só', async () => {
    const id = (await (await suggest({ skillId: SKILL, url: 'a.com', total: 5 })).json()).suggestion.id;
    as(bia);
    const rs = await Promise.all([answer(id, 'ACEITAR'), answer(id, 'ACEITAR')]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(s.t.studyItem).toHaveLength(1);
    expect(s.t.studyItem[0]).toMatchObject({ personId: 'pBia', title: 'Um livro', url: 'a.com', skillId: SKILL, total: 5, suggestedById: 'ana', suggestionId: id });
    expect(s.t.studyItem[0].progress ?? 0).toBe(0);
    expect(await rs.find((r) => r.status === 200)!.json()).toEqual({ ok: true, itemId: s.t.studyItem[0].id });
    expect(news('ana')).toHaveLength(1);
    expect(present({ ...news('ana')[0] } as never)).toEqual({ title: 'Bia pôs na fila a sua sugestão', detail: 'Um livro', href: '/p/p1/pessoas/pBia/brain-gym' });
  });
  it('quem sugeriu e deixou de ser manager do projeto não recebe novidade', async () => {
    const id = await create(); s.active = false; as(bia);
    expect((await answer(id, 'ACEITAR')).status).toBe(200);
    expect(news('ana')).toEqual([]);
  });
  it('"Agora não" não cria conteúdo nem novidade, e só quem sugeriu vê', async () => {
    const id = await create(); as(bia);
    expect(await (await answer(id, 'RECUSAR')).json()).toEqual({ ok: true });
    expect([s.t.studyItem ?? [], news('ana')]).toEqual([[], []]);
    const see = (userId: string, isOwn = false, isManager = true) => loadSuggestions('pBia', { userId, isOwn, isManager });
    expect(await see('ana')).toMatchObject([{ id, status: 'RECUSADA', isMine: true, authorName: 'Ana' }]);
    expect(await see('caio')).toEqual([]);
    expect(await see('bia', true, false)).toEqual([]);
  });
  it('a manager não responde pela pessoa; resposta desconhecida 400; inexistente 404', async () => {
    const id = await create();
    expect((await answer(id, 'ACEITAR')).status).toBe(403);
    as(teo); expect((await answer(id, 'ACEITAR')).status).toBe(403);
    as(bia); expect((await answer(id, 'TALVEZ')).status).toBe(400);
    expect((await answer('nada', 'ACEITAR')).status).toBe(404);
    expect(s.t.studySuggestion[0].status).toBe('PENDENTE');
  });
  it('retirada: 409 dizendo o que houve', async () => {
    const id = await create(); await DELETE(req({}), ctx(id)); as(bia);
    const r = await answer(id, 'ACEITAR');
    expect([r.status, await error(r)]).toEqual([409, 'Esta sugestão foi retirada por quem a enviou.']);
  });
});

describe('ver', () => {
  it('outro IC nunca vê; a pessoa e os managers veem o que espera resposta', async () => {
    const id = await create();
    expect(await loadSuggestions('pBia', { userId: 'teo', isOwn: false, isManager: false })).toEqual([]);
    expect(await loadSuggestions('pBia', { userId: 'bia', isOwn: true, isManager: false })).toMatchObject([{ id, isMine: false }]);
    expect(await loadSuggestions('pBia', { userId: 'caio', isOwn: false, isManager: true })).toMatchObject([{ id, isMine: false, createdAt: expect.stringMatching(/^2027-.*Z$/) }]);
  });
});

describe('conteúdo aceito, na página', () => {
  const open = async () => ((await BrainGymPage({ params: Promise.resolve({ projectId: 'p1', personId: 'pBia' }) })) as { props: Row }).props.items as Row[];
  it('leva quem sugeriu e o motivo da sugestão de origem; sem motivo ou sem sugestão, vazio', async () => {
    as(ana); const ids: string[] = [];
    for (const body of [{ title: 'Com motivo', reason: 'Comece pelo capítulo 3' }, { title: 'Sem motivo' }]) ids.push((await (await suggest(body)).json()).suggestion.id);
    as(bia); for (const id of ids) await answer(id, 'ACEITAR');
    s.t.studyItem.push({ id: 'proprio', personId: 'pBia', type: 'LIVRO', title: 'Próprio', total: 10, progress: 0 });
    const see = async () => Object.fromEntries((await open()).map((i) => [i.title, [i.suggestedBy, i.suggestedReason]]));
    const all = { 'Com motivo': ['Ana', 'Comece pelo capítulo 3'], 'Sem motivo': ['Ana', ''], 'Próprio': [null, ''] };
    expect(await see()).toEqual(all);
    as(caio); expect(await see()).toEqual(all);
    s.t.user = s.t.user.filter((u) => u.id !== 'ana'); as(bia);
    expect((await see())['Com motivo']).toEqual(['Conta excluída', 'Comece pelo capítulo 3']);
  });
  it('outro IC não abre a página', async () => { as(teo); await expect(open()).rejects.toThrow('NEXT_REDIRECT'); });
});

describe('retirar', () => {
  it('só quem sugeriu, e só sem resposta; outro manager não descobre a recusa', async () => {
    const id = await create();
    as(caio); expect((await DELETE(req({}), ctx(id))).status).toBe(403);
    as(bia); expect((await DELETE(req({}), ctx(id))).status).toBe(403);
    await answer(id, 'RECUSAR');
    as(caio); expect((await DELETE(req({}), ctx(id))).status).toBe(403);
    as(ana); expect((await DELETE(req({}), ctx(id))).status).toBe(409);
    expect((await DELETE(req({}), ctx('nada'))).status).toBe(404);
  });
  it('a única da carta: a novidade não lida some; a já lida fica', async () => {
    const a = await create();
    expect((await DELETE(req({}), ctx(a))).status).toBe(200);
    expect(news('bia')).toEqual([]);
    const b = await create(); news('bia')[0].readAt = new Date();
    await DELETE(req({}), ctx(b));
    expect(news('bia')).toHaveLength(1);
  });
  it('numa carta com várias, sobra o que ainda espera resposta, com quem sugeriu por último', async () => {
    const a = await create('A'), b = await create('B', caio), c = await create('C');
    expect(news('bia')).toMatchObject([{ count: 3, title: 'C' }]);
    await DELETE(req({}), ctx(c));
    expect(news('bia')).toMatchObject([{ count: 2, title: 'B', actorId: 'caio', actorName: 'Caio', targetId: b, meta: { items: [b, a] } }]);
    as(bia); await answer(b, 'RECUSAR');
    as(ana); await DELETE(req({}), ctx(a));
    expect(news('bia')).toEqual([]);
  });
  it('a novidade que chega depois da retirada não entra, e as duas ações usam a mesma trava', async () => {
    const id = await create(); await DELETE(req({}), ctx(id));
    await notifySuggestion(ana, { id: 'pBia', projectId: 'p1', userId: 'bia' }, { id, title: 'Um livro' });
    expect(news('bia')).toEqual([]);
    expect(new Set(s.locks)).toEqual(new Set(['novidade|bia|sugestao:pBia']));
  });
});

describe('textos da novidade', () => {
  const n = { type: 'SUGESTAO', projectId: 'p1', actorName: 'Ana', personId: 'pBia', targetId: 's', title: 'Um livro', meta: {}, count: 1 };
  it.each([
    [{}, 1, 'Ana sugeriu um conteúdo para você', 'Um livro'],
    [{}, 3, '3 sugestões novas no seu Brain gym', 'A mais recente é de Ana · Um livro'],
    [{ kind: 'ACEITA' }, 2, 'Ana pôs na fila 2 sugestões suas', 'A mais recente: Um livro'],
  ])('%j × %i', (meta, count, title, detail) => expect(present({ ...n, meta, count })).toEqual({ title, detail, href: '/p/p1/pessoas/pBia/brain-gym' }));
});

describe('dados da pessoa', () => {
  const card = { id: 'pBia', projectId: 'p1', userId: 'bia', name: 'Bia', project: { id: 'p1', name: 'Nimbo' }, squads: [], squadCards: [], health: [], journey: [], ratings: [], powerUps: [], deliveries: [], personEvents: [], initiatives: [] };
  const account = { ...bia, projectsOwned: [], mcpTokens: [], drafts: [], deletion: null };
  it('a pessoa baixa as sugestões que recebeu, com quem sugeriu', async () => {
    const at = { createdAt: new Date(), answeredAt: null, type: 'LIVRO', total: 10, skill: null };
    s.t.user = [account, { ...ana }];
    s.t.person = [{ ...card, suggestions: [{ ...at, title: 'A', reason: 'Porque sim', status: 'PENDENTE', createdById: 'ana' }, { ...at, title: 'B', status: 'ACEITA', createdById: null }], studyItems: [{ ...at, title: 'B', suggestionId: 'x', suggestedById: null }, { ...at, title: 'C', suggestionId: null, suggestedById: null }] }];
    const [c] = (await loadMyData('bia')).projetos[0].cartas;
    expect(c.sugestoesDeConteudo).toMatchObject([{ titulo: 'A', motivo: 'Porque sim', situacao: 'PENDENTE', sugeridoPor: 'Ana' }, { titulo: 'B', sugeridoPor: 'Conta excluída' }]);
    expect(c.estudos.map((e) => e.sugeridoPor)).toEqual(['Conta excluída', null]);
  });
  it('a data de conclusão de estudos e power ups entra no arquivo', async () => {
    const fim = new Date('2026-11-20T15:00:00Z'), at = { createdAt: new Date(), completedAt: fim };
    s.t.user = [account];
    s.t.person = [{ ...card, suggestions: [], studyItems: [{ ...at, title: 'A', type: 'LIVRO', skill: null }], powerUps: [{ ...at, name: 'B', type: 'CURSO' }] }];
    const data = await loadMyData('bia'), [c] = data.projetos[0].cartas;
    expect([c.estudos[0].concluidoEm, c.powerUps[0].concluidoEm]).toEqual([fim, fim]);
    expect(toHtml(data)).toContain('Concluído em');
  });
  it('a sugestão retirada não entra no arquivo; a recusada entra', async () => {
    const at = { createdAt: new Date(), answeredAt: null, type: 'LIVRO', total: 10, skill: null, createdById: 'ana' };
    s.t.user = [account, { ...ana }];
    s.t.person = [{ ...card, studyItems: [], suggestions: ['PENDENTE', 'ACEITA', 'RECUSADA', 'RETIRADA'].map((status) => ({ ...at, title: status, status })) }];
    expect((await loadMyData('bia')).projetos[0].cartas[0].sugestoesDeConteudo.map((x) => x.situacao)).toEqual(['PENDENTE', 'ACEITA', 'RECUSADA']);
  });
  it('o rascunho de uma sugestão sobre outra pessoa sai sem o conteúdo', async () => {
    const d = { payload: { form: { title: 'Segredo' } }, updatedAt: new Date() };
    s.t.user = [{ ...account, drafts: [{ ...d, scope: 'study-suggestion', entityId: 'pTeo' }, { ...d, scope: 'study', entityId: 'pBia' }, { ...d, scope: `study-suggestion:${SKILL}`, entityId: 'pTeo' }] }];
    s.t.person = [{ ...card, suggestions: [], studyItems: [] }];
    const data = await loadMyData('bia'), html = toHtml(data);
    expect(data.conta.rascunhos.map((r) => [r.deck, r.conteudo])).toEqual([['study-suggestion', null], ['study', { title: 'Segredo' }], ['study-suggestion', null]]);
    expect(html.match(/Sugestão de conteúdo/g)).toHaveLength(2);
    expect(html).not.toContain(SKILL);
  });
  it('a exclusão de quem sugeriu tira o nome e mantém a sugestão', async () => {
    s.t.draft = [{ userId: 'caio', scope: `study-suggestion:${SKILL}`, entityId: 'pAna' }, { userId: 'caio', scope: `study-suggestion:${SKILL}`, entityId: 'pBia' }];
    await create(); s.t.studyItem = [{ id: 'i', personId: 'pBia', suggestionId: 'x', suggestedById: 'ana' }];
    const { db } = await import('@/lib/db');
    await eraseAccount(db as never, 'ana', new Set());
    expect([s.t.studySuggestion[0].createdById, s.t.studyItem[0].suggestedById]).toEqual([null, null]);
    expect(s.t.draft.map((d) => d.entityId)).toEqual(['pBia']);
    expect(await loadSuggestions('pBia', { userId: 'bia', isOwn: true, isManager: false })).toMatchObject([{ authorName: 'Conta excluída' }]);
  });
});
