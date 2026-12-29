// Telas de senha provisória, Meus dados e saúde reservada (as regras na API estão em senhas-e-saude.mjs). O número é o critério de aceite.
// Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; BASE=http://localhost:3000 node e2e/senhas-e-saude-telas.mjs [1280|390]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', W = +process.argv[2] || 1280, x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`, S = `${process.env.SHOTS ?? '/tmp/coops-senhas-'}${W}-`;
const b = await chromium.launch(); const errs = []; let n = 0, bad = 0;
const ok = (t, v, e) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FALHOU', t, v ? '' : JSON.stringify(e) ?? ''); };
const mk = async () => { const p = await (await b.newContext({ viewport: { width: W, height: W < 500 ? 844 : 900 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errs.push('console ' + m.text().slice(0, 300)); }); return p; };
const shot = async (p, t) => { await p.waitForTimeout(900); await p.screenshot({ path: `${S}${String(++n).padStart(2, '0')}-${t}.png` }); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) ok('sem rolagem lateral em ' + t, false, o); };
const j = (p, m, u, d) => p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, j: await r.json().catch(() => null) }; }, [m, u, d]);
const next = async (p) => { await p.click('[role=dialog] button:text-is("Próxima")'); await p.waitForTimeout(700); };
const closed = (p) => p.waitForSelector('[role=dialog]:not(.coops-asheet)', { state: 'detached' });
const alerta = (p, t) => p.waitForFunction((t) => [...document.querySelectorAll('[role=alert]')].some((e) => e.textContent.includes(t)), t).then(() => true, () => false);
const entrar = async (p, email, senha, url = '/entrar') => { await p.goto(B + url); await p.waitForLoadState('networkidle'); await p.fill('#ent-email', email); await p.fill('#ent-senha', senha); await p.keyboard.press('Enter'); };

const o = await mk(); await o.goto(B + '/entrar'); await j(o, 'POST', '/api/auth/signup', { name: 'Olga Dona', email: em('olga'), role: 'MANAGER', password: PASS });
const pr = (await j(o, 'POST', '/api/projects', { name: 'Nimbo', segment: 'x', skills: ['s'] })).j.project.id;

// 1 e 3: novo membro pelo deck
await o.goto(`${B}/p/${pr}/time`); await o.click('button:text-is("+ Membro")'); await o.waitForSelector('[role=dialog]'); await o.waitForTimeout(800);
await o.fill('input[aria-label="Nome da pessoa"]', 'Ana Prado'); for (let i = 0; i < 4; i++) await next(o);
await o.fill('input[aria-label="E-mail da pessoa"]', em('ana')); await next(o); ok('1 senha provisória obrigatória', await alerta(o, 'pelo menos 8'));
await o.fill('#mb-senha', PASS); await o.click('button:text-is("Copiar e-mail e senha")'); ok('1 copia e-mail e senha provisória', (await o.evaluate(() => navigator.clipboard.readText())) === `E-mail: ${em('ana')}\nSenha provisória: ${PASS}`); await shot(o, 'membro-acesso');
await next(o); await shot(o, 'membro-resumo'); await o.click('button:text-is("Criar e liberar acesso")'); await closed(o);
const abrir = async () => { await o.goto(`${B}/admin/${pr}/usuarios`); await o.click('button[aria-label^="Abrir o usuário Ana"]'); await o.waitForSelector('[role=dialog]'); await o.waitForTimeout(800); for (let i = 0; i < 3; i++) await next(o); };
await abrir(); ok('3 diz que a provisória não foi trocada, campo vazio', await o.locator('text=ainda não trocou a senha provisória').count() === 1 && await o.inputValue('#au-senha') === ''); await shot(o, 'usuario-provisoria');

// 1 e 2: primeiro acesso, por teclado, com o destino guardado
const alvo = `/p/${pr}/iniciativas`, a = await mk(); await entrar(a, em('ana'), PASS, `/entrar?next=${encodeURIComponent(alvo)}`); await a.waitForURL('**/nova-senha*'); await a.waitForSelector('#ns-senha'); await shot(a, 'nova-senha');
for (const u of ['/hub', `/p/${pr}/time`, '/admin', '/cadastro']) { await a.goto(B + u); await a.waitForURL('**/nova-senha*'); } ok('1 as páginas levam a criar a senha', true);
await a.goto(`${B}/entrar?next=${encodeURIComponent(alvo)}`); await a.waitForURL('**/nova-senha?next=*'); await a.waitForLoadState('networkidle');
await a.fill('#ns-senha', 'curta'); await a.keyboard.press('Enter'); ok('1 curta barrada', await alerta(a, '8 caracteres')); await a.fill('#ns-senha', PASS); await a.keyboard.press('Enter'); ok('1 igual à provisória barrada', await alerta(a, 'diferente da que você recebeu')); await shot(a, 'nova-senha-igual');
await a.click('button[aria-label="Mostrar senha"]'); ok('12 "Ocultar" cabe no botão', await a.locator('button[aria-label="Ocultar senha"]').evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), c = e.getBoundingClientRect(), i = document.querySelector('#ns-senha').getBoundingClientRect(); return t.height < 24 && t.left >= c.left - 1 && t.right <= i.right - 4; }));
await a.fill('#ns-senha', 'so-da-ana-1'); await a.keyboard.press('Enter'); await a.waitForURL('**' + alvo); ok('2 segue para onde ia', true);
await abrir(); ok('3 diz que a pessoa já criou a dela', await o.locator('text=já criou a própria senha').count() === 1); await next(o); ok('3 resumo', await o.locator('text=Criada pela própria pessoa').count() === 1);
// 4: outra provisória
await o.click('[role=dialog] button:text-is("Voltar")'); await o.waitForTimeout(700); await o.fill('#au-senha', 'outra-prov-1'); await next(o); await shot(o, 'usuario-nova-provisoria'); await o.click('button:text-is("Salvar dados")'); await closed(o);
await a.goto(B + '/hub'); await a.waitForURL('**/cadastro'); await entrar(a, em('ana'), 'outra-prov-1'); await a.waitForURL('**/nova-senha*'); await a.waitForLoadState('networkidle');
await a.click('button:text-is("Sair")'); await a.waitForURL('**/entrar'); ok('4 cai, entra com a nova provisória e pode sair', true); await entrar(a, em('ana'), 'outra-prov-1'); await a.waitForURL('**/nova-senha*'); await a.waitForLoadState('networkidle'); await a.fill('#ns-senha', 'so-da-ana-2'); await a.click('button[type=submit]'); await a.waitForURL('**/hub');

// 5 e 6: Meus dados
const dados = async (k) => { await o.goto(`${B}/admin/${pr}`); await o.click('button[aria-label="Ver os seus dados"]'); await o.waitForSelector('[role=dialog]'); await o.waitForTimeout(800); for (let i = 0; i < k; i++) await next(o); };
await dados(3); await o.fill('#uw-senha-nova', 'nova-da-olga-1'); await o.fill('#uw-senha-conf', 'nova-da-olga-2'); await next(o); ok('5 confirmação diferente', await alerta(o, 'não são iguais'));
await o.fill('#uw-senha-conf', 'nova-da-olga-1'); await next(o); ok('5 sem a atual, a tela pede', await alerta(o, 'Escreva a senha atual para trocar')); await shot(o, 'dados-sem-atual');
await o.fill('#uw-senha-atual', 'errada-123'); await next(o); await o.click('button:text-is("Salvar meus dados")'); ok('5 atual errada, a tela explica', await alerta(o, 'não confere')); await shot(o, 'dados-atual-errada');
await o.click('[role=dialog] button:text-is("Voltar")'); await o.waitForTimeout(700); ok('5 voltar mantém o que foi escrito', await o.inputValue('#uw-senha-nova') === 'nova-da-olga-1');
await o.fill('#uw-senha-atual', PASS); await o.fill('#uw-senha-nova', PASS); await o.fill('#uw-senha-conf', PASS); await next(o); await o.click('button:text-is("Salvar meus dados")'); ok('5 nova igual à atual, a tela explica', await alerta(o, 'igual à atual')); await o.click('[role=dialog] button:text-is("Voltar")'); await o.waitForTimeout(700);
await o.fill('#uw-senha-nova', 'nova-da-olga-1'); await o.fill('#uw-senha-conf', 'nova-da-olga-1'); await next(o); await o.click('button:text-is("Salvar meus dados")'); await closed(o);
ok('6 a sessão continua', (await j(o, 'GET', '/api/me')).s === 200); const SENHA = 'nova-da-olga-1';
await dados(2); await o.fill('input[aria-label="Seu e-mail"]', em('olga2')); await next(o); ok('5 e-mail sem a atual, a tela pede', await alerta(o, 'Escreva a senha atual para seguir')); await shot(o, 'dados-email');
await o.fill('#uw-senha', SENHA); await next(o); ok('5 a atual já preenchida na carta de senha', await o.inputValue('#uw-senha-atual') === SENHA); await next(o); await o.click('button:text-is("Salvar meus dados")'); await closed(o); ok('5 e-mail trocado', (await j(o, 'GET', '/api/me')).j.email === em('olga2'));

// 9 e 10: saúde
await a.goto(`${B}/p/${pr}/time`); await a.waitForURL('**/pessoas/*'); const ana = a.url().split('/').pop();
await a.goto(`${B}/p/${pr}/pessoas/${ana}/saude`); ok('9 a pessoa lê quem vê', await a.locator('text=Só você e Olga Dona veem').count() >= 1); await shot(a, 'saude-propria');
await j(a, 'POST', `/api/people/${ana}/health/consent`); await j(a, 'POST', `/api/people/${ana}/health`, { saude: 2, design: 3, produto: 4, negocio: 5, note: 'nota-reservada' });
const lider = async (nome, memberIds) => { const r = await j(o, 'POST', `/api/projects/${pr}/leaderships`, { name: nome, email: em(nome), password: PASS, squadIds: [], memberIds }); const p = await mk(); await p.goto(B + '/entrar'); await j(p, 'POST', '/api/auth/login', { email: em(nome), password: PASS }); await j(p, 'POST', '/api/me/password', { newPassword: 'da-lideranca-1' }); return p; };
const bia = await lider('Bia', [ana]), caio = await lider('Caio', []), perfil = `${B}/p/${pr}/pessoas/${ana}`;
const ve = async (p) => { await p.goto(perfil + '/saude'); await p.waitForLoadState('networkidle'); const deck = (await p.content()).includes('nota-reservada'); await p.goto(perfil); await p.waitForSelector('a[aria-label="Abrir o deck de Saúde"]'); return [deck, await p.locator('text=Respostas reservadas').count() === 0]; };
ok('9 liderança direta vê', (await ve(bia)).join() === 'true,true'); ok('9 outro manager não vê', (await ve(caio)).join() === 'false,false'); await caio.locator('a[aria-label="Abrir o deck de Saúde"]').scrollIntoViewIfNeeded(); await shot(caio, 'perfil-reservado');
await caio.focus('a[aria-label="Abrir o deck de Saúde"]'); await caio.keyboard.press('Enter'); await caio.waitForSelector('text=Este deck é reservado'); ok('9 a tela diz quem vê', await caio.locator('text=Só Ana e Bia veem').count() === 1); await shot(caio, 'saude-reservada');
await caio.goto(perfil + '/ciclos'); await shot(caio, 'ciclos-reservado'); ok('9 histórico reservado', await caio.locator('text=As respostas são reservadas').count() === 1);
// 10: a liderança troca, e quem vê muda na hora
const lids = await caio.evaluate(async (u) => (await fetch(u)).text(), `${B}/admin/${pr}`), lid = [...lids.matchAll(/\\"id\\":\\"([0-9a-f-]{36})\\",\\"personId\\":\\"[0-9a-f-]{36}\\",\\"name\\":\\"Caio/g)][0]?.[1];
await j(o, 'PATCH', `/api/projects/${pr}/leaderships/${lid}`, { name: 'Caio', title: '', squadIds: [], memberIds: [ana] }); ok('10 trocou a liderança: Caio vê, Bia deixa de ver', (await ve(caio)).join() === 'true,true' && (await ve(bia)).join() === 'false,false');
await a.goto(perfil + '/saude'); ok('10 a pessoa lê o nome novo', await a.locator('text=Só você e Caio veem').count() >= 1);
ok('sem erros no console', !errs.length, [...new Set(errs)]); console.log(bad ? `${bad} FALHA(S)` : 'TUDO OK'); await b.close(); process.exit(bad ? 1 : 0);
