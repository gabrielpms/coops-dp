// Sinais no Time: quem precisa de atenção, por quê, e quem recebe a saúde (docs/iniciativas/sinais-no-time).
// Uso: source scripts/ambiente-teste.sh && npx next start -p 3000; node e2e/sinais-no-time.mjs. No `next dev` a parte do sigilo falha: a resposta traz horários de depuração. Só no banco descartável: envelhece datas e ciclos direto nele.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { confere, fim } = placar(), { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-sinais-', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const mk = async (nome) => {
  const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${nome}) ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(`console (${nome}) ${m.text().slice(0, 300)}`); });
  await p.goto(B + '/entrar'); return p;
};
const j = async (p, m, u, d) => { const r = await p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, j: await r.json().catch(() => null) }; }, [m, u, d]); if (r.s >= 400) throw new Error(`${m} ${u}: ${r.s} ${JSON.stringify(r.j)}`); return r.j; };
const entra = async (n) => { const p = await mk(n); await j(p, 'POST', '/api/auth/login', { email: em(n), password: PASS }); await j(p, 'POST', '/api/me/password', { newPassword: 'so-da-pessoa-1' }); return p; };
const dia = (d) => new Date(Date.now() - d * 86_400_000), iso = (d) => dia(d).toISOString().slice(0, 10);
let y = new Date().getFullYear(), q = Math.floor(new Date().getMonth() / 3) + 1; const [ATUAL, ANTERIOR, ANTIGO] = [0, 1, 2].map(() => { const c = `${y}-Q${q}`; if (--q < 1) { q = 4; y--; } return c; });

const dona = await mk('dona'); await j(dona, 'POST', '/api/auth/signup', { name: 'Dona Olga', email: em('dona'), role: 'MANAGER', password: PASS });
const P = `/api/projects/${(await j(dona, 'POST', '/api/projects', { name: 'Nimbo', segment: 'x', skills: ['s'] })).project.id}`, pr = P.split('/').pop();
const squad = (await j(dona, 'POST', `${P}/squads`, { name: 'Pagamentos', color: '#F5A9D6', members: [] })).squad.id;
const membro = async (n, name, extra) => (await j(dona, 'POST', `${P}/members`, { name, email: em(n), password: PASS, ...extra })).person.id;
const ana = await membro('ana', 'Ana Prado'), rui = await membro('rui', 'Rui Lopes', { squadId: squad }), leo = await membro('leo', 'Leo Maia');
const nina = await membro('nina', 'Nina Sá'), gil = await membro('gil', 'Gil Reis');
const lid = (name, n, squadIds, memberIds) => ({ name, email: em(n), password: PASS, squadIds, memberIds });
const lBia = (await j(dona, 'POST', `${P}/leaderships`, lid('Bia Lima', 'bia', [], [ana]))).leadership.id, lCaio = (await j(dona, 'POST', `${P}/leaderships`, lid('Caio Dias', 'caio', [squad], []))).leadership.id;
const bia = await entra('bia'), caio = await entra('caio'), pa = await entra('ana'), prui = await entra('rui'), pl = await entra('leo');
const responde = async (p, id, saude, design = 5, produto = 5) => { await j(p, 'POST', `/api/people/${id}/health/consent`); await j(p, 'POST', `/api/people/${id}/health`, { saude, design, produto, negocio: 5 }); };
const checkin = async (id, d) => (await j(dona, 'POST', `/api/people/${id}/events`, { type: 'CHECKIN', title: 'Conversa', date: iso(d), pedidos: [], radar: [], combinados: [], proximo: [] })).event.id;
const criada = (id, d) => db.person.update({ where: { id }, data: { createdAt: dia(d) } });

const time = async (p) => { await p.goto(`${B}/p/${pr}/time`); await p.waitForSelector('[role=tab]'); };
const nomes = (p) => p.locator('[data-card-id^="person-"]').evaluateAll((l) => l.map((e) => (e.querySelector('[data-card-face]') ?? e).getAttribute('aria-label')));
const nome = async (p, quem) => (await nomes(p)).find((n) => n.startsWith(`Abrir ${quem}`));
const aba = (p) => p.locator('[role=tab]:has-text("Precisam de atenção")');
/** O que cada um vê: abre Time e lê a carta. */
const ve = async (p, quem) => { await time(p); return nome(p, quem); };
/** Tudo o que o servidor manda à página: o HTML e a resposta da navegação interna (RSC). */
const mandado = (p) => p.evaluate(async (u) => (await Promise.all([{}, { RSC: '1' }].map(async (headers) => (await fetch(u, { headers, cache: 'no-store' })).text()))).join('\n'), `/p/${pr}/time`);
/** Os dados do que foi mandado: as pessoas como o servidor as enviou, todos os textos, números e sim/não da resposta RSC e tudo o que se lê no HTML, com os atributos.
 * Compara dados, e não os bytes: a cada pedido o Next sorteia códigos e reparte os trechos de outro jeito, conforme o que fica pronto primeiro. */
const comparavel = async (p) => {
  const [html, rsc] = await p.evaluate((u) => Promise.all([{}, { RSC: '1' }].map(async (headers) => (await fetch(u, { headers, cache: 'no-store' })).text())), `/p/${pr}/time`);
  const pessoas = /"persons":(\[.*?\]),"squads":/s.exec(rsc)?.[1]; if (!pessoas?.includes('Ana Prado')) throw new Error('A resposta RSC mudou de forma: não achei as pessoas');
  const textos = [...rsc.replace(/\["\$","\$\w+","[\w-]{20,24}"/g, '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((t) => !t.startsWith('$')).sort();
  const valores = [...rsc.matchAll(/"[\w-]+":(?:-?[\d.]+|true|false|null)(?=[,}\]])/g)].map((m) => m[0]).sort();
  const limpo = html.replace(/<(script|style)\b.*?<\/\1>/gs, ''), lido = [...limpo.matchAll(/>([^<]+)</g), ...limpo.matchAll(/ ((?:aria-[\w-]+|data-[\w-]+|title|alt|href|style|class)="[^"]*")/g)].map((m) => m[1]).sort();
  return JSON.stringify([pessoas, textos, valores, lido]);
};
const VAZOU = /SAUDE|em baixa|Só você vê/;

console.log('\n— Check-in: 29 e 30 dias, arquivar e nenhum');
await time(dona); confere('sem sinal, sem filtro nem "i"', await aba(dona).count() + await dona.locator('button[aria-label="Quem precisa de atenção"]').count(), 0);
await checkin(gil, 29); await checkin(ana, 42); await criada(nina, 30); await criada(leo, 29);
await time(dona); confere('42 dias', await nome(dona, 'Ana'), 'Abrir Ana Prado. Sem check-in há 42 dias'); confere('29 dias: sem sinal', await nome(dona, 'Gil'), 'Abrir Gil Reis');
confere('nunca teve, 30 dias de Coops', await nome(dona, 'Nina'), 'Abrir Nina Sá. Nenhum check-in ainda'); confere('nunca teve, 29 dias', await nome(dona, 'Leo'), 'Abrir Leo Maia');
await db.personEvent.updateMany({ where: { personId: gil }, data: { date: dia(30) } }); confere('30 dias', await ve(dona, 'Gil'), 'Abrir Gil Reis. Sem check-in há 30 dias');
const novo = await checkin(gil, 0); confere('check-in novo tira o sinal', await ve(dona, 'Gil'), 'Abrir Gil Reis');
await j(dona, 'PATCH', `/api/people/${gil}/events/${novo}`, { archived: true }); confere('arquivar o último faz valer o anterior', await ve(dona, 'Gil'), 'Abrir Gil Reis. Sem check-in há 30 dias');
await j(dona, 'PATCH', `/api/people/${gil}/events/${novo}`, { archived: false });
await db.person.updateMany({ where: { projectId: pr, name: 'Bia Lima' }, data: { createdAt: dia(90) } });
confere('a própria carta não mostra sinal', await ve(bia, 'Bia'), 'Abrir Bia Lima'); confere('nem entra na contagem', (await aba(bia).innerText()).trim(), 'Precisam de atenção · 2'); confere('os outros veem', await ve(dona, 'Bia'), 'Abrir Bia Lima. Nenhum check-in ainda');

console.log('\n— Sigilo: nada muda para quem não é a liderança direta');
/** Duas leituras iguais mostram que a comparação é estável; depois da nota baixa, tem de continuar igual. */
const antes = { dona: await comparavel(dona), caio: await comparavel(caio) }; confere('a comparação é estável', antes.dona === await comparavel(dona));
await responde(pa, ana, 2); const A = `Abrir Ana Prado. Saúde em baixa · ${ATUAL.slice(5)} ${ATUAL.slice(0, 4)} · Só você vê. Sem check-in há 42 dias`;
confere('a liderança direta vê', await ve(bia, 'Ana'), A); confere('e o servidor manda', VAZOU.test(await mandado(bia)));
confere('quem criou o projeto recebe o mesmo de antes', await comparavel(dona) === antes.dona); confere('outro manager recebe o mesmo de antes', await comparavel(caio) === antes.caio); confere('sem palavra da saúde', VAZOU.test(await mandado(dona) + await mandado(caio)), false);
await responde(prui, rui, 5, 1, 2); confere('liderança do squad vê a nota mais baixa', await ve(caio, 'Rui'), /^Abrir Rui Lopes\. Clareza de design em baixa · /); confere('Bia não vê Rui', await ve(bia, 'Rui'), 'Abrir Rui Lopes');
await responde(pl, leo, 5, 5, 2); confere('sem liderança, vê quem criou o projeto', await ve(dona, 'Leo'), /^Abrir Leo Maia\. Clareza de produto em baixa · /); confere('e mais ninguém', await ve(bia, 'Leo') + await ve(caio, 'Leo'), 'Abrir Leo MaiaAbrir Leo Maia');

console.log('\n— Filtro, ordem e teclado');
await time(dona); await aba(dona).click(); confere('dona: saúde primeiro, depois nenhum check-in e mais dias', (await nomes(dona)).map((n) => n.split(' ')[1]).join(), 'Leo,Bia,Nina,Ana'); confere('N é o de cartas', (await aba(dona).innerText()).trim(), 'Precisam de atenção · 4');
await time(caio); await aba(caio).click(); confere('outro manager: a ordem não entrega a saúde', (await nomes(caio)).map((n) => n.split(' ')[1]).join(), 'Rui,Bia,Nina,Ana');
await time(bia); const SAUDE = A.split('. ')[1], hint = async (p) => (await p.locator('[role=tooltip]').allInnerTexts()).join(' + ').trim(), inteiro = (p) => p.locator('[role=tooltip]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
const ordem = (await nomes(bia)).map((n) => n.split(' ')[1]).join(); confere('em Todos segue a ordem de entrada', ordem, 'Bia,Nina,Leo,Dona,Ana,Rui,Gil,Caio');
const foco = () => bia.evaluate(() => (document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent).trim()), tab = async () => { await bia.keyboard.press('Tab'); return foco(); };
await bia.locator('[role=tab]').first().focus(); confere('Tab: filtro', await tab(), 'Precisam de atenção · 2'); await bia.keyboard.press('Enter'); await bia.waitForSelector('[role=tab][aria-selected=true]:has-text("Precisam")');
confere('Tab: squad e "i"', [await tab(), await tab()].join(), 'Pagamentos · 1,Quem precisa de atenção'); await bia.keyboard.press('Enter'); confere('o "i" explica', await aparece(bia, '[role=tooltip]:has-text("30 dias ou mais")')); await bia.keyboard.press('Escape'); confere('Esc fecha', await bia.locator('[role=tooltip]').count(), 0);
confere('Tab: carta, um passo por ícone e a próxima carta', [await tab(), await tab(), await tab(), await tab()].join('|'), `${A}|${SAUDE}|Sem check-in há 42 dias|Abrir Nina Sá. Nenhum check-in ainda`);
await bia.keyboard.press('Shift+Tab'); confere('foco no ícone abre o hint', await hint(bia), 'Sem check-in há 42 dias'); await bia.keyboard.press('Enter'); confere('Enter no ícone não abre o perfil', bia.url().endsWith('/time') && await hint(bia) === 'Sem check-in há 42 dias');
await bia.keyboard.press('Shift+Tab'); confere('no foco seguinte, só o hint dele', await hint(bia), /^Saúde em baixa/); await bia.keyboard.press('Escape'); confere('Esc fecha o hint', await hint(bia), '');

console.log('\n— Hint no mouse');
const icone = (p, quem, t) => p.locator(`[data-card-id="person-${quem}"] .coops-info[aria-label^="${t}"]`);
await bia.waitForTimeout(500); const alvo = await icone(bia, ana, 'Saúde').locator('svg').boundingBox(); await bia.mouse.move(alvo.x + 120, alvo.y - 90); await bia.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height - 2, { steps: 8 }); await bia.waitForTimeout(500); confere('mirar a base do coração, com a carta ainda subindo, abre o hint dele', await hint(bia), /^Saúde/); await bia.mouse.move(5, 5);
await icone(bia, ana, 'Saúde').hover(); confere('mouse abre o hint da saúde, com ciclo e "Só você vê"', (await hint(bia)).replace(/\s+/g, ' '), SAUDE.replace(' · ', ' ')); confere('inteiro na tela', await inteiro(bia)); await bia.screenshot({ path: S + '1280.png' });
await icone(bia, ana, 'Saúde').click(); confere('clicar no ícone não abre o perfil', bia.url().endsWith('/time') && /^Saúde/.test(await hint(bia))); await bia.mouse.move(5, 5); await bia.locator('[role=tooltip]').waitFor({ state: 'detached' }); confere('sair com o mouse fecha', true);
await icone(bia, ana, 'Sem').hover(); confere('do check-in, só um hint', await hint(bia), 'Sem check-in há 42 dias'); await icone(bia, ana, 'Saúde').hover(); confere('o hint não cobre o ícone de cima', await hint(bia), /^Saúde/); await bia.mouse.move(5, 5);
await bia.locator(`[data-card-id="person-${ana}"] [data-card-face]`).focus(); await bia.keyboard.press('Enter'); await bia.waitForURL(`**/pessoas/${ana}`); confere('Enter abre o perfil', true); confere('perfil com o mesmo texto', await aparece(bia, 'text=Saúde em baixa'));
await dona.goto(`${B}/p/${pr}/pessoas/${ana}`); confere('perfil da Ana não conta a quem criou o projeto', /em baixa/.test(await dona.content()), false);

console.log('\n— Trocar a liderança');
await time(caio); await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [], [])); confere('sem liderança: Bia deixa de ver', await ve(bia, 'Ana'), 'Abrir Ana Prado. Sem check-in há 42 dias'); confere('Bia deixa de receber', VAZOU.test(await mandado(bia)), false); confere('quem criou passa a ver', await ve(dona, 'Ana'), A);
await j(dona, 'PATCH', `${P}/leaderships/${lCaio}`, lid('Caio Dias', 'caio', [squad], [ana])); confere('Caio passa a ver', await ve(caio, 'Ana'), A); confere('quem criou deixa de ver', await ve(dona, 'Ana'), 'Abrir Ana Prado. Sem check-in há 42 dias');
await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [squad], [])); await j(dona, 'PATCH', `${P}/leaderships/${lCaio}`, lid('Caio Dias', 'caio', [], [ana])); confere('squad troca de liderança', /design em baixa/.test(await ve(bia, 'Rui')) && !/baixa/.test(await ve(caio, 'Rui')));

console.log('\n— Ciclo e acordo');
const saude = (d) => db.healthCheckin.updateMany({ where: { personId: ana }, data: d });
await saude({ cycle: ANTERIOR }); confere('ciclo anterior vale', await ve(caio, 'Ana'), new RegExp(`Saúde em baixa · ${ANTERIOR.slice(5)} ${ANTERIOR.slice(0, 4)}`)); await saude({ cycle: ANTIGO }); confere('mais antigo, não', /baixa/.test(await ve(caio, 'Ana')), false);
await saude({ cycle: ATUAL }); await responde(pa, ana, 3, 3, 3); confere('a última sem nota baixa apaga o sinal', /baixa/.test(await ve(caio, 'Ana')), false); await responde(pa, ana, 1);
await db.person.update({ where: { id: ana }, data: { healthConsentAt: null } }); confere('sem o acordo, respostas antigas não viram sinal', VAZOU.test(await mandado(caio)), false); await db.person.update({ where: { id: ana }, data: { healthConsentAt: new Date() } }); confere('com o acordo, volta', /baixa/.test(await ve(caio, 'Ana')));
await pa.goto(`${B}/p/${pr}/pessoas/${ana}/saude`); confere('quem já concordou lê que a nota baixa aparece em Time', await aparece(pa, 'text=Uma nota 1 ou 2 também aparece na sua carta em Time')); await pa.screenshot({ path: S + 'saude.png' });
await j(pa, 'DELETE', `/api/people/${ana}/health/consent`); confere('retirar o acordo tira o sinal', /baixa/.test(await ve(caio, 'Ana')), false);
await pa.goto(`${B}/p/${pr}/pessoas/${ana}/saude`); confere('o acordo fala de Time', await aparece(pa, 'dd:has-text("também aparece na sua carta em Time, só para a liderança direta")'));
await pa.goto(`${B}/p/${pr}/time`); await pa.waitForURL(`**/pessoas/${ana}`); confere('IC vai de Time para o próprio perfil', true);

console.log('\n— 390 px, textos longos e o fim dos sinais');
await db.person.update({ where: { id: rui }, data: { name: 'Maximiliano Albuquerque de Vasconcelos Figueiredo', title: 'Especialista em Conteúdo, Acessibilidade e Experiência Internacional', createdAt: dia(300) } });
await bia.setViewportSize({ width: 390, height: 844 }); await time(bia); await aba(bia).click(); await bia.waitForTimeout(500); confere('sem rolagem lateral', await bia.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
confere('nada cortado na carta', await bia.locator('[data-card-id^="person-"]').evaluateAll((l) => l.map((c) => c.querySelector('[data-card-face]') ?? c).every((c) => [c, ...c.querySelectorAll('span')].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'))));
await bia.click('button[aria-label="Quem precisa de atenção"]'); confere('balão inteiro na tela', await bia.locator('[role=tooltip]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })); await bia.screenshot({ path: S + '390.png', fullPage: true }); await bia.keyboard.press('Escape');
const cel = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', storageState: await bia.context().storageState() }), t = esperaPronta(await cel.newPage()); await time(t);
await icone(t, rui, 'Clareza').tap(); confere('toque abre o hint sem abrir o perfil', /^Clareza de design/.test(await hint(t)) && t.url().endsWith('/time')); await t.waitForTimeout(400); confere('fica aberto e inteiro na tela', await inteiro(t)); await t.screenshot({ path: S + 'toque.png' });
await t.tap('h1'); await icone(t, rui, 'Clareza').evaluate((e) => scrollTo(0, scrollY + e.getBoundingClientRect().top - 10)); await icone(t, rui, 'Clareza').tap(); await t.waitForTimeout(400); confere('perto do topo, o hint desce e fica inteiro', await inteiro(t) && await t.locator('[data-hint=desce]').count() === 1);
await t.tap('h1'); await icone(t, rui, 'Nenhum').tap(); confere('tocar no outro troca o hint', await hint(t), 'Nenhum check-in ainda'); await t.tap('h1'); confere('tocar fora fecha', await hint(t), ''); await t.locator(`[data-card-id="person-${rui}"] [data-card-face]`).tap(); await t.waitForURL(`**/pessoas/${rui}`); confere('tocar no resto da carta abre o perfil', true); await cel.close();
await bia.click('button:text-is("+ Membro")'); await bia.fill('input[aria-label="Nome da pessoa"]', 'Eva Nova'); const segue = async () => { await bia.click('button:text-is("Próxima")'); await bia.waitForTimeout(700); }; for (let i = 0; i < 5; i++) await segue();
await bia.fill('input[aria-label="E-mail da pessoa"]', em('eva')); await bia.fill('input[aria-label="Senha provisória"]', PASS); await segue(); await bia.click('button:text-is("Criar e liberar acesso")');
confere('"+ Membro" no filtro cria, e a carta nova aparece em Todos', await aparece(bia, 'a[aria-label="Abrir Eva Nova"]') && /^Todos · 9/.test(await bia.locator('[role=tab][aria-selected=true]').innerText()));
await db.person.updateMany({ where: { projectId: pr }, data: { createdAt: new Date() } }); await db.personEvent.updateMany({ where: { person: { projectId: pr } }, data: { date: new Date() } }); await db.healthCheckin.deleteMany({ where: { person: { projectId: pr } } });
await time(caio); await db.person.update({ where: { id: nina }, data: { createdAt: dia(50) } }); await time(caio); await aba(caio).click(); await db.person.update({ where: { id: nina }, data: { createdAt: new Date() } });
// O React às vezes recebe a página nova e só a mostra na renderização seguinte. Na plataforma, `useCoopsRouter` cuida disso; aqui o roteador é chamado direto, então o pedido se repete até a tela mudar.
await aba(caio).waitFor(); for (let i = 0; i < 20 && await aba(caio).count(); i++) { await caio.evaluate(() => window.next.router.refresh()); await caio.waitForTimeout(500); }
confere('o último sinal some com o filtro aberto: volta para Todos', await caio.locator('[role=tab][aria-selected=true]').innerText(), /^Todos · 9/); confere('com todas as cartas', (await nomes(caio)).length, 9);
await db.$disconnect(); await fim(b, errors);
