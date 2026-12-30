// Senhas, sessões, limite de tentativas e sigilo da saúde. Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; BASE=http://localhost:3000 node e2e/senhas-e-saude.mjs
const B = process.env.BASE ?? 'http://localhost:3000', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
let bad = 0; const ok = (t, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FALHOU', t); };
class C {
  constructor(ip) { this.ip = ip; this.c = ''; }
  async r(m, p, b) {
    const r = await fetch(B + p, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', cookie: this.c, ...(this.ip ? { 'x-real-ip': this.ip } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    const s = r.headers.getSetCookie().find((v) => v.startsWith('coops_session=')); if (s) this.c = s.split(';')[0];
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, to: r.headers.get('location') };
  }
  copy() { const n = new C(this.ip); n.c = this.c; return n; }
}
const login = async (n, password = PASS, ip) => { const c = new C(ip); return Object.assign(c, { res: await c.r('POST', '/api/auth/login', { email: em(n), password }) }); };
const own = new C(); await own.r('POST', '/api/auth/signup', { name: 'Dona', email: em('dona'), role: 'MANAGER', password: PASS });
const pr = (await own.r('POST', '/api/projects', { name: 'Empresa', segment: 'x', skills: ['s'], invites: [] })).j.project.id;
const member = async (n) => (await own.r('POST', `/api/projects/${pr}/members`, { name: n, email: em(n), password: PASS })).j.person.id;
const ana = await member('Ana');

// senha provisória
const a = await login('Ana');
ok('entra com a provisória e vai criar a senha', a.res.s === 200 && a.res.j.next === '/nova-senha');
ok('antes disso, a API recusa', (await a.r('GET', '/api/projects')).s === 403 && (await a.r('PATCH', '/api/me', { name: 'X' })).s === 403);
const hub = await a.r('GET', '/hub'); ok('e as páginas levam para criar a senha', hub.to === '/nova-senha' || String(hub.j).includes('/nova-senha'));
ok('a mesma senha não vale', (await a.r('POST', '/api/me/password', { newPassword: PASS })).s === 400);
const before = a.copy(); await new Promise((r) => setTimeout(r, 1100));
ok('cria a própria senha', (await a.r('POST', '/api/me/password', { newPassword: 'so-da-ana-1' })).s === 200 && (await a.r('GET', '/api/me')).s === 200);
ok('a sessão aberta com a provisória cai', (await before.r('GET', '/api/me')).s === 401);
ok('criar de novo por ali: 409', (await a.r('POST', '/api/me/password', { newPassword: 'outra-senha-1' })).s === 409);
ok('a provisória não entra mais', (await login('Ana')).res.s === 401);
const usuarios = String((await own.r('GET', `/admin/${pr}/usuarios`)).j); ok('nenhuma senha na tela de Usuários', !usuarios.includes(PASS) && !usuarios.includes('so-da-ana-1'));

// trocar a senha, conexões do Claude e sair
const tok = (await a.r('POST', '/api/me/integrations/mcp', { name: 'Claude' })).j.token;
const mcp = async () => (await fetch(`${B}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${tok}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })).status;
ok('conexão do Claude funciona', !!tok && (await mcp()) === 200);
ok('trocar sem a senha atual: 403', (await a.r('PATCH', '/api/me', { newPassword: 'so-da-ana-2' })).s === 403);
ok('com a atual errada: 403', (await a.r('PATCH', '/api/me', { currentPassword: 'errada-123', newPassword: 'so-da-ana-2' })).s === 403);
ok('com a atual certa: 200', (await a.r('PATCH', '/api/me', { currentPassword: 'so-da-ana-1', newPassword: 'so-da-ana-2' })).s === 200 && (await a.r('GET', '/api/me')).s === 200);
ok('a troca encerra a conexão do Claude', (await mcp()) === 401);
ok('nova senha igual à atual: 400', (await a.r('PATCH', '/api/me', { currentPassword: 'so-da-ana-2', newPassword: 'so-da-ana-2' })).s === 400);
const [s1, outra] = await Promise.all([login('Ana', 'so-da-ana-2'), login('Ana', 'so-da-ana-2')]); a.c = s1.c; // entram juntos
const copia = a.copy();
await a.r('POST', '/api/auth/logout');
ok('depois de sair, a sessão não vale mais', (await copia.r('GET', '/api/me')).s === 401);
ok('e a do outro aparelho continua', (await outra.r('GET', '/api/me')).s === 200);

// a liderança redefine a senha
const anaUser = (await outra.r('GET', '/api/me')).j.id;
ok('liderança cria outra provisória', (await own.r('PATCH', `/api/projects/${pr}/users/${anaUser}`, { password: PASS })).s === 200 && (await outra.r('GET', '/api/me')).s === 401);
const a2 = await login('Ana'); ok('e a pessoa cria a dela de novo', a2.res.j.next === '/nova-senha' && (await a2.r('POST', '/api/me/password', { newPassword: 'so-da-ana-3' })).s === 200);

// limite de tentativas
await member('Beto'); const codes = [];
for (let i = 0; i < 11; i++) codes.push((await login('Beto', 'errada-123', '203.0.113.7')).res.s);
ok('a 11ª tentativa espera', codes.slice(0, 10).every((s) => s === 401) && codes[10] === 429);
ok('nem a senha certa entra durante a espera', (await login('Beto', PASS, '203.0.113.7')).res.s === 429);
ok('de outro endereço, a pessoa entra', (await login('Beto', PASS, '203.0.113.8')).res.s === 200);
for (let i = 0; i < 210; i += 30) await Promise.all(Array.from({ length: 30 }, () => login('Beto', 'errada-123', '203.0.113.7')));
ok('quem insiste de um endereço não tranca a conta nos outros', (await login('Beto', PASS, '203.0.113.10')).res.s === 200);
const juntas = await Promise.all(Array.from({ length: 20 }, () => login('Ana', 'errada-123', '203.0.113.9')));
ok('tentativas ao mesmo tempo também contam', juntas.filter((c) => c.res.s === 401).length === 10);

// saúde: só a pessoa e a liderança direta
await a2.r('POST', `/api/people/${ana}/health/consent`); await a2.r('POST', `/api/people/${ana}/health`, { saude: 2, design: 3, produto: 4, negocio: 5, note: 'nota-secreta-da-ana' });
const lead = async (n, memberIds) => { await own.r('POST', `/api/projects/${pr}/leaderships`, { name: n, email: em(n), password: PASS, squadIds: [], memberIds }); const c = await login(n); await c.r('POST', '/api/me/password', { newPassword: 'da-lideranca-1' }); return c; };
const seen = async (c) => { const t = []; for (const p of ['saude', 'ciclos', '']) t.push(String((await c.r('GET', `/p/${pr}/pessoas/${ana}/${p}`.replace(/\/$/, ''))).j)); const q = new Date(), cur = String((await c.r('GET', `/p/${pr}/pessoas/${ana}/ciclos?c=${q.getFullYear()}-Q${Math.floor(q.getMonth() / 3) + 1}`)).j); return { deck: t[0].includes('nota-secreta-da-ana'), ciclos: cur.includes('nota-secreta-da-ana'), perfil: !t[2].includes('Respostas reservadas') && t[2].includes('3,5') }; };
const all = (v) => v.deck && v.ciclos && v.perfil, none = (v) => !v.deck && !v.ciclos && !v.perfil;
ok('a própria pessoa vê', all(await seen(a2)));
ok('sem liderança definida, quem criou o projeto vê', all(await seen(own)));
const bia = await lead('Bia', [ana]), caio = await lead('Caio', []);
ok('a liderança direta vê', all(await seen(bia)));
ok('outro manager não vê', none(await seen(caio)));
ok('quem criou o projeto deixa de ver', none(await seen(own)));
ok('o outro manager continua abrindo o perfil', (await caio.r('GET', `/p/${pr}/pessoas/${ana}`)).s === 200);
console.log(bad ? `${bad} FALHA(S)` : 'TUDO OK'); process.exit(bad ? 1 : 0);
