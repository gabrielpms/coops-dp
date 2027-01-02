// Landing no modo que resiste ao filtro do Samsung Internet: a página percebe o filtro, fica igual à versão escura, não deixa nada para o filtro estragar e continua acesa quando ele age.
// O filtro real só existe no aparelho. Aqui a detecção é simulada, e quem recolore é o modo escuro forçado do Chromium, que faz parecido.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? '/tmp/coops-filtro-';
const BASE = process.env.BASE ?? 'http://localhost:3000';
// Contorno de letra e cor iguais em qualquer máquina: a comparação de pixels foi calibrada assim.
const b = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'] });
const errors = [];
const confere = (nome, ok, extra = '') => { console.log(ok ? 'ok   ' : 'FALHA', nome, ok ? '' : extra); if (!ok) errors.push(nome); };
const SAMSUNG = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/31.0 Chrome/138.0.0.0 Mobile Safari/537.36';

/** Com `window.filtro` ligado, a detecção lê o que leu no aparelho: a tinta do SVG volta cinza e a pintada direto no canvas fica. */
const simula = () => {
  window.filtro ??= sessionStorage.getItem('filtro') !== 'nao';
  const le = CanvasRenderingContext2D.prototype.getImageData;
  CanvasRenderingContext2D.prototype.getImageData = function (x, ...r) { const d = le.call(this, x, ...r); if (window.filtro && x < 60) d.data.set([130, 130, 134]); return d; };
};
const abre = async ({ filtro = false, antes, ...opcoes } = {}) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', ...opcoes })).newPage();
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  if (filtro) await p.addInitScript(simula);
  // o que a abertura mostrou, na ordem: só conta o que estava à vista
  await p.addInitScript(() => { window.vistos = []; const ve = () => { const e = document.querySelector('.lp .abertura'), r = document.documentElement; if (e?.offsetParent && getComputedStyle(e.closest('.lp')).opacity !== '0') { const v = `${r.dataset.tema}${r.hasAttribute('data-filtro') ? '+filtro' : ''}`; if (window.vistos.at(-1) !== v) window.vistos.push(v); } requestAnimationFrame(ve); }; ve(); });
  if (antes) await p.addInitScript(antes);
  await p.goto(BASE + '/'); await p.waitForSelector('.lp .pessoa'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  return p;
};
const estado = (p) => p.evaluate(() => ({ vistos: window.vistos, tema: document.documentElement.dataset.tema, filtro: document.documentElement.hasAttribute('data-filtro'), espera: document.documentElement.hasAttribute('data-espera'),
  esquema: getComputedStyle(document.documentElement).colorScheme, topo: document.querySelector('meta[name=theme-color]').content.toUpperCase(), luz: [...document.querySelectorAll('.luz')].filter((e) => e.offsetParent).length,
  telas: document.querySelectorAll('.lp canvas').length, svgs: [...document.querySelectorAll('.lp :is(.rosto,.cara)>svg')].filter((e) => getComputedStyle(e).display !== 'none').length, salvo: localStorage.getItem('coops.tema') }));
const resistente = (e) => e.tema === 'escuro' && e.filtro && !e.espera && e.esquema === 'dark' && e.topo === '#301C62' && e.luz === 0 && e.telas > 10 && e.svgs === 0;
const normal = (e, tema) => e.tema === tema && !e.filtro && !e.espera && e.luz > 0 && e.telas === 0 && e.svgs > 10;
/** Liga ou desliga o modo escuro forçado do Chromium. Há versões que só o aplicam quando algum estilo da página muda: a folha a mais, sem efeito visual, garante isso. */
const forca = async (p, on) => { const s = await p.context().newCDPSession(p); await s.send('Emulation.setAutoDarkModeOverride', on ? { enabled: true } : {}); await p.addStyleTag({ content: 'body{outline:0 solid red}' }); };
/** Para a página inteira com o escuro forçado: a tela fica da altura da página, porque há versões do Chromium em que a captura de página inteira desliga o escuro forçado. */
const naAltura = async (p, faz) => { const antes = p.viewportSize(); await p.setViewportSize({ width: antes.width, height: await p.evaluate(() => document.documentElement.scrollHeight) }); await p.waitForTimeout(300); try { return await faz(); } finally { await p.setViewportSize(antes); await p.waitForTimeout(300); } };
const volta = async (p) => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(300); };

// ---------- os estados da página que valem captura
const repouso = async (p) => { // a capa do vídeo só é pedida perto de aparecer
  await p.locator('.quadro').scrollIntoViewIfNeeded(); await p.waitForFunction(() => document.querySelector('.quadro img')?.complete); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(500);
};
const estados = async (p) => {
  await p.click('#dor .btn'); await p.click('.escolha label >> nth=1'); await p.focus('.trilha input'); await p.keyboard.press('End');
  await p.click('.opcao >> nth=0'); await p.click('.opcao >> nth=1'); await p.click('#deck-indicadores'); await p.click('.papel7 label >> nth=1');
  await p.mouse.move(1, 1); await p.waitForTimeout(200); // o mouse saindo do alto desfaria a escolha
  await p.focus('.pessoa >> nth=2'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900);
};
const aLista = async (p) => { await p.evaluate(() => document.querySelector('#convite .btn').click()); await p.waitForTimeout(300); await p.click('.chip >> nth=3'); await p.click('button[type=submit]'); await p.waitForTimeout(300); };
const oErro = async (p) => { await p.locator('.erro').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(200); };
// o tocador, parado no mesmo ponto nas duas páginas: tocando, em texto, no fim e sem conseguir carregar
const noVideo = async (p) => {
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.locator('.quadro').scrollIntoViewIfNeeded(); await p.click('.quadro'); await p.waitForSelector('.mesa-video'); await p.waitForTimeout(600);
  await p.addStyleTag({ content: '.tocador .avanco .baixado{width:60%!important}' }); // o quanto já baixou muda a cada vez
  await p.locator('.tocador video').evaluate((v) => new Promise((f) => { v.pause(); v.onseeked = f; v.currentTime = 40; })); await p.mouse.move(1, 1); await p.waitForTimeout(400);
  await p.locator('.recado').evaluate((e) => { e.hidden = false; });
};
const noTexto = async (p) => { await p.locator('.recado').evaluate((e) => { e.hidden = true; }); await p.click('.tocador [aria-label="Em texto"]'); await p.hover('.texto-video button >> nth=1'); await p.waitForTimeout(200); };
const noFim = async (p) => { await p.click('.tocador [aria-label="Em texto"]'); await p.locator('.tocador video').evaluate((v) => new Promise((f) => { v.onseeked = f; v.currentTime = 90; })); await p.click('.tocador video'); await p.mouse.move(1, 1); await p.waitForTimeout(500); };
const naFalha = async (p) => {
  await p.route('**/video/*.mp4', (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'nada' }));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.click('.quadro'); await p.waitForSelector('.tocador .falhou'); await p.mouse.move(1, 1); await p.waitForTimeout(300); await p.unroute('**/video/*.mp4');
};
const PASSOS = [['inicio', repouso, true], ['estados', estados, true], ['lista', aLista, false], ['erro', oErro, false], ['video', noVideo, false], ['video-texto', noTexto, false], ['video-fim', noFim, false], ['video-falha', naFalha, false]];

/** A página inteira ou só a lista aberta: atrás dela, a página pode ter parado em alturas diferentes. */
const foto = (p, inteira, path) => (inteira ? p.screenshot({ fullPage: true, path }) : p.locator('dialog.lista[open], .mesa-video').screenshot({ path }));

/** Compara duas capturas. `soltos`: pixels bem diferentes, o que inclui contorno que caiu meio pixel ao lado. `manchas`: dos soltos, os que não têm a mesma cor em nenhum vizinho da outra captura, ou seja, mudança de cor ou de lugar.
 *  `caras`: onde estão as pessoas. O canvas cai em outro ponto da grade, até meio pixel ao lado, então ali vale a cor média de cada quadrado de 24 px: `rostos` conta os que mudaram. */
const compara = (p, x, y, caras = []) => p.evaluate(async ([x, y, caras]) => {
  const le = async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
  const a = await le(x), d = await le(y), w = a.width, h = a.height;
  if (w !== d.width || h !== d.height) return { tamanho: [w, h, d.width, d.height] };
  const longe = (p, i, q, j) => Math.max(Math.abs(p[i] - q[j]), Math.abs(p[i + 1] - q[j + 1]), Math.abs(p[i + 2] - q[j + 2])) > 32;
  /** a cor do pixel cabe entre as dos vizinhos da outra captura? (contorno suavizado é mistura dos dois lados) */
  const cabe = (p, i, q) => { const px = (i / 4) % w, py = (i / 4 - px) / w; for (const k of [0, 1, 2]) { let min = 255, max = 0; for (let v = Math.max(0, py - 1); v <= Math.min(h - 1, py + 1); v++) for (let u = Math.max(0, px - 1); u <= Math.min(w - 1, px + 1); u++) { const c = q[(v * w + u) * 4 + k]; if (c < min) min = c; if (c > max) max = c; } if (p[i + k] < min - 32 || p[i + k] > max + 32) return false; } return true; };
  let soltos = 0, manchas = 0, rostos = 0; const onde = [], pessoa = new Uint8Array(w * h), N = 24;
  for (const [x0, y0, x1, y1] of caras) for (let v = Math.max(0, y0); v < Math.min(h, y1); v++) pessoa.fill(1, v * w + Math.max(0, x0), v * w + Math.min(w, x1));
  const media = (q, u, v, k) => { let t = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) t += q[((v + j) * w + u + i) * 4 + k]; return t / (N * N); };
  for (let v = 0; v + N <= h; v += N) for (let u = 0; u + N <= w; u += N) if (pessoa[v * w + u] && [0, 1, 2].some((k) => Math.abs(media(a.data, u, v, k) - media(d.data, u, v, k)) > 32)) rostos++;
  for (let i = 0; i < a.data.length; i += 4) if (!pessoa[i / 4] && longe(a.data, i, d.data, i)) { soltos++; if (!cabe(a.data, i, d.data) || !cabe(d.data, i, a.data)) { manchas++; if (onde.length < 8) onde.push([(i / 4) % w, Math.floor(i / 4 / w)].join()); } }
  return { soltos, parte: Number((soltos / (w * h)).toFixed(5)), manchas, rostos, onde };
}, [x.toString('base64'), y.toString('base64'), caras]);
/** Os retângulos das pessoas, em pixels da captura de página inteira, com a folga do cabelo. */
const ondeCaras = (p) => p.evaluate(() => { const mesa = document.querySelector('.mesa-video')?.getBoundingClientRect(), x0 = mesa?.left ?? 0, y0 = mesa?.top ?? -scrollY; return [...document.querySelectorAll(mesa ? '.mesa-video .cara' : '.lp :is(.rosto,.cara)')].map((e) => { const r = e.getBoundingClientRect(), f = r.width * 0.1, k = devicePixelRatio; return [r.left - x0 - f, r.top - y0 - f, r.right - x0 + f, r.bottom - y0 + f].map((v) => Math.round(v * k)); }); });

/** O que o filtro ainda estragaria: cor pintada por CSS, SVG escuro e texto escuro, à vista e sem filtro nosso. */
const audita = (p) => p.evaluate(() => {
  window.filtro = false; // aqui a leitura é de verdade
  const sobras = [], g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const cor = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
  const tinta = ([r, v, a]) => Math.max(r, v, a) < 24;
  const nome = (e) => `${e.closest('section,dialog,header,footer')?.id || ''} ${e.parentElement?.className?.baseVal ?? e.parentElement?.className ?? ''} > ${e.tagName.toLowerCase()}.${e.className?.baseVal ?? e.className}`;
  const filtrado = (e) => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).filter !== 'none') return true; return false; };
  for (const e of document.querySelectorAll('.lp, .lp *')) {
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('defs')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || filtrado(e) || e.matches('.so-leitor,.so-leitor *,.pular')) continue;
    if (document.querySelector('dialog[open]') && !e.closest('dialog')) continue;
    for (const parte of [null, '::before', '::after']) {
      const s = getComputedStyle(e, parte); if (parte && (s.content === 'none' || s.content === 'normal' || s.filter !== 'none')) continue;
      const f = cor(s.backgroundColor); if (f[3] > 0 && !tinta(f)) sobras.push(`fundo ${s.backgroundColor}: ${nome(e)}${parte ?? ''}`);
      if (s.backgroundImage !== 'none') sobras.push(`imagem ${s.backgroundImage.slice(0, 30)}: ${nome(e)}${parte ?? ''}`);
      const m = s.boxShadow.match(/^(\w+\([^)]*\))/); if (m && !tinta(cor(m[1]))) sobras.push(`sombra ${s.boxShadow}: ${nome(e)}${parte ?? ''}`);
      if (!parte && parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') { const c = cor(s.borderTopColor); if (c[3] && !tinta(c)) sobras.push(`borda ${s.borderTopWidth}: ${nome(e)}`); }
    }
    const s = getComputedStyle(e), escura = (c) => { const x = cor(c); return x[3] > 0 && Math.max(x[0], x[1], x[2]) < 110; };
    if (e.matches('path,circle,ellipse,rect,line')) { if (s.fill !== 'none' && escura(s.fill)) sobras.push(`svg cheio: ${nome(e)}`); if (s.stroke !== 'none' && escura(s.stroke)) sobras.push(`svg traço: ${nome(e)}`); }
    else if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && escura(s.color)) sobras.push(`texto ${s.color}: ${nome(e)}`);
    if (e.matches('input[type=checkbox]')) sobras.push('caixa de marcar');
  }
  window.filtro = true;
  return [...new Set(sobras)];
});
/** Sobras conhecidas: divisórias finas (na ficha, na lista e na planilha), a régua (tinta sobre cor acesa), a seta clara do campo de seleção e as caixas de marcar do navegador. */
const ACEITAS = /^borda 1px: .*(linha|fim|tr|dentro|section|td)|^imagem url\("data:image\/svg|^caixa de marcar$/;

try {
  // ---------- 0. perceber
  const guarda = () => { if (!localStorage.getItem('coops.tema')) localStorage.setItem('coops.tema', 'claro'); };
  const s = await abre({ filtro: true, antes: guarda, userAgent: SAMSUNG, viewport: { width: 390, height: 844 }, hasTouch: true });
  let e = await estado(s);
  confere('com o filtro: escura e resistente, sem botão, mesmo com a clara salva, sem piscar', resistente(e) && e.salvo === 'claro' && e.vistos.join() === 'escuro+filtro', JSON.stringify(e));
  const face = () => s.locator('.pessoa.meio .rosto canvas').evaluate((c) => c.toDataURL());
  const quieta = await face(); await s.tap('.pessoa.meio .rosto'); await s.waitForTimeout(400);
  confere('a pessoa em canvas continua viva', (await face()) !== quieta);
  await s.evaluate(() => { window.filtro = false; }); await volta(s); e = await estado(s);
  confere('filtro desligado: ao voltar à aba, a página volta à clara salva', normal(e, 'claro') && e.salvo === 'claro', JSON.stringify(e));
  await s.evaluate(() => { window.filtro = true; }); await volta(s); e = await estado(s);
  confere('filtro religado: volta a resistir', resistente(e) && e.salvo === 'claro', JSON.stringify(e));
  await s.context().close();
  const o = await abre({ filtro: true, viewport: { width: 390, height: 844 } });
  confere('vale para qualquer navegador', resistente(await estado(o)));
  await o.goto(BASE + '/entrar'); await o.waitForSelector('input'); await o.click('a[href="/"]'); await o.waitForSelector('.lp .pessoa'); await o.waitForTimeout(700);
  confere('do login para a landing, por dentro: também percebe', resistente(await estado(o)));
  await o.goBack(); await o.waitForSelector('input'); await o.waitForTimeout(500);
  confere('ao sair, nada fica na plataforma', await o.evaluate(() => !document.documentElement.matches('[data-tema],[data-filtro],[data-espera]')));
  await o.context().close();
  const lento = await abre({ userAgent: SAMSUNG, viewport: { width: 390, height: 844 }, antes: () => { const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set() {} }); } });
  confere('sem resposta da detecção, a página aparece assim mesmo', normal(await estado(lento), 'claro'), JSON.stringify(await estado(lento)));
  await lento.context().close();

  // ---------- a lista de espera abre presa à tela e devolve a página onde estava, pelos três botões
  for (const [w, reducedMotion] of [[390, 'no-preference'], [390, 'reduce'], [1280, 'no-preference'], [1280, 'reduce']]) {
    const l = await abre({ filtro: true, viewport: { width: w, height: 844 }, reducedMotion });
    for (const [nome, botao, alvo] of [['abertura', '.abertura .acoes button', '.abertura'], ['barra', '.barra .btn', '#iniciativas'], ['convite', '#convite .btn', '#convite .btn']]) {
      await l.locator(alvo).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await l.waitForTimeout(500);
      const y = () => l.evaluate(() => Math.round(scrollY)), antes = await y();
      await l.click(botao); await l.waitForTimeout(1000);
      const aberta = await l.locator('dialog[open]').evaluate((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(scrollY), pe: Math.round(innerHeight - r.bottom), topo: Math.round(r.top), fixa: getComputedStyle(e).position }; });
      await l.click('.fecha button'); await l.waitForTimeout(800); const depois = await y();
      confere(`${w} ${reducedMotion} ${nome}: a lista abre no pé da tela e a página não rola`, aberta.y === antes && depois === antes && Math.abs(aberta.pe) <= 1 && aberta.topo >= 0 && aberta.fixa === 'fixed', JSON.stringify({ antes, aberta, depois }));
    }
    await l.context().close();
  }

  // ---------- 1. igual à versão escura
  for (const [w, tela] of [[390, { hasTouch: true }], [1280, {}]]) {
    const geral = { viewport: { width: w, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 2, ...tela };
    const n = await abre({ ...geral, colorScheme: 'dark' }), r = await abre({ ...geral, filtro: true });
    await n.addStyleTag({ content: '.lp .luz{display:none!important}' }); // sem o botão, como na resistente
    const sobras = new Set();
    for (const [nome, faz, inteira] of PASSOS) {
      await faz(n); await faz(r);
      const c = await compara(n, await foto(n, inteira), await foto(r, inteira, `${S}${nome}-${w}.png`), inteira || nome === 'video-fim' ? await ondeCaras(n) : []);
      confere(`${w} ${nome}: igual à escura`, c.manchas < 20 && c.rostos === 0 && c.parte < 0.005, JSON.stringify(c)); if (process.env.DETALHE) console.log('     ', JSON.stringify(c));
      (await audita(r)).forEach((x) => sobras.add(x));
    }
    // ---------- 2. nada para o filtro estragar
    const ruins = [...sobras].filter((x) => !ACEITAS.test(x));
    confere(`${w}: nenhuma cor à mercê do filtro`, ruins.length === 0, '\n  ' + ruins.join('\n  ')); if (process.env.DETALHE) console.log('      aceitas:', [...sobras].filter((x) => ACEITAS.test(x)));
    await n.context().close(); await r.context().close();
  }

  // ---------- 3. com um filtro de verdade agindo
  for (const w of [390, 1280]) {
    const p = await abre({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', filtro: true });
    // o Chromium só escurece página que se diz clara
    await p.addStyleTag({ content: ':root[data-tema][data-filtro]{color-scheme:light!important}' });
    for (const [nome, faz, inteira] of PASSOS) {
      const par = async () => { const path = `${S}forcado-${nome}-${w}.png`, tira = (path) => (inteira ? p.screenshot({ path }) : foto(p, false, path)), a = await tira(); await forca(p, true); await p.waitForTimeout(200); const d = await tira(path); await forca(p, false); await p.waitForTimeout(100); return [a, d]; };
      await faz(p); const [a, d] = await (inteira ? naAltura(p, par) : par()), c = await compara(p, a, d);
      confere(`${w} ${nome}: com a página recolorida, as cores continuam`, /* sobra a marca das caixas de marcar */ c.manchas < 500, JSON.stringify(c)); if (process.env.DETALHE) console.log('     ', JSON.stringify(c));
    }
    await p.context().close();
  }
  // a prova de que o escuro forçado age: na versão escura comum, ele muda muito mais
  const q = await abre({ colorScheme: 'dark', reducedMotion: 'reduce' }); await q.addStyleTag({ content: ':root[data-tema]{color-scheme:light!important}' });
  const [x, y] = await naAltura(q, async () => { const a = await q.screenshot(); await forca(q, true); await q.waitForTimeout(200); return [a, await q.screenshot()]; });
  const c = await compara(q, x, y); confere('na escura comum, o mesmo teste estraga as cores', c.manchas > 10000, JSON.stringify(c)); if (process.env.DETALHE) console.log('     ', JSON.stringify(c));
  await q.context().close();
} catch (e) { console.error('FALHOU', e.message.split('\n')[0], e.stack?.split('\n').find((l) => l.includes('landing-filtro'))); errors.push('fail'); }
console.log('ERROS:', errors.length ? errors : 'nenhum');
await b.close();
process.exit(errors.length ? 1 : 0);
