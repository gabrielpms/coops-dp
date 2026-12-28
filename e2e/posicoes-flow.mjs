// Posições e níveis na Administração do projeto: criar, rascunho, ordem da escada, descrições, editar, remover e permissões.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const S = process.env.SHOTS ?? '/tmp/coops-posicoes-';
const b = await chromium.launch(); const errors = []; let falhas = 0;
const ok = (nome, v, extra = '') => { if (!v) falhas++; console.log(`${v ? 'ok   ' : 'FALHA'} ${nome}${extra ? ` (${extra})` : ''}`); };
const mk = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opts }); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push('console ' + m.text()); }); return p; };
const api = (p, metodo, url, corpo) => p.evaluate(async ([m, u, c]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, ...(c ? { body: JSON.stringify(c) } : {}) }); return { status: r.status, data: await r.json().catch(() => null) }; }, [metodo, url, corpo]);
const cadastra = async (p, nome, email, role) => { await p.goto(BASE + '/cadastro'); const r = await api(p, 'POST', '/api/auth/signup', { name: nome, email, password: 'senha-forte-123', role }); if (r.status !== 201) throw new Error('cadastro falhou: ' + JSON.stringify(r)); };
const next = async (p, n = 1) => { for (let i = 0; i < n; i++) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); } };
const alerta = (p) => p.locator('[role=dialog] span[role=alert]').first().innerText();
const escada = (p) => p.locator('ol[aria-label="Ordem dos níveis"] li span:nth-child(2)').allInnerTexts();
const texto = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
const stamp = Date.now(); const icEmail = `pic${stamp}@x.com`;

const p = await mk(); await cadastra(p, 'Marina Posições', `pos${stamp}@x.com`, 'MANAGER');
const pr = (await api(p, 'POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'] })).data.project.id;
await api(p, 'POST', `/api/projects/${pr}/members`, { name: 'Caio IC', title: 'Product Designer', email: icEmail, password: 'senha-forte-123' });
const url = `${BASE}/admin/${pr}`;
const abre = async (pg) => { await pg.goto(url); await pg.waitForLoadState('networkidle'); await pg.click('[role=tab]:has-text("Posições e níveis")'); await pg.waitForSelector('h1:text-is("Posições e níveis")'); };
// data-card-id: a cópia que voa até o grid na criação não conta
const carta = (pg, nome) => pg.locator(`button[data-card-id][aria-label="Ver e editar a posição ${nome}"]`);

// ---- Vazio e pergunta 1
await abre(p);
ok('aba entre Liderança e Categorias', /^Liderança · \d+\|Posições e níveis · 0\|Categorias de skill · \d+\|Dados do projeto$/.test((await p.locator('[role=tab]').allInnerTexts()).join('|')));
ok('vazio: só a carta "Nova posição"', await p.locator('button:has-text("Nova posição")').count() === 1 && await p.locator('button[aria-label^="Ver e editar a posição"]').count() === 0);
await p.click('button:text-is("+ Posição")'); await p.waitForSelector('[role=dialog]'); await p.waitForTimeout(600);
await next(p); ok('nome obrigatório', await alerta(p) === 'Escreva o nome da posição para seguir.');
await p.click('[role=radio]:text-is("Product Designer")'); await next(p);
ok('sugestão de nome preenche as responsabilidades', (await p.inputValue('#pw-desc')).startsWith('Desenha fluxos e telas'));
// ---- Pergunta 3: escada
await next(p); ok('Júnior, Pleno e Sênior já ligados', (await escada(p)).join() === 'Júnior,Pleno,Sênior');
const chip = (n) => p.locator('[role=group][aria-label="Níveis sugeridos"] button', { hasText: n });
for (const n of ['Júnior', 'Pleno', 'Sênior']) await chip(n).click();
await next(p); ok('pelo menos um nível', await alerta(p) === 'Escolha pelo menos um nível para seguir.');
for (const n of ['Principal', 'Sênior', 'Estágio', 'Pleno']) await chip(n).click();
ok('sugeridos entram na ordem canônica', (await escada(p)).join() === 'Estágio,Pleno,Sênior,Principal');
await p.fill('input[aria-label="Outro nível"]', 'Staff'); await p.click('button:text-is("Adicionar")');
await p.fill('input[aria-label="Outro nível"]', ' staff '); await p.keyboard.press('Enter'); ok('nível repetido é recusado', await alerta(p) === 'Já existe um nível com esse nome.');
await p.click('button[aria-label="Subir Staff"]'); await p.click('button[aria-label="Descer Estágio"]'); await p.click('button[aria-label="Remover Principal"]');
ok('subir, descer e remover', (await escada(p)).join() === 'Pleno,Estágio,Sênior,Staff');
// ---- Pergunta 4: descrições
await p.fill('input[aria-label="Outro nível"]', ''); await next(p);
await p.fill('#pw-lv', 'Conduz uma frente'); await p.click('[role=tab]:has-text("Sênior")'); await p.fill('#pw-lv', 'Lidera o que é ambíguo');
await p.click('[role=tab][id^=pw-tab]:has-text("Pleno")'); ok('trocar de nível não perde o texto', await p.inputValue('#pw-lv') === 'Conduz uma frente');
ok('pill diz se há descrição', (await p.locator('[id^=pw-tab]').allInnerTexts()).join('|').replace(/\n/g, '') === 'Pleno, com descrição|Estágio, sem descrição|Sênior, com descrição|Staff, sem descrição');
// ---- Rascunho: fecha no meio, recarrega e retoma
const rascunho = p.waitForResponse((r) => r.url().includes('/api/drafts') && (r.request().postData() ?? '').includes('ambíguo'));
await p.keyboard.press('Escape'); await p.waitForSelector('[role=dialog]', { state: 'detached' }); await rascunho;
await abre(p); await p.click('button:has-text("Nova posição")'); await p.waitForSelector('[role=dialog]'); await p.waitForTimeout(600);
ok('rascunho volta na pergunta 4 depois de recarregar', await p.locator('#pw-lv').inputValue() === 'Conduz uma frente' && await p.locator('.coops-wz-card:not([inert]) >> text=PERGUNTA 4 DE 4').count() === 1);
// ---- Resumo
await next(p); const resumo = p.locator('.coops-wz-card:not([inert])');
ok('resumo conta os níveis sem descrição', (await texto(resumo)).includes('2 níveis ainda estão sem descrição. Dá para salvar e completar depois.'));
ok('nível sem descrição tracejado', await resumo.locator('li:has-text("ESTÁGIO")').evaluate((e) => getComputedStyle(e).borderTopStyle) === 'dashed' && await resumo.locator('li:has-text("PLENO")').evaluate((e) => getComputedStyle(e).borderTopStyle) === 'solid');
await p.screenshot({ path: S + '1-resumo.png' });
await p.click('button[aria-label="Descrever Staff"]'); await p.waitForTimeout(650); ok('"Descrever" abre a pergunta 4 no nível', await p.locator('[id^=pw-tab][aria-selected=true]').innerText().then((t) => t.startsWith('Staff')));
await resumo.locator('button:text-is("Usar sugestão")').click(); await next(p);
await p.dblclick('button:text-is("Criar posição")'); await carta(p, 'Product Designer').waitFor(); await p.waitForTimeout(900);
ok('clique duplo cria uma carta só', await carta(p, 'Product Designer').count() === 1);
const t1 = await texto(carta(p, 'Product Designer'));
ok('carta: níveis, sequência e selo', t1.includes('04') && t1.includes('1 NÍVEL SEM DESCRIÇÃO') && t1.includes('Pleno → Estágio → Sênior → Staff'), t1);
ok('aba conta a posição', await p.locator('[role=tab]:has-text("Posições e níveis · 1")').count() === 1);
await p.screenshot({ path: S + '2-secao.png' });
// ---- Editar: abre no resumo, não mexe no rascunho e mantém os ids
await abre(p); ok('persistiu depois de recarregar', await carta(p, 'Product Designer').count() === 1);
let corpo; p.on('request', (r) => { if (r.method() === 'PATCH') corpo = r.postDataJSON(); });
await carta(p, 'Product Designer').click(); await p.waitForSelector('[role=dialog]'); await p.waitForTimeout(600);
ok('carta abre no resumo', await p.locator('.coops-wz-card:not([inert]) >> text=Confere a posição?').count() === 1);
await p.click('button[aria-label="Ir para a pergunta 3"]'); await p.waitForTimeout(650); await p.click('button[aria-label="Subir Estágio"]'); await next(p);
await p.click('[id^=pw-tab]:has-text("Estágio")'); await p.fill('#pw-lv', 'Aprende com o time'); await next(p); await p.click('button:text-is("Salvar posição")');
await p.waitForSelector('[role=dialog]', { state: 'detached' }); await p.waitForTimeout(700); const antes = corpo.levels.map((l) => [l.name, l.id]);
const t2 = await texto(carta(p, 'Product Designer')); ok('carta atualiza e o selo some', t2.includes('Estágio → Pleno → Sênior → Staff') && !t2.includes('SEM DESCRIÇÃO'), t2);
await abre(p); await carta(p, 'Product Designer').click(); await p.waitForTimeout(600); await p.click('button:text-is("Salvar posição")'); await p.waitForSelector('[role=dialog]', { state: 'detached' });
ok('níveis mantêm o id depois de reordenar', antes.every(([, id]) => id) && JSON.stringify(corpo.levels.map((l) => [l.name, l.id])) === JSON.stringify(antes));
// ---- Nome repetido (tela e API) e contagem em /admin
await p.waitForTimeout(500); await p.click('button:text-is("+ Posição")'); await p.waitForTimeout(600); await p.fill('#pw-nome', 'product designer'); await next(p);
ok('nome repetido é recusado na tela', await alerta(p) === 'Já existe uma posição com esse nome.'); await p.keyboard.press('Escape');
const base = { name: 'PRODUCT DESIGNER', responsibilities: '', levels: [{ name: 'Pleno', responsibilities: '' }] };
const rep = await api(p, 'POST', `/api/projects/${pr}/positions`, base); ok('nome repetido é recusado na API', rep.status === 409 && rep.data.error === 'Já existe uma posição com esse nome.');
const dup = await api(p, 'POST', `/api/projects/${pr}/positions`, { ...base, name: 'Outra', levels: [{ name: 'Pleno' }, { name: 'pleno' }] }); ok('níveis iguais são recusados na API', dup.status === 400 && dup.data.error === 'Já existe um nível com esse nome.');
const res = (await api(p, 'POST', `/api/projects/${pr}/positions`, { ...base, name: 'UX Researcher' })).data.position.id;
await p.goto(BASE + '/admin'); ok('card do projeto conta as posições', (await texto(p.locator('button[aria-label="Gerenciar o projeto Nimbo Pay"]'))).includes('2 posições'));
// ---- Permissões
const q = await mk(); await q.goto(BASE + '/entrar'); const sem = await api(q, 'POST', `/api/projects/${pr}/positions`, base); ok('sem sessão: 401', sem.status === 401);
await api(q, 'POST', '/api/auth/login', { email: icEmail, password: 'senha-forte-123' }); await api(q, 'POST', '/api/me/password', { newPassword: 'so-do-caio-123' });
const ic = []; for (const [m, u] of [['POST', ''], ['PATCH', '/' + res], ['DELETE', '/' + res]]) ic.push((await api(q, m, `/api/projects/${pr}/positions${u}`, m === 'DELETE' ? undefined : { ...base, name: 'X' })).status);
ok('IC do projeto: 403', ic.join() === '403,403,403', ic.join()); await q.goto(url); await q.waitForLoadState('networkidle'); ok('IC não abre a administração do projeto', new URL(q.url()).pathname === '/admin' && !(await q.content()).includes('Posições e níveis'));
const f = await mk(); await cadastra(f, 'Fora do Projeto', `pfora${stamp}@x.com`, 'MANAGER'); const fora = await api(f, 'DELETE', `/api/projects/${pr}/positions/${res}`); ok('manager de outro projeto: 404', fora.status === 404);
// ---- 390 px com movimento reduzido, e remover
const m = await mk({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await m.goto(BASE + '/entrar'); await api(m, 'POST', '/api/auth/login', { email: `pos${stamp}@x.com`, password: 'senha-forte-123' });
await abre(m); const largura = () => m.evaluate(() => document.documentElement.scrollWidth <= innerWidth); ok('390 px sem rolagem horizontal', await largura());
await carta(m, 'UX Researcher').click(); await m.waitForSelector('[role=dialog]'); await m.waitForTimeout(300); ok('390 px com a sheet aberta', await largura()); await m.screenshot({ path: S + '3-390.png' });
m.once('dialog', (d) => d.dismiss()); await m.click('button:text-is("Remover esta posição")'); ok('remover pede confirmação', await m.locator('[role=dialog]').count() === 1);
m.once('dialog', (d) => d.accept()); await m.click('button:text-is("Remover esta posição")'); await carta(m, 'UX Researcher').waitFor({ state: 'detached' }); await m.waitForSelector('[role=tab]:has-text("Posições e níveis · 1")');
await abre(m); ok('remover tira a carta', await carta(m, 'UX Researcher').count() === 0 && await carta(m, 'Product Designer').count() === 1);
ok('sem erros no console', !errors.length, errors.join(' | ')); console.log(falhas ? `FALHAS: ${falhas}` : 'TUDO CERTO'); await b.close(); process.exit(falhas ? 1 : 0);
