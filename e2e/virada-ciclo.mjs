// Virada do ciclo na Jornada (docs/iniciativas/virada-do-ciclo). Precisa de DATABASE_URL do banco descartável: as cartas nascem pela API e o teste recua o ciclo delas.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const BASE = process.env.BASE ?? 'http://localhost:3000';
const S = process.env.SHOTS ?? '/tmp/coops-virada-';
const db = new PrismaClient(); const b = await chromium.launch(); const errors = []; let falhas = 0;
const ok = (t, v, extra = '') => { if (!v) falhas++; console.log(v ? 'ok   ' : 'FALHA', t, v ? '' : extra); };
const mk = async (w = 1280, h = 900, reducedMotion = 'no-preference') => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]|500|ERR_/.test(m.text())) errors.push('console ' + m.text().slice(0, 400)); }); return p; };
const api = (p, url, body, method = 'POST') => p.evaluate(async ([u, d, m]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d === undefined ? undefined : JSON.stringify(d) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; }, [url, body, method]);
const stamp = Date.now(), PW = 'senha-forte-123';
const manager = async (name, email, project) => { const p = await mk(); await p.goto(BASE + '/cadastro'); await p.waitForLoadState('networkidle'); await p.fill('#cad-nome', name); await p.fill('#cad-email', email); await p.fill('#cad-senha', PW); await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle'); const pr = (await api(p, '/api/projects', { name: project, segment: 'Fintech', skills: ['Pesquisa', 'Facilitação'] })).project.id; return { p, pr }; };
const login = async (email, ...v) => { const p = await mk(...v); await p.goto(BASE + '/entrar'); await p.waitForLoadState('networkidle'); // a primeira entrada é com a senha provisória: a pessoa cria a dela
  if ((await api(p, '/api/auth/login', { email, password: PW })).provisional) await api(p, '/api/me/password', { newPassword: PW + '-minha' }); else await api(p, '/api/auth/login', { email, password: PW + '-minha' }); return p; };

// Ciclos: o atual e os três trimestres anteriores
const agora = new Date(); let y = agora.getFullYear(), q = Math.floor(agora.getMonth() / 3) + 1;
const Q = []; for (let i = 0; i < 4; i++) { Q.push(`${y}-Q${q}`); if (--q < 1) { q = 4; y--; } }
const nome = (id) => `${id.slice(5)} ${id.slice(0, 4)}`; const [CUR, ANT, ANT2] = Q;

const { p: m, pr } = await manager('Marina Gestora', `vm${stamp}@x.com`, 'Nimbo Pay');
const membro = async (n, e) => (await api(m, `/api/projects/${pr}/members`, { name: n, email: e, password: PW })).person.id;
const jo = await membro('Joana Reis', `vj${stamp}@x.com`), ana = await membro('Ana Outra', `va${stamp}@x.com`);
const j = await login(`vj${stamp}@x.com`, 390, 844), a = await login(`va${stamp}@x.com`);
const { p: fora, pr: prFora } = await manager('Gestor de Fora', `vf${stamp}@x.com`, 'Outro Projeto');
await api(fora, `/api/projects/${prFora}/members`, { name: 'IC de Fora', email: `vi${stamp}@x.com`, password: PW }); const icFora = await login(`vi${stamp}@x.com`);
const anon = await mk(); await anon.goto(BASE + '/entrar');
const perfil = `${BASE}/p/${pr}/pessoas/${jo}`, jornada = perfil + '/jornada';
const carry = (p, id, body, pessoa = jo) => api(p, `/api/people/${pessoa}/journey/${id}/carry`, body);
const get = (id) => db.journeyGoal.findUnique({ where: { id } });
const nova = async (d, cycle, extra = {}, por = j, pessoa = jo) => { const r = await api(por, `/api/people/${pessoa}/journey`, d); await db.journeyGoal.update({ where: { id: r.goal.id }, data: { cycle, ...extra } }); return r.goal.id; };
const OBJ = { kind: 'OBJETIVO', title: 'Liderar a pesquisa de onboarding', why: 'Abrir frente nova', measure: 'até 15 de dezembro', activities: [{ title: 'Entrevistas', signal: '5 feitas' }, { title: 'Síntese', signal: 'Apresentada' }] };
const ACTS = [{ title: 'Entrevistas', signal: '5 feitas', status: 'ATINGIDA' }, { title: 'Síntese', signal: 'Apresentada', status: 'NAO' }];
const FOCO = { kind: 'FOCO', title: 'Facilitação', levelFrom: 2, levelTo: 4, practice: 'Conduzir a retro' };
const limpar = async () => { await db.journeyGoal.deleteMany({ where: { personId: { in: [jo, ana] } } }); await db.skillRating.deleteMany({ where: { personId: jo } }); await db.draft.deleteMany({ where: { scope: 'journey:carry' } }); };
const semear = async () => { await limpar(); const o = await nova(OBJ, ANT, { activities: ACTS, progress: 2 }); const f = await nova(FOCO, ANT); return { o, f }; };
const aviso = (p) => p.locator('[data-carry]');
const semX = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const cartas = (p) => p.locator('.jr-carry');
const foco = (p) => p.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 90); });
const aberta = async (p, url = jornada) => { await p.goto(url); await p.waitForSelector('[role=tablist]'); await p.waitForTimeout(700); };

console.log('\n— API: permissões e erros');
let { o, f } = await semear();
ok('sem sessão 401', (await carry(anon, o, { action: 'CONTINUAR' })).s === 401);
ok('outro IC do projeto 403', (await carry(a, o, { action: 'CONTINUAR' })).s === 403);
ok('manager de outro projeto 404', (await carry(fora, o, { action: 'CONTINUAR' })).s === 404);
ok('IC de outro projeto 404', (await carry(icFora, o, { action: 'ENCERRAR' })).s === 404);
ok('ninguém sem acesso alterou nada', (await get(o)).outcome === null && await db.journeyGoal.count({ where: { continuedFromId: o } }) === 0);
let r = await carry(j, 'nao-existe', { action: 'CONTINUAR' }); ok('carta inexistente 404', r.s === 404 && r.error === 'Carta não encontrada', JSON.stringify(r));
const daAna = await nova(OBJ, ANT, {}, a, ana);
ok('carta de outra pessoa pela própria rota 404', (await carry(j, daAna, { action: 'ENCERRAR' })).s === 404 && (await get(daAna)).outcome === null);
for (const [t, bd] of [['ação inválida', { action: 'X' }], ['corpo vazio', {}], ['prazo com 2001 letras', { action: 'CONTINUAR', measure: 'x'.repeat(2001) }], ['prazo que não é texto', { action: 'CONTINUAR', measure: 3 }]]) ok(t + ' 400', (await carry(j, o, bd)).s === 400);
const atual = await nova(OBJ, CUR); r = await carry(j, atual, { action: 'CONTINUAR' }); ok('carta do ciclo atual 400', r.s === 400 && r.error === 'Essa carta já é do ciclo atual.', JSON.stringify(r));
const feito = await nova(OBJ, ANT, { activities: ACTS.map((x) => ({ ...x, status: 'ATINGIDA' })), progress: 5 }); r = await carry(j, feito, { action: 'CONTINUAR' }); ok('objetivo atingido 400', r.s === 400 && r.error === 'Esse objetivo já foi atingido.', JSON.stringify(r));
const velha = await nova(OBJ, ANT2); ok('carta de ciclo mais antigo que o de origem 400', (await carry(j, velha, { action: 'CONTINUAR' })).s === 400);
const removida = await nova(OBJ, ANT, { deletedAt: new Date() }); ok('carta removida 404', (await carry(j, removida, { action: 'CONTINUAR' })).s === 404);
ok('desfazer sem estar encerrada 400', (await carry(j, o, { action: 'DESFAZER' })).s === 400);

console.log('\n— API: decidir');
await db.skillRating.deleteMany({ where: { personId: jo } });
const sk = await db.skill.findFirst({ where: { projectId: pr, name: 'Facilitação' } });
const notas = async () => JSON.stringify(await db.skillRating.findMany({ where: { personId: jo }, orderBy: { cycle: 'asc' } }));
r = await carry(j, f, { action: 'CONTINUAR', measure: 'não vale para foco' }); let c = await get(r.goal.id);
ok('continuar foco copia tudo e ignora o prazo', r.s === 201 && c.cycle === CUR && c.title === FOCO.title && c.levelFrom === 2 && c.levelTo === 4 && c.practice === FOCO.practice && c.measure === null && c.continuedFromId === f);
ok('continuar foco não cria nota de skill', await notas() === '[]', await notas());
f = await nova(FOCO, ANT); await db.skillRating.deleteMany({ where: { personId: jo } });
await db.skillRating.createMany({ data: [{ personId: jo, skillId: sk.id, cycle: ANT, selfScore: 2 }, { personId: jo, skillId: sk.id, cycle: CUR, selfScore: 5, managerScore: 3 }] });
const antes = await notas(); await carry(j, f, { action: 'CONTINUAR' }); ok('continuar foco não muda notas existentes', await notas() === antes);
const rs = await Promise.all([carry(j, o, { action: 'CONTINUAR' }), carry(m, o, { action: 'CONTINUAR' }), carry(j, o, { action: 'ENCERRAR' }), carry(m, o, { action: 'CONTINUAR' })]);
const venceu = rs.filter((x) => x.s < 300).length; ok('quatro decisões ao mesmo tempo: uma vale, as outras 409', venceu === 1 && rs.filter((x) => x.s === 409 && x.error === 'Essa carta já foi decidida.').length === 3, JSON.stringify(rs));
ok('no máximo uma cópia', await db.journeyGoal.count({ where: { continuedFromId: o } }) === ((await get(o)).outcome === 'CONTINUADA' ? 1 : 0));
let x = await nova(OBJ, ANT, { activities: ACTS, progress: 2 }); r = await carry(m, x, { action: 'CONTINUAR' }); c = await get(r.goal.id); const orig = await get(x);
ok('manager continua pela pessoa; tudo igual, prazo original', c.why === OBJ.why && c.measure === OBJ.measure && c.progress === 2 && JSON.stringify(c.activities) === JSON.stringify(orig.activities) && c.personId === jo);
r = await carry(j, x, { action: 'DESFAZER' }); ok('continuar não tem desfazer (409)', r.s === 409);
x = await nova(OBJ, ANT); r = await carry(j, x, { action: 'CONTINUAR', measure: '' }); ok('prazo vazio limpa na cópia e fica na original', (await get(r.goal.id)).measure === null && (await get(x)).measure === OBJ.measure);
x = await nova(OBJ, ANT); await carry(m, x, { action: 'ENCERRAR' }); ok('encerrar não apaga', (await get(x)).outcome === 'ENCERRADA' && !(await get(x)).deletedAt); ok('desfazer 200', (await carry(j, x, { action: 'DESFAZER' })).s === 200 && (await get(x)).outcome === null);

console.log('\n— 390 px, IC');
({ o, f } = await semear()); await nova({ ...OBJ, title: 'Já atingido' }, ANT, { activities: [{ title: 'x', signal: 'y', status: 'ATINGIDA' }], progress: 5 }); await nova({ ...OBJ, title: 'Carta velha' }, ANT2); await nova({ ...OBJ, title: 'Carta removida' }, ANT, { deletedAt: new Date() });
await j.goto(perfil); const vazia = j.locator('article[aria-label*="jornada"]'); await vazia.waitFor(); const tv = await vazia.innerText();
ok('perfil do IC avisa e destrava', tv.includes(`2 cartas ficaram do ${nome(ANT)}`) && !tv.includes('Vem do seu manager'), tv); await vazia.scrollIntoViewIfNeeded(); await j.waitForTimeout(900); await j.screenshot({ path: S + 'perfil-390.png' });
await j.evaluate(() => localStorage.setItem('coops.filter.jornada', 'anteriores'));
await j.click('a:text-is("Decidir o que continua")'); await j.waitForURL(/jornada/); await aviso(j).waitFor(); await j.waitForTimeout(1200);
const ta = await aviso(j).innerText(); ok('título e rótulo da carta de aviso', ta.includes(`2 cartas ficaram do ${nome(ANT)}`) && ta.includes('Decidir o que continua') && ta.includes(`JORNADA · FICOU DO ${nome(ANT)}`), ta);
ok('é a primeira da grade', await aviso(j).evaluate((e) => { const c = e.closest('article'); return c === c.parentElement.firstElementChild; })); ok('Jornada sem rolagem lateral', await semX(j)); await j.screenshot({ path: S + 'aviso-390.png', fullPage: true });
for (const t of ['Objetivos', 'Focos']) { await j.click(`[role=tab]:text-is("${t}")`); ok('aviso em ' + t, await aviso(j).isVisible()); }
await j.click('[role=tab]:text-is("Ciclos anteriores")'); ok('sem aviso em Ciclos anteriores', await aviso(j).count() === 0); await j.click('[role=tab]:text-is("Ciclo atual")');
await aviso(j).click(); await cartas(j).first().waitFor(); await j.waitForTimeout(900); const ts = await j.locator('[role=dialog]').innerText();
ok('sheet: só as duas pendentes, com tipo, título, progresso e nível', await cartas(j).count() === 2 && ['OBJETIVO', OBJ.title, '50%', 'FOCO DE DESENVOLVIMENTO', 'Facilitação', '2→4', 'JORNADA · VIRADA DO CICLO', 'O que continua neste ciclo?', nome(CUR)].every((t) => ts.includes(t)), ts);
ok('sheet sem rolagem lateral', await j.locator('[role=dialog]').evaluate((e) => e.scrollWidth <= e.clientWidth)); await j.screenshot({ path: S + 'sheet-390.png' });
const prazo = j.locator('.jr-carry input'); ok('prazo preenchido', await prazo.inputValue() === OBJ.measure); await prazo.fill('até 20 de março');
await j.route('**/carry', (rt) => rt.abort()); await cartas(j).nth(0).getByText('Continuar neste ciclo').click(); await j.waitForSelector('.jr-carry >> text=Sem conexão'); ok('sem conexão: carta, mensagem e prazo ficam', await cartas(j).count() === 2 && await prazo.inputValue() === 'até 20 de março'); await j.unroute('**/carry');
await j.route('**/carry', (rt) => rt.fulfill({ status: 500, contentType: 'text/html', body: 'quebrou' })); await cartas(j).nth(0).getByText('Continuar neste ciclo').click(); await j.waitForSelector('.jr-carry >> text=Não deu para salvar'); ok('erro 500: carta e prazo ficam, erro anunciado', await prazo.inputValue() === 'até 20 de março' && await cartas(j).nth(0).locator('[role=alert]').count() === 1); await j.screenshot({ path: S + 'erro-390.png' }); await j.unroute('**/carry');
await cartas(j).nth(1).getByText('Encerrar', { exact: true }).click(); await j.waitForSelector('button:text-is("Desfazer")'); ok('encerrar tira do sheet e oferece Desfazer', await cartas(j).count() === 1); ok('decidir outra carta limpa a mensagem de erro e guarda o prazo', await j.locator('.jr-carry >> text=Não deu para salvar').count() === 0 && await prazo.inputValue() === 'até 20 de março'); await j.waitForTimeout(200); await j.screenshot({ path: S + 'encerrada-390.png' });
await j.route('**/carry', (rt) => rt.fulfill({ status: 500, contentType: 'text/html', body: 'quebrou' })); await cartas(j).getByText('Continuar neste ciclo').click(); await j.waitForSelector('.jr-carry >> text=Não deu para salvar'); ok('a decisão seguinte falhou: a anterior ainda pode ser desfeita', await j.locator('button:text-is("Desfazer")').isVisible()); await j.unroute('**/carry');
await j.click('button:text-is("Desfazer")'); await cartas(j).nth(1).waitFor(); ok('desfazer traz de volta', (await get(f)).outcome === null && await prazo.inputValue() === 'até 20 de março');
await cartas(j).nth(0).getByText('Continuar neste ciclo').dblclick(); await j.waitForFunction(() => document.querySelectorAll('.jr-carry').length === 1); await j.waitForTimeout(600);
let cs = await db.journeyGoal.findMany({ where: { continuedFromId: o } }); ok('clique duplo: uma cópia, com o prazo digitado', cs.length === 1 && cs[0].measure === 'até 20 de março' && (await get(o)).measure === OBJ.measure); ok('clique duplo não decidiu a carta seguinte', (await get(f)).outcome === null);
await carry(m, f, { action: 'CONTINUAR' }); await cartas(j).getByText('Encerrar', { exact: true }).click(); await j.waitForSelector('text=Essa carta já foi decidida.'); await j.locator('[role=dialog]').waitFor({ state: 'detached' }); await j.locator('button[aria-label="Abrir Facilitação"]').waitFor(); ok('manager decidiu antes: aviso e lista atualizada', await aviso(j).count() === 0);
await aberta(j); ok('nada volta ao recarregar e a cópia fica', await aviso(j).count() === 0 && await j.locator(`button[aria-label^="Abrir ${OBJ.title}"]`).count() === 1);
await j.click(`button[aria-label^="Abrir ${OBJ.title}"]`); await j.waitForTimeout(800); const tf = await j.locator('[role=dialog]').last().innerText(); ok('carta em foco diz a origem', tf.includes(`VEIO DO ${nome(ANT)}`), tf); await j.screenshot({ path: S + 'origem-390.png' }); await j.keyboard.press('Escape');
await db.journeyGoal.update({ where: { id: cs[0].id }, data: { progress: 5, activities: ACTS.map((v) => ({ ...v, status: 'ATINGIDA' })) } });
await aberta(j); await j.click('[role=tab]:text-is("Ciclos anteriores")'); await j.waitForTimeout(500); const th = await j.locator('body').innerText(); ok('Ciclos anteriores: resultado e progresso do fim do ciclo', th.includes('Continuou em outro ciclo') && th.includes('50%'), th); ok('Ciclos anteriores sem rolagem lateral', await semX(j)); await j.screenshot({ path: S + 'anteriores-390.png', fullPage: true });
ok('perfil com cartas no ciclo: pilha de sempre', (await j.goto(perfil), await j.locator('a[aria-label="Abrir o deck de Jornada"]').waitFor(), await j.locator('text=Decidir o que continua').count() === 0));

console.log('\n— 1280 px, manager');
({ o, f } = await semear()); await m.goto(perfil); await m.locator('article[aria-label*="jornada"]').waitFor(); ok('perfil para o manager', (await m.locator('article[aria-label*="jornada"]').innerText()).includes(`2 cartas ficaram do ${nome(ANT)}`)); await m.locator('article[aria-label*="jornada"]').scrollIntoViewIfNeeded(); await m.waitForTimeout(900); await m.screenshot({ path: S + 'perfil-1280.png' });
await m.click('a:text-is("Decidir o que continua")'); await aviso(m).waitFor(); await m.waitForTimeout(1200); await m.screenshot({ path: S + 'aviso-1280.png' }); await m.locator('article:has([data-carry])').click({ position: { x: 30, y: 30 } }); await cartas(m).first().waitFor(); await m.waitForTimeout(900); await m.screenshot({ path: S + 'sheet-1280.png' });
await cartas(m).nth(0).getByText('Encerrar', { exact: true }).click(); await m.waitForFunction(() => document.querySelectorAll('.jr-carry').length === 1); await m.waitForTimeout(300); await cartas(m).getByText('Continuar neste ciclo').click(); await m.locator('[role=dialog]').waitFor({ state: 'detached' }); await m.waitForTimeout(1500); await m.screenshot({ path: S + 'fim-1280.png' }); ok('manager decide pela pessoa', (await get(o)).outcome === 'ENCERRADA' && (await get(f)).outcome === 'CONTINUADA');
await m.goto(`${perfil}/ciclos?c=${ANT}`); const hist = m.locator('section[aria-label="Jornada"]'); await hist.waitFor(); const hx = await hist.innerText(); ok('Histórico de ciclos diz o resultado', /Encerrada/i.test(hx) && /Continuou em outro ciclo/i.test(hx) && hx.includes('50%'), hx); await hist.scrollIntoViewIfNeeded(); await m.waitForTimeout(900); await m.screenshot({ path: S + 'historico-1280.png' });

console.log('\n— Teclado, com menos movimento');
({ o, f } = await semear()); const k = await login(`vj${stamp}@x.com`, 1280, 900, 'reduce'); await aberta(k); await k.evaluate(() => localStorage.removeItem('coops.filter.jornada')); await aberta(k);
const tab = async (alvo, max = 60, tecla = 'Tab') => { for (let i = 0; i < max; i++) { await k.keyboard.press(tecla); if (await k.evaluate((s) => document.activeElement?.matches(s), alvo)) return i + 1; } return 0; };
const visivel = () => k.evaluate(() => { const s = getComputedStyle(document.activeElement); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; });
ok('Tab chega à carta de aviso', await tab('[data-carry]')); ok('foco visível no aviso', await visivel()); await k.screenshot({ path: S + 'teclado-aviso.png' });
await k.keyboard.press('Enter'); await cartas(k).first().waitFor(); await k.keyboard.press('Escape'); await k.locator('[role=dialog]').waitFor({ state: 'detached' }); await k.waitForTimeout(300); ok('Esc fecha e devolve o foco ao aviso', await k.evaluate(() => document.activeElement.hasAttribute('data-carry')), await foco(k));
await k.keyboard.press('Enter'); await cartas(k).first().waitFor(); ok('Tab chega ao prazo', await tab('.jr-carry input', 5)); ok('foco visível no prazo', await visivel()); await k.keyboard.press('Control+A'); await k.keyboard.type('até abril');
await k.keyboard.press('Tab'); ok('Tab: Continuar', (await foco(k)).startsWith('Continuar neste ciclo')); ok('foco visível no botão', await visivel()); await k.screenshot({ path: S + 'teclado-sheet.png' });
await k.keyboard.press('Enter'); await k.waitForFunction(() => document.querySelectorAll('.jr-carry').length === 1); await k.waitForTimeout(400); ok('foco segue para a carta que ficou', (await foco(k)) === 'Facilitação', await foco(k));
ok('resultado anunciado', await k.locator('[role=dialog] :is([aria-live],[role=status],[role=alert])').filter({ hasText: 'continua no' }).count() > 0);
await tab('button[aria-label^="Encerrar"]', 5); await k.keyboard.press('Space'); await k.locator('[role=dialog]').waitFor({ state: 'detached' }); await k.waitForTimeout(500); ok('última decidida: foco no resultado', (await foco(k)).includes('foi encerrada'), await foco(k));
await k.keyboard.press('Tab'); ok('Tab: Desfazer', (await foco(k)) === 'Desfazer', await foco(k)); await k.keyboard.press('Enter'); await aviso(k).waitFor(); await k.waitForTimeout(500); ok('desfazer devolve o foco ao aviso, no singular', (await foco(k)).includes(`1 carta ficou do ${nome(ANT)}`), await foco(k));
ok('prazo digitado pelo teclado', (await db.journeyGoal.findFirst({ where: { continuedFromId: o } })).measure === 'até abril');

console.log('\n— Ciclos mais antigos e troca de duração');
await limpar(); await nova({ ...OBJ, title: 'Carta velha' }, ANT2); const so = await nova(OBJ, ANT); await aberta(k); ok('só o ciclo de origem', (await aviso(k).innerText()).includes(`1 carta ficou do ${nome(ANT)}`)); await carry(j, so, { action: 'ENCERRAR' }); await aberta(k); ok('tudo decidido: o mais antigo não volta', await aviso(k).count() === 0);
await limpar(); const c1 = await nova(OBJ, CUR, { activities: ACTS, progress: 2 }), c2 = await nova(FOCO, CUR); await aberta(k); ok('só cartas do ciclo atual: sem aviso', await aviso(k).count() === 0);
ok('duração para 6 meses', (await api(m, `/api/projects/${pr}/cycles`, { months: 6 }, 'PATCH')).s === 200); await aberta(k); ok('no semestre, as 2 do trimestre ficam pendentes', (await aviso(k).innerText()).includes(`2 cartas ficaram do ${nome(CUR)}`));
r = await carry(j, c1, { action: 'CONTINUAR' }); ok('cópia no semestre', /-S[12]$/.test((await get(r.goal.id)).cycle));
await api(m, `/api/projects/${pr}/cycles`, { months: 3 }, 'PATCH'); await aberta(k); ok('de volta a 3 meses: a cópia não é pendente e não há carta dobrada', await aviso(k).count() === 0 && await k.locator(`button[aria-label^="Abrir ${OBJ.title}"]`).count() === 1); ok('original e foco seguem no ciclo atual', (await get(c2)).outcome === null && await k.locator('button[aria-label="Abrir Facilitação"]').count() === 1);
await k.screenshot({ path: S + 'duracao.png' });
// Virada depois de trocar de 3 para 6 meses: o semestre anterior e o último trimestre dele terminam juntos, e os dois são origem
const sem = agora.getMonth() < 6 ? 1 : 2, aS = sem === 1 ? agora.getFullYear() - 1 : agora.getFullYear(), S_ANT = `${aS}-S${3 - sem}`, Q_ANT = `${aS}-Q${sem === 1 ? 4 : 2}`;
await limpar(); await api(m, `/api/projects/${pr}/cycles`, { months: 6 }, 'PATCH'); await nova(FOCO, Q_ANT, { outcome: 'CONTINUADA' }); const doS = await nova(OBJ, S_ANT); await aberta(k); ok('trimestre decidido não esconde o semestre', (await aviso(k).innerText()).includes(`1 carta ficou do ${nome(S_ANT)}`));
const doQ = await nova(FOCO, Q_ANT); await aberta(k); ok('pendências dos dois: nome do que começou por último', (await aviso(k).innerText()).includes(`2 cartas ficaram do ${nome(Q_ANT)}`)); ok('a rota aceita cartas dos dois', (await carry(j, doS, { action: 'CONTINUAR' })).s === 201 && (await carry(j, doQ, { action: 'ENCERRAR' })).s === 200); await aberta(k); ok('decididas as duas, o aviso some', await aviso(k).count() === 0);
await api(m, `/api/projects/${pr}/cycles`, { months: 3 }, 'PATCH');

console.log('\n— Sem pendências');
await limpar(); await aberta(j); ok('Jornada vazia sem aviso', await aviso(j).count() === 0); await j.goto(perfil); await j.locator('article[aria-label*="jornada"]').waitFor(); const tl = await j.locator('article[aria-label*="jornada"]').innerText(); ok('perfil do IC deixa definir o objetivo', tl.includes('Sem objetivo no ciclo') && tl.includes('Definir objetivo') && !tl.includes('Vem do seu manager'), tl);
await m.goto(perfil); await m.locator('article[aria-label*="jornada"]').waitFor(); ok('perfil do manager sem aviso', !(await m.locator('article[aria-label*="jornada"]').innerText()).includes('Decidir'));

await limpar(); console.log('\nERROS:', errors.length ? errors : 'nenhum'); console.log(falhas ? `${falhas} FALHA(S)` : 'tudo certo');
await b.close(); await db.$disconnect(); process.exit(falhas || errors.length ? 1 : 0);
