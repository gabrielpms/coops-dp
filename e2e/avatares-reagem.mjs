// O avatar reage a quem o aponta: olha, sorri e inclina a cabeça, e volta ao rosto de sempre (docs/iniciativas/avatares-animados).
// Uso: source scripts/ambiente-teste.sh && npx next start -p 3000; node e2e/avatares-reagem.mjs. Só no banco descartável: cria o convite pendente direto nele.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { confere, fim } = placar(), { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-avatares-', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const abre = async (nome, opcoes = {}) => {
  const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes })).newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${nome}) ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(`console (${nome}) ${m.text().slice(0, 400)}`); });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.quadros = 0; window.requestAnimationFrame = (f) => { window.quadros++; return raf(f); }; });
  return p;
};
const j = async (p, m, u, d) => { const r = await p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, j: await r.json().catch(() => null) }; }, [m, u, d]); if (r.s >= 400) throw new Error(`${m} ${u}: ${r.s} ${JSON.stringify(r.j)}`); return r.j; };

/** Os rostos dentro de `onde`, na ordem da tela: em gesto (camadas), sorrindo, e o desenho. */
const rostos = (p, onde) => p.locator(onde).first().evaluate((e) => [...e.querySelectorAll('svg[viewBox="0 0 100 100"]')].map((s) => ({ gesto: !!s.querySelector('[data-g]'), sorri: /stroke-width="1\.40"/.test(s.querySelector('[data-g=boca]')?.innerHTML ?? ''), olhos: Number(/translate\((\S+)/.exec(s.querySelector('[data-g=olhos]')?.getAttribute('transform') ?? '')?.[1] ?? 0), giro: Number(/rotate\((\S+)/.exec(s.querySelector('[data-g=cabeca]')?.getAttribute('transform') ?? '')?.[1] ?? 0), html: s.outerHTML })));
const um = async (p, onde) => (await rostos(p, onde))[0];
const espera = async (p, ok, prazo = 4000) => { for (const t = Date.now(); Date.now() - t < prazo; await p.waitForTimeout(50)) if (await ok()) return true; return false; };
const reage = (p, onde) => espera(p, async () => (await um(p, onde)).sorri);
const parou = (p, onde) => espera(p, async () => (await rostos(p, onde)).every((r) => !r.gesto));
/** Aponta e espera o bastante para um gesto aparecer: continua parado? */
const ficaParado = async (p, onde, alvo = onde) => { await fora(p); await p.locator(alvo).first().hover(); await p.waitForTimeout(500); return (await rostos(p, onde)).every((r) => !r.gesto); };
const fora = async (p) => { await p.mouse.move(2, 500); };
/** quadros pedidos em meio segundo */
const laco = (p) => p.evaluate(async () => { const a = window.quadros; await new Promise((f) => setTimeout(f, 500)); return window.quadros - a; });

const p = await abre('manager'); await p.goto(B + '/entrar');
await j(p, 'POST', '/api/auth/signup', { name: 'Dona Olga', email: em('dona'), role: 'MANAGER', password: PASS });
const P = `/api/projects/${(await j(p, 'POST', '/api/projects', { name: 'Nimbo', segment: 'x', skills: ['s'] })).project.id}`, pr = P.split('/').pop();
const membro = async (n, name, avatar) => (await j(p, 'POST', `${P}/members`, { name, email: em(n), password: PASS, avatar })).person.id;
const ana = await membro('ana', 'Ana Prado', { hairStyle: 'longo', skin: '#8D5A3B', mouth: 'neutra', brows: 'franzida' }), rui = await membro('rui', 'Rui Lopes', { hairStyle: 'topete', facialHair: 'barba-cheia', glasses: true, headwear: 'bone' }), leo = await membro('leo', 'Leo Maia', { eyes: 'feliz' });
const nina = await membro('nina', 'Nina Sá', { mouth: 'surpresa' });
const squad = (await j(p, 'POST', `${P}/squads`, { name: 'Pagamentos', color: '#F5A9D6', members: [{ personId: ana, crown: true }, { personId: rui, crown: false }] })).squad.id;
const marca = (await j(p, 'POST', `${P}/squads`, { name: 'Marca', color: '#8FE3C8', members: [{ personId: leo, crown: true }, { personId: nina, crown: false }] })).squad.id;
await db.person.update({ where: { id: ana }, data: { createdAt: new Date(Date.now() - 60 * 86_400_000) } }); // sem check-in há tempo: sinal em Time
await db.person.update({ where: { id: leo }, data: { userId: null } }); // ainda não entrou: convite pendente
const carta = (id) => `[data-card-id="person-${id}"]`, time = async (q) => { await q.goto(`${B}/p/${pr}/time`); await q.waitForSelector(carta(rui)); await q.waitForTimeout(900); };

console.log('\n— Time: só quem é apontado');
await time(p); await fora(p);
const antes = await rostos(p, 'body'); confere('parado, ninguém em camadas', antes.some((r) => r.gesto), false); confere('sem laço rodando', await laco(p), 0);
const nomeRui = p.locator(`${carta(rui)} span:text-is("Rui Lopes")`); await nomeRui.hover(); confere('apontar o nome, embaixo na carta, faz Rui sorrir', await reage(p, carta(rui)));
confere('as outras pessoas não se mexem', (await rostos(p, 'body')).filter((r) => r.gesto).length, 1); await p.waitForTimeout(1200); await p.screenshot({ path: S + 'time.png' });
confere('com o mouse parado em cima, o laço para', await laco(p), 0); confere('e o gesto fica', (await um(p, carta(rui))).sorri);
const c = await p.locator(carta(rui)).boundingBox(); await p.mouse.move(c.x + c.width - 12, c.y + 90, { steps: 4 }); await p.waitForTimeout(600); const dir = await um(p, carta(rui));
await p.mouse.move(c.x + 12, c.y + 90, { steps: 4 }); await p.waitForTimeout(600); const esq = await um(p, carta(rui)); confere('o olho segue o mouse', dir.olhos > 0.5 && esq.olhos < -0.5); await fora(p); await parou(p, 'body');
await p.mouse.move(c.x + 12, c.y + 300); await p.waitForTimeout(700); const pelaEsquerda = (await um(p, carta(rui))).giro; await fora(p); await parou(p, 'body'); await p.mouse.move(c.x + c.width - 12, c.y + 300); await p.waitForTimeout(700); confere('inclina para o lado por onde o mouse entrou', pelaEsquerda < 0 && (await um(p, carta(rui))).giro > 0);
await fora(p); confere('ao sair, volta', await parou(p, 'body')); confere('ao mesmo desenho, letra por letra', JSON.stringify(await rostos(p, 'body')) === JSON.stringify(antes)); confere('e o laço para', await laco(p), 0);

console.log('\n— Sinal e convite pendente');
await p.locator(`${carta(ana)} span:text-is("Ana Prado")`).hover(); confere('com sinal, o gesto é o mesmo', await reage(p, carta(ana)));
await p.locator(`${carta(ana)} .coops-info`).hover(); confere('lendo o ícone do sinal, o rosto volta ao repouso', await parou(p, carta(ana))); confere('com o hint aberto', await p.locator('[role=tooltip]').count(), 1);
await p.locator(`${carta(ana)} span:text-is("Ana Prado")`).hover(); confere('de volta à carta, reage de novo', await reage(p, carta(ana))); await fora(p); await parou(p, 'body');
confere('a carta diz que o convite está pendente', await p.locator(`${carta(leo)} >> text=CONVITE PENDENTE`).count(), 1); confere('convite pendente fica parado', await ficaParado(p, 'body', carta(leo)));

console.log('\n— Teclado');
await fora(p); await p.locator('[role=tab]').last().focus(); const ordem = [];
for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); ordem.push(await p.evaluate(() => document.activeElement.getAttribute('aria-label') ?? '')); if (/^Abrir Rui/.test(ordem.at(-1))) break; if (/^Abrir Ana/.test(ordem.at(-1))) { confere('Tab na carta com sinal: reage', await reage(p, carta(ana))); await p.keyboard.press('Tab'); confere('Tab no ícone do sinal: repouso', await parou(p, carta(ana))); } }
confere('Tab em Rui: reage', /^Abrir Rui/.test(ordem.at(-1)) && await reage(p, carta(rui))); await p.waitForTimeout(600); const t = await um(p, carta(rui)); confere('sem mouse, olha para a frente', Math.abs(t.olhos) < 0.05); confere('só ela', await espera(p, async () => (await rostos(p, 'body')).filter((r) => r.gesto).length === 1));
await p.evaluate(() => document.activeElement.blur()); confere('ao tirar o foco, volta', await parou(p, 'body'));

console.log('\n— Filtrar e trocar o avatar no meio do gesto');
await p.locator(carta(nina)).hover(); confere('Nina reage', await reage(p, carta(nina))); await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find((t) => t.textContent.startsWith('Pagamentos')).click()); await p.waitForSelector(`[data-card-id="squad-${squad}"]`);
await fora(p); await p.evaluate(() => document.querySelector('[role=tab]').click()); await p.waitForSelector(carta(leo)); confere('filtrar tira a carta no meio do gesto; ao voltar, ninguém fica preso', await parou(p, 'body')); confere('nem laço', await laco(p), 0);
const semId = (h) => h.replace(/av[\w]+?(?=[ct]["')])/g, 'av'), CABECALHO = '.hb-av';
await p.locator(CABECALHO).hover(); confere('o avatar do cabeçalho reage', await reage(p, CABECALHO)); confere('e só ele', (await rostos(p, 'body')).filter((r) => r.gesto).length, 1); const velho = (await um(p, CABECALHO)).html;
await j(p, 'PATCH', '/api/me', { avatar: { hairStyle: 'blackpower', skin: '#5A3825', headwear: 'flor' } }); 
// O React às vezes recebe a página nova e só a mostra na renderização seguinte. Na plataforma, `useCoopsRouter` cuida disso; aqui o roteador é chamado direto. Por isso: o servidor tem de mandar o avatar novo no primeiro pedido, e o pedido se repete até a tela mudar.
// O pedido é feito pela página: ler depois o corpo da resposta do roteador falha quando o navegador já o descartou.
const trouxe = await p.evaluate(async () => (await (await fetch(location.pathname, { headers: { RSC: '1' } })).text()).includes('#5A3825')), trocou = async () => (await um(p, CABECALHO)).html.includes('#5A3825');
confere('avatar novo: o servidor manda já no primeiro pedido', trouxe); await p.evaluate(() => window.next.router.refresh());
for (let i = 0; i < 20 && !(await espera(p, trocou, 700)); i++) await p.evaluate(() => window.next.router.refresh());
confere('avatar novo com o mouse em cima: aparece', await trocou() && !velho.includes('#5A3825'));
confere('e segue reagindo', await reage(p, CABECALHO)); await fora(p); confere('ao sair, para', await parou(p, CABECALHO)); const novo = semId((await um(p, CABECALHO)).html); await time(p); confere('no desenho novo', semId((await um(p, CABECALHO)).html) === novo);

console.log('\n— Mesa do squad e escolha de pessoa');
await p.click('[role=tab]:has-text("Pagamentos")'); const mesa = `[data-card-id="squad-${squad}"]`; await p.waitForSelector(mesa); await p.waitForTimeout(700);
const m = await p.locator(`${mesa} svg[viewBox="0 0 100 100"]`).nth(1).boundingBox(); await p.mouse.move(m.x + m.width / 2, m.y + m.height / 2, { steps: 3 }); await p.waitForTimeout(700);
let sentados = await rostos(p, mesa); confere('a mesa olha, e sorri quem está mais perto', sentados.map((r) => `${r.gesto}/${r.sorri}`).join(), 'true/false,true/true'); await p.screenshot({ path: S + 'mesa.png' });
await fora(p); confere('ao sair, a mesa volta', await parou(p, mesa)); await p.locator('[role=tab]').last().focus(); await p.keyboard.press('Tab'); for (let i = 0; i < 4 && !(await p.evaluate(() => document.activeElement.dataset.cardId?.startsWith('squad-'))); i++) await p.keyboard.press('Tab');
await p.waitForTimeout(600); sentados = await rostos(p, mesa); confere('no teclado, sorri a primeira pessoa', sentados.map((r) => r.sorri).join(), 'true,false'); await p.evaluate(() => document.activeElement.blur());
await p.click('[role=tab]:has-text("Marca")'); const outra = `[data-card-id="squad-${marca}"]`; await p.waitForSelector(outra); await p.waitForTimeout(700); const l = await p.locator(`${outra} svg[viewBox="0 0 100 100"]`).first().boundingBox(); await p.mouse.move(l.x + l.width / 2, l.y + l.height / 2, { steps: 3 }); await p.waitForTimeout(700);
confere('convite pendente na mesa: não olha, e sorri a próxima mais perto', (await rostos(p, outra)).map((r) => `${r.gesto}/${r.sorri}`).join(), 'false/false,true/true'); await fora(p); await parou(p, outra); await p.click('[role=tab]:has-text("Pagamentos")'); await p.waitForSelector(mesa);
await p.click('button:has-text("Adicionar membro")'); await p.click('button[aria-label="Escolher um usuário já cadastrado"]'); await p.waitForSelector('[role=dialog] button[aria-label="Escolher Nina Sá"]'); await p.waitForTimeout(500); confere('carta de escolha fica parada', await ficaParado(p, 'body', 'button[aria-label="Escolher Nina Sá"]')); await p.keyboard.press('Escape');

console.log('\n— Perfil, decks e Administração');
const pes = `${B}/p/${pr}/pessoas/${rui}`; await p.goto(pes); await p.waitForTimeout(600); await p.locator('.h06 h1').hover(); confere('o banner do perfil reage', await reage(p, '.h06')); confere('sem o balanço do círculo', await p.locator('.h06-av').evaluate((e) => getComputedStyle(e).animationName), 'none'); confere('as cartinhas em volta continuam', await p.locator('.h06-chipin').first().evaluate((e) => getComputedStyle(e).animationName), 'h06Float'); await p.waitForTimeout(700); await p.screenshot({ path: S + 'perfil.png' }); await fora(p); confere('e volta', await parou(p, '.h06'));
await p.locator('.h06 button').first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); confere('no teclado, também', await reage(p, '.h06'));
for (const d of ['skills', 'brain-gym', 'jornada', 'entregas', 'eventos']) { await p.goto(`${pes}/${d}`); await p.waitForTimeout(400); await p.locator('.coops-mban h1').hover(); confere(`deck ${d}: reage`, await reage(p, '.coops-mban')); await fora(p); confere(`deck ${d}: volta`, await parou(p, '.coops-mban')); }
/** Cada sobrancelha logo acima dos olhos, dentro da largura deles: pega a feição que o CSS da tela tira do lugar, com o atributo certo. */
const noLugar = (p, onde) => p.locator(onde).first().evaluate((e) => { const s = [...e.querySelectorAll('svg[viewBox="0 0 100 100"]')].pop(), u = s.getBoundingClientRect().width / 100, c = (q) => { const r = s.querySelector(`[data-g=${q}]`).getBoundingClientRect(); return [(r.left + r.width / 2) / u, (r.top + r.height / 2) / u]; }, o = c('olhos'); return ['sobE', 'sobD'].every((q) => { const [x, y] = c(q); return Math.abs(Math.abs(x - o[0]) - 7.5) < 3 && o[1] - y > 1.5 && o[1] - y < 9.5; }); });
await p.goto(`${B}/p/${pr}/pessoas/${ana}/skills`); await p.waitForTimeout(400); await p.locator('.coops-mban h1').hover(); await reage(p, '.coops-mban'); await p.waitForTimeout(900); confere('no banner do deck, as sobrancelhas ficam acima dos olhos', await noLugar(p, '.coops-mban')); await p.screenshot({ path: S + 'deck.png' });
await p.goto(`${pes}/ciclos`); await p.waitForTimeout(400); confere('histórico de ciclos tem o avatar, parado', (await rostos(p, '.coops-mban')).length === 1 && await ficaParado(p, '.coops-mban'));
const doLeo = `${B}/p/${pr}/pessoas/${leo}`; await p.goto(doLeo); await p.waitForTimeout(600); confere('convite pendente: perfil parado', (await rostos(p, '.h06')).length === 1 && await ficaParado(p, '.h06', '.h06 h1')); confere('e o e-mail não vai para a tela', (await p.content()).includes(em('leo')), false);
for (const d of ['skills', 'brain-gym', 'jornada', 'entregas', 'eventos']) { await p.goto(`${doLeo}/${d}`); await p.waitForTimeout(400); confere(`convite pendente: deck ${d} parado`, (await rostos(p, '.coops-mban')).length === 1 && await ficaParado(p, '.coops-mban')); }
const contaDoRui = await abre('rui'); await contaDoRui.goto(B + '/entrar'); await j(contaDoRui, 'POST', '/api/auth/login', { email: em('rui'), password: PASS }); await j(contaDoRui, 'POST', '/api/me/password', { newPassword: 'so-da-pessoa-1' });
await contaDoRui.goto(`${pes}/saude`); await contaDoRui.waitForTimeout(400); confere('o deck de saúde tem o avatar', (await rostos(contaDoRui, '.coops-mban')).length, 1); confere('e ele fica parado', await ficaParado(contaDoRui, '.coops-mban', '.coops-mban-me')); await contaDoRui.locator('.coops-mban-me').focus(); await contaDoRui.keyboard.press('Shift+Tab'); await contaDoRui.keyboard.press('Tab'); await contaDoRui.waitForTimeout(400); confere('no teclado, também', (await um(contaDoRui, '.coops-mban')).gesto, false);
await p.goto(`${B}/admin/${pr}/usuarios`); await p.waitForTimeout(400); confere('a Administração tem avatares no banner e nas cartas', (await rostos(p, '.coops-mban')).length === 1 && (await rostos(p, 'body')).length > 4); confere('banner parado', await ficaParado(p, 'body', '.coops-mban-me')); confere('cartas paradas', await ficaParado(p, 'body', '.ad-hv.coops-card'));

console.log('\n— Navegar no meio do gesto');
await time(p); await nomeRui.click(); await p.waitForURL(`**/pessoas/${rui}`); await p.waitForSelector('.h06'); await fora(p); confere('clicar abre o perfil, e ninguém chega preso no gesto', await parou(p, 'body')); await p.goBack(); await p.waitForSelector(carta(rui)); await p.waitForTimeout(800); confere('voltar também não', await parou(p, 'body')); confere('sem laço', await laco(p), 0);

console.log('\n— Aba oculta e movimento reduzido');
const esconde = (on) => p.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
await nomeRui.hover(); await p.waitForTimeout(100); await esconde(true); confere('aba oculta: o laço para no meio', await laco(p), 0); await esconde(false); confere('ao voltar, termina o gesto', await reage(p, carta(rui)));
await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(100); confere('mudar a preferência no meio do gesto vale na hora', (await rostos(p, 'body')).some((r) => r.gesto), false);
await fora(p); await p.waitForTimeout(200); const y0 = (await p.locator(`${carta(rui)} .coops-av`).boundingBox()).y; confere('com movimento reduzido, nada reage', await ficaParado(p, 'body', carta(rui))); confere('nem a carta sai do lugar', (await p.locator(`${carta(rui)} .coops-av`).boundingBox()).y === y0); confere('nem no cabeçalho', await ficaParado(p, 'body', CABECALHO));
await p.emulateMedia({ reducedMotion: 'no-preference' }); confere('desligar a preferência com o mouse em cima volta a reagir', await reage(p, CABECALHO)); await fora(p);

console.log('\n— Toque em 390 px');
const q = await abre('celular', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, storageState: await p.context().storageState() }), dedo = await q.context().newCDPSession(q); await time(q);
const toca = (type, pt) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] }), centro = async (id) => { await q.locator(carta(id)).scrollIntoViewIfNeeded(); await q.waitForTimeout(300); const r = await q.locator(carta(id)).boundingBox(); return { x: r.x + r.width / 2, y: Math.min(780, r.y + r.height * 0.6) }; };
let d = await centro(rui); await toca('touchStart', d); confere('o dedo na carta faz reagir', await reage(q, carta(rui))); await q.screenshot({ path: S + '390.png' }); await q.waitForTimeout(1600); confere('dura um instante, mesmo com o dedo em cima', (await um(q, carta(rui))).gesto, false); await toca('touchCancel');
d = await centro(rui); await toca('touchStart', d); await q.waitForTimeout(60); for (let i = 1; i <= 8; i++) { await toca('touchMove', { x: d.x, y: d.y - i * 15 }); await q.waitForTimeout(16); } await q.waitForTimeout(100); const comecou = (await um(q, carta(rui))).gesto; await q.waitForTimeout(400); confere('rolar a tela cancela, antes dos 0,8 s', comecou && Math.abs((await um(q, carta(rui))).giro) < 1); await toca('touchEnd'); confere('e volta ao repouso', await parou(q, 'body'));
await q.locator(carta(rui)).tap(); const t0 = Date.now(); await q.waitForURL(`**/pessoas/${rui}`); confere('tocar abre o perfil', true); console.log(`      (em ${Date.now() - t0} ms)`);
await db.$disconnect(); await fim(b, errors);
