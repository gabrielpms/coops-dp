// Conversa na lista (docs/iniciativas/conversa-na-lista): o total de comentários na carta de cada iniciativa, e o número certo ao voltar.
// Uma parte só: node e2e/conversa-na-lista.mjs voltar. Capturas: SHOTS=/pasta. Os números entre parênteses são os critérios de aceite.
// "voltar" precisa do build de produção: em desenvolvimento o React monta a tela duas vezes, e a busca extra esconde o defeito.
import { gravando } from './apoio/pagina.mjs';
import { ate, BASE, cabe, comMesa, confere, db, dona, foto, joana, pr, roda, url } from './apoio/iniciativas.mjs';

const LISTA = `${BASE}/p/${pr}/iniciativas`, TOTAIS = `${BASE}/api/projects/${pr}/initiatives/comments`, D = '.coops-sheet', CAMPO = 'textarea[aria-label="Escreva um comentário"]', ENVIAR = 'button:text-is("Comentar")[type=submit]';
const carta = (p, x) => p.locator(`[data-card-id="${x.id}"]`);
/** O que a carta diz da conversa; vazio quando não diz nada. */
const total = async (p, x) => (await carta(p, x).locator('.in-talk').allInnerTexts()).join('|');
const mostra = async (p, x, texto) => { await carta(p, x).waitFor(); await ate(async () => (await total(p, x)) === texto); return total(p, x); };
const comenta = async (x, thread, text = 'Vale medir antes.') => { const r = await dona.api('POST', `${x.i}/comments`, { thread, text }); if (r.status !== 201) throw new Error(`comentar em ${thread}: ${r.status}`); return r.d.comment; };
const caminhos = async (x) => { await dona.api('POST', `${x.i}/moment`); await dona.api('POST', `${x.i}/plays`, { toolId: 'jtbd' }); return (await db.toolPlay.findFirstOrThrow({ where: { initiativeId: x.id }, include: { cards: { orderBy: { position: 'asc' } } } })).cards; };
const encerradas = (p) => p.click('button:has-text("Encerradas ·")');

// ---------- o número, para quem vê e em que aba ----------
async function contagem() {
  const x = await comMesa('Abertura de conta'), vazia = await comMesa('Pix agendado'), p = await joana.aba();
  const apagado = await comenta(x, 'INICIATIVA', 'SEGREDO-DO-TIME'); await p.goto(LISTA);
  confere('(1) um comentário, no singular', await total(p, x), '1 comentário');
  confere('(2) sem comentários, nada aparece nem ocupa espaço', await total(p, vazia) === '' && await carta(p, vazia).locator('.in-last').evaluate((e) => e.children.length === 1 && e.textContent === 'Aberta por Marina Alves'));
  confere('(5) o texto do comentário não vai para o navegador', !(await p.content()).includes('SEGREDO-DO-TIME'));
  confere('(6) o total está no nome lido, sem segundo alvo', await p.getByRole('link', { name: /Abertura de conta.*Aberta por Marina Alves 1 comentário$/ }).count() === 1 && await carta(p, x).locator('a, button, [tabindex], [role], .in-talk[title], .in-talk *').count() === 0);

  for (const k of ['METRICAS', 'USUARIOS']) { await dona.api('PUT', `${x.i}/context/${k}`, { text: 'Taxa', links: [] }); await comenta(x, `CONTEXTO:${k}`); }
  const [pendente, descartado] = await caminhos(x); for (const c of [pendente, descartado]) await comenta(x, `CAMINHO:${c.id}`);
  await dona.api('PATCH', `/api/response-cards/${descartado.id}`, { decision: 'DISCARDED' }); await dona.api('DELETE', `${x.i}/context/METRICAS`);
  confere('a carta de métricas saiu da mesa', await db.contextCard.count({ where: { initiativeId: x.id, kind: 'METRICAS' } }), 0);
  const outro = (await dona.api('POST', '/api/projects', { name: 'Outro projeto', segment: 'Fintech', skills: ['Facilitação'], invites: [] })).d.project.id, longe = (await dona.api('POST', `/api/projects/${outro}/initiatives`, { product: 'De outro projeto', problem: '' })).d.initiative; await comenta({ i: `/api/initiatives/${longe.id}` }, 'INICIATIVA');
  await p.reload(); confere('(1) soma a geral, a carta fora da mesa, a da mesa, o caminho pendente e o descartado', await total(p, x), '5 comentários'); confere('(5) a conversa de uma não conta na outra', await total(p, vazia), '');
  const m = await dona.aba(); await m.goto(LISTA); confere('(5) a manager vê o mesmo número', await total(m, x), '5 comentários'); confere('(5) outro projeto não entra na lista', await m.locator('.in-talk').count(), 1); await m.close();

  const rota = new URL(TOTAIS).pathname, igual = JSON.stringify({ counts: { [x.id]: 5 } }); for (const quem of [joana, dona]) { const r = await quem.api('GET', rota); confere(`(5) a rota dos totais dá o mesmo para ${quem.nome}, só deste projeto`, r.status === 200 && JSON.stringify(r.d), igual); }
  confere('a rota recusa quem está sem sessão', (await fetch(TOTAIS)).status, 401); confere('e quem é de outro projeto', (await joana.api('GET', `/api/projects/${outro}/initiatives/comments`)).status, 404); confere('e projeto que não existe', (await joana.api('GET', '/api/projects/nao-existe/initiatives/comments')).status, 404);

  await dona.api('DELETE', `${x.i}/comments/${apagado.id}`); await dona.api('POST', `${x.i}/close`, { outcome: 'CANCELADA', note: '' }); await p.reload(); await encerradas(p);
  confere('(3) em "Encerradas", já sem o comentário apagado', await total(p, x), '4 comentários'); await p.close();
}

// ---------- voltar para a lista depois de mudar a conversa ----------
async function voltar() {
  const x = await comMesa('Limite do cartão'); await caminhos(x);
  const p = await joana.aba(); let buscas = 0; p.on('request', (r) => { if (r.url() === TOTAIS) buscas++; });
  const abre = async () => { await carta(p, x).click(); await p.waitForURL(`**/${x.id}`); await p.click('a[href$="/mesa"] >> nth=0'); await p.waitForURL('**/mesa'); await p.locator('[data-talk="INICIATIVA"]').waitFor(); };
  /** Pelo navegador, tela por tela, até a lista. */
  const volta = async () => { while (p.url() !== LISTA) { const antes = p.url(); await p.goBack(); await ate(() => p.url() !== antes); } };
  const escreve = async (texto) => { await p.fill(CAMPO, texto); await gravando(p, '/comments', () => p.click(ENVIAR)); await p.locator(`[role=log] article p:text-is("${texto}")`).waitFor(); };
  const fecha = async () => { await p.keyboard.press('Escape'); await p.locator(D).waitFor({ state: 'detached' }); };

  await p.goto(LISTA); confere('sem comentários no começo', await total(p, x), '');
  await abre(); await p.click('[data-talk="INICIATIVA"]'); await escreve('Começamos pelo limite?'); await fecha(); buscas = 0; await volta();
  confere('(4) comentar e voltar pelo navegador', await mostra(p, x, '1 comentário'), '1 comentário');
  await p.waitForTimeout(2000); confere('(4) a volta busca os totais uma vez só, sem laço', buscas, 1);

  await abre(); await p.click('[data-talk="INICIATIVA"]'); await escreve('Ou pela fatura?'); await fecha(); await p.click('a:has-text("Iniciativas")'); await p.waitForURL(LISTA);
  confere('(4) comentar e voltar pelo botão da tela', await mostra(p, x, '2 comentários'), '2 comentários');

  await abre(); await p.click('[data-talk="INICIATIVA"]'); const meu = p.locator('[role=log] article').nth(1); await meu.getByRole('button', { name: /Apagar/ }).click(); await gravando(p, '/comments/', () => meu.locator('button:text-is("Apagar")').click()); await meu.waitFor({ state: 'detached' }); await fecha(); await volta();
  confere('(4) apagar e voltar pelo navegador', await mostra(p, x, '1 comentário'), '1 comentário');

  const noDeck = async (texto) => { await abre(); await p.click('a[href$="/momento"]'); await p.waitForURL('**/momento'); await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.click('[role=tab]:has-text("Conversa")'); await p.locator('[role=log]').waitFor(); await escreve(texto); };
  await noDeck('Prefiro testar este antes.'); await volta();
  confere('(4) comentar no deck do momento e voltar pelo navegador', await mostra(p, x, '2 comentários'), '2 comentários');
  await noDeck('E medir depois.'); await p.click('button[aria-label="Fechar deck de resposta"] >> nth=-1'); await p.click('a:has-text("Mesa da iniciativa")'); await p.waitForURL('**/mesa'); await p.click('a:has-text("Iniciativas")'); await p.waitForURL(LISTA);
  confere('(4) e pelos botões da tela', await mostra(p, x, '3 comentários'), '3 comentários');

  // a busca da volta chega com a pessoa já usando a lista
  const espera = () => new Promise((f) => setTimeout(f, 2500)), atrasa = async (r) => { await espera(); await r.continue(); };
  await abre(); await comenta(x, 'INICIATIVA'); await p.route(TOTAIS, atrasa); await volta(); await p.click('button[aria-label="Nova iniciativa"]'); await p.fill('input[aria-label="Produto da iniciativa"]', 'Troca de senha');
  confere('a busca ainda não chegou', await total(p, x), '3 comentários'); confere('a lista se acerta com "Nova iniciativa" aberta', await mostra(p, x, '4 comentários'), '4 comentários');
  confere('e ela segue aberta, com o texto', await p.inputValue('input[aria-label="Produto da iniciativa"]'), 'Troca de senha'); await fecha();
  await p.unroute(TOTAIS, atrasa); await dona.api('POST', `${x.i}/close`, { outcome: 'CANCELADA', note: '' }); await p.goto(LISTA); await encerradas(p); await abre(); await p.route(TOTAIS, atrasa); buscas = 0; await volta(); await encerradas(p); await ate(() => buscas === 1); await p.waitForTimeout(3200);
  confere('a busca da volta não tira a pessoa de "Encerradas"', await p.locator('button:has-text("Encerradas ·")').getAttribute('aria-selected') === 'true' && await total(p, x) === '4 comentários');

  // a busca é um extra: se ela falha, a lista guardada continua na tela, e o que a pessoa começou também
  await p.unroute(TOTAIS, atrasa);
  for (const [nome, falha] of [['com erro 500', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' })], ['com a conexão caindo', (r) => r.abort()]]) {
    const lenta = async (r) => { await espera(); await falha(r); }; await p.goto(LISTA); await encerradas(p); await abre(); await p.route(TOTAIS, lenta); await p.evaluate(() => { window.mesmaPagina = true; }); buscas = 0; await volta();
    await p.click('button[aria-label="Nova iniciativa"]'); await p.fill('input[aria-label="Produto da iniciativa"]', 'Segunda via'); await ate(() => buscas === 1); await p.waitForTimeout(3500);
    confere(`a busca ${nome} não recarrega a página nem fecha "Nova iniciativa"`, buscas === 1 && await p.evaluate(() => window.mesmaPagina === true) && await p.inputValue('input[aria-label="Produto da iniciativa"]') === 'Segunda via'); await fecha();
    await encerradas(p); confere(`a busca ${nome} mantém o número guardado`, await total(p, x), '4 comentários'); await p.unroute(TOTAIS, lenta);
  }
  await p.goto(LISTA); await encerradas(p); await carta(p, x).click(); await p.waitForURL(`**/${x.id}`); await p.waitForTimeout(600); await p.context().setOffline(true); await p.goBack().catch(() => {}); await p.waitForTimeout(2500);
  confere('voltar sem conexão mantém a lista', await p.locator('button:has-text("Encerradas ·")').count(), 1); await p.context().setOffline(false); await p.close();
}

// ---------- muito texto, muita gente, muito comentário ----------
async function limites() {
  const LONGO = 'Wolfeschlegelsteinhausenbergerdorff de Albuquerque Cavalcanti', x = await comMesa(`Abertura${'x'.repeat(60)} de conta para quem ainda não tem documento digital`, 'Muita gente abandona o cadastro. '.repeat(15));
  await db.person.createMany({ data: Array.from({ length: 30 }, (_, k) => ({ projectId: pr, name: `${LONGO} ${k}` })) }); const gente = await db.person.findMany({ where: { projectId: pr, name: { startsWith: LONGO } } }); await db.initiativeParticipant.createMany({ data: gente.map((g) => ({ initiativeId: x.id, personId: g.id })) });
  await db.initiativeComment.createMany({ data: Array.from({ length: 1234 }, () => ({ initiativeId: x.id, thread: 'INICIATIVA', authorId: 'x', authorName: LONGO, text: 'ok' })) });
  await db.initiative.update({ where: { id: x.id }, data: { status: 'ENCERRADA', closeResult: 'CEDO' } }); await db.user.update({ where: { email: dona.email }, data: { name: LONGO } });
  const semAutor = await comMesa('Boleto'); await db.initiative.update({ where: { id: semAutor.id }, data: { status: 'ENCERRADA', createdById: null } }); await comenta(semAutor, 'INICIATIVA').catch(() => db.initiativeComment.create({ data: { initiativeId: semAutor.id, thread: 'INICIATIVA', authorId: 'x', authorName: 'Ana', text: 'ok' } }));
  const p = await joana.aba();
  for (const w of [1280, 390, 320]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.goto(LISTA); await encerradas(p); await p.waitForTimeout(1000); const c = carta(p, x);
    confere(`(7) em ${w} px, "RESULTADO A CONFIRMAR" e o número com separador`, await c.innerText(), /RESULTADO A CONFIRMAR[\s\S]*1\.234 comentários$/);
    confere(`(7) em ${w} px, o número inteiro numa linha, ao lado de "Aberta por"`, await c.evaluate((e) => { const t = e.querySelector('.in-talk'), a = t.getBoundingClientRect(), b = e.querySelector('.in-by').getBoundingClientRect(), d = e.getBoundingClientRect(); return t.scrollWidth <= t.clientWidth + 1 && a.height < 24 && a.right <= d.right && a.bottom <= d.bottom && a.left >= b.right && b.width > 60 || JSON.stringify({ a, b, d }); }));
    confere(`(7) em ${w} px, a carta não estoura nem há rolagem lateral`, await cabe(p) && await c.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)); await foto(p, `limites-${w}`);
  }
  confere('sem autor, o total fica sozinho na linha', await carta(p, semAutor).locator('.in-last').innerText(), '1 comentário');
  await p.close(); await db.user.update({ where: { email: dona.email }, data: { name: 'Marina Alves' } }); await db.person.deleteMany({ where: { id: { in: gente.map((g) => g.id) } } });
}

await roda({ contagem, voltar, limites });
