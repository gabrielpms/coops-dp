// Abertura de detalhes (docs/iniciativas/abertura-de-detalhes): suposições, participantes e a seção de /ds abrem na carta em foco.
// O texto longo está em iniciativas-textos-trava.mjs, e os comentários do registro, em eventos-flow.mjs e acertos-perfil.mjs.
// Os números entre parênteses são os critérios de aceite. Capturas: SHOTS=/pasta.
import { readdirSync } from 'node:fs';
import { ate, BASE, cabe, comMesa, confere, db, dona, foto, joana, pr, R, roda, url } from './apoio/iniciativas.mjs';

// O /ds comum é vazio no servidor de produção, o que os roteiros usam: o conteúdo está no endereço longo, app/ds-<token>.
const DS = `${BASE}/${readdirSync(new URL('../app/', import.meta.url)).find((n) => n.startsWith('ds-'))}`;
const F = '.coops-focus', NOMES = ['Bruno Sá', 'Rafael Nunes', 'Lívia Monteiro', 'Beatriz Albuquerque Fontes de Vasconcelos', 'Caio Prado', 'Ana Reis'];
const foco = (p) => p.locator(F);
/** Onde está cada coisa da página: abrir um detalhe não pode mudar nada disto. */
const lugares = (p) => p.evaluate(() => JSON.stringify([scrollY, document.documentElement.scrollHeight, ...[...document.querySelectorAll('h1, .ds-card, .ds-open')].filter((e) => !e.closest('.coops-focus')).map((e) => { const r = e.getBoundingClientRect(); return [e.offsetTop, e.offsetHeight, r.width && e.offsetWidth]; })]));
const inteira = (p) => foco(p).evaluate((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth <= e.clientWidth && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
/** Abre, confere que nada se mexeu e fecha dos três jeitos, com o foco de volta ao botão. */
async function abreEFecha(p, nome, botao) {
  const antes = await lugares(p), abre = async () => { await botao.click(); await foco(p).waitFor(); await p.waitForTimeout(500); };
  await abre(); confere(`(1) ${nome}: nada muda de lugar e o foco entra na carta`, await lugares(p) === antes && await foco(p).evaluate((e) => e.contains(document.activeElement)));
  for (const [como, fecha] of [['Esc', () => p.keyboard.press('Escape')], ['Fechar', () => foco(p).locator('[aria-label="Fechar"]').click()], ['clique fora', () => p.mouse.click(4, 4)]]) {
    if (!(await foco(p).count())) await abre();
    await fecha(); await p.waitForTimeout(80); const anima = await foco(p).evaluate((e) => e.style.animation).catch(() => ''); await foco(p).waitFor({ state: 'detached' });
    confere(`(1) ${nome}: ${como} fecha com a animação de volta, e o foco volta ao botão`, `${/coopsFocusOut/.test(anima)} ${await botao.evaluate((e) => e === document.activeElement)}`, 'true true');
  }
}
/** Altura que responde ao toque no meio do botão, em px, contando a área invisível em volta. */
const toque = (botao) => botao.evaluate((e) => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2; let n = 0; for (let y = r.top - 20; y < r.bottom + 20; y++) if (e.contains(document.elementFromPoint(x, y))) n++; return n; });

async function suposicoes() {
  const SUP = ['Primeira suposição, sobre quem abre a conta. '.repeat(8).trim(), ...Array.from({ length: 7 }, (_, k) => `Suposição ${k + 2}: ${'o contexto não dizia, e o agente supôs. '.repeat(6).trim()}`)];
  const x = await comMesa('Parecer'), sem = await comMesa('Sem suposições');
  for (const [id, s] of [[x.id, SUP], [sem.id, []]]) await db.agentRun.create({ data: { initiativeId: id, status: 'DONE', state: { steps: [], files: {}, results: { ...R, rotear: { ...R.rotear, suposicoes: s } } }, createdById: 'x' } });
  await dona.api('POST', `${x.i}/close`, { outcome: 'ENTREGUE', note: '', result: 'CEDO' });
  for (const [quem, w] of [['manager', dona], ['IC', joana]]) {
    const p = await w.aba(), tag = p.locator('.ds-open:has-text("Suposições do agente")'); await p.goto(url(x.id, 'analise'));
    confere(`(5) ${quem}, encerrada: a tag traz a quantidade`, await tag.innerText(), 'Suposições do agente · 8'); await foto(p, `suposicoes-tag-${quem}`, false);
    await abreEFecha(p, `${quem}, suposições`, tag); await tag.click(); await p.waitForTimeout(500);
    confere(`(2) ${quem}: todas, na ordem do agente, sem outro botão`, `${JSON.stringify(await foco(p).locator('li > span').allInnerTexts()) === JSON.stringify(SUP)} ${await foco(p).locator('button').count()}`, 'true 1'); await foto(p, `suposicoes-${quem}`, false);
    for (const larg of [1280, 390]) { await p.setViewportSize({ width: larg, height: 844 }); await p.waitForTimeout(200); confere(`(6) ${quem}, ${larg} px: a carta cabe`, await inteira(p) && await cabe(p)); }
    await foto(p, `suposicoes-${quem}-390`, false);
    confere(`(2) ${quem}: o longo rola dentro da carta, com o Fechar à vista`, await foco(p).evaluate((e) => { e.scrollTop = e.scrollHeight; const r = e.querySelector('.coops-x').getBoundingClientRect(); return e.scrollTop > 0 && e.contains(document.elementFromPoint(r.left + 20, r.top + 20)); }));
    await p.keyboard.press('Escape'); await foco(p).waitFor({ state: 'detached' }); confere(`(6) ${quem}: a tag tem 44 px de toque`, await toque(tag) >= 44); await foto(p, `suposicoes-tag-${quem}-390`, false);
    await tag.click(); await foco(p).locator('a:text-is("Ver o contexto na mesa →")').click(); await p.waitForURL('**/mesa');
    await p.goto(url(sem.id, 'analise')); confere(`${quem}: sem suposições não há tag`, await p.locator('.ds-open').count(), 0); await p.close();
  }
}

async function participantes() {
  const gente = []; for (const name of NOMES) gente.push((await db.person.create({ data: { projectId: pr, name } })).id);
  const daqui = await db.person.findMany({ where: { projectId: pr, name: { in: ['Joana Reis', 'Téo Martins'] } } }); const todos = [...gente, ...daqui.map((p) => p.id)];
  const x = await comMesa('Mesa cheia'), linhas = await db.initiativeParticipant.findMany({ where: { initiativeId: x.id } });
  const muda = (add, remove = []) => dona.api('PATCH', `${x.i}/participants`, { add, remove });
  await muda(todos.slice(0, 6), linhas.map((l) => l.personId).filter((id) => !todos.slice(0, 6).includes(id)));
  const p = await joana.aba(), mais = p.locator('.co-team .ds-open'), nomes = () => foco(p).locator('li').allInnerTexts();
  await p.goto(url(x.id, 'mesa')); confere('(3) com 6 participantes não há "e mais"', `${await p.locator('.co-team li').count()} ${await mais.count()}`, '6 0');
  await muda(todos.slice(6)); await p.reload(); confere('(3) com 8, "e mais 2"', `${await mais.innerText()} | ${await mais.getAttribute('aria-label')}`, 'e mais 2 | e mais 2: ver todos os participantes'); await foto(p, 'participantes-faixa', false);
  await abreEFecha(p, 'participantes', mais); await mais.click(); await p.waitForTimeout(500);
  confere('(2) todos aparecem, com o número no título', `${(await nomes()).sort().join()} | ${await foco(p).getAttribute('aria-label')}`, `${[...NOMES, 'Joana Reis', 'Téo Martins'].sort().join()} | 8 pessoas na mesa`); await foto(p, 'participantes', false);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200); confere('(6) 390 px: a carta cabe, em uma coluna', await inteira(p) && await cabe(p) && await foco(p).locator('li').evaluateAll((l) => new Set(l.map((e) => Math.round(e.getBoundingClientRect().left))).size === 1)); await foto(p, 'participantes-390', false);
  await p.keyboard.press('Escape'); await foco(p).waitFor({ state: 'detached' }); confere('(6) "e mais" tem 44 px de toque', await toque(mais) >= 44);
  // três pessoas saem da mesa, e a atualização da tela (pedida ao abrir "Finalizar iniciativa") chega com a carta aberta
  await p.setViewportSize({ width: 1280, height: 900 }); await muda([], todos.slice(5));
  await p.route((u) => u.searchParams.has('_rsc'), async (r) => { const q = await r.fetch().catch(() => null); await new Promise((ok) => setTimeout(ok, 2500)); if (q) await r.fulfill({ response: q }).catch(() => {}); else await r.abort().catch(() => {}); });
  await p.click('button:text-is("Finalizar iniciativa")'); await p.locator('.coops-sheet').waitFor(); await p.keyboard.press('Escape'); await p.locator('.coops-sheet').waitFor({ state: 'detached' }); await mais.click(); confere('(preparo: a carta abriu com a lista de antes)', (await nomes()).length, 8);
  confere('a carta continua aberta e mostra a lista nova, mesmo com 5', await ate(async () => (await nomes()).length === 5) && await foco(p).getAttribute('aria-label') === '5 pessoas na mesa'); await p.keyboard.press('Escape'); await foco(p).waitFor({ state: 'detached' }); confere('sem o botão na tela, o foco vai para a faixa', await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Participantes'); await p.unrouteAll({ behavior: 'ignoreErrors' });
  await muda(todos.slice(5)); await dona.api('POST', `${x.i}/close`, { outcome: 'CANCELADA', note: '' });
  for (const [quem, w] of [['manager', dona], ['IC', joana]]) { const q = await w.aba(); await q.goto(url(x.id, 'mesa')); await q.locator('.co-team .ds-open').click(); confere(`(5) ${quem}, encerrada: também abre`, await foco(q).locator('h2').innerText(), '8 pessoas participaram'); await q.close(); }
  await p.close();
}

async function ds() {
  const p = await dona.aba(); await p.goto(DS); const s = p.locator('#como-os-detalhes-abrem'); await s.scrollIntoViewIfNeeded();
  for (const [nome, botao, titulo] of [['tag', s.locator('.ds-open:has-text("Designer II")').first(), 'Designer II'], ['suposições', s.locator('.ds-open:has-text("Suposições")'), 'Suposições do agente'], ['texto', s.locator('.ds-open:has-text("e mais 3")'), '9 pessoas na mesa'], ['LongText', s.locator('.ds-open[aria-label^="Ver tudo:"]'), 'Quem abre a conta: a própria pessoa ou alguém por ela?'], ['Card', s.locator('button.ds-card'), 'Usabilidade']]) {
    await botao.click(); confere(`(7) /ds, ${nome}: o exemplo abre`, await foco(p).locator('h2').innerText(), titulo); await p.waitForTimeout(450); await foto(p, `ds-${nome}`, false); await p.keyboard.press('Escape'); await foco(p).waitFor({ state: 'detached' }); confere(`(7) /ds, ${nome}: o foco volta`, await botao.evaluate((e) => e === document.activeElement));
  }
  const menu = p.locator('.ds-nav-g'), busca = p.locator('#ds-search'), visiveis = () => p.locator('.ds-nav-g a:visible').count(), total = await visiveis();
  confere('(7) o menu lateral fica aberto', await menu.count() === 4 && total === await p.locator('.ds-nav-g a').count()); await busca.fill('detalhes'); confere('(7) e a busca filtra', `${await visiveis()} ${await p.locator('.ds-nav-g:visible').count()}`, '1 1'); await busca.fill(''); confere('(7) apagar a busca traz tudo de volta', await visiveis(), total);
  if (process.env.SHOTS) for (const w of [1280, 390]) { await p.setViewportSize({ width: w, height: 900 }); await s.screenshot({ path: `${process.env.SHOTS}/ds-secao-${w}.png` }); }
  await p.setViewportSize({ width: 390, height: 844 }); confere('(6) /ds em 390 px não rola para o lado', await cabe(p)); await p.close();
}

await roda({ suposicoes, participantes, ds });
