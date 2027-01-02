// Envio que fica sem resposta (docs/iniciativas/envio-sem-resposta), segunda parte: uma amostra dos outros decks e folhas (critério 6), o que pode demorar mais de 20 s (critério 8)
// e as bordas de finalizar. Os números entre parênteses são os critérios de aceite. Um fluxo só: node e2e/envio-sem-resposta-amostra.mjs membro. Capturas: SHOTS=/pasta.
// Usa o armazenamento falso. Com FIGMA_PORT, aqui e no servidor, a importação é a de verdade, do Figma falso (veja e2e/apoio/figma-simulado.mjs).
import { anexos, ate, b, BASE, comMesa, confere, db, dona, em, errors, figmaFalso, fim, foto, joana, LINK_FIGMA, pr, url } from './apoio/iniciativas.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';

const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`, SEM = 'Sem conexão. Tente de novo.', AINDA = 'Ainda tentando…', LENTO = 25_000;
const AVISO = `[role=alert]:text-is("${SEM}")`, botao = (t) => `button:text-is("${t}")`, igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer)), espera = (ms) => new Promise((r) => setTimeout(r, ms));
const janela = async (quem, width = 390, height = 844, mais = {}) => {
  const c = await b.newContext({ viewport: { width, height }, storageState: quem && await quem.ctx.storageState(), ...mais }), p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror em ${new URL(p.url()).pathname}: ${e.message.slice(0, 200)}`)); return p;
};
const prox = async (p, n = 1) => { for (let i = 0; i < n; i++) { await p.click(botao('Próxima')); await p.waitForTimeout(650); } };
/** Dois toques seguidos, como os de uma pessoa: o navegador entrega um depois do outro. */
const doisToques = (p, q) => p.locator(q).dblclick();
const sai = (p) => p.locator(D).waitFor({ state: 'detached' });
const pid = async (name) => (await db.person.findFirstOrThrow({ where: { projectId: pr, name } })).id;

/** O envio nunca responde: dois toques, um envio só, o aviso perto de 20 s, o botão de volta e à vista. Depois, sem corpo na resposta e com a rede de volta. */
async function parado(nome, p, { rota, metodo, acao, deck, guardado, conclui, feito, erro }) {
  const c = (t, ...v) => confere(`${nome} · ${t}`, ...v), chegaram = []; let modo = 'mudo';
  await p.route(rota, (r) => { if (r.request().method() !== metodo) return r.fallback(); chegaram.push(1); if (modo === 'mudo') return; return modo === 'vazio' ? r.fulfill({ status: 500, body: '' }) : r.continue(); });
  await doisToques(p, botao(acao)); const t = Date.now();
  if (deck) { await p.waitForTimeout(10_800); c('(10) depois de 10 s, diz que ainda tenta', await p.locator(botao(AINDA)).count(), 1); }
  const veio = await aparece(p, AVISO, 25_000 - (Date.now() - t)), s = (Date.now() - t) / 1000; c('(6) avisa em cerca de 20 s', (veio && s > 18 && s < 23) || `${veio} ${s}`);
  c('dois toques, um envio só', chegaram.length, 1); c('o botão volta', await p.locator(botao(acao)).isEnabled()); c('(7) o que foi preenchido fica', await guardado());
  c('o aviso e o botão à vista', await p.evaluate(([a, rot]) => [[...document.querySelectorAll('[role=alert]')].find((e) => e.textContent === a), [...document.querySelectorAll('button')].filter((e) => e.textContent === rot).at(-1)].every((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), [SEM, acao]));
  await foto(p, `amostra-${nome}`, false);
  if (erro) { modo = 'vazio'; await p.click(botao(acao)); c('erro do servidor sem corpo não vira falta de conexão', await aparece(p, `[role=alert]:text-is("${erro}")`, 5000)); }
  modo = 'vivo'; chegaram.length = 0; await doisToques(p, botao(acao)); await conclui(); igual(`${nome} · com a rede de volta, conclui uma vez só`, [chegaram.length, await feito()], [1, 1]); await p.context().close();
}

async function login() {
  const p = await janela(null); await p.goto(`${BASE}/entrar`); await p.fill('#ent-email', joana.email); await p.fill('#ent-senha', 'senha-forte-123');
  await parado('login', p, { rota: '**/api/auth/login', metodo: 'POST', acao: 'Entrar', guardado: async () => (await p.inputValue('#ent-email')) === joana.email && (await p.inputValue('#ent-senha')) === 'senha-forte-123', conclui: () => p.waitForURL((u) => !u.pathname.startsWith('/entrar')), feito: async () => 1 });
}
async function membro() {
  const p = await janela(dona); await p.goto(`${BASE}/p/${pr}/time`); await p.click(botao('+ Membro')); await p.locator(ATIVA).waitFor();
  await p.fill('input[aria-label="Nome da pessoa"]', 'Rui Novo'); for (let i = 0; i < 9 && !(await p.locator(`${ATIVA} input[aria-label="E-mail da pessoa"]`).count()); i++) await prox(p);
  await p.fill('input[aria-label="E-mail da pessoa"]', em('rui')); await p.fill('input[aria-label="Senha provisória"]', 'senha-do-rui-1'); await prox(p);
  await parado('membro', p, { rota: `**/api/projects/${pr}/members`, metodo: 'POST', acao: 'Criar e liberar acesso', deck: true, guardado: async () => /Rui Novo/.test(await p.locator(ATIVA).innerText()), conclui: () => sai(p), feito: () => db.person.count({ where: { projectId: pr, name: 'Rui Novo' } }) });
}
async function entrega() {
  const id = await pid('Joana Reis'), p = await janela(joana); await p.goto(`${BASE}/p/${pr}/pessoas/${id}/entregas`); await p.click(botao('+ Nova entrega')); await p.locator(ATIVA).waitFor(); await p.fill('#dw-titulo', 'Busca no ar'); await prox(p, 4);
  await parado('entrega', p, { rota: '**/deliveries', metodo: 'POST', acao: 'Criar entrega', deck: true, guardado: async () => /Busca no ar/.test(await p.locator(ATIVA).innerText()), conclui: () => sai(p), feito: () => db.delivery.count({ where: { personId: id, title: 'Busca no ar' } }) });
}
async function ciclos() {
  const p = await janela(dona), meses = async () => (await db.project.findUniqueOrThrow({ where: { id: pr } })).cycleMonths; await p.goto(`${BASE}/admin/${pr}`); await p.click('[role=tab]:text-is("Dados do projeto")'); await p.click('button[aria-label="Editar a duração dos ciclos"]'); await p.locator(`${D} [role=radio]`).last().click();
  await parado('ciclos', p, { rota: '**/cycles', metodo: 'PATCH', acao: 'Salvar duração', erro: 'Não deu para salvar. Tente de novo.', guardado: async () => (await p.locator(`${D} [role=radio]`).last().getAttribute('aria-checked')) === 'true', conclui: () => sai(p), feito: async () => Number((await meses()) === 6) });
}

/** (8) Passa de 20 s e chega: nada pode ser cortado. */
const naCarta = async (x) => { const p = await janela(joana, 1280, 900); await p.goto(url(x.id, 'mesa')); await p.click('button[aria-label="Adicionar Fluxo ou protótipo"]'); await p.locator(D).waitFor(); await p.waitForTimeout(500); return p; };
const atrasa = (p, rota, metodo, responde = (r) => r.continue()) => p.route(rota, async (r) => { if (r.request().method() !== metodo) return r.fallback(); await espera(LENTO); await responde(r).catch(() => {}); });
async function figma() {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), f = await figmaFalso([{ id: '1:1', name: 'Início', w: 1, h: 1, png }]);
  const x = await comMesa('Do Figma devagar'), p = await naCarta(x), campo = p.locator(`${D} input[aria-label*="igma"]`); await atrasa(p, '**/figma', 'POST', f ? undefined : (r) => r.fulfill({ json: { imported: 1 } }));
  await campo.fill(LINK_FIGMA); const t = Date.now(); await campo.press('Enter'); await p.waitForTimeout(22_000); confere('figma · (8) aos 22 s segue esperando, sem aviso', await p.locator(AVISO).count(), 0);
  confere('figma · (8) a resposta de 25 s vale', await aparece(p, `${D} [role=status]:has-text("1 tela importada do Figma")`) && Date.now() - t > LENTO); if (f) { confere('figma · a tela está na mesa', (await anexos(x.id)).length, 1); f.para(); } await p.context().close();
}
async function arquivo() {
  const x = await comMesa('Arquivo devagar'), p = await naCarta(x); await atrasa(p, '**/coops-teste/**', 'PUT'); await p.setInputFiles(`${D} input[type=file]`, { name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024, 32)]) });
  await p.waitForTimeout(22_000); confere('arquivo · (8) aos 22 s segue enviando, sem aviso', await p.locator(AVISO).count(), 0); confere('arquivo · (8) chega à mesa depois de 25 s', (await ate(async () => { const a = await anexos(x.id); return a.length && a; }, 15_000))?.length, 1); confere('arquivo · sem aviso de falha', await p.locator(AVISO).count(), 0); await p.context().close();
}
async function dados() {
  const p = await janela(joana); await p.goto(`${BASE}/admin?dados=1`); await p.click('button[aria-label="Baixar meus dados"]'); await p.locator(D).waitFor(); await atrasa(p, '**/api/me/export*', 'GET');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40_000 }), p.click(botao('Baixar em JSON'))]); const { readFileSync } = await import('node:fs'); const j = JSON.parse(readFileSync(await d.path(), 'utf8'));
  confere('dados · arquivo que leva 25 s para montar chega inteiro, com nome', /\.json$/.test(d.suggestedFilename()) && JSON.stringify(j).includes(joana.email)); confere('dados · e a tela diz que está pronto', await aparece(p, '[role=status]:has-text("Arquivo pronto")')); await p.context().close();
}

const ateOFim = async (p, x) => { await p.goto(url(x.id, 'mesa')); await p.click(botao('Finalizar iniciativa')); await p.locator(ATIVA).waitFor(); await p.waitForTimeout(600); await prox(p, 2); await p.click(`${ATIVA} [role=radio]:text-is("Veio")`); await prox(p); }, FIM = 'Finalizar e registrar no perfil';
const fechada = (x) => db.initiative.count({ where: { id: x.id, status: 'ENCERRADA' } });
/** IC, com o rascunho lento, mas vivo: espera por ele, envia uma vez, e ele não volta depois. */
async function lento() {
  const x = await comMesa('Rascunho lento'), p = await janela(joana), envios = [], rasc = []; await ateOFim(p, x); p.on('request', (r) => { if (/\/close$/.test(r.url())) envios.push(1); });
  await p.route('**/api/drafts*', async (r) => { if (r.request().method() === 'GET') return r.fallback(); await espera(4000); rasc.push(envios.length); await r.continue().catch(() => {}); });
  await p.fill('#cd-entrega', 'Conta do IC'); await p.waitForTimeout(700); await doisToques(p, botao(FIM)); await sai(p); igual('lento · IC finaliza, com dois toques, um envio só, e depois do rascunho', [envios.length, rasc, await fechada(x)], [1, [0], 1]);
  await p.waitForTimeout(6000); confere('lento · o rascunho não reaparece', await db.draft.count({ where: { entityId: x.id } }), 0); await p.context().close();
}
/** Sem rede antes do toque; e as duas imagens da entrega, em 390 px. */
async function semRede() {
  const x = await comMesa('Já sem rede'), p = await janela(dona, 390, 844, { deviceScaleFactor: 2 }); await ateOFim(p, x); await p.fill('#cd-entrega', 'Conta nova'); await p.waitForTimeout(1200);
  const solta = '**/close'; await p.route(solta, () => {}); await p.click(botao(FIM)); await p.waitForTimeout(10_700); await foto(p, 'ainda-tentando', false); confere('sem rede · o aviso vem', await aparece(p, `${D} ${AVISO}`, 15_000)); await foto(p, 'sem-conexao', false); await p.unroute(solta);
  await p.context().setOffline(true); const t = Date.now(); await p.click(botao(FIM)); await p.waitForTimeout(50); confere('sem rede · (4) já sem rede antes do toque: avisa em até 2 s', await aparece(p, `${D} ${AVISO}`, 2000) && Date.now() - t < 2100); igual('sem rede · nada finalizado', await fechada(x), 0);
  await p.context().setOffline(false); await p.click(botao(FIM)); await sai(p); igual('sem rede · de volta, finaliza', await fechada(x), 1); await p.context().close();
}

const fluxos = { login, membro, entrega, ciclos, figma, arquivo, dados, lento, semRede }, so = process.argv[2];
await Promise.all(Object.entries(fluxos).filter(([n]) => !so || n === so).map(async ([n, f]) => { try { await f(); } catch (e) { confere(`${n} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => l.includes('envio-sem-resposta-amostra')) ?? ''}`, false); } }));
await db.$disconnect(); await fim(b, errors);
