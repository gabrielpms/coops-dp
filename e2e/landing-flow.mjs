import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? '/tmp/coops-landing-';
const BASE = process.env.BASE ?? 'http://localhost:3000';
const b = await chromium.launch();
const errors = [];
const confere = (nome, ok, extra = '') => { console.log(ok ? 'ok   ' : 'FALHA', nome, ok ? '' : extra); if (!ok) errors.push(nome); };
const abre = async (opcoes = {}) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes })).newPage();
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  // o navegador registra como erro de rede as respostas 4xx que o próprio teste provoca (e-mail repetido)
  p.on('console', (m) => { if (m.type() === 'error' && !/status of 409/.test(m.text())) errors.push('console ' + m.text()); });
  // conta os quadros de animação pedidos, para saber se o laço dos avatares para
  await p.addInitScript(() => { const pede = window.requestAnimationFrame.bind(window); window.quadros = 0; window.requestAnimationFrame = (f) => { window.quadros++; return pede(f); }; });
  await p.goto(BASE + '/'); await p.waitForSelector('.lp .pessoa'); await p.waitForTimeout(700);
  return p;
};
const texto = async (p, sel) => (await p.locator(sel).first().textContent()) ?? '';
const mes = (p) => p.locator('.trilha input').inputValue().then(Number);
const email = `ana${Date.now()}@estudio.com`;
const papel = (p, nome) => p.locator(`#wl-papeis button:has(:text-is("${nome}"))`);
const marcados = (p) => p.locator('#wl-papeis button[aria-pressed=true]').allTextContents();
const larguraDaPagina = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const rosto = (p, sel) => p.locator(sel).first().evaluate((e) => { const v = (n, a) => e.querySelector(`[data-p=${n}]`).getAttribute(a); return { cabeca: v('cabeca', 'transform'), boca: v('boca', 'd'), olho: v('olhoE', 'transform'), rindo: e.querySelector('[data-p=riso]').style.display !== 'none' }; });
const olhoX = (r) => Number(/translate\((\S+)/.exec(r.olho)[1]);
const voz = (p) => p.locator('.lp > p[aria-live]').textContent();
const focado = (p) => p.evaluate(() => (document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent).trim());
const vaiPara = (p, sel) => p.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
const lista = 'dialog[open]', HERO = '.promessa .btn >> nth=0';
const pessoa = (n) => `.pessoa[aria-label^=${n}]`;
try {
  const p = await abre();
  // ---------- roteiro
  confere('título', (await p.locator('h1').innerText()).replace(/\s+/g, ' ') === 'Tudo o que seu time sabe fica na mesma mesa.');
  confere('texto de apoio', (await texto(p, '.promessa .apoio')) === 'Conversas, objetivos, estratégia e iniciativas em um lugar só, para quem gerencia, mentora ou faz o produto acontecer.');
  confere('oito blocos na ordem', (await p.locator('.lp main > section').evaluateAll((s) => s.map((x) => x.id))).join() === 'topo,dor,pessoas,acompanhamento,video,iniciativas,ecossistema,convite');
  confere('títulos em ordem, um h1', (await p.locator('.lp :is(h1,h2,h3,h4)').evaluateAll((h) => h.map((x) => x.tagName).join())) === 'H1,H2,H2,H2,H2,H2,H2,H3,H2');
  confere('ids únicos', await p.evaluate(() => { const i = [...document.querySelectorAll('[id]')].map((e) => e.id); return new Set(i).size === i.length; }));
  confere('Entrar leva à tela de entrada', (await p.locator('nav[aria-label=Principal] >> text=Entrar').getAttribute('href')) === '/entrar');
  await p.keyboard.press('Tab'); confere('primeiro Tab: ir para o conteúdo', (await focado(p)) === 'Ir para o conteúdo');
  await p.screenshot({ path: S + '1-topo.png' });

  // ---------- 1. abertura
  const nomeOn = () => p.locator('.pessoa.on').evaluateAll((l) => l.map((x) => x.querySelector('.nome').textContent).join());
  const antes = await rosto(p, pessoa('Lia'));
  confere('em repouso ninguém está escolhido', (await nomeOn()) === '' && (await p.locator('.pessoa .carta').count()) === 5);
  await p.hover(pessoa('Lia')); await p.waitForTimeout(450);
  confere('mouse por cima escolhe a pessoa', (await nomeOn()) === 'Lia');
  confere('o rosto escolhido reage', (await rosto(p, pessoa('Lia'))).boca !== antes.boca);
  confere('os outros olham para ela', olhoX(await rosto(p, pessoa('Bia'))) < 43.2 && olhoX(await rosto(p, pessoa('Nina'))) < 43.4);
  confere('começa no primeiro registro', (await texto(p, `${pessoa('Lia')} .txt`)) === 'Quer liderar\num projeto');
  await p.waitForTimeout(1300);
  confere('o registro troca sozinho', (await texto(p, `${pessoa('Lia')} .txt`)) === '6 de 10 capítulos\ndo livro');
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(300);
  confere('clicar passa ao próximo', (await texto(p, `${pessoa('Lia')} .txt`)) === 'Escrever o guia\nde mensagens');
  await p.mouse.move(640, 200); await p.waitForTimeout(300);
  confere('ao sair, tudo volta ao começo', (await nomeOn()) === '' && (await texto(p, `${pessoa('Lia')} .txt`)) === 'Quer liderar\num projeto');
  await p.mouse.move(60, 500); await p.waitForTimeout(700); const esq = olhoX(await rosto(p, pessoa('Nina')));
  await p.mouse.move(1220, 500); await p.waitForTimeout(700); const dir = olhoX(await rosto(p, pessoa('Nina')));
  confere('o olhar segue o mouse', dir - esq > 1.5, `${esq} ${dir}`);
  await p.focus('.promessa .btn.sec'); await p.keyboard.press('Tab');
  confere('o grupo é uma parada do Tab e lembra a última pessoa', (await p.locator('.pessoa[tabindex="0"]').count()) === 1 && (await focado(p)) === 'Lia, faz design' && (await nomeOn()) === 'Lia');
  await p.keyboard.press('ArrowRight'); confere('seta escolhe a próxima', (await nomeOn()) === 'Davi' && (await focado(p)).startsWith('Davi'));
  await p.keyboard.press('Home'); confere('Home vai à primeira', (await nomeOn()) === 'Lia');
  await p.keyboard.press('End'); confere('End vai à última', (await nomeOn()) === 'Bia');
  await p.waitForTimeout(1500); confere('no teclado nada troca sozinho', (await texto(p, `${pessoa('Bia')} .txt`)) === 'Preparar a Lia\npara liderar');
  await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  confere('Enter passa o registro e anuncia', (await texto(p, `${pessoa('Bia')} .txt`)).startsWith('Mentoria') && (await voz(p)) === 'Conversa: Mentoria com Lia na terça');
  await p.keyboard.press('Escape'); confere('Esc volta ao repouso', (await nomeOn()) === '');
  confere('cada pessoa é descrita pelos registros', /^Conversa: Quer liderar um projeto\. Estudo/.test(await p.locator('#registros-0').textContent()));

  // ---------- barra
  const barra = () => p.locator('.barra').evaluate((e) => e.classList.contains('dentro'));
  confere('barra escondida na abertura', !(await barra()));
  await vaiPara(p, '#pessoas'); await p.waitForTimeout(500); confere('barra entra depois da abertura', await barra());
  await vaiPara(p, '#convite .btn'); await p.waitForTimeout(500); confere('barra some no convite', !(await barra()));

  // ---------- 2. a dor
  await vaiPara(p, '.papeis');
  const folhas = p.locator('.folha');
  await folhas.nth(1).click();
  confere('papel vira carta', (await folhas.nth(1).getAttribute('aria-pressed')) === 'true' && /^Carta do Davi\. Objetivo/.test(await folhas.nth(1).getAttribute('aria-label')));
  await folhas.nth(0).focus(); await p.keyboard.press('Enter'); confere('vira com o teclado', (await folhas.nth(0).getAttribute('aria-pressed')) === 'true');
  await p.click('text=Virar os papéis'); await p.waitForTimeout(1500);
  confere('as três cartas formam um deck', (await p.locator('.papeis.junto').count()) === 1 && /deck do Davi/.test(await voz(p)) && (await p.locator('#dor mark.vale').count()) === 2);
  await p.click('text=Espalhar de novo'); await p.waitForTimeout(600);
  confere('espalha de novo', (await p.locator('.folha[aria-pressed=true]').count()) === 0 && (await p.locator('.papeis.junto').count()) === 0);
  // virar uma a uma deixa o cursor (ou o dedo) sobre a última: ela também precisa entrar no deck
  for (const [largura, lado] of [[1280, 'left'], [412, 'top']]) {
    await p.setViewportSize({ width: largura, height: 900 }); await p.waitForTimeout(200);
    for (let i = 0; i < 3; i++) await folhas.nth(i).click();
    await p.waitForTimeout(1500);
    await folhas.nth(2).hover(); await p.waitForTimeout(900);
    const [a, m, z] = await folhas.evaluateAll((f, l) => f.map((x) => x.getBoundingClientRect()[l]), lado);
    confere(`a última carta virada entra no deck, ${largura} px`, Math.abs((m - a) - (z - m)) < 2, `${m - a} ${z - m}`);
    await p.click('text=Espalhar de novo'); await p.waitForTimeout(900);
  }
  await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(300);

  // ---------- 3. pessoas
  const cartas = () => p.locator('.davi li .nome').allTextContents().then((x) => x.join());
  confere('começa em gerencio um time', (await cartas()) === 'Habilidade,Conversa,Objetivo');
  await vaiPara(p, '.davi'); await p.hover('.davi li >> nth=0'); await p.waitForTimeout(700);
  confere('Davi reage à carta com o mouse em cima', (await rosto(p, '.davi .cara')).rindo);
  await p.click('.escolha label:has-text("Faço mentoria")'); await p.waitForTimeout(900);
  confere('mentoria troca texto e cartas', (await cartas()) === 'Objetivo,Conversa,Estudo' && (await p.locator('.usos p:not(.fora)').innerText()).startsWith('Combine um objetivo'));
  confere('troca é anunciada', /^Cartas do Davi: Objetivo, Apresentar um projeto para a diretoria/.test(await voz(p)));
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(900); confere('setas trocam o uso', (await cartas()) === 'Habilidade,Conversa,Objetivo');

  // ---------- 4. acompanhamento
  const range = p.locator('.trilha input');
  await p.mouse.move(2, 2); await vaiPara(p, '.ano'); await p.waitForTimeout(300);
  confere('começa em julho, com a promoção por vir', (await mes(p)) === 4 && (await texto(p, '.recursos .falta')).includes('Mais adiante no ano'));
  await p.hover('.recursos'); await p.waitForTimeout(2200); const andou = await mes(p);
  confere('anda sozinha com o mouse em cima', andou > 4, `mês ${andou}`);
  await p.mouse.move(2, 2); await p.waitForTimeout(100); const parou = await mes(p); await p.waitForTimeout(1500);
  confere('para quando o mouse sai', (await mes(p)) === parou);
  const cx = await range.boundingBox(), y = cx.y + 60, xDe = (m) => cx.x + 66 + (m / 9) * (cx.width - 132);
  await p.mouse.click(xDe(2), y); await p.waitForTimeout(1700); confere('tocar num mês assume o controle', (await mes(p)) === 2);
  await p.mouse.move(xDe(2), y); await p.mouse.down(); await p.mouse.move(xDe(5), y, { steps: 6 }); await p.mouse.move(xDe(7), y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(1700);
  confere('arrastar leva o Davi ao mês e ele fica', (await mes(p)) === 7 && (await texto(p, '.recursos .novo .fato')).startsWith('Outubro'));
  const davi = await p.locator('.trilha .cara').boundingBox(); confere('o Davi está em cima do mês', Math.abs(davi.x + davi.width / 2 - xDe(7)) < 2);
  await p.mouse.move(2, 2); await range.focus(); await p.keyboard.press('End'); await p.waitForTimeout(150);
  confere('teclado chega à promoção, com confete', (await mes(p)) === 9 && (await p.locator('.confete').count()) === 16);
  confere('leitor de tela ouve mês e novidade', (await range.getAttribute('aria-valuetext')) === 'Dezembro. Promoções: De designer pleno para sênior.');
  await p.evaluate(() => document.activeElement.blur()); await p.hover('.recursos'); await p.waitForTimeout(800);
  confere('depois de dezembro, recomeça em março', (await mes(p)) === 0);
  await p.mouse.move(2, 2);

  // ---------- 5. iniciativas
  await vaiPara(p, '.ficha');
  confere('pergunta uma coisa por vez', (await p.locator('.opcao').count()) === 2 && /Faltam 2 respostas/.test(await texto(p, '.fim')));
  await p.click('.opcao:has(:text-is("Quem troca de aparelho"))');
  confere('resposta vai para a linha dela e vem a segunda pergunta', (await texto(p, '.linha.pronta .a')) === 'Quem troca de aparelho' && /Falta 1 resposta/.test(await texto(p, '.fim')) && (await voz(p)) === 'Como saber que deu certo?');
  await p.locator('.opcao').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  confere('com as respostas, dá para desenhar', (await texto(p, '.fim .grande')) === 'Agora dá para desenhar.' && (await voz(p)) === 'Agora dá para desenhar.');
  confere('o Theo comemora', (await rosto(p, '.pedido .cara')).rindo);
  confere('foco segue para o próximo botão', (await focado(p)) === 'Refazer');
  await p.keyboard.press('Enter'); confere('refazer recomeça, com foco', (await p.locator('.linha.pronta').count()) === 0 && (await focado(p)) === 'Quem abre conta pelo celular');

  // ---------- 6. ecossistema
  const aberto = () => p.locator('[role=tabpanel]:not([hidden]) .nome').textContent();
  await vaiPara(p, '.mesa');
  confere('começa em Desafios do momento', (await aberto()) === 'Desafio');
  const centro = async (id) => { const r = await p.locator(id).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const [a1, a2] = [await centro('#deck-visao'), await centro('#deck-features')];
  await p.mouse.click(...a1); await p.waitForTimeout(60); await p.mouse.click(...a2); await p.waitForTimeout(50);
  confere('clique durante o voo não se perde', (await aberto()) === 'Recurso');
  // em cada instante do voo, o que está sob o mouse continua sendo o deck, nunca a carta
  const engole = await p.evaluate(async () => {
    const alvo = document.getElementById('deck-features').getBoundingClientRect(); let ruim = 0;
    for (const id of ['visao', 'indicadores', 'visao', 'insights']) { document.getElementById('deck-' + id).click(); for (let i = 0; i < 12; i++) { await new Promise(requestAnimationFrame); if (document.elementFromPoint(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2)?.closest('.aberta')) ruim++; } }
    return ruim;
  });
  confere('a carta nunca cobre os decks para o clique', engole === 0, engole);
  await p.click('#deck-features'); await p.waitForTimeout(800); await p.keyboard.press('ArrowRight'); confere('seta passa ao próximo deck', (await aberto()) === 'Dimensão');
  await p.keyboard.press('ArrowDown'); confere('seta para baixo troca de linha', (await aberto()) === 'Experimento');
  await p.keyboard.press('End'); confere('End vai ao último', (await aberto()) === 'Insight');
  await p.keyboard.press('Home'); confere('Home vai ao primeiro', (await aberto()) === 'Visão');
  confere('só um deck recebe o Tab', (await p.locator('.deck[tabindex="0"]').count()) === 1);

  // ---------- 7. convite
  for (const [nome, i] of [['Gerencio um time', 2], ['Faço mentoria', 4], ['Faço design', 0]]) {
    await p.click(`.papel7 label:has-text("${nome}")`);
    confere(`"${nome}" aumenta a pessoa que faz isso`, await p.locator('.turma .cara').nth(i).evaluate((e) => e.classList.contains('maior')));
    await p.click('#convite .btn'); await p.waitForSelector(lista);
    confere('  a lista abre com o papel marcado', (await marcados(p)).join() === nome);
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    confere('  Esc fecha e o foco volta ao botão', (await p.locator(lista).count()) === 0 && (await focado(p)) === 'Quero entrar na lista');
  }

  // ---------- o laço de animação para sozinho
  await p.evaluate(() => { document.querySelector('#dor').scrollIntoView({ behavior: 'instant' }); }); await p.waitForTimeout(2500);
  confere('sem ninguém à vista, nada anima', (await p.evaluate(async () => { window.quadros = 0; await new Promise((f) => setTimeout(f, 1500)); return window.quadros; })) === 0);

  // ---------- inscrição
  const q = await abre();
  await q.click(HERO); await q.waitForSelector(lista); await q.waitForTimeout(600);
  confere('botão geral abre sem papel marcado', (await marcados(q)).length === 0);
  const alerta = () => q.locator('p[role=alert]').innerText();
  await q.fill('#wl-email', 'x'); await q.click('button[type=submit]'); confere('recusa e-mail inválido', /e-mail válido/.test(await alerta()));
  await q.fill('#wl-nome', 'Ana Paula'); await q.fill('#wl-email', email);
  await q.click('[aria-label=Fechar]'); await q.click(HERO); await q.waitForSelector(lista);
  confere('fechar e abrir não perde o que foi digitado', (await q.inputValue('#wl-nome')) === 'Ana Paula');
  await q.click('button[type=submit]'); confere('pede o papel', /Escolha o seu papel/.test(await alerta()));
  confere('foco vai para os papéis', await q.evaluate(() => !!document.activeElement.closest('#wl-papeis')));
  await papel(q, 'Faço design').click();
  await q.click('button:has(:text-is("Mostrar meu impacto"))'); await q.click('button:has(:text-is("Feedback que chega tarde"))'); await q.click('button:has(:text-is("WhatsApp"))');
  await q.click('button[type=submit]'); confere('pede o aceite', /aceite/.test(await alerta()));
  await q.check('#wl-aceite'); await q.screenshot({ path: S + '2-form.png' });
  const envio = q.waitForRequest((r) => r.url().endsWith('/api/wishlist') && r.method() === 'POST');
  await q.click('button[type=submit]'); const corpo = (await envio).postDataJSON();
  confere('envia os mesmos campos e valores de antes', JSON.stringify(corpo) === JSON.stringify({ name: 'Ana Paula', email, role: 'Designer IC', teamSize: 'Só eu', focus: 'Agente de iniciativas', pains: ['Mostrar meu impacto', 'Feedback que chega tarde'], channels: ['E-mail', 'WhatsApp'], beta: true, consent: true }), JSON.stringify(corpo));
  await q.waitForSelector('text=Cadeira reservada'); await q.waitForTimeout(500);
  confere('confirmação', (await q.locator('[role=status] h2').innerText()) === 'Cadeira reservada, Ana.' && (await focado(q)) === 'Copiar convite');
  await q.screenshot({ path: S + '3-ok.png' });
  // recarrega: mesmo navegador traz as respostas de volta
  await q.reload(); await q.waitForTimeout(700); await q.click(HERO); await q.waitForSelector('text=Cadeira reservada', { timeout: 6000 }); await q.click('text=Editar minhas respostas');
  confere('reabre com papel e dores salvos', (await marcados(q)).join() === 'Faço design' && (await q.locator('button[aria-pressed=true]:has(:text-is("Mostrar meu impacto"))').count()) === 1);
  await papel(q, 'Faço mentoria').click(); await q.click('button:has(:text-is("Lembrar o que foi combinado"))'); await q.click('button[type=submit]'); await q.waitForSelector('text=Cadeira reservada');
  await q.keyboard.press('Escape'); await q.waitForTimeout(300); confere('fecha com Esc', (await q.locator(lista).count()) === 0);
  await q.reload(); await q.waitForTimeout(700); await q.click(HERO); await q.waitForSelector('text=Cadeira reservada'); await q.click('text=Editar minhas respostas');
  confere('edição para mentoria foi salva', (await marcados(q)).join() === 'Faço mentoria' && (await q.locator('button[aria-pressed=true]:has(:text-is("Lembrar o que foi combinado"))').count()) === 1);
  // outro navegador, mesmo e-mail, sem token -> recusa
  const p2 = await abre();
  await p2.click('.papel7 label:has-text("Faço design")'); await p2.click('#convite .btn'); await p2.waitForSelector(lista);
  await p2.fill('#wl-email', email); await p2.check('#wl-aceite'); await p2.click('button[type=submit]'); await p2.waitForSelector('p[role=alert]');
  confere('outro navegador sem token é recusado', /já está na lista/.test(await p2.locator('p[role=alert]').innerText()));

  // ---------- vídeo: a faixa e o tocador
  const pedidos = []; const f = await abre(); f.on('request', (x) => { if (/\/video\//.test(x.url())) pedidos.push(x.url().split('/').pop()); });
  await f.reload(); await f.waitForSelector('.lp .pessoa'); await f.waitForTimeout(700);
  confere('vídeo: nada é pedido com a faixa longe', pedidos.length === 0, pedidos.join());
  const QUADRO = '#video .quadro', TOCADOR = 'dialog.tocador[open]', CHAMADA = 'Ver o vídeo da gestão de pessoas, 1 minuto e 18 segundos';
  const v = (alvo) => alvo.locator('.tocador video').evaluate((e) => ({ t: e.currentTime, parado: e.paused, mudo: e.muted }));
  const tec = (nome) => `.tocador [aria-label="${nome}"]`;
  const salta = (alvo, t) => alvo.locator('.tocador video').evaluate((e, s) => { e.currentTime = s; }, t);
  await vaiPara(f, QUADRO); await f.waitForTimeout(700);
  confere('vídeo: perto, só a capa é pedida', pedidos.join() === 'gestao-de-pessoas.jpg' && (await f.locator('#video img').evaluate((i) => i.naturalWidth)) === 1280, pedidos.join());
  confere('vídeo: a chamada diz o assunto e a duração', (await texto(f, '#video .apoio')) === 'Do check-in à promoção, a gestão de pessoas em 1min18.' && (await f.locator(QUADRO).getAttribute('aria-label')) === CHAMADA);
  const y0 = await f.evaluate(() => Math.round(scrollY));
  await f.click(QUADRO); await f.waitForFunction(() => { const e = document.querySelector('.tocador video'); return e && !e.paused && e.currentTime > 16; }, null, { timeout: 8000 });
  confere('vídeo: abre tocando em 15,9 s, com som e o foco em Pausar', (await v(f)).t < 19 && !(await v(f)).mudo && (await focado(f)) === 'Pausar');
  confere('vídeo: a barra diz onde está', /^1[5-9] segundos de 1 minuto e 34 segundos$/.test(await f.locator('.tocador input').getAttribute('aria-valuetext')) && / \/ 1:34$/.test(await texto(f, '.tocador .tempo')));
  await f.keyboard.press('Space'); await f.waitForTimeout(150); confere('vídeo: espaço pausa', (await v(f)).parado && (await focado(f)) === 'Tocar');
  const t1 = (await v(f)).t; await f.keyboard.press('ArrowRight'); await f.waitForTimeout(150); confere('vídeo: seta anda 5 segundos', Math.abs((await v(f)).t - t1 - 5) < 0.3);
  await f.keyboard.press('Home'); await f.waitForTimeout(150); confere('vídeo: Home vai ao começo', (await v(f)).t === 0);
  const passa = []; for (let i = 0; i < 7; i++) { await f.keyboard.press('Tab'); passa.push(await focado(f)); }
  confere('vídeo: Tab percorre os controles', ['Ver do início', 'Posição no vídeo', 'Em texto', 'Tirar o som', 'Tela cheia'].every((n, i) => passa[i] === n) && passa.includes('Fechar vídeo'), passa.join());
  await f.click(tec('Tirar o som')); await f.waitForTimeout(100); confere('vídeo: tira e devolve o som', (await v(f)).mudo && (await f.locator(tec('Ligar o som')).count()) === 1);
  await f.click('.tocador video'); await f.waitForTimeout(300); confere('vídeo: um clique na imagem toca', !(await v(f)).parado);
  const caixa = await f.locator('.tocador input').boundingBox(), meio = caixa.y + caixa.height / 2;
  await f.mouse.move(caixa.x + 60, meio); await f.mouse.down(); await f.mouse.move(caixa.x + caixa.width / 2, meio, { steps: 5 }); await f.mouse.move(caixa.x + caixa.width / 2, 895, { steps: 3 }); await f.mouse.up(); await f.waitForTimeout(500);
  confere('vídeo: arrastar a barra anda, e soltar fora não fecha', Math.abs((await v(f)).t - 47) < 3 && (await f.locator(TOCADOR).count()) === 1, JSON.stringify(await v(f)));
  // em texto
  await f.click(tec('Em texto')); await f.waitForTimeout(150);
  confere('vídeo: em texto, pausa e descreve as 12 cenas', (await v(f)).parado && (await f.locator('.texto-video li').count()) === 12 && (await focado(f)).startsWith('O que aparece no vídeo'));
  await f.click('.texto-video button:has-text("Objetivos com sinais")'); await f.waitForTimeout(700);
  confere('vídeo: uma cena leva ao momento dela', (await v(f)).t >= 51.4 && (await v(f)).t < 54 && !(await v(f)).parado && (await f.locator('.texto-video').count()) === 0 && (await focado(f)) === 'Pausar');
  // tela cheia
  await f.click(tec('Tela cheia')); await f.waitForTimeout(500);
  confere('vídeo: tela cheia', await f.evaluate(() => { const e = document.fullscreenElement; return !!e && e.matches('.mesa-video') && e.offsetHeight >= innerHeight; }));
  await f.click(tec('Sair da tela cheia')); await f.waitForTimeout(500); confere('vídeo: sai da tela cheia sem fechar', (await f.evaluate(() => !document.fullscreenElement)) && (await f.locator(TOCADOR).count()) === 1);
  // fim
  await salta(f, 89); await f.waitForTimeout(400); await f.click('.tocador video');
  confere('vídeo: no convite, o clique leva ao fim, com o botão em foco', (await f.locator('.tocador .final').count()) === 1 && (await focado(f)) === 'Quero entrar na lista' && (await v(f)).parado);
  await f.waitForTimeout(300); await f.screenshot({ path: S + '5-video-fim.png' });
  await f.click(tec('Em texto')); await f.waitForTimeout(150);
  confere('vídeo: no fim, o texto cobre a turma', await f.evaluate(() => { const r = document.querySelector('.tocador .final .maior').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 3)?.closest('.texto-video'); }));
  await f.click(tec('Em texto')); await f.waitForTimeout(150);
  await f.click('.tocador .final button:has-text("Ver de novo")'); await f.waitForTimeout(500);
  confere('vídeo: ver de novo volta a 15,9 s', (await v(f)).t >= 15.8 && (await v(f)).t < 19 && !(await v(f)).parado && (await f.locator('.tocador .final').count()) === 0);
  await salta(f, 93.2); await f.waitForSelector('.tocador .final', { timeout: 5000 });
  confere('vídeo: ao terminar, mostra o fim', (await texto(f, '.tocador .tempo')) === '1:34 / 1:34', await texto(f, '.tocador .tempo'));
  await f.keyboard.press('Enter'); await f.waitForSelector('dialog.lista[open]');
  confere('vídeo: do fim para a lista de espera, com o tocador fechado', (await f.locator(TOCADOR).count()) === 0);
  await f.keyboard.press('Escape'); await f.waitForTimeout(200);
  confere('vídeo: fechar a lista devolve foco e página à faixa', (await focado(f)) === CHAMADA && (await f.evaluate(() => Math.round(scrollY))) === y0 && (await f.evaluate(() => document.documentElement.style.overflow)) === '');
  // fechar
  for (const [nome, sai] of [['Esc', () => f.keyboard.press('Escape')], ['botão', () => f.click(tec('Fechar vídeo'))], ['clique fora', () => f.mouse.click(8, 450)]]) {
    await f.click(QUADRO); await f.waitForSelector(TOCADOR); await f.waitForTimeout(500); await sai(); await f.waitForTimeout(500);
    confere(`vídeo: ${nome} fecha e devolve o foco`, (await f.locator(TOCADOR).count()) === 0 && (await focado(f)) === CHAMADA);
  }
  await f.dblclick(QUADRO); await f.waitForTimeout(900);
  confere('vídeo: clique duplo na chamada abre tocando', (await f.locator(TOCADOR).count()) === 1 && !(await v(f)).parado);
  await f.keyboard.press('Escape'); await f.waitForTimeout(500);
  confere('vídeo: fechado, não sobra vídeo na página', (await f.locator('video').count()) === 0);
  await f.context().close();

  // rede ruim: o aviso, a falha, a leitura e a nova tentativa no mesmo ponto
  const n = await abre(); let rede = 'presa';
  await n.route('**/video/*.mp4', (r) => (rede === 'presa' ? undefined : rede === 'cai' ? r.fulfill({ status: 200, contentType: 'video/mp4', body: 'nada' }) : r.continue()));
  await vaiPara(n, QUADRO); await n.click(QUADRO); await n.waitForTimeout(200); const cedo = await n.locator('.recado').isVisible(); await n.waitForTimeout(500);
  confere('vídeo: o aviso de carregando só aparece se demorar', !cedo && (await n.locator('.recado').isVisible()));
  await n.keyboard.press('Escape'); await n.waitForTimeout(500); rede = 'cai';
  await n.click(QUADRO); await n.waitForSelector('.tocador .falhou');
  confere('vídeo: a falha é dita e o foco vai a Tentar de novo', (await texto(n, '.tocador .forte')) === 'O vídeo não carregou.' && (await n.locator(tec('Tocar')).count()) === 1 && (await focado(n)) === 'Tentar de novo');
  await n.click('text=Ler em texto'); confere('vídeo: na falha dá para ler em texto', (await n.locator('.texto-video li').count()) === 12); await n.click(tec('Em texto'));
  rede = 'boa'; await n.click('text=Tentar de novo'); await n.waitForFunction(() => { const e = document.querySelector('.tocador video'); return !e.paused && e.currentTime > 15.9; }, null, { timeout: 8000 });
  confere('vídeo: tentar de novo volta ao mesmo ponto', (await v(n)).t < 19 && (await n.locator('.tocador .falhou').count()) === 0);
  await n.context().close();

  // celular em pé e deitado, e movimento reduzido
  for (const [w, h] of [[320, 640], [390, 844], [844, 390]]) {
    const c = await abre({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await vaiPara(c, QUADRO); await c.tap(QUADRO); await c.waitForSelector(TOCADOR);
    const cabe = () => c.locator('.tocador').evaluate((d) => { const r = d.querySelector('.mesa-video').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; });
    const alvos = () => c.locator('.tocador button').evaluateAll((l) => l.filter((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed').every((x) => { const r = x.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; }));
    confere(`${w}x${h}: o tocador cabe, sem animação e com alvos de 44 px`, (await cabe()) && (await alvos()) && (await c.evaluate(() => document.getAnimations().length)) === 0);
    await c.waitForTimeout(300); await salta(c, 90); await c.waitForTimeout(500); await c.tap('.tocador video'); await c.waitForSelector('.tocador .final');
    confere(`${w}x${h}: o fim cabe, com os dois botões à vista`, (await cabe()) && (await c.locator('.tocador .final .btn').evaluateAll((l) => { const t = document.querySelector('.tocador .final').getBoundingClientRect(); return l.length === 2 && l.every((x) => { const r = x.getBoundingClientRect(); return r.top >= t.top && r.bottom <= t.bottom && r.left >= t.left && r.right <= t.right; }); })));
    await c.context().close();
  }

  // ---------- celular, com toque
  const m = await abre({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  confere('390: sem rolagem horizontal', await larguraDaPagina(m));
  await m.screenshot({ path: S + '4-mobile.png' });
  const cta = await m.locator('.promessa .btn').first().boundingBox();
  confere('390: chamada e as cinco pessoas sem rolar', cta.y + cta.height <= 844 && (await m.locator('.pessoa .rosto').evaluateAll((l) => l.every((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 40 && r.left >= 0 && r.right <= innerWidth; }))));
  confere('390: menu começa fechado', !(await m.locator('#elos').isVisible()));
  await m.tap('button[aria-label=Menu]'); confere('390: menu abre com os quatro itens', (await m.locator('#elos a:visible').count()) === 4);
  await m.keyboard.press('Escape'); confere('390: Esc fecha o menu e devolve o foco', !(await m.locator('#elos').isVisible()) && (await focado(m)) === 'Menu');
  await m.tap('button[aria-label=Menu]'); await m.tap('#elos >> text=Pessoas'); confere('390: escolher um item fecha o menu', !(await m.locator('#elos').isVisible()));
  await m.waitForTimeout(800); await vaiPara(m, '.time');
  confere('390: em repouso, a carta da Nina convida ao toque', (await m.locator('.dica').isVisible()));
  await m.tap(`${pessoa('Theo')} .rosto`); await m.waitForTimeout(400);
  confere('390: toque escolhe a pessoa, com uma carta só', (await m.locator('.pessoa.on').getAttribute('aria-label')).startsWith('Theo') && (await m.locator('.pessoa .carta:visible').count()) === 1);
  await m.waitForTimeout(3700); const volta = await texto(m, `${pessoa('Theo')} .txt`); await m.waitForTimeout(1500);
  confere('390: dá uma volta nos registros e para', volta.startsWith('Curso') && (await texto(m, `${pessoa('Theo')} .txt`)) === volta, volta);
  await m.tap(`${pessoa('Theo')} .rosto`); await m.waitForTimeout(300); confere('390: tocar de novo passa ao próximo', (await texto(m, `${pessoa('Theo')} .txt`)).startsWith('Pesquisa'));
  await m.tap('.promessa .apoio'); await m.waitForTimeout(200); confere('390: tocar fora volta ao repouso', (await m.locator('.pessoa.on').count()) === 0);
  await vaiPara(m, '.trilha'); await m.waitForTimeout(300);
  const mb = await m.locator('.trilha input').boundingBox();
  await m.touchscreen.tap(mb.x + 46 + (7 / 9) * (mb.width - 92), mb.y + 60); await m.waitForTimeout(1600);
  confere('390: toque leva a outubro e não anda sozinha', (await mes(m)) === 7);
  await m.tap('#deck-apostas'); await m.waitForTimeout(100); confere('390: toque abre o deck', (await m.locator('[role=tabpanel]:not([hidden]) .nome').textContent()) === 'Aposta');
  await m.tap('.papel7 label:has-text("Faço mentoria")'); await m.tap('#convite .btn'); await m.waitForSelector(lista); confere('390: convite abre com o papel', (await marcados(m)).join() === 'Faço mentoria');
  confere('390: lista sem rolagem horizontal', await m.locator(lista).evaluate((e) => e.scrollWidth <= e.clientWidth));
  await m.keyboard.press('Escape');
  const pequenos = await m.evaluate(() => [...document.querySelectorAll('.lp button, .lp a, .lp label')].filter((x) => x.offsetParent && !x.matches('.pular')).map((x) => [x.textContent || x.getAttribute('aria-label'), x.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`));
  confere('390: alvos de 44 px', pequenos.length === 0, pequenos.join(' | '));
  for (const [w, h] of [[320, 700], [1000, 800], [1440, 900]]) { const n = await abre({ viewport: { width: w, height: h } }); confere(`${w}: sem rolagem horizontal`, await larguraDaPagina(n)); await n.close(); }

  // ---------- movimento reduzido
  const r = await abre({ reducedMotion: 'reduce' });
  const quieto = await rosto(r, pessoa('Nina'));
  await r.hover(pessoa('Davi')); await r.waitForTimeout(300);
  confere('movimento reduzido: ninguém segue o mouse', (await rosto(r, pessoa('Nina'))).olho === quieto.olho && (await rosto(r, pessoa('Nina'))).cabeca === quieto.cabeca);
  await r.waitForTimeout(1500); confere('movimento reduzido: o registro só troca por ação', (await texto(r, `${pessoa('Davi')} .txt`)).startsWith('Facilitação'));
  confere('movimento reduzido: a expressão do escolhido muda', (await rosto(r, pessoa('Davi'))).rindo);
  await r.mouse.down(); await r.mouse.up(); confere('movimento reduzido: clique passa o registro', (await texto(r, `${pessoa('Davi')} .txt`)).startsWith('Seu fluxo'));
  await vaiPara(r, '.ano'); await r.hover('.recursos'); await r.waitForTimeout(2000); confere('movimento reduzido: linha do tempo só manual', (await mes(r)) === 4);
  await r.click('#deck-apostas'); await r.click('text=Virar os papéis'); await r.click('.opcao'); await r.focus('.trilha input'); await r.keyboard.press('End'); await r.waitForTimeout(100);
  confere('movimento reduzido: nada se move', (await r.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.lp')).length)) === 0 && (await r.locator('.confete').count()) === 0);
} catch (e) { console.error('FALHOU', e.message.split('\n')[0], e.stack?.split('\n').find((l) => l.includes('landing-flow'))); errors.push('fail'); }
console.log('ERROS:', errors.length ? errors : 'nenhum');
await b.close();
process.exit(errors.length ? 1 : 0);
