// Versão clara e escura da landing: segue o aparelho, troca no botão, guarda a escolha e não chega à plataforma.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? '/tmp/coops-tema-';
const BASE = process.env.BASE ?? 'http://localhost:3000';
const b = await chromium.launch();
const errors = [];
const confere = (nome, ok, extra = '') => { console.log(ok ? 'ok   ' : 'FALHA', nome, ok ? '' : extra); if (!ok) errors.push(nome); };
const abre = async (opcoes = {}, antes) => {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes })).newPage();
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  // tudo que o fundo da abertura foi desde que apareceu: uma cor só quer dizer que a página não piscou
  await p.addInitScript(() => { window.fundos = []; const ve = () => { const e = document.querySelector('.lp .abertura'); if (e && e.offsetParent) { const c = getComputedStyle(e).backgroundColor; if (window.fundos.at(-1) !== c) window.fundos.push(c); } requestAnimationFrame(ve); }; ve(); });
  if (antes) await p.addInitScript(antes);
  await vai(p);
  return p;
};
const vai = async (p, onde = '/') => { await p.goto(BASE + onde); if (onde === '/') { await p.waitForSelector('.lp .pessoa'); await p.waitForTimeout(500); } };
const CLARO = 'rgb(183, 166, 255)', ESCURO = 'rgb(48, 28, 98)';
const tela = (p) => p.evaluate(() => ({
  foco: document.activeElement?.className, listaAberta: !!document.querySelector('dialog[open]'),
  fundos: window.fundos, esquema: getComputedStyle(document.documentElement).colorScheme, tema: document.documentElement.dataset.tema ?? null,
  topo: document.querySelector('meta[name=theme-color]')?.content.toUpperCase(), aceita: document.querySelector('meta[name=color-scheme]')?.content ?? null,
  botoes: [...document.querySelectorAll('.luz')].map((x) => x.getAttribute('aria-label')), icone: [...document.querySelectorAll('.topo .luz svg')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.classList[0]).join(),
}));
const eh = (t, escuro) => t.fundos.at(-1) === (escuro ? ESCURO : CLARO) && t.esquema.includes(escuro ? 'dark' : 'light') && t.topo === (escuro ? '#301C62' : '#B7A6FF') && t.aceita === 'light dark'
  && t.botoes.length === 2 && t.botoes.every((n) => n === `Usar a versão ${escuro ? 'clara' : 'escura'}`) && t.icone === (escuro ? 'sol' : 'lua');
const confereTema = async (nome, p, escuro, semPiscar) => { const t = await tela(p); confere(nome, eh(t, escuro) && (!semPiscar || t.fundos.length === 1), JSON.stringify(t)); };
const luz = '.topo .luz';
try {
  const claro = await abre({ colorScheme: 'light' });
  await confereTema('aparelho claro: abre na clara', claro, false, true);
  await claro.emulateMedia({ colorScheme: 'dark' }); await claro.waitForTimeout(150);
  await confereTema('sem escolha, acompanha o aparelho quando ele muda', claro, true);
  await claro.close();

  const p = await abre({ colorScheme: 'dark' });
  await confereTema('aparelho escuro: abre na escura, sem piscar', p, true, true);
  confere('a lista de espera acompanha', await (async () => { await p.click('.promessa .btn >> nth=0'); const c = await p.locator('dialog[open]').evaluate((e) => getComputedStyle(e).backgroundColor); await p.keyboard.press('Escape'); return c === 'rgb(28, 23, 48)'; })());
  await p.waitForSelector('dialog[open]', { state: 'detached' }); // com a lista aberta, o botão não recebe o foco
  await p.waitForFunction(() => document.documentElement.style.overflow !== 'hidden'); // o aviso de fechar chega depois e devolve o foco a quem abriu: em máquina cheia, tirava o foco do botão do tema, e o Enter reabria a lista
  await p.focus(luz); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  await confereTema('o botão troca com o teclado', p, false);
  await p.reload(); await p.waitForSelector('.lp .pessoa'); await p.waitForTimeout(500);
  await confereTema('a escolha fica, mesmo com o aparelho no escuro, sem piscar', p, false, true);
  await p.locator('#pessoas').evaluate((e) => e.scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(500);
  await p.click('.barra .luz'); await p.waitForTimeout(100);
  await confereTema('o botão da barra também troca', p, true);

  // ---------- a plataforma continua como era
  const sol = await p.context().newPage(); await sol.goto(BASE + '/entrar'); await sol.waitForSelector('input');
  const plataforma = (x) => x.evaluate(() => ({ tema: document.documentElement.dataset.tema ?? null, esquema: getComputedStyle(document.documentElement).colorScheme, aceita: document.querySelector('meta[name=color-scheme]')?.content ?? null, topo: [...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.content).join() }));
  const intocada = (t) => t.tema === null && t.esquema === 'normal' && t.aceita === null && t.topo === '#0E0E12';
  const direto = await plataforma(sol); confere('login aberto direto não recebe o tema', intocada(direto), JSON.stringify(direto));
  await sol.click('a[href="/"]'); await sol.waitForSelector('.lp .pessoa'); await sol.waitForTimeout(700);
  confere('do login para a landing, por dentro: abre na escura', (await tela(sol)).tema === 'escuro' && (await tela(sol)).topo === '#301C62');
  await sol.goBack(); await sol.waitForSelector('input'); await sol.waitForTimeout(700);
  const volta = await plataforma(sol); confere('ao voltar, o login está como antes', intocada(volta), JSON.stringify(volta));
  await p.context().close();

  // ---------- Samsung Internet sem o filtro: como qualquer outro (com o filtro, veja landing-filtro.mjs)
  const sam = await abre({ colorScheme: 'light', userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/31.0 Chrome/138.0.0.0 Mobile Safari/537.36' });
  await confereTema('Samsung Internet sem filtro: segue o aparelho, sem piscar', sam, false, true);
  await sam.click(luz); await sam.reload(); await sam.waitForSelector('.lp .pessoa'); await sam.waitForTimeout(500);
  await confereTema('Samsung Internet sem filtro: a escolha fica', sam, true, true);
  confere('Samsung Internet sem filtro: a página aparece e nada do modo resistente liga', await sam.evaluate(() => { const r = document.documentElement; return !r.hasAttribute('data-filtro') && !r.hasAttribute('data-espera') && !document.querySelector('.lp canvas'); }));
  await sam.context().close();

  // ---------- navegador que não deixa guardar
  const s = await abre({ colorScheme: 'dark' }, () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqueado'); } }); });
  await confereTema('sem armazenamento: segue o aparelho', s, true, true);
  await s.click(luz); await s.waitForTimeout(100); await confereTema('sem armazenamento: o botão troca', s, false);
  await s.close();

  for (const w of [320, 390, 1280]) {
    const m = await abre({ viewport: { width: w, height: 844 }, colorScheme: 'dark' });
    const c = await m.locator(luz).boundingBox();
    confere(`${w}: botão de 44 px, visível e sem rolagem horizontal`, c.width >= 44 && c.height >= 44 && c.x >= 0 && c.x + c.width <= w && (await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
    await m.screenshot({ path: `${S}${w}.png` }); await m.close();
  }
} catch (e) { console.error('FALHOU', e.message.split('\n')[0], e.stack?.split('\n').find((l) => l.includes('landing-tema'))); errors.push('fail'); }
console.log('ERROS:', errors.length ? errors : 'nenhum');
await b.close();
process.exit(errors.length ? 1 : 0);
