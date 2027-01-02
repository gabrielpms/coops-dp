import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const s = vi.hoisted(() => ({
  me: { id: 'gestor', name: 'Ana Gestora', role: 'MANAGER' } as any,
  rows: [] as any[], events: [] as any[], comments: [] as any[], broken: false, lead: null as string | null, active: true, seq: 0,
}));
const matches = (r: any, w: any) => r.userId === w.userId && (w.groupKey === undefined || r.groupKey === w.groupKey) && (w.id === undefined || (w.id.in ? w.id.in.includes(r.id) : r.id === w.id))
  && (w.type === undefined || (w.type.in ? w.type.in.includes(r.type) : r.type === w.type)) && (w.personId === undefined || r.personId === w.personId) && (w.readAt === undefined || r.readAt === w.readAt);
vi.mock('@/lib/session', () => ({ sessionUser: vi.fn(async () => s.me) }));
vi.mock('@/lib/alerts/generate', () => ({ projectAlerts: vi.fn(async () => [{ id: 'a1', title: 'Conecte o Figma', action: { key: 'open-integrations' } }]) }));
vi.mock('@/lib/db', () => {
  const notification = {
    findFirst: vi.fn(async ({ where }: any) => s.rows.find((r) => matches(r, where)) ?? null),
    findMany: vi.fn(async ({ where }: any) => s.rows.filter((r) => matches(r, where))),
    count: vi.fn(async ({ where }: any) => s.rows.filter((r) => matches(r, where)).length),
    create: vi.fn(async ({ data }: any) => { s.rows.push({ id: `n${++s.seq}`, count: 1, readAt: null, project: { id: data.projectId, name: 'Nimbo' }, ...data }); }),
    updateMany: vi.fn(async ({ where, data }: any) => { const hit = s.rows.filter((r) => matches(r, { userId: r.userId, ...where })); hit.forEach((r) => Object.assign(r, data)); return { count: hit.length }; }),
  };
  const db: any = {
    notification,
    $executeRaw: vi.fn(async () => { if (s.broken) throw new Error('banco fora'); return 1; }), // só as novidades usam
    $queryRaw: vi.fn(async () => [{ id: 'pe1' }]),
    $transaction: vi.fn(async (f: any) => f(db)),
    project: { findFirst: vi.fn(async () => ({ id: 'p1', ownerId: 'dono', owner: { name: 'Caio Dono' } })) },
    user: { findFirst: vi.fn(async () => (s.active ? { id: 'x' } : null)) },
    person: { findFirst: vi.fn(async () => ({ id: 'pe1', projectId: 'p1', userId: 'designer', name: 'Bia', reportsTo: s.lead ? [{ leadership: { person: { userId: s.lead } } }] : [] })) },
    eventComment: { findMany: vi.fn(async ({ where: w, take }: any) => s.comments.filter((c) => c.eventId === w.eventId && (typeof w.authorId === 'string' ? c.authorId === w.authorId : c.authorId !== w.authorId.not) && c.createdAt <= w.createdAt.lte).sort((a, b) => b.createdAt - a.createdAt).slice(0, take)) },
    personEvent: { findFirst: vi.fn(async ({ where: w }: any) => s.events.find((e) => e.id === w.id && e.personId === w.personId) ?? null), findMany: vi.fn(async () => []), create: vi.fn(async ({ data }: any) => ({ id: 'ev1', ...data })) },
    delivery: { findMany: vi.fn(async () => []) },
    draft: { deleteMany: vi.fn(async () => ({})) },
  };
  return { db };
});

import { POST as NOTIFY } from '@/app/api/projects/[id]/alerts/notify/route';
import { GET } from '@/app/api/notifications/route';
import { POST as READ } from '@/app/api/notifications/read/route';
import { POST as EVENT } from '@/app/api/people/[personId]/events/route';
import { arrivalOf } from '@/lib/notifications/arrival';
import { notifyComment, notifyEvent, notifyJourney, notifyRating } from '@/lib/notifications/events';
import { notify, saveNotification } from '@/lib/notifications/notify';
import { present } from '@/lib/notifications/present';
import { managerUserOf } from '@/lib/notifications/recipients';

const ana = { id: 'gestor', name: 'Ana Gestora' }, bia = { id: 'designer', name: 'Bia' };
const person = { id: 'pe1', projectId: 'p1', userId: 'designer' };
const card = { type: 'EVENTO', projectId: 'p1', actorName: 'Ana', personId: 'pe1', targetId: 't1', title: 'Conversa de março', meta: {}, count: 1 };
const post = (body: unknown) => new Request('http://x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
beforeEach(() => { Object.assign(s, { me: { ...ana, role: 'MANAGER' }, rows: [], events: [], comments: [], broken: false, lead: null, active: true, seq: 0 }); });

describe('novidades · textos e destino', () => {
  it.each([
    ['EVENTO', '/p/p1/pessoas/pe1/eventos?novidade=n1'], ['COMENTARIO', '/p/p1/pessoas/pe1/eventos?novidade=n1'], ['NOTA_SKILL', '/p/p1/pessoas/pe1/skills'],
    ['JORNADA', '/p/p1/pessoas/pe1/jornada'], ['INICIATIVA', '/p/p1/iniciativas/t1'], ['ENTREGA', '/p/p1/pessoas/pe1/entregas'],
  ])('%s abre %s e diz quem fez', (type, href) => {
    const r = present({ ...card, id: 'n1', type });
    expect(r.href).toBe(href);
    expect(r.title).toMatch(/^Ana /);
  });
  it.each(['EVENTO', 'COMENTARIO'])('%s sem id, ou sem a pessoa, abre o endereço simples', (type) => {
    expect(present({ ...card, type }).href).toBe('/p/p1/pessoas/pe1/eventos');
    expect(present({ ...card, id: 'n1', type, personId: null }).href).toBe('/p/p1/time');
  });
  it.each([['open-integrations', '/admin/integracoes'], ['open-team', '/p/p1/time'], ['open-admin', '/admin/p1']])('PEDIDO com ação %s abre %s', (action, href) => {
    expect(present({ ...card, type: 'PEDIDO', meta: { action } }).href).toBe(href);
  });
  it.each([
    ['EVENTO', { eventType: 'MUDANCA_TIME' }, 1, 'Ana registrou uma mudança de time', 'Conversa de março'],
    ['COMENTARIO', { eventType: 'CHECKIN' }, 1, 'Ana comentou em um check-in', 'Conversa de março'],
    ['COMENTARIO', { eventType: 'FEEDBACK' }, 3, '3 comentários novos em um feedback', 'O mais recente é de Ana · Conversa de março'],
    ['COMENTARIO', { reserved: true }, 2, '2 comentários novos em Eventos', 'O mais recente é de Ana'],
    ['NOTA_SKILL', {}, 1, 'Ana deu nota em uma skill sua', 'Conversa de março'],
    ['NOTA_SKILL', {}, 10, 'Suas skills têm notas novas', 'A mais recente é de Ana · Conversa de março'],
    ['JORNADA', { kind: 'FOCO' }, 1, 'Ana criou um foco na sua jornada', 'Conversa de março'],
    ['JORNADA', { kind: 'FOCO' }, 2, '2 cartas novas na sua jornada', 'A mais recente é de Ana · Conversa de março'],
    ['INICIATIVA', { kind: 'PARTICIPANTE' }, 1, 'Ana chamou você para uma iniciativa', 'Conversa de março'],
    ['INICIATIVA', { kind: 'COMENTARIO', thread: 'INICIATIVA' }, 1, 'Ana comentou em uma iniciativa', 'Conversa de março'],
    ['INICIATIVA', { kind: 'COMENTARIO', thread: 'INICIATIVA' }, 3, '3 comentários novos em uma iniciativa', 'O mais recente é de Ana · Conversa de março'],
    ['INICIATIVA', { kind: 'EXCLUIDA' }, 1, 'Ana excluiu uma iniciativa', 'Conversa de março'],
    ['PEDIDO', {}, 2, '2 pedidos de ajuda com o mesmo aviso', 'O mais recente é de Ana · Conversa de março'],
  ])('texto de %s %j × %i', (type, meta, count, title, detail) => {
    expect(present({ ...card, type, meta, count })).toMatchObject({ title, detail });
  });
  it('ACESSO diz quem criou a senha e o que mudou, e leva a Meus dados', () => {
    expect(present({ ...card, type: 'ACESSO', title: null })).toEqual({ title: 'Ana criou uma senha provisória para você', detail: 'Suas sessões e as conexões do Claude foram encerradas. Se você não pediu, fale com a sua liderança.', href: '/admin' });
  });
  it.each([
    ['ENTREGA_SAIU', 'A entrega saiu do seu perfil', '/p/p1/iniciativas/t1/mesa'],
    ['ENTREGA_PAUSADA', 'A sua entrega ficou pausada', '/p/p1/pessoas/pe1/entregas'],
  ])('cancelamento, %s: diz o que houve com a entrega, e só o nome da iniciativa é cortado', (kind, fato, href) => {
    const n = { ...card, type: 'INICIATIVA', meta: { kind } };
    expect(present(n)).toEqual({ title: 'Ana cancelou uma iniciativa', detail: `${fato} · Conversa de março`, href });
    expect(present({ ...n, title: null }).detail).toBe(fato);
    const { detail } = present({ ...n, title: 'a'.repeat(160) });
    expect(detail).toHaveLength(90);
    expect(detail).toMatch(new RegExp(`^${fato} · a+…$`));
  });
  it('comentário em iniciativa abre a conversa; o convite, a iniciativa', () => {
    const n = { ...card, type: 'INICIATIVA' };
    expect(present({ ...n, meta: { kind: 'COMENTARIO', thread: 'CAMINHO:c1' } }).href).toBe('/p/p1/iniciativas/t1/mesa?conversa=CAMINHO:c1');
    expect(present({ ...n, meta: { kind: 'PARTICIPANTE' } }).href).toBe('/p/p1/iniciativas/t1');
  });
  it('corta o título longo em 90 caracteres', () => {
    const { detail } = present({ ...card, type: 'ENTREGA', title: 'a'.repeat(160) });
    expect(detail).toHaveLength(90);
    expect(detail).toMatch(/…$/);
  });
  it('promoção e mérito não mostram tipo nem título, nem nos comentários', () => {
    expect(present({ ...card, meta: { reserved: true, eventType: 'PROMOCAO' } })).toMatchObject({ title: 'Ana registrou algo em Eventos', detail: 'Abra Eventos para ver o que é.' });
    for (const count of [1, 3]) expect(JSON.stringify(present({ ...card, type: 'COMENTARIO', meta: { reserved: true }, count }))).not.toMatch(/março|promo|mérito/i);
  });
});

describe('novidades · quem recebe', () => {
  it('a liderança da pessoa; sem ela, o dono; nunca a própria pessoa', async () => {
    s.lead = 'lider';
    expect(await managerUserOf('p1', { personId: 'pe1' })).toBe('lider');
    s.lead = null;
    expect(await managerUserOf('p1', { userId: 'designer' })).toBe('dono');
    s.lead = 'designer';
    expect(await managerUserOf('p1', { userId: 'designer' })).toBe('dono');
  });
  it('comentário do manager vai para a pessoa', async () => {
    await notifyComment(ana, person, { id: 'e1', type: 'CHECKIN', title: 'x', createdById: 'outro' });
    expect(s.rows.map((r) => r.userId)).toEqual(['designer']);
  });
  it('comentário da pessoa vai para quem registrou; se foi ela ou alguém sem acesso, para o manager dela', async () => {
    s.lead = 'lider';
    await notifyComment(bia, person, { id: 'e1', type: 'CHECKIN', title: 'x', createdById: 'gestor' });
    await notifyComment(bia, person, { id: 'e2', type: 'FEEDBACK', title: 'x', createdById: 'designer' });
    s.active = false;
    await notifyComment(bia, person, { id: 'e3', type: 'CHECKIN', title: 'x', createdById: 'gestor' });
    expect(s.rows.map((r) => r.userId)).toEqual(['gestor', 'lider', 'lider']);
  });
  it('ninguém recebe o que fez, e pessoa sem conta não recebe', async () => {
    await notifyJourney(bia, person, { id: 'g', title: 'x', kind: 'FOCO' });
    await notifyJourney(ana, { ...person, userId: null }, { id: 'g', title: 'x', kind: 'FOCO' });
    expect(s.rows).toEqual([]);
  });
});

describe('novidades · gravação', () => {
  it('promoção e mérito nem chegam ao banco com tipo ou título', async () => {
    await notifyEvent(ana, person, { id: 'e1', type: 'PROMOCAO', title: 'Agora sênior' });
    await notifyComment(ana, person, { id: 'e1', type: 'MERITO', title: 'Agora sênior' });
    expect(s.rows).toHaveLength(2);
    expect(JSON.stringify(s.rows)).not.toMatch(/sênior|PROMOCAO|MERITO/);
  });
  it('junta o que não foi lido, sem somar a mesma skill duas vezes; depois de lida, abre outra', async () => {
    for (const id of ['a', 'b', 'b']) await notifyRating(ana, person, { id, name: id });
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0].count).toBe(2);
    s.rows[0].readAt = new Date();
    await notifyRating(ana, person, { id: 'c', name: 'c' });
    expect(s.rows.map((r) => r.count)).toEqual([2, 1]);
  });
  it('"Avisar o manager": cliques repetidos da mesma pessoa contam uma vez; de outra pessoa, somam', async () => {
    const ask = () => NOTIFY(post({ alertId: 'a1' }), { params: Promise.resolve({ id: 'p1' }) });
    s.lead = 'lider'; // a resposta traz o nome de quem recebeu, e não o da liderança
    for (const me of [ana, ana, ana, bia]) { s.me = { ...me, role: 'IC' }; const r = await ask(); expect([r.status, await r.json()]).toEqual([200, { ok: true, to: 'Caio Dono' }]); }
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0]).toMatchObject({ type: 'PEDIDO', userId: 'dono', count: 2, actorName: 'Bia' });
  });
  it('se a novidade falhar, o registro do evento é salvo do mesmo jeito', async () => {
    s.broken = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await EVENT(post({ type: 'CHECKIN', title: 'Conversa' }), { params: Promise.resolve({ personId: 'pe1' }) });
    expect(r.status).toBe(201);
    expect(log).toHaveBeenCalled();
    await expect(notify(async () => { throw new Error('ao descobrir quem recebe'); })).resolves.toBeUndefined();
    await expect(saveNotification({ type: 'PEDIDO', projectId: 'p1', actor: ana, userId: 'dono', groupKey: 'g' })).rejects.toThrow();
    log.mockRestore();
  });
});

describe('novidades · rotas', () => {
  it('sem sessão, 401', async () => {
    s.me = null;
    expect((await GET(new Request('http://x/api/notifications'))).status).toBe(401);
    expect((await READ(post({ all: true }))).status).toBe(401);
  });
  it.each([{}, { ids: [] }, { ids: Array(51).fill('a') }, { ids: [1] }, { all: false }, { ids: ['a'], all: true }, 'nada'])('corpo inválido, 400: %j', async (b) => {
    const r = await READ(post(b));
    expect(r.status).toBe(400);
    expect((await r.json()).error).not.toMatch(/invalid/i);
  });
  it('lista só as próprias, sem expor meta, e ignora ids de outra pessoa ao marcar', async () => {
    await notifyJourney(bia, { ...person, userId: 'gestor' }, { id: 'g', title: 'Minha', kind: 'FOCO' });
    await notifyJourney(bia, { ...person, userId: 'outro' }, { id: 'g', title: 'De outra', kind: 'FOCO' });
    const list = await (await GET(new Request('http://x/api/notifications'))).json();
    expect(list.unread).toBe(1);
    expect(Object.keys(list.items[0]).sort()).toEqual(['at', 'detail', 'href', 'id', 'project', 'read', 'title', 'type']);
    expect(await (await GET(new Request('http://x/api/notifications?count=1'))).json()).toEqual({ unread: 1 });
    expect(await (await READ(post({ ids: [s.rows[1].id] }))).json()).toEqual({ ok: true, unread: 1 });
    expect(s.rows[1].readAt).toBeNull();
    expect(await (await READ(post({ ids: [s.rows[0].id] }))).json()).toEqual({ ok: true, unread: 0 });
  });
});

describe('novidades · a chegada no registro', () => {
  const N1 = '11111111-1111-4111-8111-111111111111';
  const at = (min: number) => new Date(Date.UTC(2027, 0, 1, 12, min));
  const nota = (o: object = {}) => { s.rows = [{ id: N1, userId: 'designer', personId: 'pe1', type: 'COMENTARIO', targetId: 'ev1', count: 1, lastAt: at(10), ...o }]; };
  const c = (id: string, min: number, authorId = 'gestor', eventId = 'ev1') => ({ id, eventId, authorId, createdAt: at(min) });
  beforeEach(() => { nota(); s.events = [{ id: 'ev1', personId: 'pe1', person: { userId: 'designer' } }, { id: 'ev2', personId: 'pe2', person: { userId: 'outro' } }]; s.comments = [c('c1', 1), c('c2', 2)]; });

  it('a dona da novidade recebe o registro e o comentário novo', async () => {
    expect(await arrivalOf('designer', 'pe1', N1)).toEqual({ id: N1, eventId: 'ev1', newComments: ['c2'] });
  });
  it('registro novo não traz comentários', async () => {
    nota({ type: 'EVENTO' });
    expect(await arrivalOf('designer', 'pe1', N1)).toEqual({ id: N1, eventId: 'ev1', newComments: [] });
  });
  it.each([
    ['de outra pessoa', { userId: 'outro' }], ['de outro perfil', { personId: 'pe2' }], ['de outro tipo', { type: 'ENTREGA' }],
    ['que não existe', { id: N1.replace('1', '2') }], ['sem registro', { targetId: null }], ['de um registro excluído', { targetId: 'sumiu' }], ['com o registro de outra pessoa', { targetId: 'ev2' }],
  ])('novidade %s: nulo', async (_, o) => {
    nota(o);
    expect(await arrivalOf('designer', 'pe1', N1)).toBeNull();
  });
  it.each(['\0', '', 'n1', `${'1'.repeat(8)}\0`])('endereço que não é de novidade (%j): nulo, sem consultar o banco', async (id) => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.notification.findFirst).mockClear();
    expect(await arrivalOf('designer', 'pe1', id)).toBeNull();
    expect(db.notification.findFirst).not.toHaveBeenCalled();
  });
  it('conta só os últimos `count` de outras pessoas neste registro, em ordem', async () => {
    nota({ count: 2 });
    s.comments = [c('c1', 1), c('c2', 2), c('meu', 3, 'designer'), c('c3', 4), c('meu2', 5, 'designer'), c('fora', 6, 'gestor', 'ev2')];
    expect((await arrivalOf('designer', 'pe1', N1))?.newComments).toEqual(['c2', 'c3']);
  });
  it('quem não é a pessoa do perfil só recebe os comentários dela, e não os de outro manager', async () => {
    nota({ userId: 'gestor', count: 2 });
    s.comments = [c('c1', 1, 'designer'), c('meu', 2), c('c2', 3, 'designer'), c('c3', 4, 'designer'), c('caio', 5, 'outro-gestor')];
    expect((await arrivalOf('gestor', 'pe1', N1))?.newComments).toEqual(['c2', 'c3']);
  });
  it('perfil sem conta: abre o registro, sem comentário novo', async () => {
    nota({ userId: 'gestor' }); s.events[0].person.userId = null;
    expect(await arrivalOf('gestor', 'pe1', N1)).toEqual({ id: N1, eventId: 'ev1', newComments: [] });
  });
  it('o comentário gravado no instante de `lastAt` entra; o posterior, não', async () => {
    nota({ count: 2 });
    s.comments = [c('c1', 1), c('c2', 10), c('c3', 11)];
    expect((await arrivalOf('designer', 'pe1', N1))?.newComments).toEqual(['c1', 'c2']);
  });
  it('promoção e mérito: a lista leva à novidade, sem o identificador do registro', async () => {
    s.rows = [];
    await notifyComment(ana, person, { id: 'reg-secreto', type: 'PROMOCAO', title: 'Agora sênior', createdById: 'outro' });
    s.me = { ...bia, role: 'IC' };
    const body = await (await GET(new Request('http://x/api/notifications'))).text();
    expect(JSON.parse(body).items[0].href).toBe(`/p/p1/pessoas/pe1/eventos?novidade=${s.rows[0].id}`);
    expect(body).not.toMatch(/reg-secreto|sênior|PROMOCAO/);
  });
});

describe('novidades · iniciativa excluída', () => {
  it('a carta abre a lista', () => { expect(present({ ...card, type: 'INICIATIVA', targetId: null, meta: { kind: 'EXCLUIDA' } }).href).toBe('/p/p1/iniciativas'); });
  it('a novidade que chega depois da exclusão não entra', async () => {
    const { db } = await import('@/lib/db');
    const nota = { type: 'INICIATIVA' as const, projectId: 'p1', actor: ana, userId: 'designer', targetId: 'i1', title: 'X', groupKey: 'mesa:i1' };
    vi.mocked(db.$queryRaw).mockResolvedValueOnce([]);
    await saveNotification(nota); expect(s.rows).toHaveLength(0);
    await saveNotification(nota); expect(s.rows).toHaveLength(1);
  });
});
