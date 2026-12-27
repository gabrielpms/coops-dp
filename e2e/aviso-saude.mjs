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
const card = await says('liderança direta nova', a, /^Agora Bia vê as suas respostas de saúde$/);
ok('diz quem mudou e abre a saúde da pessoa', /Mudança feita por Dona\.$/.test(card?.detail) && card?.href === `/p/${pr}/pessoas/${ana}/saude`, card);
ok('a tela abre', (await a.r('GET', card.href)).s === 200);
await says('quem não mudou não recebe', b, null);
await own.r('PATCH', `${P}/leaderships/${bia}`, leadBody('Bia Souza', [], [ana]));
await says('mudar o nome da liderança não avisa', a, null);
await own.r('PATCH', `${P}/leaderships/${bia}`, leadBody('Bia', [], [ana, beto]));
await says('incluir outra pessoa: ela recebe', b, /Bia vê/); await says('e quem já estava não recebe', a, null);
const squad = (await own.r('POST', `${P}/squads`, { name: 'Pagamentos', color: '#B7A6FF', members: [] })).j.squad.id;
await lead('Caio', [squad], []);
await own.r('DELETE', `${P}/leaderships/${bia}`);
await says('encerrar a liderança: volta para quem criou o projeto', a, /Dona vê/); await news(b);
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: squad });
await says('entrar em squad com liderança', a, /Caio vê/);
await own.r('PUT', `${P}/people/${ana}/squad`, { squadId: null });
await own.r('POST', `${P}/squads/${squad}/members`, { personId: ana });
await says('sair e voltar sem ler: uma carta só, com a situação atual', a, /Caio vê/);
const anaUser = (await a.r('GET', '/api/me')).j.id, betoUser = (await b.r('GET', '/api/me')).j.id;
await own.r('PATCH', `${P}/users/${anaUser}`, { squadId: null }); await says('tirar do squad em Usuários', a, /Dona vê/);
await own.r('PATCH', `${P}/users/${betoUser}`, { squadId: squad }); await says('colocar no squad em Usuários', b, /Caio vê/);
const caio = await enter('Caio'), caioUser = (await caio.r('GET', '/api/me')).j.id;
await own.r('DELETE', `${P}/users/${caioUser}`); await says('remover a liderança do projeto', b, /Dona vê/);
await own.r('POST', `${P}/leaderships`, { ...leadBody('Dona', [], [ana]), self: true });
await says('quem criou o projeto vira liderança: quem vê é a mesma pessoa', a, null);
await says('quem fez a mudança não recebe', own, null);
console.log(bad ? `${bad} FALHA(S)` : 'TUDO OK'); process.exit(bad ? 1 : 0);
