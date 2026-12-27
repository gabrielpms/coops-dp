// Novidade quando muda quem vê a saúde da pessoa. Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; BASE=http://localhost:3000 node e2e/aviso-saude.mjs
const B = process.env.BASE ?? 'http://localhost:3000', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
let bad = 0; const ok = (t, v, got) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FALHOU', t, v ? '' : JSON.stringify(got)); };
class C { c = ''; async r(m, p, b) { const r = await fetch(B + p, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', cookie: this.c }, body: b === undefined ? undefined : JSON.stringify(b) }); const s = r.headers.getSetCookie().find((v) => v.startsWith('coops_session=')); if (s) this.c = s.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; } }
const enter = async (n) => { const c = new C(); await c.r('POST', '/api/auth/login', { email: em(n), password: PASS }); await c.r('POST', '/api/me/password', { newPassword: 'da-pessoa-1' }); return c; };
const own = new C(); await own.r('POST', '/api/auth/signup', { name: 'Dona', email: em('Dona'), role: 'MANAGER', password: PASS });
const pr = (await own.r('POST', '/api/projects', { name: 'Empresa', segment: 'x', skills: ['s'], invites: [] })).j.project.id, P = `/api/projects/${pr}`;
const member = async (n, squadId) => (await own.r('POST', `${P}/members`, { name: n, email: em(n), password: PASS, squadId })).j.person.id;
const leadBody = (n, squadIds, memberIds) => ({ name: n, email: em(n), password: PASS, squadIds, memberIds });
const lead = async (n, squadIds, memberIds) => (await own.r('POST', `${P}/leaderships`, leadBody(n, squadIds, memberIds))).j.leadership.id;
const ana = await member('Ana'), beto = await member('Beto'), a = await enter('Ana'), b = await enter('Beto');
/** Cartas de saúde não lidas; lê todas para a próxima ação abrir outra. */
const news = async (c) => { const r = (await c.r('GET', '/api/notifications')).j.items.filter((i) => i.type === 'SAUDE' && !i.read); await c.r('POST', '/api/notifications/read', { all: true }); return r; };
const says = async (t, c, re) => { const n = await news(c); ok(t, re ? n.length === 1 && re.test(n[0].title) : n.length === 0, n); return n[0]; };

await says('entrar no projeto não avisa', a, null);
const bia = await lead('Bia', [], [ana]);
const card = await says('liderança direta nova', a, /^Bia passou a ver as suas respostas de saúde$/);
ok('diz quem mudou e abre a saúde da pessoa', /Mudança feita por Dona\.$/.test(card?.detail) && card?.href === `/p/${pr}/pessoas/${ana}/saude`, card);
ok('a tela abre', (await a.r('GET', card.href)).s === 200);
await says('quem não mudou não recebe', b, null);
await own.r('PATCH', `${P}/leaderships/${bia}`, leadBody('Bia Souza', [], [ana]));
await says('mudar o nome da liderança não avisa', a, null);
await own.r('PATCH', `${P}/leaderships/${bia}`, leadBody('Bia', [], [ana, beto]));
await says('incluir outra pessoa: ela recebe', b, /^Bia\b.* passou a ver/); await says('e quem já estava não recebe', a, null);
const squad = (await own.r('POST', `${P}/squads`, { name: 'Pagamentos', color: '#B7A6FF', members: [] })).j.squad.id;
await lead('Caio', [squad], []);
await own.r('DELETE', `${P}/leaderships/${bia}`);
await says('encerrar a liderança: volta para quem criou o projeto', a, /^Dona\b.* passou a ver/); await news(b);
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: squad });
await says('entrar em squad com liderança', a, /^Caio\b.* passou a ver/);
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: null });
await own.r('POST', `${P}/squads/${squad}/members`, { personId: ana });
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: null });
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: squad });
const both = await news(a); ok('mudanças sem ler: uma carta por quem passou a ver, a mais recente primeiro', both.length === 2 && /^Caio /.test(both[0].title) && /^Dona /.test(both[1].title), both);
const anaUser = (await a.r('GET', '/api/me')).j.id, betoUser = (await b.r('GET', '/api/me')).j.id;
await own.r('PATCH', `${P}/users/${anaUser}`, { squadId: null }); await says('tirar do squad em Usuários', a, /^Dona\b.* passou a ver/);
await own.r('PATCH', `${P}/users/${betoUser}`, { squadId: squad }); await says('colocar no squad em Usuários', b, /^Caio\b.* passou a ver/);
const caio = await enter('Caio'), caioUser = (await caio.r('GET', '/api/me')).j.id;
await own.r('DELETE', `${P}/users/${caioUser}`); await says('remover a liderança do projeto', b, /^Dona\b.* passou a ver/);
await own.r('POST', `${P}/leaderships`, { ...leadBody('Dona', [], [ana]), self: true });
await says('quem criou o projeto vira liderança: quem vê é a mesma pessoa', a, null);
await says('quem fez a mudança não recebe', own, null);
// Liderança ainda sem conta e falha do aviso: só dá para montar no banco, então rodam com o ambiente de scripts/ambiente-teste.sh
if (/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '') && process.env.SESSION_SECRET) {
  const { createHmac } = await import('node:crypto'); const { createRequire } = await import('node:module'); const { PrismaClient } = createRequire(import.meta.url)('@prisma/client'); const db = new PrismaClient();
  const project = { name: 'Empresa', segment: 'x', skills: ['s'], indicators: [], competitors: [], links: [] }, inv = (n, position = 'MANAGER') => ({ name: n, email: em(n), position });
  const code = async (n) => { const i = await db.invite.findFirstOrThrow({ where: { projectId: pr, email: em(n).toLowerCase() } }); return `${i.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${i.id}`).digest('base64url')}`; };
  /** Convida, cria a liderança da carta sem conta e liga a Ana a ela. */
  const semConta = async (n) => { const r = await own.r('PATCH', P, { ...project, invites: [inv(n)] }); const p = await db.person.findFirstOrThrow({ where: { projectId: pr, email: em(n).toLowerCase() } }); const l = await db.leadership.create({ data: { projectId: pr, personId: p.id } }); await own.r('PATCH', `${P}/leaderships/${l.id}`, leadBody(n, [], [ana])); return { p: p.id, l: l.id, s: r.s }; };
  await own.r('POST', '/api/notifications/read', { all: true }); await news(a); await news(b);
  const lia = await semConta('Lia'); const so = await says('liderança sem conta: só a pessoa vê', a, /^As suas respostas de saúde ficaram só com você$/); ok('o detalhe diz quem mudou', so?.detail === 'Mudança feita por Dona.', so);
  await own.r('PATCH', P, { ...project, name: 'Empresa 2', invites: [inv('Lia')] }); await says('editar o projeto sem mexer em quem vê não avisa', a, null);
  ok('criar acesso', (await own.r('POST', `${P}/people/${lia.p}/account`, { name: 'Lia', email: em('Lia'), password: PASS, role: 'MANAGER' })).s === 200); await says('a liderança ganha conta por "criar acesso"', a, /^Lia passou a ver/);
  const nina = await semConta('Nina'); await says('troca para outra liderança sem conta', a, /^As suas respostas de saúde ficaram só com você/);
  ok('cadastro pelo convite', (await new C().r('POST', '/api/auth/signup', { name: 'Nina', email: em('Nina'), password: PASS, role: 'MANAGER', invite: await code('Nina') })).s === 201);
  const porLink = await says('a liderança ganha conta no cadastro pelo convite', a, /^Nina passou a ver/); ok('quem mudou é quem entrou', /feita por Nina\.$/.test(porLink?.detail), porLink);
  const rui = new C(); await rui.r('POST', '/api/auth/signup', { name: 'Rui', email: em('Rui'), role: 'MANAGER', password: PASS }); await semConta('Rui'); await news(a);
  const aceite = await rui.r('POST', '/api/invites/accept', { code: await code('Rui') }); ok('aceita com a conta que já tinha', aceite.s === 200, aceite); await says('a liderança já com conta aceita o convite', a, /^Rui passou a ver/);
  const gil = await semConta('Gil'); await news(a); ok('excluir pessoa sem conta', (await own.r('DELETE', `${P}/people/${gil.p}/account`)).s === 200); await says('excluir a liderança sem conta: volta para quem criou o projeto', a, /^Dona passou a ver/);
  await semConta('Edu'); await news(a); ok('editar o projeto tirando o convite', (await own.r('PATCH', P, { ...project, invites: [] })).s === 200); await says('a liderança sem conta sai ao editar o projeto', a, /^Dona passou a ver/);
  await semConta('Oto'); await news(a); const oto = await db.person.findFirstOrThrow({ where: { projectId: pr, email: em('Oto').toLowerCase() } }); await own.r('PUT', `${P}/people/${oto.id}/squad`, { squadId: squad }); await says('a liderança muda de squad: quem vê é a mesma', a, null); await own.r('DELETE', `${P}/people/${oto.id}/account`); await news(a);
  const eva = await lead('Eva', [], []), body = (m) => leadBody('Eva', [], m); await own.r('PATCH', `${P}/leaderships/${eva}`, body([ana])); await says('ligar a pessoa a uma liderança', a, /^Eva\b.* passou a ver/);
  await own.r('POST', `${P}/squads`, { name: 'Outro', color: '#B7A6FF', members: [{ personId: ana, crown: false }] }); await says('criar um squad com a pessoa não muda quem vê', a, null);
  await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: squad }); await says('entrar em squad já tendo liderança direta não avisa', a, null);
  await own.r('PATCH', `${P}/leaderships/${eva}`, { ...body([ana]), title: 'Head' }); await says('mudar o cargo da liderança não avisa', a, null);
  await db.$executeRawUnsafe('ALTER TABLE "Notification" RENAME TO "Notification_fora"');
  let r; try { r = await own.r('PATCH', `${P}/leaderships/${eva}`, body([])); } finally { await db.$executeRawUnsafe('ALTER TABLE "Notification_fora" RENAME TO "Notification"'); }
  ok('sem conseguir avisar, a mudança é salva do mesmo jeito', r.s === 200 && (await db.leadershipMember.count({ where: { leadershipId: eva } })) === 0, r); await says('e nada foi avisado', a, null);
  await db.$disconnect();
} else console.log('pulado: liderança sem conta e falha do aviso (carregue scripts/ambiente-teste.sh)');
console.log(bad ? `${bad} FALHA(S)` : 'TUDO OK'); process.exit(bad ? 1 : 0);
