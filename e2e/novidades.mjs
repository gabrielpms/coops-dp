// Caixa de Novidades (docs/iniciativas/novidades/especificacao.md). O número no começo de cada checagem é o critério de aceite.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/novidades.mjs [regras|telas|ic|corridas|celular]   (sem nome, roda tudo)
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { PrismaClient } = require('@prisma/client');
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-nov-';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) throw new Error('Só no banco descartável: carregue scripts/ambiente-teste.sh antes.');
const db = new PrismaClient(), only = process.argv[2];
let bad = 0, serial = 0; const errors = [];
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok   ' : 'FALHA', n, c || x === undefined ? '' : JSON.stringify(x).slice(0, 700)); };
const until = async (f, ms = 9000) => { const t = Date.now(); let v; do { v = await f().catch(() => null); if (v) return v; await new Promise((r) => setTimeout(r, 60)); } while (Date.now() - t < ms); return v; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const call = (cookie) => async (m, u, b, raw) => { const r = await fetch(BASE + u, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: raw ?? (b && JSON.stringify(b)) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, t }; };
// o convite entra pelo link: o código é o mesmo de lib/invites.ts, com o segredo do banco descartável
const codeOf = async (email) => { const i = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); return i ? `${i.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${i.id}`).digest('base64url')}` : undefined; };
const signup = async (name, email) => { const r = await fetch(BASE + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password: 'senha-forte-123', role: 'MANAGER', invite: await codeOf(email) }) }); if (r.status !== 201) throw new Error(await r.text()); const cookie = r.headers.get('set-cookie').split(';')[0]; return { name, email, cookie, api: call(cookie) }; };

/** Dona do projeto, duas managers (Caio lidera a Joana), duas designers e a dona de outro projeto. */
async function scene(skills = 10) {
  const st = `${Date.now()}${serial++}`, em = (n) => `${n}${st}@x.com`;
  const dona = await signup('Marina Alves', em('marina'));
  const pr = (await dona.api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: Array.from({ length: skills }, (_, i) => `Skill ${i + 1}`), invites: [['Joana Reis', 'IC'], ['Téo Martins', 'IC'], ['Lia Prado', 'MANAGER'], ['Caio Nunes', 'MANAGER']].map(([name, position]) => ({ name, email: em(name.slice(0, 3).toLowerCase().replace('é', 'e')), position })) })).d.project.id;
  const joana = await signup('Joana Reis', em('joa')), teo = await signup('Téo Martins', em('teo')), lia = await signup('Lia Prado', em('lia')), caio = await signup('Caio Nunes', em('cai'));
  const fora = await signup('Fora Silva', em('fora')); const prFora = (await fora.api('POST', '/api/projects', { name: 'Outro', segment: 'Saúde', skills: ['A'] })).d.project.id;
  for (const w of [dona, joana, teo, lia, caio]) { const p = await db.person.findFirst({ where: { projectId: pr, email: w.email } }) ?? await db.person.findFirst({ where: { projectId: pr, name: w.name } }); Object.assign(w, { pid: p.id, uid: p.userId, p: `/api/people/${p.id}`, page: `/p/${pr}/pessoas/${p.id}` }); }
  await db.leadership.create({ data: { projectId: pr, personId: caio.pid, members: { create: { personId: joana.pid } } } });
  return { pr, prFora, dona, joana, teo, lia, caio, fora, skills: await db.skill.findMany({ where: { projectId: pr }, orderBy: { position: 'asc' } }) };
}
const inbox = async (w) => (await w.api('GET', '/api/notifications')).d;
const unread = async (w) => (await w.api('GET', '/api/notifications?count=1')).d.unread;
const clear = (...ws) => Promise.all(ws.map((w) => w.api('POST', '/api/notifications/read', { all: true })));
const checkin = async (by, to, title = 'Prioridades do trimestre') => (await by.api('POST', to.p + '/events', { type: 'CHECKIN', title })).d.event.id;

// ---------------------------------------------------------------- regras, direto na API
async function regras() {
  const { pr, prFora, dona, joana, teo, lia, caio, fora, skills } = await scene();
  // 1, 4 e textos
  const LONGO = 'Título bem comprido '.repeat(8).trim();
  const ev = await checkin(lia, joana), fb = (await lia.api('POST', joana.p + '/events', { type: 'FEEDBACK', title: LONGO })).d.event.id;
  await lia.api('POST', joana.p + '/events', { type: 'MUDANCA_TIME', title: 'Para o squad Cartões' });
  await lia.api('POST', joana.p + '/journey', { kind: 'OBJETIVO', title: 'Conduzir a descoberta', signal: 's' });
  await lia.api('PUT', joana.p + '/ratings', { skillId: skills[0].id, managerScore: 4 });
  await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'oi' });
  let b = await inbox(joana); const has = (t, d) => b.items.some((x) => x.title === t && (d instanceof RegExp ? d.test(x.detail) : x.detail === d));
  ok('1 seis cartas novas, contador 6', b.items.length === 6 && b.unread === 6 && await unread(joana) === 6, b);
  ok('1 textos: check-in, feedback cortado, mudança, jornada, skill, comentário', has('Lia Prado registrou um check-in', 'Prioridades do trimestre') && has('Lia Prado registrou um feedback', /^.{80,91}…$/) && has('Lia Prado registrou uma mudança de time', 'Para o squad Cartões') && has('Lia Prado criou um objetivo na sua jornada', 'Conduzir a descoberta') && has('Lia Prado deu nota em uma skill sua', 'Skill 1') && has('Lia Prado comentou em um check-in', 'Prioridades do trimestre'), b.items);
  ok('1 diz o projeto', b.items.every((x) => x.project.id === pr && x.project.name === 'Nimbo Pay'));
  ok('1 ordem da mais recente para a mais antiga', b.items.every((x, i, a) => !i || a[i - 1].at >= x.at));
  for (const x of b.items) { const r = await joana.api('GET', x.href); ok(`7 destino responde: ${x.type}`, r.s === 200, [x.href, r.s]); }
  ok('4 quem agiu e os outros não recebem', (await Promise.all([lia, caio, dona, teo, fora].map(unread))).every((n) => n === 0));
  await clear(joana);
  // 2 e 3
  const d1 = (await joana.api('POST', joana.p + '/deliveries', { title: 'Novo fluxo' })).d.delivery.id;
  ok('2/3 entrega vai só para a liderança', await unread(caio) === 1 && await unread(dona) === 0 && await unread(lia) === 0);
  await teo.api('POST', teo.p + '/deliveries', { title: 'Sem liderança' });
  ok('3 sem liderança, vai à dona', await unread(dona) === 1 && await unread(caio) === 1 && await unread(lia) === 0); await clear(dona);
  await joana.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'obrigada' });
  ok('2 comentário da pessoa vai a quem registrou', (await inbox(lia)).items[0]?.title === 'Joana Reis comentou em um check-in' && await unread(caio) === 1 && await unread(dona) === 0); await clear(lia);
  const own = (await joana.api('POST', joana.p + '/events', { type: 'FEEDBACK', title: 'Eu registrei' })).d.event.id;
  ok('fora do escopo: feedback da própria pessoa não avisa', await unread(caio) === 1 && await unread(joana) === 0);
  await joana.api('POST', `${joana.p}/events/${own}/comments`, { text: 'x' });
  ok('2 comentário no próprio registro vai à liderança', (await inbox(caio)).items[0].type === 'COMENTARIO' && await unread(caio) === 2);
  await lia.api('POST', `/api/projects/${pr}/initiatives`, { product: 'Recuperação de senha' });
  ok('2/3 iniciativa vai ao manager de quem abriu', (await inbox(dona)).items[0].title === 'Lia Prado abriu uma iniciativa' && (await dona.api('GET', (await inbox(dona)).items[0].href)).s === 200 && await unread(caio) === 2); await clear(dona);
  await dona.api('POST', `/api/projects/${pr}/initiatives`, { product: 'Da dona' }); ok('4 a dona abre e não recebe', await unread(dona) === 0);
  await db.user.update({ where: { id: caio.uid }, data: { blockedAt: new Date() } }); await joana.api('POST', joana.p + '/deliveries', { title: 'X' });
  ok('3 liderança com conta bloqueada: vai à dona', await unread(dona) === 1); await db.user.update({ where: { id: caio.uid }, data: { blockedAt: null } });
  await db.user.update({ where: { id: caio.uid }, data: { role: 'IC' } }); await joana.api('POST', joana.p + '/deliveries', { title: 'Y' });
  ok('3 liderança que não é manager: vai à dona', await unread(dona) === 2); await db.user.update({ where: { id: caio.uid }, data: { role: 'MANAGER' } }); await clear(dona);
  await lia.api('POST', lia.p + '/deliveries', { title: 'Z' }); await caio.api('POST', caio.p + '/deliveries', { title: 'W' });
  ok('3 managers sem liderança, inclusive a própria liderança: vai à dona', await unread(dona) === 2); await clear(dona);
  // 13
  await db.delivery.update({ where: { id: d1 }, data: { deletedAt: new Date() } });
  ok('13 entrega removida e não lida sai da caixa e do contador', await unread(caio) === 1 && !(await inbox(caio)).items.some((x) => x.detail === 'Novo fluxo'));
  await clear(joana, caio);
  // 5
  for (const type of ['PROMOCAO', 'MERITO']) {
    const id = (await lia.api('POST', joana.p + '/events', { type, title: 'SEGREDO', msg: 'SEGREDO' })).d.event.id;
    await lia.api('POST', `${joana.p}/events/${id}/comments`, { text: 'SEGREDO' }); let r = await joana.api('GET', '/api/notifications');
    ok(`5 ${type}: registro e comentário sem tipo nem título`, r.d.items[0].title === 'Lia Prado comentou algo em Eventos' && r.d.items[0].detail === 'Abra Eventos para ler.' && r.d.items[1].title === 'Lia Prado registrou algo em Eventos' && r.d.items[1].detail === 'Abra Eventos para ver o que é.', r.d.items.slice(0, 2));
    await lia.api('POST', `${joana.p}/events/${id}/comments`, { text: 'SEGREDO 2' }); await joana.api('POST', `${joana.p}/events/${id}/comments`, { text: 'SEGREDO 3' });
    r = await joana.api('GET', '/api/notifications'); const l = await lia.api('GET', '/api/notifications');
    ok(`5 ${type}: agrupado sem tipo nem título`, r.d.items[0].title === '2 comentários novos em Eventos' && r.d.items[0].detail === 'O mais recente é de Lia Prado', r.d.items[0]);
    const all = [r.t, l.t, (await joana.api('GET', '/api/notifications?count=1')).t, (await joana.api('POST', '/api/notifications/read', { ids: [r.d.items[0].id] })).t].join();
    ok(`5 ${type}: nada nas respostas, nem o id do evento nem campos internos`, !/SEGREDO|PROMO|M[EÉ]RITO|reserved|meta|targetId|groupKey/i.test(all) && !all.includes(id), all);
    ok(`5 ${type}: nem no banco da novidade`, !/SEGREDO|PROMOCAO|MERITO/.test(JSON.stringify(await db.notification.findMany({ where: { targetId: id } }))));
    ok(`5 ${type}: campos da resposta`, Object.keys(r.d.items[0]).sort().join() === 'at,detail,href,id,project,read,title,type', Object.keys(r.d.items[0]));
    await clear(joana, lia);
  }
  // 6
  const rs = await Promise.all(skills.map((s) => lia.api('PUT', joana.p + '/ratings', { skillId: s.id, managerScore: 3 }))); b = await inbox(joana);
  ok('6 dez notas simultâneas: salvas e uma carta', rs.every((r) => r.s === 200) && b.unread === 1 && b.items[0].title === 'Suas skills têm notas novas' && /^A mais recente é de Lia Prado · Skill \d+$/.test(b.items[0].detail), b.items.slice(0, 2)); await clear(joana);
  for (const v of [1, 2, 3]) await lia.api('PUT', joana.p + '/ratings', { skillId: skills[0].id, managerScore: v });
  ok('6 a mesma nota três vezes não vira "notas novas"', (await inbox(joana)).items[0].title === 'Lia Prado deu nota em uma skill sua' && await unread(joana) === 1); await clear(joana);
  await Promise.all([1, 2, 3, 4].map((i) => (i % 2 ? lia : caio).api('POST', `${joana.p}/events/${ev}/comments`, { text: 'c' + i }))); b = await inbox(joana);
  ok('6 comentários simultâneos de duas pessoas: uma carta de 4', b.unread === 1 && b.items[0].title === '4 comentários novos em um check-in', b.items[0]);
  await lia.api('POST', `${joana.p}/events/${fb}/comments`, { text: 'z' }); ok('6 outro evento: outra carta', await unread(joana) === 2); await clear(joana);
  await lia.api('POST', joana.p + '/journey', { kind: 'OBJETIVO', title: 'Um', signal: 's' }); await lia.api('POST', joana.p + '/journey', { kind: 'FOCO', title: 'Skill 2', levelFrom: 2, levelTo: 3 }); b = await inbox(joana);
  ok('6 jornada agrupa', b.unread === 1 && b.items[0].title === '2 cartas novas na sua jornada' && b.items[0].detail === 'A mais recente é de Lia Prado · Skill 2', b.items[0]); await clear(joana);
  await lia.api('POST', joana.p + '/journey', { kind: 'FOCO', title: 'Skill 3', levelFrom: 2, levelTo: 3 }); b = await inbox(joana); ok('6 depois de lida, outra carta', b.unread === 1 && b.items[0].title === 'Lia Prado criou um foco na sua jornada', b.items[0]);
  // 9
  const id = b.items[0].id;
  for (const w of [lia, dona, fora]) { const r = await w.api('POST', '/api/notifications/read', { ids: [id] }); ok(`9 ${w.name} não marca a de outra pessoa`, r.s === 200 && r.d.ok && await unread(joana) === 1); }
  ok('9 outro projeto não vê nada', (await inbox(fora)).items.length === 0);
  const no = call(); ok('9 sem sessão: 401 nas três rotas', (await no('GET', '/api/notifications')).s === 401 && (await no('GET', '/api/notifications?count=1')).s === 401 && (await no('POST', '/api/notifications/read', { all: true })).s === 401 && (await no('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'integration:figma' })).s === 401);
  ok('9 pessoa de outro projeto não pede ajuda neste', (await fora.api('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'integration:figma' })).s === 404);
  ok('9 IC não registra em Eventos de outra pessoa nem gera novidade', (await teo.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'x' })).s === 403 && await unread(joana) === 1);
  for (const [n, body, raw] of [['vazio', {}], ['ids vazio', { ids: [] }], ['51 ids', { ids: Array(51).fill('a') }], ['all false', { all: false }], ['os dois', { all: true, ids: [id] }], ['ids não é lista', { ids: id }], ['JSON quebrado', null, '{']]) { const r = await joana.api('POST', '/api/notifications/read', body, raw); ok(`contrato: corpo inválido (${n}) é 400`, r.s === 400 && !!r.d.error, r); }
  const other = await db.person.create({ data: { projectId: prFora, name: joana.name, email: joana.email, userId: joana.uid } }); await fora.api('POST', `/api/people/${other.id}/events`, { type: 'CHECKIN', title: 'Outro projeto' });
  b = await inbox(joana); ok('todos os projetos na mesma caixa', new Set(b.items.map((x) => x.project.name)).size === 2 && b.unread === 2, b.items.slice(0, 2));
  await db.person.update({ where: { id: joana.pid }, data: { deletedAt: new Date() } }); b = await inbox(joana);
  ok('9 perdeu o acesso: deixa de ver, no contador e na lista', b.unread === 1 && b.items.every((x) => x.project.id === prFora) && await unread(joana) === 1, b); await db.person.update({ where: { id: joana.pid }, data: { deletedAt: null } });
  await db.notification.updateMany({ where: { userId: joana.uid, projectId: prFora }, data: { lastAt: new Date(Date.now() - 91 * 864e5) } }); ok('contrato: 90 dias', await unread(joana) === 1);
  // 12
  await db.initiative.create({ data: { projectId: pr, product: 'Antiga' } }); const html = (await dona.api('GET', `/p/${pr}/iniciativas`)).t; ok('12 autor na página; antiga sem autor', /createdBy\\":\\"Lia Prado/.test(html) && /createdBy\\":null/.test(html));
  // 11, na API
  for (let i = 0; i < 2; i++) ok('11 avisar responde ok', (await joana.api('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'integration:figma' })).s === 200);
  await teo.api('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'integration:figma' }); b = await inbox(dona);
  ok('11/6 dois cliques da Joana e um do Téo: uma carta, dois pedidos, só para a dona', b.unread === 1 && b.items[0].title === '2 pedidos de ajuda com o mesmo aviso' && /^O mais recente é de Téo Martins · /.test(b.items[0].detail) && await unread(caio) === 0, b.items[0]);
  ok('11 aviso que não existe: 404', (await joana.api('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'nada' })).s === 404);
  // 10: por último, porque tira a tabela do lugar
  await db.$executeRawUnsafe('ALTER TABLE "Notification" RENAME TO "Notification_fora"');
  try {
    const n = () => Promise.all([db.personEvent.count({ where: { personId: joana.pid } }), db.eventComment.count({ where: { eventId: ev } }), db.delivery.count({ where: { personId: joana.pid } }), db.journeyGoal.count({ where: { personId: joana.pid } }), db.initiative.count({ where: { projectId: pr } })]); const a = await n();
    const r = [await lia.api('POST', joana.p + '/events', { type: 'CHECKIN', title: 'q' }), await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'q' }), await joana.api('POST', joana.p + '/deliveries', { title: 'q' }), await lia.api('POST', joana.p + '/journey', { kind: 'OBJETIVO', title: 'q', signal: 's' }), await lia.api('POST', `/api/projects/${pr}/initiatives`, { product: 'q' }), await lia.api('PUT', joana.p + '/ratings', { skillId: skills[5].id, managerScore: 5 })];
    ok('10 as seis ações são salvas com a tabela fora do ar', r.every((x) => x.s < 300) && (await n()).every((v, i) => v === a[i] + 1) && (await db.skillRating.findFirst({ where: { personId: joana.pid, skillId: skills[5].id } })).managerScore === 5, r.map((x) => x.s));
    const q = await joana.api('POST', `/api/projects/${pr}/alerts/notify`, { alertId: 'integration:figma' }); ok('11 avisar com a tabela fora: diz que não deu', q.s === 500 && /Tente de novo/.test(q.d.error), q);
  } finally { await db.$executeRawUnsafe('ALTER TABLE "Notification_fora" RENAME TO "Notification"'); }
}

// ---------------------------------------------------------------- telas
let br; const open = async (w, o = {}) => { br ??= await chromium.launch(); const c = await br.newContext({ viewport: { width: 1280, height: 860 }, ...o }); const [k, ...v] = w.cookie.split('='); await c.addCookies([{ name: k, value: v.join('='), url: BASE }]); const p = await c.newPage(); p.quiet = false; p.on('pageerror', (e) => errors.push(`${w.name}: ${e}`)); p.on('console', (m) => { if (m.type() === 'error' && !p.quiet) errors.push(`${w.name}: ${m.text().slice(0, 300)}`); }); return p; };
const bell = (p) => p.locator('.coops-nvb'), lbl = (p, re) => until(async () => re.test(await bell(p).getAttribute('aria-label')));
const cards = (p) => p.locator('.coops-nvc'), card = (p, kicker) => p.locator('.coops-nvc', { has: p.locator('.coops-nvc__k', { hasText: kicker }) }).first();
const sheet = async (p) => { await bell(p).click(); await p.locator('.coops-nvlist, .coops-nvempty').first().waitFor(); await p.waitForTimeout(700); };
const back = (p) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const at = (p, sel) => until(() => p.evaluate((s) => document.activeElement?.matches(s), sel));
const flat = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.coops-sheet')].every((s) => s.scrollWidth <= s.clientWidth));
const settled = (p) => until(() => p.evaluate(() => !document.documentElement.classList.contains('coops-leaving') && !document.querySelector('.coops-sheet')));

async function telas() {
  const { pr, dona, joana, lia, caio, skills } = await scene(3); const p = await open(joana);
  await p.goto(BASE + joana.page); ok('sem novidades: sem selo', await lbl(p, /nenhuma/) && await p.locator('.coops-nvb__n').count() === 0);
  await sheet(p); ok('8 vazio de designer', await p.getByText('Nenhuma novidade por enquanto').isVisible() && await p.getByText('der nota em uma skill sua').isVisible()); await p.screenshot({ path: S + 'vazio-designer.png' });
  await p.keyboard.press('Escape'); ok('14 Esc fecha e o foco volta ao botão', await at(p, '.coops-nvb') && await p.locator('.coops-sheet').count() === 0);
  const ev = await checkin(lia, joana); await lia.api('POST', joana.p + '/events', { type: 'MERITO', title: 'SEGREDO', msg: 'x' }); await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'Vamos nessa' }); await lia.api('PUT', joana.p + '/ratings', { skillId: skills[0].id, managerScore: 4 }); await lia.api('POST', joana.p + '/journey', { kind: 'OBJETIVO', title: 'Conduzir a descoberta', signal: 's' });
  await back(p); ok('1 volta à aba: contador sobe para 5', await lbl(p, /: 5 não lidas/)); ok('14 anuncia ao leitor de tela', await until(async () => /5 não lidas/.test(await p.locator('header .coops-asr').textContent())));
  await bell(p).focus(); await p.keyboard.press('Enter'); await cards(p).first().waitFor(); await p.waitForTimeout(1200); await p.screenshot({ path: S + 'designer-1280.png' });
  ok('5 a folha não mostra o segredo', !/SEGREDO|mérito/i.test(await p.locator('.coops-sheet').innerText())); ok('14 abrir não marca como lido; foco na folha', await unread(joana) === 5 && await at(p, '.coops-sheet'));
  ok('14 folha é diálogo com nome; cartas são links em lista', await p.getByRole('dialog', { name: 'Novidades' }).count() === 1 && await p.getByRole('list', { name: 'Novidades' }).getByRole('link').count() === 5);
  const seen = []; for (let i = 0; i < 9; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => (document.activeElement.closest('.coops-sheet') ? document.activeElement.innerText.slice(0, 40) || document.activeElement.ariaLabel : 'FORA'))); }
  ok('14 Tab passa por tudo e circula na folha', !seen.includes('FORA') && new Set(seen.slice(0, 7)).size === 7 && seen[7] === seen[0], seen);
  await p.keyboard.press('Escape'); await at(p, '.coops-nvb');
  // 7: cada carta do designer, clicada a partir do perfil
  for (const [k, end, text] of [['COMENTÁRIO', 'eventos', 'Registros'], ['EVENTOS', 'eventos', 'Registros'], ['SKILLS', 'skills', 'Autoavaliação de skills'], ['JORNADA', 'jornada', 'Conduzir a descoberta']]) {
    await p.goto(BASE + joana.page); await lbl(p, /não lida/); const n = await unread(joana); await sheet(p); await card(p, k).click(); await p.waitForURL((u) => u.pathname === `${joana.page}/${end}`); await settled(p);
    const shown = await p.getByText(text).first().waitFor({ timeout: 8000 }).then(() => true, () => false); ok(`7 carta ${k} abre ${end}, marca uma e fecha a folha`, shown && await until(async () => await unread(joana) === n - 1), await unread(joana));
    if (k === 'COMENTÁRIO') { await p.screenshot({ path: S + 'carta-comentario.png' }); ok('7 o registro comentado já está aberto, no comentário', await p.getByRole('dialog', { name: 'Prioridades do trimestre' }).getByText('Vamos nessa').waitFor().then(() => true, () => false)); }
    await p.reload(); ok(`7 ${k} continua lida depois de recarregar`, await lbl(p, n - 1 ? new RegExp(`: ${n - 1} não`) : /nenhuma/));
  }
  // 7: marcar todas
  await sheet(p); await p.screenshot({ path: S + 'lidas-1280.png' }); p.quiet = true;
  await p.route('**/api/notifications/read', (r) => setTimeout(() => r.fulfill({ status: 500, body: '{}' }), 400)); await p.getByText('Marcar todas como lidas').click(); ok('marcar todas: some o botão e o foco vai para a folha', await p.getByText('Tudo lido').isVisible() && await at(p, '.coops-sheet'));
  ok('marcar todas falhou: volta e avisa', await p.getByText('Não deu para marcar como lidas. Tente de novo.').waitFor().then(() => true, () => false) && await lbl(p, /1 não lida$/)); await p.screenshot({ path: S + 'erro-marcar.png' });
  await p.unroute('**/api/notifications/read'); p.quiet = false; await p.getByText('Marcar todas como lidas').dblclick().catch(() => {}); await until(async () => await unread(joana) === 0); await p.reload(); ok('7 marcar todas zera e persiste', await lbl(p, /nenhuma/) && await p.locator('.coops-nvb__n').count() === 0);
  // 8: erro ao carregar
  await p.route('**/api/notifications', async (r) => { await wait(900); await r.fulfill({ status: 500, body: '{}' }); }); p.quiet = true; await bell(p).click(); ok('8 carregando', await p.locator('.coops-loader').waitFor().then(() => true, () => false));
  await p.getByText('Tentar de novo').waitFor(); await p.waitForTimeout(500); await p.screenshot({ path: S + 'erro-carregar.png' }); await p.unroute('**/api/notifications'); p.quiet = false; await p.getByText('Tentar de novo').click(); ok('8 tentar de novo recupera', await cards(p).first().waitFor().then(() => true, () => false)); await p.keyboard.press('Escape');
  p.quiet = true; await p.route('**/api/notifications**', (r) => r.abort()); await p.goto(BASE + joana.page + '/eventos'); await p.locator('[aria-label="Abrir o registro Prioridades do trimestre"]').click(); ok('8 com as novidades fora do ar, a tela segue funcionando', await p.getByText('Vamos nessa').waitFor().then(() => true, () => false)); await p.unroute('**/api/notifications**'); p.quiet = false;
  // 11
  await p.goto(BASE + `/p/${pr}/iniciativas`); await p.locator('.coops-apill').click(); await p.waitForTimeout(600); await p.screenshot({ path: S + 'avisos-1280.png' }); const total = await p.locator('.coops-acard').count();
  await p.locator('.coops-acard', { hasText: 'Figma' }).getByText('Avisar o manager').click(); ok('11 o aviso diz quem recebeu', await p.locator('.coops-atoast.is-on', { hasText: 'Aviso enviado para Marina Alves.' }).waitFor().then(() => true, () => false)); await p.screenshot({ path: S + 'avisar-1280.png' });
  ok('11 o pedido chega à dona, não à liderança', (await inbox(dona)).items[0]?.title === 'Joana Reis pediu a sua ajuda com um aviso' && await unread(caio) === 0);
  p.quiet = true; await p.route('**/alerts/dismiss', (r) => r.fulfill({ status: 500, body: '{}' })); await p.locator('.coops-acard', { hasText: 'Figma' }).getByText('Dispensar').click(); ok('11 dispensar falhou: avisa e a carta fica', await p.locator('.coops-atoast.is-on', { hasText: 'Não deu para dispensar' }).waitFor().then(() => true, () => false) && await p.locator('.coops-acard').count() === total); await p.unroute('**/alerts/dismiss'); p.quiet = false;
  await p.locator('.coops-acard', { hasText: 'Figma' }).getByText('Dispensar').click(); ok('11 dispensar tira a carta', await until(async () => await p.locator('.coops-acard', { hasText: 'Figma' }).count() === 0)); await p.reload(); await p.waitForTimeout(1500); ok('11 dispensar persiste', await p.locator('.coops-acard', { hasText: 'Figma' }).count() === 0 && await db.alertDismissal.count({ where: { userId: joana.uid, alertId: 'integration:figma' } }) === 1);
  // manager: cartas e telas
  await joana.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'Combinado!' }); await joana.api('POST', joana.p + '/deliveries', { title: 'Fluxo de senha' });
  const LONGO = 'O suporte recebe 400 chamados por mês de pessoas que não conseguem voltar para a conta, e o tempo de resposta passa de dois dias em semanas de pico, quando a fila cresce.'; await lia.api('POST', `/api/projects/${pr}/initiatives`, { product: 'Recuperação de senha', problem: LONGO }); await db.initiative.create({ data: { projectId: pr, product: 'Antiga', problem: 'Sem autor.' } });
  for (const [w, k, re, text] of [[lia, 'COMENTÁRIO', joana.page + '/eventos', 'Registros'], [caio, 'ENTREGAS', joana.page + '/entregas', 'Fluxo de senha'], [dona, 'INICIATIVA', `/p/${pr}/iniciativas/`, 'Confere se entendi?'], [dona, 'PEDIDO', '/admin/integracoes', 'Integrações']]) {
    const m = await open(w); await m.goto(BASE + '/hub'); ok(`1 ${w.name}: contador no hub`, await lbl(m, /\d não lida/)); await sheet(m); if (k === 'INICIATIVA') await m.screenshot({ path: S + 'manager-1280.png' }); await card(m, k).click(); await m.waitForURL((u) => u.pathname.startsWith(re)); await settled(m); ok(`7 carta ${k} (${w.name}) abre o lugar certo`, await m.getByText(text).first().waitFor({ timeout: 8000 }).then(() => true, () => false), m.url()); if (k === 'PEDIDO') await m.screenshot({ path: S + 'carta-pedido.png' }); await m.context().close();
  }
  const m = await open(dona); await m.goto(BASE + '/hub'); await sheet(m); await m.keyboard.press('Escape'); await m.goto(BASE + `/p/${pr}/iniciativas`); await m.waitForTimeout(1200); await m.screenshot({ path: S + 'iniciativas-1280.png' });
  ok('12 "Aberta por" só na que tem autor', (await m.locator('.in-by').allInnerTexts()).join() === 'Aberta por Lia Prado'); ok('12 cartas nos 340 px', await m.evaluate(() => [...document.querySelectorAll('[data-card-id]')].every((c) => c.offsetHeight === 340 && c.scrollHeight <= 340)));
  if (await m.locator('.coops-apill').count()) { await m.locator('.coops-apill').click(); await m.waitForTimeout(500); await bell(m).evaluate((x) => x.click()); await cards(m).first().waitFor(); ok('14 um sheet por vez', await m.locator('.coops-asheet.is-on').count() === 0 && await m.locator('.coops-sheet').count() === 1); await m.keyboard.press('Escape'); ok('14 a rolagem volta', await until(() => m.evaluate(() => document.body.style.overflow === ''))); }
}

// ---------------------------------------------------------------- iniciativa aberta por quem não é manager
async function ic() {
  const { pr, prFora, dona, joana, teo, lia, caio, fora } = await scene(3), p = await open(joana), list = `/p/${pr}/iniciativas`, next = async () => { await p.click('.coops-sheet button:text-is("Próxima")'); await p.waitForTimeout(600); };
  await p.goto(BASE + list); await p.getByRole('button', { name: 'Nova iniciativa' }).first().click();
  await p.getByLabel('Produto da iniciativa').fill('Abertura de conta'); await next(); await p.getByLabel('Problema').fill('Muita gente abandona o cadastro.'); await next(); await next(); await next();
  await p.dblclick('.coops-sheet button:text-is("Criar iniciativa")'); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); const id = p.url().split('/').pop();
  ok('2 a IC abre pela tela; clique duplo cria uma', await db.initiative.count({ where: { projectId: pr } }) === 1 && (await db.initiative.findUnique({ where: { id } })).createdById === joana.uid);
  const n = Object.fromEntries(await Promise.all(Object.entries({ caio, dona, lia, teo, joana, fora }).map(async ([k, w]) => [k, await unread(w)]))); ok('2/3/4 só a liderança dela recebe', JSON.stringify(n) === JSON.stringify({ caio: 1, dona: 0, lia: 0, teo: 0, joana: 0, fora: 0 }), n);
  const c = (await inbox(caio)).items[0]; ok('2 a carta diz quem abriu, o quê e em qual projeto', c.type === 'INICIATIVA' && c.title === 'Joana Reis abriu uma iniciativa' && c.detail === 'Abertura de conta' && c.project.name === 'Nimbo Pay' && c.href === `${list}/${id}`, c);
  const m = await open(caio); await m.goto(BASE + '/hub'); ok('1 contador da liderança', await lbl(m, /: 1 não lida$/)); await sheet(m); await m.screenshot({ path: S + 'ic-carta.png' }); await card(m, 'INICIATIVA').click(); await m.waitForURL('**' + c.href); await settled(m);
  ok('7 a carta abre a iniciativa e fica lida', await m.getByText('Confere se entendi?').first().waitFor({ timeout: 8000 }).then(() => true, () => false) && await until(async () => await unread(caio) === 0)); await m.reload(); ok('7 continua lida depois de recarregar', await lbl(m, /nenhuma/));
  for (const [w, q] of [['liderança', m], ['IC', p]]) { await q.goto(BASE + list); ok(`12 ${w} vê "Aberta por Joana Reis"`, await q.getByText('Aberta por Joana Reis', { exact: true }).waitFor().then(() => true, () => false)); } await m.screenshot({ path: S + 'ic-lista.png' });
  await teo.api('POST', `/api/projects/${pr}/initiatives`, { product: 'Do Téo' }); ok('3 IC sem liderança: vai à dona', (await inbox(dona)).items[0]?.title === 'Téo Martins abriu uma iniciativa' && await unread(caio) === 0 && await unread(lia) === 0);
  ok('9 pessoa de outro projeto e sem sessão não abrem nem avisam', (await fora.api('POST', `/api/projects/${pr}/initiatives`, { product: 'x' })).s === 404 && (await joana.api('POST', `/api/projects/${prFora}/initiatives`, { product: 'x' })).s === 404 && (await call()('POST', `/api/projects/${pr}/initiatives`, { product: 'x' })).s === 401 && await unread(dona) === 1 && await unread(fora) === 0);
}

// ---------------------------------------------------------------- a tela se atualiza enquanto a pessoa age
async function corridas() {
  const { joana, lia, skills } = await scene(4); const ev = await checkin(lia, joana), T = '[aria-label="Abrir o registro Prioridades do trimestre"]';
  await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'Da Lia' }); const p = await open(joana); await p.goto(BASE + joana.page + '/eventos'); await lbl(p, /2 não/);
  const texts = async () => { if (!await p.locator('[role=dialog]').count()) await p.locator(T).click(); await p.getByText(/COMENTÁRIOS ·/).waitFor(); await p.waitForTimeout(500); return { n: (await p.getByText(/COMENTÁRIOS ·/).innerText()).match(/\d+/)[0], mine: await p.getByText('Meu comentário', { exact: true }).count(), lia: await p.getByText('Da Lia', { exact: true }).count() }; };
  const write = async (t) => { await p.getByRole('button', { name: 'Comentar' }).click().catch(() => {}); await p.getByLabel('Adicionar comentário').fill(t); await p.getByRole('button', { name: 'Publicar' }).click(); };
  const shut = async () => { await p.keyboard.press('Escape'); await until(async () => await p.locator('[role=dialog]').count() === 0); };
  await p.locator(T).click(); await write('Meu comentário'); await p.getByText('Meu comentário', { exact: true }).waitFor(); await shut();
  await sheet(p); await card(p, 'COMENTÁRIO').click(); await settled(p); await p.waitForTimeout(1500); let r = await texts(); ok('Eventos: comentário publicado e novidade aberta na mesma tela não duplica nem some', r.n === '2' && r.mine === 1 && r.lia === 1, r); await p.screenshot({ path: S + 'comentario-mesma-tela.png' }); await shut();
  await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'Chegou agora' }); await back(p); await sheet(p); await card(p, 'COMENTÁRIO').click(); await settled(p); await p.waitForTimeout(1500); r = await texts(); ok('Eventos: o comentário novo aparece sem recarregar', r.n === '3' && r.mine === 1 && await p.getByText('Chegou agora').count() === 1, r); await shut();
  // a resposta da atualização sai antes do comentário e chega depois
  const slow = (ms) => p.route((u) => u.searchParams.has('_rsc'), async (x) => { const q = await x.fetch().catch(() => null); await wait(ms); if (q) await x.fulfill({ response: q }).catch(() => {}); else await x.abort().catch(() => {}); });
  await lia.api('POST', `${joana.p}/events/${ev}/comments`, { text: 'Mais uma' }); await back(p); await slow(3500); await sheet(p); await card(p, 'COMENTÁRIO').click(); await until(async () => await p.locator('.coops-sheet').count() === 0); await p.locator(T).click(); await p.waitForTimeout(500); await write('Durante'); await p.getByText('Durante', { exact: true }).waitFor(); await p.waitForTimeout(4000); ok('Eventos: a novidade que chega com o registro aberto toma o lugar dele, no comentário novo', await p.locator('.coops-focus').count() === 1 && await at(p, '.ev-co:has(.ev-new)'));
  ok('Eventos: comentário publicado enquanto a tela se atualiza continua na tela', await p.getByText('Durante', { exact: true }).count() === 1, 'gravado no banco: ' + await db.eventComment.count({ where: { eventId: ev, text: 'Durante' } })); await p.screenshot({ path: S + 'comentario-durante.png' }); await p.unrouteAll();
  // Skills
  const note = (i, n) => p.getByRole('button', { name: `Skill ${i}: nota ${n}`, exact: true }), on = async (i, n) => await note(i, n).getAttribute('aria-pressed') === 'true', saved = async (i) => (await db.skillRating.findFirst({ where: { personId: joana.pid, skillId: skills[i - 1].id } }))?.selfScore;
  await p.goto(BASE + joana.page + '/skills'); await note(1, 3).click(); await until(async () => await saved(1) === 3); await lia.api('PUT', joana.p + '/ratings', { skillId: skills[3].id, managerScore: 5 }); await back(p); await sheet(p); await card(p, 'SKILLS').click(); await settled(p);
  ok('Skills: a nota do manager aparece sem recarregar e a minha fica', await until(async () => /Manager: 5/.test(await p.locator('body').innerText())) && await on(1, 3));
  await lia.api('PUT', joana.p + '/ratings', { skillId: skills[3].id, managerScore: 4 }); await back(p); await lbl(p, /[1-9] não/); await slow(2500); await sheet(p); await card(p, 'SKILLS').click(); await settled(p); await p.waitForTimeout(400); await note(2, 4).click(); await until(async () => await saved(2) === 4); const before = await on(2, 4); await p.waitForTimeout(3500);
  ok('Skills: nota marcada e já salva enquanto a tela se atualiza continua marcada', before && await on(2, 4), `antes ${before}, depois ${await on(2, 4)}, no banco ${await saved(2)}`); await p.screenshot({ path: S + 'skills-durante.png' }); await p.unrouteAll();
  await p.reload(); await lia.api('PUT', joana.p + '/ratings', { skillId: skills[3].id, managerScore: 3 }); await back(p); await lbl(p, /[1-9] não/);
  await p.route('**/ratings', async (x) => { await wait(3000); await x.continue(); }); await note(3, 5).click(); await sheet(p); await card(p, 'SKILLS').click(); await settled(p); await until(async () => /Manager: 3/.test(await p.locator('body').innerText())); const mid = await on(3, 5); await until(async () => await saved(3) === 5); await p.waitForTimeout(500);
  ok('Skills: nota com o envio lento não some quando a tela se atualiza', mid && await on(3, 5), `durante ${mid}, no fim ${await on(3, 5)}, no banco ${await saved(3)}`); await p.unrouteAll(); await p.reload(); ok('Skills: depois de recarregar, as notas estão lá', await until(async () => await on(1, 3) && await on(2, 4) && await on(3, 5)));
}

// ---------------------------------------------------------------- 390 px, 50 cartas e movimento reduzido
async function celular() {
  const { pr, dona, joana, lia } = await scene(3); const LONGO = 'Maria Eduarda Albuquerque de Vasconcelos'; await checkin(lia, joana);
  await db.notification.createMany({ data: Array.from({ length: 55 }, (_, i) => ({ userId: joana.uid, projectId: pr, type: 'EVENTO', actorName: i % 3 ? 'Lia Prado' : LONGO, personId: joana.pid, title: i % 7 ? `Conversa ${i}` : 'Palavramuitocomprida'.repeat(4), meta: { eventType: 'FEEDBACK' }, groupKey: 'x' + i, lastAt: new Date(Date.now() - (i + 1) * 36e5), readAt: i < 13 ? null : new Date() })) });
  for (const [n, o] of [['390', {}], ['390-reduzido', { reducedMotion: 'reduce' }]]) {
    const q = await open(joana, { viewport: { width: 390, height: 844 }, hasTouch: true, ...o }); await q.goto(BASE + joana.page); ok(`14 ${n}: rótulo com o número real, selo 9+`, await lbl(q, /: 14 não lidas/) && await q.locator('.coops-nvb__n').innerText() === '9+'); await q.waitForTimeout(700); await q.screenshot({ path: S + `cabecalho-${n}.png` });
    const box = await bell(q).boundingBox(); ok(`14 ${n}: cabeçalho sem rolagem lateral, botão de 44 px`, await flat(q) && box.width === 44 && box.height === 44, box);
    await bell(q).tap(); await cards(q).first().waitFor(); if (o.reducedMotion) ok('14 reduzido: a folha não anima', await q.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length === 0)); await q.waitForTimeout(1200); await q.screenshot({ path: S + `folha-${n}.png` });
    ok(`14 ${n}: uma carta por linha, sem rolagem lateral`, await flat(q) && await q.evaluate(() => new Set([...document.querySelectorAll('.coops-nvlist>li')].map((l) => Math.round(l.getBoundingClientRect().left))).size === 1)); ok(`${n}: 50 cartas e o fim da lista`, await cards(q).count() === 50 && await q.getByText('Aqui ficam as 50 novidades mais recentes dos últimos 90 dias.').count() === 1);
    await q.keyboard.press('Escape'); await q.goto(BASE + `/p/${pr}/iniciativas`); await q.locator('.coops-apill').tap(); await q.waitForTimeout(600); await q.locator('.coops-acard').getByText('Avisar o manager').first().tap(); ok(`11 ${n}: avisar`, await q.locator('.coops-atoast.is-on', { hasText: 'Aviso enviado para Marina Alves.' }).waitFor().then(() => true, () => false)); await q.screenshot({ path: S + `avisar-${n}.png` }); await q.context().close();
  }
  const m = await open(lia, { viewport: { width: 390, height: 844 }, hasTouch: true }); await m.goto(BASE + '/hub'); await sheet(m); ok('8 vazio de manager em 390 px', await m.getByText('Quando alguém do seu time registrar uma entrega').isVisible() && await flat(m)); await m.screenshot({ path: S + 'vazio-manager-390.png' });
  await lia.api('POST', `/api/projects/${pr}/initiatives`, { product: 'Recuperação de senha', problem: 'x '.repeat(300) }); await db.user.update({ where: { id: lia.uid }, data: { name: LONGO + ' de Albuquerque' } }); await m.goto(BASE + `/p/${pr}/iniciativas`); await m.waitForTimeout(1200); ok('12 em 390 px: nome longo em uma linha, sem estourar', await flat(m) && await m.evaluate(() => { const e = document.querySelector('.in-by'); return e.offsetHeight < 24 && [...document.querySelectorAll('[data-card-id]')].every((c) => c.offsetHeight === 340 && c.scrollHeight <= 340); })); await m.screenshot({ path: S + 'iniciativas-390.png', fullPage: true });
}

for (const [n, f] of Object.entries({ regras, telas, ic, corridas, celular })) if (!only || only === n) { console.log(`--- ${n}`); await f(); }
console.log('ERROS NO CONSOLE:', errors.length ? [...new Set(errors)] : 'nenhum'); console.log(bad ? `${bad} FALHAS` : 'TUDO CERTO');
await br?.close(); await db.$disconnect(); process.exitCode = bad ? 1 : 0;
