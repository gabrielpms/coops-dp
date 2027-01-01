// Iniciativas sem perder texto e com encerramento de verdade (docs/iniciativas/textos-e-trava-iniciativas/especificacao.md).
// O número no começo de cada checagem é o critério de aceite. Uso, no shell que carregou scripts/ambiente-teste.sh:
//   node e2e/iniciativas-textos-trava.mjs [textos|deck|trava|abas]   (sem nome, roda tudo). Capturas opcionais: SHOTS=/pasta.
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const BASE = process.env.BASE ?? 'http://localhost:3000', SHOTS = process.env.SHOTS, so = process.argv[2], st = Date.now();
const { confere, fim } = placar(), db = new PrismaClient(), b = await chromium.launch(), errors = [];
const AVISO = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.', NOTA = 'textarea[aria-label="Nota sobre este caminho"]';

// ---------- pessoas ----------
async function pessoa(nome, email, viewport = { width: 1280, height: 900 }) {
  const ctx = await b.newContext({ viewport });
  const api = async (method, url, body) => { const r = await ctx.request.fetch(BASE + url, { method, headers: { 'content-type': 'application/json' }, data: body && JSON.stringify(body), maxRedirects: 0 }); return { status: r.status(), d: await r.json().catch(() => ({})) }; };
  if (email) {
    const c = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); // o código do convite é o de lib/invites.ts
    const invite = c ? `${c.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${c.id}`).digest('base64url')}` : undefined;
    const r = await api('POST', '/api/auth/signup', { name: nome, email, password: 'senha-forte-123', role: 'MANAGER', invite });
    if (r.status !== 201) throw new Error(`cadastro de ${nome}: ${r.status} ${JSON.stringify(r.d)}`);
  }
  const aba = async () => {
    const p = esperaPronta(await ctx.newPage()); p.setDefaultTimeout(15_000);
    p.on('pageerror', (e) => errors.push(`pageerror (${nome}) ${e.message.slice(0, 200)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|50[0-9])|ERR_FAILED|ERR_INTERNET/.test(m.text())) errors.push(`console (${nome}) ${m.text().slice(0, 300)}`); });
    return p;
  };
  return { nome, ctx, api, aba };
}
const em = (n) => `tt-${n}${st}@x.com`;
const dona = await pessoa('Marina Alves', em('marina'));
const pr = (await dona.api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'], invites: [{ name: 'Joana Reis', email: em('joana'), position: 'IC' }] })).d.project.id;
const joana = await pessoa('Joana Reis', em('joana')), fora = await pessoa('Olavo de Fora', em('fora')), anon = await pessoa('sem sessão');
await fora.api('POST', '/api/projects', { name: 'Outra Casa', segment: 'Saúde', skills: ['Pesquisa'] });

// ---------- iniciativas prontas ----------
const nova = async (product) => (await dona.api('POST', `/api/projects/${pr}/initiatives`, { product, problem: 'Muita gente abandona o cadastro.' })).d.initiative.id;
const url = (id, tela = '') => `${BASE}/p/${pr}/iniciativas/${id}${tela && `/${tela}`}`;
const duvidas = (id) => db.agentDoubt.findMany({ where: { initiativeId: id }, orderBy: { position: 'asc' } });
/** Mesa aberta, momento identificado e um deck jogado. */
async function comMesa(product) {
  const id = await nova(product), i = `/api/initiatives/${id}`;
  for (const d of await duvidas(id)) { await dona.api('POST', `${i}/doubts/${d.id}/messages`, { text: 'Pessoas abrindo a primeira conta.' }); await dona.api('POST', `${i}/doubts/${d.id}/resolve`); }
  for (const [rota, body] of [['table'], ['moment'], ['plays', { toolId: 'jtbd' }]]) { const r = await dona.api('POST', `${i}/${rota}`, body); if (r.status > 201) throw new Error(`${rota}: ${r.status}`); }
  await dona.api('PUT', `${i}/context/METRICAS`, { text: 'Taxa de conclusão', links: ['https://exemplo.com/painel'] });
  const play = await db.toolPlay.findFirst({ where: { initiativeId: id }, include: { cards: { orderBy: { position: 'asc' } } } });
  return { id, i, play: play.id, cards: play.cards.map((c) => c.id) };
}
const finaliza = (x, note = '') => dona.api('POST', `${x.i}/close`, { outcome: 'ENTREGUE', note, result: 'CEDO' });
const proxima = async (p) => { await p.click('.coops-sheet button:text-is("Próxima")'); await p.waitForTimeout(600); };
const reabre = (x) => dona.api('DELETE', `${x.i}/close`);
const carta = (id) => db.responseCard.findUnique({ where: { id } });
const ate = async (f, ms = 8000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 80)); } while (Date.now() - t < ms); return v; };
const foto = (p, nome, inteira = false) => (SHOTS ? p.waitForTimeout(700).then(() => p.screenshot({ path: `${SHOTS}/${nome}.png`, fullPage: inteira })) : null);
const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const fora_do_ar = async (p) => { const barra = (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()); await p.route('**/api/**', barra); return () => p.unroute('**/api/**', barra); };
const enche = (n, fim_) => { let t = ''; for (let k = 1; t.length < n; k++) t += `Trecho ${k} do que sabemos sobre quem abre a conta. `; return `${t.slice(0, n - fim_.length - 1)} ${fim_}`; };
const mcp = async (token, id) => { const r = await fetch(`${BASE}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'obter_briefing', arguments: { iniciativaId: id } } }) }); const d = await r.json(); return (d.result?.content ?? []).map((c) => c.text).join('\n'); };

// ---------- 1 a 4 · respostas inteiras ----------
async function textos() {
  const token = (await joana.api('POST', '/api/me/integrations/mcp', { name: 'Teste' })).d.token, p = await joana.aba();
  const id = await nova('Abertura de conta'), LONGO = enche(2000, 'ULTIMAPALAVRA'), folha = p.locator('.coops-sheet');
  const explica = async (texto) => { await p.fill('#conf-reply', texto); await gravando(p, '/messages', () => p.click('button:text-is("Enviar")')); await p.waitForFunction(() => document.querySelector('#conf-reply')?.value === ''); await p.waitForFunction((t) => [...document.querySelectorAll('.ag-msg')].at(-1)?.textContent.includes(t), texto.slice(-13)); return p.locator('.ag-msg').last().innerText(); };
  const resolve = async () => { await gravando(p, '/resolve', () => p.click('button:text-is("Sim, resolver dúvida")')); await folha.waitFor({ state: 'detached' }); };
  await p.goto(url(id)); await p.locator('button:text-is("Responder")').first().click();
  confere('1 · o "Entendi assim" traz os 2.000 caracteres', (await explica(LONGO)).includes(LONGO)); await foto(p, 'textos-entendi-longo');
  await resolve(); await ate(async () => (await p.locator('button:text-is("Responder")').count()) === 1);
  await p.locator('button:text-is("Responder")').first().click(); await explica('Primeiro: quem abre pelo celular');
  let agente = await explica('Segundo: quem desiste no RG'); confere('2 · o "Entendi assim" mostra as duas, em ordem', agente, /Primeiro: quem abre pelo celular\.\s+Segundo: quem desiste no RG\. Entendi certo\?$/); await foto(p, 'textos-entendi-duas');
  await resolve(); await p.reload();
  await gravando(p, '/resolve', () => p.locator('button:text-is("Reabrir dúvida")').nth(1).click()); await p.click('button:text-is("Responder")');
  agente = await explica('Terceiro: quem liga na central'); confere('2 · reabrir e explicar de novo mantém o que já foi dito', agente, /Primeiro.*\s+Segundo.*\s+Terceiro/); await resolve();
  const botao = p.locator('button[aria-label^="Ver tudo:"]'), longo = p.locator('.ds-long-text').first();
  confere('4 · conferência: só o resumo longo tem "Ver tudo"', await ate(async () => (await botao.count()) === 1)); await foto(p, 'textos-conferencia', true);
  await gravando(p, '/table', () => p.click('button:text-is("Isso mesmo, abrir a mesa")')); await p.waitForURL('**/mesa'); await botao.waitFor();
  const foco = p.locator('.coops-focus'), inteiro = foco.locator('.ds-long-full'), noBotao = () => botao.evaluate((e) => e === document.activeElement);
  const fechou = async (como) => { await como(); await foco.waitFor({ state: 'detached' }); return noBotao(); }, abriu = async (como) => { await como(); await foco.waitFor(); await p.waitForTimeout(500); };
  const altura = async () => (await longo.boundingBox()).height, recolhido = await altura(); await botao.focus(); await abriu(() => p.keyboard.press('Enter'));
  confere('1 · mesa: "Ver tudo" mostra o texto inteiro na carta em foco, até a última palavra', (await inteiro.innerText()).includes(LONGO) && await inteiro.evaluate((e) => e.scrollHeight <= e.clientHeight + 1) && await foco.evaluate((e) => { e.scrollTop = e.scrollHeight; const f = e.querySelector('.ds-long-full').getBoundingClientRect(), r = e.getBoundingClientRect(); return f.bottom <= r.bottom; }));
  confere('4 · abre pelo teclado, com a pergunta como título e o foco dentro; nada muda de lugar na mesa', recolhido < 200 && await altura() === recolhido && await foco.getAttribute('aria-label') === (await botao.getAttribute('aria-label')).replace('Ver tudo: ', '') && await foco.evaluate((e) => e.contains(document.activeElement)) && !(await foco.locator('button:not([aria-label="Fechar"])').count())); await foto(p, 'textos-mesa-aberta');
  confere('4 · Esc fecha e o foco volta ao botão', await fechou(() => p.keyboard.press('Escape')));
  await abriu(() => longo.click({ force: true, position: { x: 10, y: 10 } })); confere('4 · tocar no trecho cortado abre a mesma carta; Fechar devolve o foco', await fechou(() => foco.locator('button[aria-label="Fechar"]').click()));
  await abriu(() => p.keyboard.press('Space')); confere('4 · clique fora fecha e devolve o foco', await fechou(() => p.mouse.click(5, 5)));
  for (const w of [1280, 390]) { await p.setViewportSize({ width: w, height: 844 }); for (const tela of ['', 'mesa']) { await p.goto(url(id, tela)); await botao.first().waitFor(); const antes = await cabe(p); await abriu(() => botao.first().click()); confere(`4 · sem rolagem lateral em ${w} px (${tela || 'conferência'})`, antes && await cabe(p) && await foco.evaluate((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth <= e.clientWidth && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })); await foto(p, `textos-${tela || 'conferencia'}-${w}`); } }
  let brief = await mcp(token, id); confere('1 · o briefing do conector traz o texto inteiro', brief.includes(LONGO)); confere('2 · o briefing traz as três explicações, em ordem', brief, /Primeiro: quem abre pelo celular\.\s+Segundo: quem desiste no RG\.\s+Terceiro: quem liga na central\./);

  // 3 · dado gravado pela regra de antes (lib/agentStub.ts em 5ba071a): 277 caracteres da última resposta
  const velho = await comMesa('Pix agendado'), antiga = `${enche(1200, 'FIMDAANTIGA')}\n\nSegundo parágrafo.`, resposta = (t) => { const f = t.trim().replace(/\s+/g, ' '), c = f.length > 280 ? `${f.slice(0, 277)}…` : f; return `Entendi assim: ${c.endsWith('.') ? c : `${c}.`} Entendi certo?`; }, resumo = (t) => t.replace(/^Entendi assim:\s*/, '').replace(/\s*Entendi certo\?$/, '');
  const PROPRIO = 'Ainda não sabemos quem mais é afetado…', [d1, d2] = await duvidas(velho.id);
  for (const [d, falas] of [[d1, ['Uma explicação anterior.', antiga]], [d2, [PROPRIO]]]) {
    await db.agentMessage.deleteMany({ where: { doubtId: d.id } });
    for (const [k, t] of falas.entries()) await db.agentMessage.createMany({ data: [{ doubtId: d.id, role: 'USER', text: t, createdAt: new Date(st + k * 10) }, { doubtId: d.id, role: 'AGENT', text: resposta(t), createdAt: new Date(st + k * 10 + 1) }] });
    await db.agentDoubt.update({ where: { id: d.id }, data: { resolved: true, summary: resumo(resposta(falas.at(-1))) } });
  }
  const cortado = (await duvidas(velho.id))[0].summary; confere('3 · (preparo: o resumo no banco está cortado)', cortado.endsWith('….') && !cortado.includes('FIMDAANTIGA'));
  for (const tela of ['', 'mesa']) { await p.goto(url(velho.id, tela)); const t = await p.locator('.ds-long-text').allTextContents(); confere(`3 · ${tela || 'conferência'}: a resposta antiga aparece inteira e a que termina em "…" não muda`, t[0] === antiga && t[1] === resumo(resposta(PROPRIO))); }
  brief = await mcp(token, velho.id); confere('3 · briefing: a resposta antiga inteira', brief.includes('FIMDAANTIGA') && brief.includes('Segundo parágrafo.') && brief.includes(PROPRIO) && !brief.includes(cortado));
  confere('3 · nada foi alterado no banco', (await duvidas(velho.id))[0].summary, cortado); await p.close();
}

// ---------- 5 a 7 · deck de resposta com a API fora ----------
async function deck() {
  const x = await comMesa('Cartão virtual'), p = await joana.aba(), [c1, c2] = x.cards;
  const aviso = p.locator('section[role=dialog] [role=alert]'), mini = (n) => p.locator('.s11-mini').nth(n - 1), estado = (n) => mini(n).getAttribute('aria-label'), notas = () => p.click('button[role=tab]:text-is("Suas notas")');
  const abre = async () => { await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.waitForSelector('section[role=dialog]'); }, fecha = async () => { await p.click('button:text-is("Fechar e continuar depois")'); await p.locator('section[role=dialog]').waitFor({ state: 'detached' }); };
  const tenta = () => aviso.locator('button:text-is("Tentar de novo")');
  await p.goto(url(x.id, 'momento')); await abre();
  let volta = await fora_do_ar(p); await p.click('.s11-side-k'); await aviso.waitFor();
  confere('5 · carta pendente: avisa e volta a pendente', `${await estado(1)} | ${await aviso.innerText()}`, /pendente \|.*A decisão do caminho 1.*não foi salva/s); await foto(p, 'deck-decisao-falhou');
  await volta(); await gravando(p, '/response-cards/', () => tenta().click()); confere('5 · "Tentar de novo" grava e o aviso some', await ate(async () => (await carta(c1)).decision === 'KEPT' && !(await aviso.count())));
  await mini(1).click(); volta = await fora_do_ar(p); await p.click('.s11-side-x'); await aviso.waitFor(); confere('5 · carta já na mesa volta para "na mesa", não para pendente', await estado(1), /na mesa/); await volta();
  const erro500 = (r) => r.fulfill({ status: 500, body: 'falhou' }); await p.route('**/api/response-cards/**', erro500); await mini(2).click(); await p.click('.s11-side-k'); confere('5 · erro 500 também avisa', await ate(async () => /caminhos 1 e 2/.test(await aviso.innerText()))); await p.unroute('**/api/response-cards/**', erro500);
  await tenta().click(); confere('5 · as duas gravam na nova tentativa', await ate(async () => (await carta(c1)).decision === 'DISCARDED' && (await carta(c2)).decision === 'KEPT' && !(await aviso.count())));

  await mini(3).click(); await notas(); volta = await fora_do_ar(p); await p.fill(NOTA, 'Levar ao squad na terça'); await p.locator(NOTA).blur(); await aviso.waitFor();
  const marcada = async () => (await p.inputValue(NOTA)) === 'Levar ao squad na terça' && await p.locator('text=NÃO SALVA').isVisible() && await aviso.isVisible();
  confere('6 · a nota fica no campo, marcada como não salva', await marcada()); await foto(p, 'deck-nota-falhou');
  await mini(1).click(); const outra = await p.inputValue(NOTA); await mini(3).click(); confere('6 · trocar de carta não perde nem mistura a nota', outra === '' && await marcada());
  await p.click('button[role=tab]:text-is("Como seguir")'); confere('6 · o aviso segue na outra aba', await aviso.isVisible()); await notas(); confere('6 · trocar de aba não perde', await marcada());
  await fecha(); confere('6 · com o deck fechado, o aviso fica na página', await aparece(p, '.coops-anotice:has-text("A nota do caminho 3")')); await abre(); await mini(3).click(); await notas(); confere('6 · fechar e reabrir o deck não perde', await marcada());
  await p.reload(); await abre(); await mini(3).click(); await notas(); confere('6 · recarregar a página não perde', await marcada());
  await volta(); await p.locator(NOTA).focus(); await gravando(p, '/response-cards/', () => p.locator(NOTA).blur()); confere('6 · conexão de volta: sair do campo grava e o aviso some', await ate(async () => (await carta(x.cards[2])).note === 'Levar ao squad na terça' && !(await aviso.count()) && !(await p.locator('text=NÃO SALVA').count())));
  await p.setViewportSize({ width: 390, height: 844 }); volta = await fora_do_ar(p); await p.fill(NOTA, 'Nota que falhou no celular'); await p.locator(NOTA).blur(); await aviso.waitFor(); confere('6 · em 390 px o aviso está à vista, sem rolagem lateral', await cabe(p) && await aviso.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; })); await foto(p, 'deck-nota-390'); await p.setViewportSize({ width: 1280, height: 900 });

  await p.keyboard.press('Tab'); await volta(); await mini(3).click(); await gravando(p, '/response-cards/', () => p.click('.s11-side-x')); await ate(async () => (await carta(x.cards[2])).decision === 'DISCARDED');
  volta = await fora_do_ar(p); await p.click('button:text-is("Revisar de novo")'); confere('7 · "Revisar de novo" com a API fora avisa e mantém as decisões', await ate(async () => /Não deu para revisar de novo/.test(await aviso.innerText())) && !/pendente/.test(`${await estado(1)}${await estado(2)}${await estado(3)}`)); await foto(p, 'deck-revisar-falhou');
  await volta(); await gravando(p, '/api/plays/', () => p.click('button:text-is("Revisar de novo")')); await p.waitForSelector('text=0 DE 3 REVISADAS'); await mini(3).click(); if (!(await p.locator(NOTA).count())) await notas();
  confere('7 · com sucesso, zera as decisões e mantém a nota não salva', (await p.inputValue(NOTA)) === 'Nota que falhou no celular' && (await db.responseCard.count({ where: { playId: x.play, decision: null } })) === 3 && (await carta(x.cards[2])).note !== null);

  // quem entra depois, na mesma aba do navegador, não vê a nota da Joana
  await p.goto(`${BASE}/hub`); await joana.ctx.request.post(`${BASE}/api/auth/logout`); await joana.ctx.request.post(`${BASE}/api/auth/login`, { data: { email: em('marina'), password: 'senha-forte-123' } });
  await p.goto(url(x.id, 'momento')); confere('6 · outra pessoa na mesma aba não vê a nota não salva', !(await p.locator('.coops-anotice').count()));
  await joana.ctx.request.post(`${BASE}/api/auth/logout`); await joana.ctx.request.post(`${BASE}/api/auth/login`, { data: { email: em('joana'), password: 'senha-forte-123' } }); await p.goto(url(x.id, 'momento')); confere('6 · e ela volta para quem escreveu', await aparece(p, '.coops-anotice:has-text("A nota do caminho 3")')); await p.close();
}

// ---------- 8, 9, 11 e 12 · trava no servidor ----------
async function trava() {
  const x = await comMesa('Limite noturno'), [d] = await duvidas(x.id);
  const anexo = await db.attachment.create({ data: { initiativeId: x.id, kind: 'FLUXO', name: 'tela.png', mime: 'image/png', size: 10, key: `t/${st}`, uploaded: true, uploadedById: 'x' } });
  const run = await db.agentRun.create({ data: { initiativeId: x.id, status: 'QUEUED', state: { steps: [], files: {}, results: {} }, createdById: 'x' } });
  await dona.api('PATCH', `/api/response-cards/${x.cards[0]}`, { decision: 'KEPT', note: 'nota antiga' });
  const juntas = await Promise.all([dona.api('POST', `${x.i}/close`, { outcome: 'ENTREGUE', note: 'da Marina', result: 'CEDO' }), joana.api('POST', `${x.i}/close`, { outcome: 'CANCELADA', note: 'da Joana' })]);
  const fechada = await db.initiative.findUnique({ where: { id: x.id } }), venceu = juntas[0].status === 200 ? 'da Marina' : 'da Joana';
  confere('12 · duas finalizando juntas: uma vale e a outra recebe 409', juntas.map((r) => r.status).sort().join() === '200,409' && fechada.closeNote === venceu && juntas.find((r) => r.status === 409).d.code === 'CLOSED');
  const rotas = [
    ['PUT', `${x.i}/context/METRICAS`, { text: 'mudou', links: [] }], ['DELETE', `${x.i}/context/METRICAS`], ['POST', `${x.i}/attachments`, { kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 10 }], ['POST', `${x.i}/figma`, { kind: 'FLUXO', url: 'https://www.figma.com/design/abc/x' }],
    ['PATCH', `/api/attachments/${anexo.id}`], ['DELETE', `/api/attachments/${anexo.id}`], ['POST', `${x.i}/doubts/${d.id}/messages`, { text: 'mudou' }], ['POST', `${x.i}/doubts/${d.id}/resolve`], ['DELETE', `${x.i}/doubts/${d.id}/resolve`],
    ['POST', `${x.i}/table`], ['POST', `${x.i}/moment`], ['POST', `${x.i}/analysis`], ['POST', `${x.i}/analysis/${run.id}/advance`], ['POST', `${x.i}/plays`, { toolId: 'dados' }], ['DELETE', `/api/plays/${x.play}`], ['PATCH', `/api/response-cards/${x.cards[0]}`, { decision: 'DISCARDED', note: 'mudou' }], ['POST', `${x.i}/close`, { outcome: 'CANCELADA', note: 'mudou' }],
  ];
  const retrato = async () => JSON.stringify(await db.initiative.findUnique({ where: { id: x.id }, include: { contextCards: true, attachments: true, runs: true, doubts: { include: { messages: true } }, plays: { include: { cards: { orderBy: { position: 'asc' } } } } } }));
  const antes = await retrato(), tenta = async (quem, status) => { const erradas = []; for (const [m, u, body] of rotas) { const r = await quem.api(m, u, body); if (r.status !== status || (status === 409 && (r.d.code !== 'CLOSED' || r.d.error !== AVISO))) erradas.push(`${m} ${u} ${r.status} ${JSON.stringify(r.d)}`); } return erradas.join('; '); };
  confere(`8 · manager recebe 409 CLOSED em ${rotas.length} rotas`, await tenta(dona, 409), ''); confere('8 · IC recebe 409 CLOSED nas mesmas', await tenta(joana, 409), '');
  confere('11 · quem é de outro projeto recebe 404', await tenta(fora, 404), ''); confere('11 · sem sessão recebe 401', await tenta(anon, 401), ''); confere('8 · nada mudou no banco', (await retrato()) === antes);
  confere('11 · de fora também não reabre nem joga deck já jogado', [(await fora.api('DELETE', `${x.i}/close`)).status, (await anon.api('DELETE', `${x.i}/close`)).status, (await fora.api('POST', `${x.i}/plays`, { toolId: 'jtbd' })).status].join(), '404,401,404');
  confere('9 · deck já jogado, análise e anexo seguem abrindo', [(await joana.api('POST', `${x.i}/plays`, { toolId: 'jtbd' })).status, (await joana.api('GET', `${x.i}/analysis`)).status, (await joana.api('GET', `/api/attachments/${anexo.id}`)).status].join(), '200,200,302');
  const p = await joana.aba(); await p.goto(url(x.id, 'mesa')); confere('9 · mesa encerrada abre, com "Reabrir" e sem "Analisar"', await p.locator('button:text-is("Reabrir")').isVisible() && !(await p.locator('button:has-text("com o meu Claude")').count())); await foto(p, 'trava-mesa-encerrada', true);
  await p.goto(url(x.id, 'momento')); await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.locator('.s11-mini').first().click(); await p.click('button[role=tab]:text-is("Suas notas")'); confere('9 · deck encerrado abre com a nota, sem deixar editar', (await p.inputValue(NOTA)) === 'nota antiga' && await p.locator(NOTA).evaluate((e) => e.readOnly) && await p.locator('.s11-side-k').isDisabled()); await foto(p, 'trava-deck-encerrado');

  // encerrada antes de abrir a mesa: a conferência leva à mesa, que é onde se reabre
  const cedo = await nova('Sem mesa'); await dona.api('POST', `/api/initiatives/${cedo}/close`, { outcome: 'CANCELADA', note: '' }); await p.goto(url(cedo)); await p.waitForURL('**/mesa');
  confere('9 · encerrada sem mesa abre com "Reabrir"', await aparece(p, 'button:text-is("Reabrir")')); await foto(p, 'trava-sem-mesa', true); await gravando(p, '/close', () => p.click('button:text-is("Reabrir")')); await p.waitForURL((u) => u.pathname.endsWith(cedo)); confere('9 · e, reaberta, volta às dúvidas', await aparece(p, 'button:text-is("Responder")'));
  await reabre(x); const ok = [['PUT', `${x.i}/context/METRICAS`, { text: 'mudou', links: [] }], ['POST', `${x.i}/doubts/${d.id}/messages`, { text: 'mais uma' }], ['POST', `${x.i}/doubts/${d.id}/resolve`], ['POST', `${x.i}/table`], ['POST', `${x.i}/moment`], ['POST', `${x.i}/plays`, { toolId: 'dados' }], ['PATCH', `/api/response-cards/${x.cards[0]}`, { decision: 'DISCARDED' }], ['DELETE', `/api/plays/${x.play}`], ['POST', `${x.i}/close`, { outcome: 'PARCIAL', note: '', result: 'CEDO' }]];
  const volta = []; for (const [m, u, body] of ok) { const r = await joana.api(m, u, body); if (r.status >= 300) volta.push(`${m} ${u} ${r.status} ${JSON.stringify(r.d)}`); } confere('9 · depois de reabrir, tudo volta a gravar', volta.join('; '), ''); await p.close();
}

// ---------- 10 · abas antigas ----------
async function abas() {
  const x = await comMesa('Portabilidade'), p = await joana.aba(), encerrada = () => aparece(p, 'text=/^ENCERRADA ·/'), alerta = p.locator('[role=alert]:not(#__next-route-announcer__)');
  const texto = p.locator('textarea[aria-label="Texto da carta"]');
  await p.goto(url(x.id, 'mesa')); await p.locator('[data-card-id="METRICAS"] button:text-is("Editar")').click(); await texto.fill('Texto que eu estava escrevendo'); await finaliza(x);
  await p.click('button:text-is("Colocar na mesa")'); confere('10 · mesa: avisa e passa a encerrada', await aparece(p, `text=${AVISO}`) && await encerrada()); confere('10 · mesa: o texto digitado continua no campo', await texto.inputValue(), 'Texto que eu estava escrevendo'); await foto(p, 'abas-mesa-aviso');
  await p.locator('.coops-sheet button:text-is("Fechar")').click(); await p.locator('.coops-sheet').waitFor({ state: 'detached' }); await gravando(p, '/close', () => p.click('button:text-is("Reabrir")')); await p.waitForSelector('button:text-is("Finalizar iniciativa")');
  await p.locator('[data-card-id="METRICAS"] button:text-is("Editar")').click(); confere('10 · mesa: depois de reabrir, o texto está lá e grava', await texto.inputValue(), 'Texto que eu estava escrevendo'); await gravando(p, '/context/', () => p.click('button:text-is("Colocar na mesa")')); await p.locator('.coops-sheet').waitFor({ state: 'detached' });
  await p.click('button:text-is("Finalizar iniciativa")'); await p.fill('textarea[aria-label="O que ficou de aprendizado"]', 'Aprendi algo'); await proxima(p); await proxima(p); await p.click('.coops-sheet [role=radio]:text-is("Ainda é cedo")'); await proxima(p); await finaliza(x, 'da Marina'); await p.click('button:text-is("Finalizar")'); confere('10 · finalizar uma já encerrada avisa e guarda o que foi escrito', await aparece(p, `text=${AVISO}`) && await encerrada() && (await p.inputValue('textarea[aria-label="O que ficou de aprendizado"]')) === 'Aprendi algo' && (await db.initiative.findUnique({ where: { id: x.id } })).closeNote === 'da Marina');
  await reabre(x); await p.goto(url(x.id, 'mesa')); await finaliza(x); await p.click('button:text-is("Analisar com o meu Claude"), button:text-is("Analisar de novo com o meu Claude")'); confere('10 · pedir a análise numa aba antiga avisa', await encerrada() && await aparece(p, `text=${AVISO}`) && !(await p.locator('.coops-sheet').count()));

  await reabre(x); await p.goto(url(x.id, 'momento')); await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.click('button[role=tab]:text-is("Suas notas")'); await p.fill(NOTA, 'Nota no meio do caminho'); await finaliza(x); await p.locator(NOTA).blur();
  const so_leitura = () => ate(() => p.locator('.s11-side-k').isDisabled());
  confere('10 · deck: a nota avisa, a tela passa a só leitura e o texto fica', await aparece(p, `section[role=dialog] >> text=${AVISO}`) && await so_leitura() && (await p.inputValue(NOTA)) === 'Nota no meio do caminho' && (await carta(x.cards[0])).note === null); await foto(p, 'abas-deck-aviso');
  await p.goto(url(x.id, 'mesa')); await gravando(p, '/close', () => p.click('button:text-is("Reabrir")')); await p.goto(url(x.id, 'momento')); await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.locator('.s11-mini').first().click(); await p.click('button[role=tab]:text-is("Suas notas")');
  confere('10 · deck: depois de reabrir, a nota está lá', await p.inputValue(NOTA), 'Nota no meio do caminho'); await gravando(p, '/response-cards/', () => p.locator('section[role=dialog] button:text-is("Tentar de novo")').first().click()); confere('10 · e grava', await ate(async () => (await carta(x.cards[0])).note === 'Nota no meio do caminho'));
  await finaliza(x); await p.click('.s11-side-k'); confere('10 · deck: decidir avisa, volta a pendente e passa a só leitura', await aparece(p, `section[role=dialog] >> text=${AVISO}`) && await so_leitura() && /pendente/.test(await p.locator('.s11-mini').first().getAttribute('aria-label')));
  await reabre(x); for (const c of x.cards) await dona.api('PATCH', `/api/response-cards/${c}`, { decision: 'KEPT' }); await p.goto(url(x.id, 'momento')); await p.click('button[aria-label="Abrir Jobs to be done"]'); await finaliza(x); await p.click('button:text-is("Revisar de novo")');
  confere('10 · deck: "Revisar de novo" avisa e mantém as decisões', await aparece(p, `section[role=dialog] >> text=${AVISO}`) && (await db.responseCard.count({ where: { playId: x.play, decision: 'KEPT' } })) === 3); confere('10 · um aviso só na tela', await alerta.count(), 1); await p.close();
}

const partes = { textos, deck, trava, abas };
for (const [nome, parte] of Object.entries(partes)) if (!so || so === nome) try { const t = Date.now(); await parte(); console.log(`--- ${nome}: ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { confere(`${nome} parou no meio: ${e.message.slice(0, 400)} ${e.stack.split('\n').find((l) => l.includes('textos-trava')) ?? ''}`, false); }
await db.$disconnect(); await fim(b, errors);
