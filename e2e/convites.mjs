// Convites por link e gestão de contas. Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; BASE=http://localhost:3000 node e2e/convites.mjs
const B = process.env.BASE ?? 'http://localhost:3000', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
let bad = 0; const ok = (t, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FALHOU', t); };
class C { c = ''; async r(m, p, b) { const r = await fetch(B + p, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', cookie: this.c }, body: b === undefined ? undefined : JSON.stringify(b) }); const s = r.headers.getSetCookie().find((v) => v.startsWith('coops_session=')); if (s) this.c = s.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; } }
const su = (c, n, role = 'MANAGER', invite) => c.r('POST', '/api/auth/signup', { name: n, email: em(n), role, password: PASS, invite });
const proj = async (c, name, invites = []) => (await c.r('POST', '/api/projects', { name, segment: 'x', skills: ['s'], invites: invites.map(([n, position]) => ({ name: n, email: em(n), position })) })).j.project.id;
const page = async (c, id) => String((await c.r('GET', `/admin/${id}/usuarios`)).j);
const links = async (c, id) => [...new Set([...(await page(c, id)).matchAll(/\/convite\/([\w-]+\.[\w-]+)/g)].map((m) => m[1]))];
const names = async (c) => (await c.r('GET', '/api/projects')).j.projects.map((p) => p.name);
const me = async (c) => (await c.r('GET', '/api/me')).j;

const own = new C(), other = new C(); await su(own, 'own'); await su(other, 'other');
const p1 = await proj(own, 'Empresa', [['ana', 'IC']]), p2 = await proj(other, 'Outra', [['ana', 'IC']]);
const [l1] = await links(own, p1), [l2] = await links(other, p2);
ok('manager vê o link do convite', !!l1 && !!l2 && l1 !== l2);
const ana = new C(); await su(ana, 'ana');
ok('mesmo e-mail sem o link não entra em projeto', (await names(ana)).length === 0);
ok('cadastro com link e e-mail diferente: 400', (await su(new C(), 'intruso', 'IC', l1)).s === 400);
ok('código alterado: 409', (await su(new C(), 'ana2', 'IC', l1.slice(0, -2) + 'zz')).s === 409);
ok('sem sessão: 401', (await new C().r('POST', '/api/invites/accept', { code: l1 })).s === 401);
ok('conta de outro e-mail: 403', (await other.r('POST', '/api/invites/accept', { code: l1 })).s === 403);
ok('aceita com a conta certa', (await ana.r('POST', '/api/invites/accept', { code: l1 })).s === 200);
let a = await me(ana); ok('fica com o papel do convite', a.role === 'IC');
ok('o link só vale uma vez', (await ana.r('POST', '/api/invites/accept', { code: l1 })).s === 409);
ok('IC não edita o projeto', (await ana.r('PATCH', `/api/projects/${p1}/data`, { name: 'Empresa', segment: 'y' })).s === 403);
ok('conta própria: senha 403', (await own.r('PATCH', `/api/projects/${p1}/users/${a.id}`, { password: 'nova-senha-1' })).s === 403);
ok('conta própria: papel 200', (await own.r('PATCH', `/api/projects/${p1}/users/${a.id}`, { role: 'MANAGER' })).s === 200);
ok('papel diferente do convite: 409', (await ana.r('POST', '/api/invites/accept', { code: l2 })).s === 409);
await own.r('PATCH', `/api/projects/${p1}/users/${a.id}`, { role: 'IC' });
ok('mesmo papel entra no segundo projeto', (await ana.r('POST', '/api/invites/accept', { code: l2 })).s === 200);
for (const b of [{ role: 'MANAGER' }, { password: 'nova-senha-1' }, { email: em('novo') }, { blocked: true }]) ok(`conta em dois projetos, ${Object.keys(b)[0]}: 403`, (await other.r('PATCH', `/api/projects/${p2}/users/${a.id}`, b)).s === 403);
ok('conta em dois projetos: nome da carta muda', (await other.r('PATCH', `/api/projects/${p2}/users/${a.id}`, { name: 'Ana Carta', email: em('ana'), role: 'IC' })).s === 200 && (await me(ana)).name === 'ana' && (await page(other, p2)).includes('Ana Carta'));
ok('remover do projeto mantém a conta', (await other.r('DELETE', `/api/projects/${p2}/users/${a.id}`)).j.accountDeleted === false && (await names(ana)).join() === 'Empresa');

// cadastro pelo link, corrida pelo mesmo convite e papel que veio do convite
const p3 = await proj(own, 'Terceiro', [['bia', 'MANAGER'], ['caio', 'IC']]);
const [x1, x2] = await links(own, p3), code = {};
for (const c of [x1, x2]) { const t = String((await new C().r('GET', `/convite/${c}`)).j); code[t.includes(em('bia')) ? 'bia' : 'caio'] = c; }
const bia = new C(); ok('cadastro pelo link', (await su(bia, 'bia', 'IC', code.bia)).s === 201 && (await names(bia)).join() === 'Terceiro' && (await me(bia)).role === 'MANAGER');
const caio = new C(); await su(caio, 'caio');
const race = await Promise.all([1, 2, 3].map(() => caio.r('POST', '/api/invites/accept', { code: code.caio }))); ok('três cliques juntos: um só entra', race.filter((r) => r.s === 200).length === 1);
ok('IC não recebe código de convite', !JSON.stringify((await caio.r('GET', `/api/projects/${p3}`)).j).includes(code.bia.split('.')[1]));

// pessoa removida: o link cai junto. Conta criada pelo manager: tudo como antes
const p4 = await proj(own, 'Quarto', [['duda', 'IC']]); const [ld] = await links(own, p4);
const pid = (await page(own, p4)).match(/\\"id\\":\\"([0-9a-f-]{36})\\",\\"name\\":\\"duda/)?.[1];
ok('remove a pessoa pendente', !!pid && (await own.r('DELETE', `/api/projects/${p4}/people/${pid}/account`)).s === 200);
ok('o link dela não vale mais', (await su(new C(), 'duda', 'IC', ld)).s === 409);
await own.r('POST', `/api/projects/${p4}/members`, { name: 'Edu', email: em('edu'), password: PASS });
const edu = new C(); await edu.r('POST', '/api/auth/login', { email: em('edu'), password: PASS }); await edu.r('POST', '/api/me/password', { newPassword: 'so-do-edu-1' }); const e = await me(edu);
ok('conta criada pelo manager: senha, papel e bloqueio', (await own.r('PATCH', `/api/projects/${p4}/users/${e.id}`, { password: 'outra-senha-9', role: 'MANAGER', blocked: true })).s === 200 && (await new C().r('POST', '/api/auth/login', { email: em('edu'), password: 'outra-senha-9' })).s === 403);

// conta criada pelo manager que entra em outro projeto: cria a própria senha, e nenhum dos dois projetos fica com ela
await own.r('POST', `/api/projects/${p4}/members`, { name: 'Fabi', email: em('fabi'), password: PASS });
const p5 = await proj(other, 'Quinto', [['fabi', 'IC']]), [lf] = await links(other, p5), fabi = new C(); await fabi.r('POST', '/api/auth/login', { email: em('fabi'), password: PASS });
ok('aceite pede senha nova', (await fabi.r('POST', '/api/invites/accept', { code: lf })).s === 409);
const old = new C(); old.c = fabi.c;
ok('com senha nova entra', (await fabi.r('POST', '/api/invites/accept', { code: lf, newPassword: 'so-da-fabi-1' })).s === 200 && (await new C().r('POST', '/api/auth/login', { email: em('fabi'), password: PASS })).s === 401);
ok('a sessão aberta com a senha antiga cai, a atual continua', (await old.r('GET', '/api/me')).s === 401 && (await fabi.r('GET', '/api/me')).s === 200);
old.c = fabi.c; await fabi.r('PATCH', '/api/me', { currentPassword: 'so-da-fabi-1', newPassword: 'so-da-fabi-2' });
ok('trocar a senha em Meus dados derruba as outras sessões', (await old.r('GET', '/api/me')).s === 401 && (await fabi.r('GET', '/api/me')).s === 200);
const fid = (await me(fabi)).id; await own.r('DELETE', `/api/projects/${p4}/users/${fid}`);
ok('fora do primeiro projeto, a senha segue só dela', !(await page(other, p5)).includes(PASS) && (await other.r('PATCH', `/api/projects/${p5}/users/${fid}`, { password: 'nova-senha-1' })).s === 403);

// quem criou a própria conta e sai do projeto mantém a conta e pode voltar por um link novo
await own.r('PATCH', `/api/projects/${p1}/users/${a.id}`, { blocked: true });
ok('sair do projeto não apaga a conta própria', (await own.r('DELETE', `/api/projects/${p1}/users/${a.id}`)).j.accountDeleted === false && (await me(ana)).email === em('ana'));
await own.r('PATCH', `/api/projects/${p1}`, { name: 'Empresa', segment: 'x', skills: ['s'], invites: [{ name: 'ana', email: em('ana'), position: 'IC' }] });
const [l3] = await links(own, p1); ok('volta por um link novo', !!l3 && l3 !== l1 && (await ana.r('POST', '/api/invites/accept', { code: l3 })).s === 200);

// convite aceito não volta a valer, mesmo com troca de e-mail e o projeto salvo de novo
const gil = new C(), save = () => own.r('PATCH', `/api/projects/${p6}`, { name: 'Sexto', segment: 'x', skills: ['s'], invites: [{ name: 'gil', email: em('gil'), position: 'IC' }] });
const p6 = await proj(own, 'Sexto', [['gil', 'IC']]), [lg] = await links(own, p6); await su(gil, 'gil', 'IC', lg);
await gil.r('PATCH', '/api/me', { email: em('gil-novo'), currentPassword: PASS }); await save();
ok('salvar o projeto não recria a carta nem o convite', (await links(own, p6)).length === 0);
await own.r('DELETE', `/api/projects/${p6}/users/${(await me(gil)).id}`); await save();
ok('link usado continua sem valer', (await su(new C(), 'gil', 'IC', lg)).s === 409);
console.log(bad ? `${bad} falharam` : 'TUDO OK'); process.exit(bad ? 1 : 0);
