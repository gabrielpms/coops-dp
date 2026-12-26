import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? '/tmp/coops-landing-';
const BASE = process.env.BASE ?? 'http://localhost:3000';
const b = await chromium.launch();
const errors = [];
const confere = (nome, ok, extra = '') => { console.log(ok ? 'ok   ' : 'FALHA', nome, extra); if (!ok) errors.push(nome); };
const abre = async (opcoes = {}) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes })).newPage();
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  // o navegador registra como erro de rede as respostas 4xx que o próprio teste provoca (e-mail repetido)
  p.on('console', (m) => { if (m.type() === 'error' && !/status of 409/.test(m.text())) errors.push('console ' + m.text()); });
  await p.goto(BASE + '/'); await p.waitForSelector('.lp .registro'); await p.waitForTimeout(700);
  return p;
};
const texto = async (p, sel) => (await p.locator(sel).first().textContent()) ?? '';
const mes = (p) => p.locator('#acompanhamento input[type=range]').inputValue().then(Number);
const email = `ana${Date.now()}@estudio.com`;
const papel = (p, nome) => p.locator(`#wl-papeis button:text-is("${nome}")`);
const marcados = (p) => p.locator('#wl-papeis button[aria-pressed=true]').allTextContents();
const semSobra = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const TOPO = 'nav[aria-label=Principal] >> text=Quero entrar na lista';
try {
  const p = await abre();
  // ---------- roteiro
  confere('título', (await p.locator('h1').innerText()).replace(/\s+/g, ' ') === 'Tudo o que seu time de design sabe, na mesma mesa.');
  confere('sete blocos na ordem', (await p.locator('.lp section').evaluateAll((s) => s.map((x) => x.id))).join() === 'topo,dor,pessoas,acompanhamento,iniciativas,ecossistema,convite');
  confere('Entrar leva à tela de entrada', (await p.locator('nav[aria-label=Principal] >> text=Entrar').first().getAttribute('href')) === '/entrar');
  await p.screenshot({ path: S + '1-topo.png' });
  await p.screenshot({ path: S + '1-full.png', fullPage: true });

  // ---------- 1. abertura
  confere('Nina já vem escolhida', (await p.locator('.pessoa[aria-pressed=true]').getAttribute('aria-label')) === 'Nina, gerencia o time');
  await p.hover('.pessoa[aria-label^=Lia]'); await p.waitForTimeout(700);
  confere('mouse por cima escolhe a pessoa', (await texto(p, '.cracha')) === 'Lia faz design');
  await p.keyboard.press('Tab'); await p.focus('.pessoa[aria-label^=Lia]'); await p.keyboard.press('ArrowRight');
  confere('setas escolhem a pessoa', (await texto(p, '.cracha')) === 'Davi faz design');
  await p.click('.pessoa[aria-label^=Bia]');
  confere('clique escolhe a pessoa', (await texto(p, '.cracha')) === 'Bia faz mentoria');

  // ---------- 2. a dor
  const folhas = p.locator('.folha');
  await folhas.nth(1).click();
  confere('papel vira carta', (await folhas.nth(1).getAttribute('aria-pressed')) === 'true' && /^Carta de objetivo/.test(await folhas.nth(1).getAttribute('aria-label')));
  await folhas.nth(0).focus(); await p.keyboard.press('Enter');
  confere('vira com o teclado', /Falta um/.test(await texto(p, '.pe-mesa')));
  await p.click('text=Virar todos'); await p.waitForTimeout(900);
  confere('as três cartas formam um deck', (await p.locator('.papeis.junto').count()) === 1 && /Deck do Davi/.test(await texto(p, '.pe-mesa')));
  await p.click('text=Espalhar de novo'); await p.waitForTimeout(200);
  confere('espalha de novo', (await p.locator('.folha[aria-pressed=true]').count()) === 0 && (await p.locator('.papeis.junto').count()) === 0);

  // ---------- 3. pessoas
  const visiveis = () => p.locator('.palco .carta').evaluateAll((c) => c.filter((x) => getComputedStyle(x).visibility === 'visible').map((x) => x.dataset.de).join());
  confere('começa em gerencio um time', (await visiveis()) === 'time,time,time');
  await p.click('.troca label:has-text("Faço mentoria")'); await p.waitForTimeout(700);
  confere('mentoria troca texto e cartas', (await visiveis()) === 'mentoria,mentoria,mentoria' && (await p.locator('.usos p:not([hidden])').innerText()).startsWith('Combine um objetivo'));
  confere('troca é anunciada', /^Faço mentoria\. Cartas de Davi/.test(await texto(p, '#pessoas [aria-live]')));
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(700);
  confere('setas trocam o uso', (await visiveis()) === 'time,time,time');

  // ---------- 4. acompanhamento
  const ano = p.locator('.ano'), range = p.locator('.ano input');
  await p.mouse.move(2, 2); await ano.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
  confere('começa em julho, com três cartas', (await mes(p)) === 4 && (await p.locator('.vez .carta:not(.fora)').count()) === 3);
  await p.locator('.vezes').hover(); await p.waitForTimeout(2200);
  const andou = await mes(p);
  confere('anda sozinha com o mouse em cima', andou > 4, `mês ${andou}`);
  await p.mouse.move(2, 2); await p.waitForTimeout(100); const parou = await mes(p); await p.waitForTimeout(1700);
  confere('para quando o mouse sai', (await mes(p)) === parou);
  const cx = await range.boundingBox(), y = cx.y + 60, xDe = (m) => cx.x + 36 + (m / 9) * (cx.width - 72);
  await p.locator('.vezes').hover(); await p.waitForTimeout(200);
  await p.mouse.click(xDe(2), y); await p.waitForTimeout(1900);
  confere('tocar num mês assume o controle', (await mes(p)) === 2 && (await p.locator('.ano.sozinha').count()) === 0);
  await p.mouse.move(xDe(2), cx.y + 25); await p.mouse.down(); await p.mouse.move(xDe(5), cx.y + 25, { steps: 6 }); await p.mouse.move(xDe(7), cx.y + 25, { steps: 6 }); await p.mouse.up();
  await p.waitForTimeout(1900);
  confere('arrastar leva ao mês e fica nele', (await mes(p)) === 7 && /Em março: 2/.test(await texto(p, '.vez .antes')));
  await p.mouse.move(2, 2); await range.focus(); await p.keyboard.press('End');
  confere('teclado chega à promoção, com festa', (await mes(p)) === 9 && (await p.locator('.ano.festa .confete').count()) === 18);
  confere('leitor de tela ouve mês e novidade', (await range.getAttribute('aria-valuetext')) === 'Dezembro. Promoção: de designer pleno para sênior.');
  await p.evaluate(() => document.activeElement.blur()); await p.locator('.vezes').hover(); await p.waitForTimeout(900);
  confere('mouse que sai e volta anda de novo, recomeçando em março', (await mes(p)) === 0);
  await p.mouse.move(2, 2);

  // ---------- 5. iniciativas
  await p.click('.opcao:text-is("Quem troca de aparelho")');
  confere('resposta vira carta e vem a segunda pergunta', (await p.locator('.vaga.cheia .carta').count()) === 1 && (await texto(p, '.balao')) === 'E como saber que deu certo?');
  await p.locator('.opcao').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  confere('a estrela junta as respostas', (await texto(p, '.balao')) === 'Quem troca de aparelho desiste no envio do documento. Deu certo se mais gente terminar o envio. Agora dá para desenhar.');
  confere('foco segue para o próximo botão', (await p.evaluate(() => document.activeElement.textContent)) === 'Responder de novo');
  await p.keyboard.press('Enter');
  confere('responder de novo recomeça', (await p.locator('.vaga.cheia').count()) === 0 && (await p.locator('.opcao').count()) === 2);

  // ---------- 6. ecossistema
  const aberto = () => p.locator('.em-foco [role=tabpanel]:not([hidden]) .k').innerText().then((t) => t.toLowerCase());
  confere('começa em Desafios do momento', (await aberto()) === 'desafio');
  await p.locator('.decks').scrollIntoViewIfNeeded();
  const centro = async (id) => { const r = await p.locator(id).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const [a1, a2] = [await centro('#deck-visao'), await centro('#deck-features')];
  await p.mouse.click(...a1); await p.waitForTimeout(60); await p.mouse.click(...a2); await p.waitForTimeout(50);
  confere('clique durante o voo não se perde', (await aberto()) === 'recurso');
  // em cada instante do voo, o que está sob o mouse continua sendo o deck, nunca a carta
  const engole = await p.evaluate(async () => {
    const ids = ['visao', 'indicadores', 'insights'], alvo = document.getElementById('deck-features').getBoundingClientRect(); let ruim = 0;
    for (const id of ids) { document.getElementById('deck-' + id).click(); for (let i = 0; i < 20; i++) { await new Promise(requestAnimationFrame); if (document.elementFromPoint(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2)?.closest('.em-foco')) ruim++; } }
    return ruim;
  });
  confere('a carta nunca cobre os decks para o clique', engole === 0);
  await p.click('#deck-features'); await p.keyboard.press('ArrowRight');
  confere('seta passa ao próximo deck', (await aberto()) === 'dimensão');
  await p.keyboard.press('ArrowDown'); confere('seta para baixo troca de linha', (await aberto()) === 'experimento');
  await p.keyboard.press('End'); confere('End vai ao último', (await aberto()) === 'insight');
  await p.keyboard.press('Home'); confere('Home vai ao primeiro', (await aberto()) === 'visão');

  // ---------- 7. convite
  for (const nome of ['Gerencio um time', 'Faço mentoria', 'Faço design']) {
    await p.click(`.lugar:has-text("${nome}")`); await p.waitForSelector('[role=dialog]');
    confere(`convite "${nome}" abre com o papel marcado`, (await marcados(p)).join() === nome);
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    confere('  foco volta ao botão', (await p.evaluate(() => document.activeElement.textContent)) === nome);
  }

  // ---------- inscrição
  await p.click(TOPO); await p.waitForSelector('[role=dialog]'); await p.waitForTimeout(900);
  confere('botão geral abre sem papel marcado', (await marcados(p)).length === 0);
  const alerta = () => p.locator('p[role=alert]').innerText();
  await p.fill('#wl-email', 'x'); await p.click('button[type=submit]'); confere('recusa e-mail inválido', /e-mail válido/.test(await alerta()));
  await p.fill('#wl-nome', 'Ana Paula'); await p.fill('#wl-email', email);
  await p.click('button[type=submit]'); confere('pede o papel', /Escolha o seu papel/.test(await alerta()));
  confere('foco vai para os papéis', await p.evaluate(() => !!document.activeElement.closest('#wl-papeis')));
  await papel(p, 'Faço design').click();
  await p.click('button:text-is("Mostrar meu impacto")'); await p.click('button:text-is("Feedback que chega tarde")');
  await p.click('button:text-is("WhatsApp")');
  await p.click('button[type=submit]'); confere('pede o aceite', /aceite/.test(await alerta()));
  await p.check('input[type=checkbox][aria-required=true]');
  await p.screenshot({ path: S + '2-form.png' });
  const envio = p.waitForRequest((r) => r.url().endsWith('/api/wishlist') && r.method() === 'POST');
  await p.click('button[type=submit]'); confere('grava o mesmo valor de antes', (await envio).postDataJSON().role === 'Designer IC');
  await p.waitForSelector('text=Cadeira reservada'); await p.waitForTimeout(500);
  confere('confirmação', (await p.locator('[role=status] h3').innerText()) === 'Cadeira reservada, Ana.');
  await p.screenshot({ path: S + '3-ok.png' });
  // recarrega: mesmo navegador traz as respostas de volta
  await p.reload(); await p.waitForTimeout(600);
  await p.click(TOPO); await p.waitForSelector('text=Cadeira reservada', { timeout: 6000 });
  await p.click('text=Editar minhas respostas');
  confere('reabre com papel e dores salvos', (await marcados(p)).join() === 'Faço design' && (await p.locator('button[aria-pressed=true]:text-is("Mostrar meu impacto")').count()) === 1);
  // edita para mentoria, salva e reabre
  await papel(p, 'Faço mentoria').click(); await p.click('button:text-is("Lembrar o que foi combinado")'); await p.click('button[type=submit]'); await p.waitForSelector('text=Cadeira reservada');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  confere('fecha com Esc', (await p.locator('[role=dialog]').count()) === 0);
  await p.reload(); await p.waitForTimeout(600); await p.click(TOPO); await p.waitForSelector('text=Cadeira reservada'); await p.click('text=Editar minhas respostas');
  confere('edição para mentoria foi salva', (await marcados(p)).join() === 'Faço mentoria' && (await p.locator('button[aria-pressed=true]:text-is("Lembrar o que foi combinado")').count()) === 1);
  // outro navegador, mesmo e-mail, sem token -> recusa
  const p2 = await abre();
  await p2.click('.lugar:has-text("Faço design")'); await p2.waitForSelector('[role=dialog]');
  await p2.fill('#wl-email', email); await p2.check('input[type=checkbox][aria-required=true]'); await p2.click('button[type=submit]'); await p2.waitForSelector('p[role=alert]');
  confere('outro navegador sem token é recusado', /já está na lista/.test(await p2.locator('p[role=alert]').innerText()));

  // ---------- celular, com toque
  const m = await abre({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  confere('390: sem rolagem horizontal', await semSobra(m));
  await m.screenshot({ path: S + '4-mobile.png' });
  const cta = await m.locator('.promessa .btn').first().boundingBox();
  confere('390: chamada visível sem rolar', cta.y + cta.height <= 844);
  confere('390: menu começa fechado', !(await m.locator('#elos').isVisible()));
  await m.tap('button[aria-label=Menu]');
  confere('390: menu abre com os quatro itens', (await m.locator('#elos a:visible').count()) === 4);
  await m.keyboard.press('Escape'); confere('390: Esc fecha o menu', !(await m.locator('#elos').isVisible()));
  await m.tap('button[aria-label=Menu]'); await m.tap('#elos >> text=Pessoas'); confere('390: escolher um item fecha o menu', !(await m.locator('#elos').isVisible()));
  await m.tap('.pessoa[aria-label^=Theo]'); confere('390: toque escolhe a pessoa', (await texto(m, '.cracha')) === 'Theo faz design');
  await m.locator('.ano input').scrollIntoViewIfNeeded(); await m.waitForTimeout(800);
  const mb = await m.locator('.ano input').boundingBox();
  await m.touchscreen.tap(mb.x + 34 + (7 / 9) * (mb.width - 68), mb.y + 60); await m.waitForTimeout(1800);
  confere('390: toque leva a outubro e não anda sozinha', (await mes(m)) === 7);
  await m.tap('#deck-apostas'); await m.waitForTimeout(100); confere('390: toque abre o deck', (await m.locator('.em-foco [role=tabpanel]:not([hidden]) .k').textContent()) === 'Aposta');
  await m.tap('.lugar:has-text("Faço mentoria")'); await m.waitForSelector('[role=dialog]'); confere('390: convite abre com o papel', (await marcados(m)).join() === 'Faço mentoria');
  const pequenos = await m.evaluate(() => [...document.querySelectorAll('.lp button, .lp a, .lp label')].filter((x) => x.offsetParent && !x.matches('.pular')).map((x) => [x.textContent || x.getAttribute('aria-label'), x.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`));
  confere('390: alvos de 44 px', pequenos.length === 0, pequenos.join(' | '));
  const n = await abre({ viewport: { width: 320, height: 700 } }); confere('320: sem rolagem horizontal', await semSobra(n));

  // ---------- movimento reduzido
  const r = await abre({ reducedMotion: 'reduce' });
  await r.locator('.vezes').hover(); await r.waitForTimeout(2000); confere('movimento reduzido: linha do tempo só manual', (await mes(r)) === 4);
  await r.click('#deck-apostas'); await r.click('text=Virar todos'); await r.click('.opcao'); await r.locator('.ano input').focus(); await r.keyboard.press('End');
  confere('movimento reduzido: nada se move', (await r.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.lp')).length)) === 0);
} catch (e) { console.error('FALHOU', e.message.split('\n')[0], e.stack?.split('\n').find((l) => l.includes('landing-flow'))); errors.push('fail'); }
console.log('ERROS:', errors.length ? errors : 'nenhum');
await b.close();
process.exit(errors.length ? 1 : 0);
