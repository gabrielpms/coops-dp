// Aprendizado da iniciativa no Ecossistema (docs/iniciativas/aprendizado-no-ecossistema): ligar o produto, ler ao criar, finalizar, a carta em Insights, totais, produto removido, API, 390 px e Esc.
// Precisa de DATABASE_URL e SESSION_SECRET do banco descartável. Capturas: SHOTS=/pasta. Uma parte só: `node e2e/aprendizado-no-ecossistema.mjs removido`.
import { aparece, gravando } from './apoio/pagina.mjs';
import { ate, BASE, cabe, comMesa, confere, db, dona, em, foto, joana, pessoa, pr, roda, teo, url } from './apoio/iniciativas.mjs';

const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`, FOCO = '.coops-focus', NOME = 'input[aria-label="Nome da iniciativa"]', PROBLEMA = 'textarea[aria-label="Problema"]', NOTA = 'textarea[aria-label="O que ficou de aprendizado"]';
const LISTA = `${BASE}/p/${pr}/iniciativas`, ECO = `${BASE}/p/${pr}/ecossistema`, GRUPO = `${ATIVA} [role=radiogroup][aria-label="De qual produto do Ecossistema?"]`;
const SUMIU = 'Esse produto não está mais no Ecossistema. Escolha outro ou siga sem produto.', DESAFIO = 'text=Como essa iniciativa terminou?';
const CONTINUA = 'Esse produto não está mais no Ecossistema. Continua valendo Fica.'; // ao editar e finalizar, com outro produto já ligado
const TODOS = ['visao', 'desafios', 'apostas', 'features', 'dims', 'indicadores', 'experimentos', 'insights'];
const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
const reto = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();
const corpo = (name, decks = TODOS) => ({ name, tagline: '', stage: 'Crescimento', color: 'lilas', decks });
const produto = async (name, decks, em1 = pr, quem = dona) => { const r = await quem.api('POST', `/api/projects/${em1}/products`, corpo(name, decks)); if (r.status !== 201) throw new Error(`produto: ${r.status} ${JSON.stringify(r.d)}`); return r.d.product.id; };
const remove = async (id) => { const r = await dona.api('DELETE', `/api/products/${id}`); if (r.status >= 300) throw new Error(`remover produto: ${r.status}`); };
const cria = async (product, ecoProductId, quem = dona) => { const r = await quem.api('POST', `/api/projects/${pr}/initiatives`, { product, problem: 'Muita gente para.', ecoProductId }); if (r.status !== 201) throw new Error(`criar: ${r.status} ${JSON.stringify(r.d)}`); return r.d.initiative.id; };
const encerra = async (id, note, mais = {}) => { const r = await dona.api('POST', `/api/initiatives/${id}/close`, { outcome: 'ENTREGUE', note, participants: [], delivery: '', result: 'CEDO', impact: '', ...mais }); if (r.status !== 200) throw new Error(`encerrar: ${r.status} ${JSON.stringify(r.d)}`); };
const feita = async (nome, eco, note, mais) => { const id = await cria(nome, eco); await encerra(id, note, mais); return id; };
const ligado = async (id) => (await db.initiative.findUniqueOrThrow({ where: { id } })).ecoProductId;
const prox = async (p, n = 1) => { for (let k = 0; k < n; k++) { await p.click(`${D} button:text-is("Próxima")`); await p.waitForTimeout(600); } };
const nova = async (p) => { await p.goto(LISTA); await p.getByRole('button', { name: 'Nova iniciativa' }).first().click(); await p.waitForSelector(ATIVA); };
const primeira = async (p) => { while (!await p.locator(`${ATIVA} ${NOME}`).count()) { await p.click(`${D} button:text-is("Voltar")`); await p.waitForTimeout(600); } };
const abre = async (p, botao) => { await p.click(`button:text-is("${botao}")`); await p.waitForSelector(ATIVA); await p.waitForTimeout(300); };
const escolhe = (p, nome) => p.click(`${GRUPO} [role=radio]:text-is("${nome}")`);
const marcado = (p) => p.locator(`${GRUPO} [role=radio][aria-checked=true]`).innerText();
const opcoes = (p) => p.locator(`${GRUPO} [role=radio]`).allInnerTexts();
const frase = async (p) => (await p.locator(`${ATIVA} [id$="-frase"]`).innerText()).trim();
const emFoco = (p) => p.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
const fechou = (p, s = D) => p.waitForSelector(s, { state: 'detached' });
const cartas = (p) => p.locator('[data-card-id]').evaluateAll((l) => l.map((c) => c.dataset.cardId));

// ---------- 1, 3, 13, 14: criar ----------
async function criar() {
  const conta = await produto('Nimbo Conta'), cofre = await produto('Nimbo Cofre');
  const TEXTO = 'A selfie falha mais pela luz do que pela câmera. Avisar antes da foto resolve mais do que repetir a captura.\nSegunda linha.';
  await feita('Selfie sem erro', conta, TEXTO, { outcome: 'PARCIAL', result: 'PARTE', impact: 'De 31% para 24%.' });
  await feita('Convite por link', conta, 'Quem chega por convite não lê o passo a passo.', { outcome: 'CANCELADA' });
  await feita('Senha por voz', conta, 'A pessoa não fala a senha em público.');
  const p = await joana.aba(); await nova(p);
  confere('(1) a primeira pergunta', await reto(p.locator(ATIVA)), /Como se chama a iniciativa\? É o nome que aparece na carta\..*DE QUAL PRODUTO\? · OPCIONAL/);
  igual('(1) produtos por nome, "Sem produto" por último e marcada', [await opcoes(p), await marcado(p)], [['Nimbo Cofre', 'Nimbo Conta', 'Sem produto'], 'Sem produto']);
  await p.fill(NOME, 'Foto do documento'); await escolhe(p, 'Nimbo Conta'); confere('(3) a frase conta os aprendizados', await frase(p), 'Nimbo Conta já tem 3 aprendizados. Veja na próxima pergunta.');
  igual('(1) a ordem não muda ao tocar', await opcoes(p), ['Nimbo Cofre', 'Nimbo Conta', 'Sem produto']);
  await escolhe(p, 'Nimbo Cofre'); confere('(3) sem aprendizado, nenhuma frase', await frase(p), ''); await prox(p); confere('(3) e nada na pergunta do problema', await p.locator(`${ATIVA} .ini-learn`).count(), 0);
  await p.click(`${D} button:text-is("Voltar")`); await p.waitForTimeout(600); await escolhe(p, 'Sem produto'); confere('(1) dá para desmarcar', await marcado(p), 'Sem produto'); await escolhe(p, 'Nimbo Conta'); await prox(p);

  const itens = p.locator(`${ATIVA} .ini-learn-item`); confere('(3) título com o total', await reto(p.locator(`${ATIVA} .ini-learn`)), /^3 APRENDIZADOS EM NIMBO CONTA/);
  const nomes = await itens.evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ')));
  confere('(3) os dois mais recentes, com origem e como terminou', nomes.length === 2 && /SENHA POR VOZ · ENTREGUE$/.test(nomes[0]) && /CONVITE POR LINK · CANCELADA$/.test(nomes[1]), true);
  confere('(14) o gatilho abre janela, sem expandir', await itens.first().evaluate((e) => e.getAttribute('aria-haspopup') === 'dialog' && !e.hasAttribute('aria-expanded')));
  await p.fill(PROBLEMA, 'Quatro em dez param na foto.'); await p.locator(D).evaluate((e) => { e.scrollTop = 40; }); const rolagem = await p.locator(D).evaluate((e) => e.scrollTop);
  await itens.nth(1).click(); await p.waitForSelector(FOCO); await p.waitForTimeout(500); await foto(p, 'foco-criar-1280', false);
  confere('(14) a carta fica por cima da folha', await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.coops-focus')));
  confere('(3) abre o item tocado', await reto(p.locator(FOCO)), /NIMBO CONTA › APRENDIZADO Convite por link INICIATIVA CANCELADA .*APRENDIZADO Quem chega por convite não lê o passo a passo\..*2 DE 3/); confere('(3) sem "Ver a mesa"', await p.locator(`${FOCO} a`).count(), 0);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); confere('(14) a seta passa; texto inteiro, com resultado', await reto(p.locator(FOCO)), /Selfie sem erro INICIATIVA ENTREGUE EM PARTE .*repetir a captura\. Segunda linha\. RESULTADO Veio em parte De 31% para 24%\..*3 DE 3/);
  await p.keyboard.press('ArrowRight'); confere('a seta para na última', await reto(p.locator(FOCO)), /3 DE 3/);
  for (let k = 0; k < 6; k++) await p.keyboard.press('Tab'); confere('o Tab não sai da carta em foco', await p.evaluate(() => !!document.activeElement?.closest('.coops-focus')));
  await p.keyboard.press('Escape'); await fechou(p, FOCO);
  igual('(3) Esc fecha só a carta: folha, texto e rolagem ficam', [await p.locator(D).count(), await p.inputValue(PROBLEMA), await p.locator(D).evaluate((e) => e.scrollTop)], [1, 'Quatro em dez param na foto.', rolagem]);
  confere('(3) o foco volta ao item tocado', await emFoco(p), /CONVITE POR LINK/); await p.keyboard.press('Enter'); await p.waitForSelector(FOCO); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await fechou(p, FOCO); confere('dois Esc seguidos, com a carta saindo, não fecham a folha', await p.locator(D).count(), 1);
  await p.click(`${ATIVA} button:text-is("Ler todos os 3")`); await p.waitForSelector(FOCO); confere('"Ler todos" abre no primeiro', await reto(p.locator(FOCO)), /Senha por voz .*1 DE 3/); await p.click(`${FOCO} button[aria-label="Fechar"]`); await fechou(p, FOCO);
  await p.click(`${ATIVA} button:text-is("Ler todos os 3")`); await p.waitForSelector(FOCO); await p.waitForTimeout(450); await p.mouse.click(8, 450); await fechou(p, FOCO); confere('clique fora fecha só a carta', await p.locator(D).count(), 1);

  const rascunho = await ate(async () => { const d = await db.draft.findFirst({ where: { scope: 'initiative', entityId: pr } }); return d?.payload.form.ecoProductId === conta && d.payload.form.problem ? d : null; }); confere('(13) o rascunho guarda o produto', !!rascunho);
  await p.keyboard.press('Escape'); await fechou(p); await nova(p); await p.click(`${D} button:text-is("Voltar")`); await p.waitForTimeout(600); igual('(13) e volta depois de recarregar', [await p.inputValue(NOME), await marcado(p)], ['Foto do documento', 'Nimbo Conta']);
  await prox(p, 4); confere('o resumo mostra iniciativa e produto', await reto(p.locator(ATIVA)), /INICIATIVA Foto do documento PRODUTO Nimbo Conta PROBLEMA Quatro em dez/);
  await p.dblclick(`${D} button:text-is("Criar iniciativa")`); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); const id = p.url().split('/').pop(); confere('(12) a IC cria já ligada', await ligado(id), conta); confere('clique duplo cria uma só', await db.initiative.count({ where: { projectId: pr, product: 'Foto do documento' } }), 1);
  await p.waitForSelector('h1:text-is("Confere se entendi?")'); const own = p.locator('section[aria-label="O que o agente entendeu"]'); confere('no "Confere", INICIATIVA e o produto em link', await reto(own), /INICIATIVA Foto do documento Produto: Nimbo Conta/);
  await own.locator('a:text-is("Nimbo Conta")').click(); await p.waitForURL(`**/ecossistema/${conta}`); confere('o link leva ao produto', true);

  // editar
  await p.goto(url(id)); await abre(p, 'Editar'); igual('(3) ao editar, o produto ligado vem primeiro e marcado', [await opcoes(p), await marcado(p)], [['Nimbo Conta', 'Nimbo Cofre', 'Sem produto'], 'Nimbo Conta']);
  await escolhe(p, 'Sem produto'); await prox(p, 3); confere('o resumo diz que deixa de ser', await reto(p.locator(ATIVA)), /PRODUTO Nenhum\. Deixa de ser de Nimbo Conta/);
  const pedido = p.waitForRequest((r) => r.method() === 'PATCH'); await gravando(p, `/api/initiatives/${id}`, () => p.click(`${D} button:text-is("Salvar mudanças")`)); igual('só o produto vai no PATCH', (await pedido).postDataJSON(), { ecoProductId: null }); await fechou(p);
  confere('desligou, e a linha saiu', await ligado(id) === null && await ate(async () => !(await own.innerText()).includes('Produto:')));
  await p.close();

  // um e dois aprendizados
  const um = await produto('Com um'), dois = await produto('Com dois'); await feita('Única', um, 'Só um.'); await feita('Par A', dois, 'Primeiro.'); await feita('Par B', dois, 'Segundo.');
  const q = await teo.aba(); await nova(q); await q.fill(NOME, 'X'); await escolhe(q, 'Com um'); confere('singular na frase', await frase(q), 'Com um já tem 1 aprendizado. Veja na próxima pergunta.'); await prox(q); confere('com um, sem botão', await reto(q.locator(`${ATIVA} .ini-learn`)), /^1 APRENDIZADO EM COM UM Só um\. ÚNICA · ENTREGUE$/);
  await q.click(`${ATIVA} .ini-learn-item`); await q.waitForSelector(FOCO); confere('com um, sem Anterior e Próxima', await q.locator(`${FOCO} .coops-fx-foot`).count(), 0); await q.keyboard.press('Escape'); await fechou(q, FOCO);
  await q.click(`${D} button:text-is("Voltar")`); await q.waitForTimeout(600); await escolhe(q, 'Com dois'); await prox(q); const ambos = q.locator(`${ATIVA} button:text-is("Ler os dois")`); confere('com dois, em 1280 o botão não aparece', await ambos.isVisible(), false);
  await q.setViewportSize({ width: 390, height: 844 }); igual('e em 390 aparece, com um item à vista', [await ambos.isVisible(), await q.locator(`${ATIVA} .ini-learn-item:visible`).count()], [true, 1]); await q.close();
  for (const x of [um, dois]) await remove(x);
}

// ---------- 4, 5, 6, 7, 8: finalizar e a carta em Insights ----------
async function finalizar() {
  const conta = await produto('Nimbo Cartão'), outro = await produto('Nimbo Pix'), quieto = await produto('Sem Insights', ['visao', 'apostas']);
  const x = await comMesa('Cartão na hora'), p = await joana.aba(); await p.goto(url(x.id, 'mesa')); confere('sem produto, a mesa não tem a linha', (await p.locator('body').innerText()).includes('Produto:'), false);
  await abre(p, 'Finalizar iniciativa'); confere('sem texto e sem produto', await frase(p), 'Com um produto, o aprendizado chega a quem começar a próxima.');
  await escolhe(p, 'Nimbo Cartão'); confere('sem texto, com produto', await frase(p), 'Sem aprendizado escrito, nada aparece em Nimbo Cartão.');
  const TEXTO = `${'Mostrar o cartão antes do envio reduz a ansiedade. '.repeat(19)}Fim do texto.`; await p.fill(NOTA, TEXTO); confere('(6) com texto e produto', await frase(p), 'O aprendizado vira uma carta em Insights de Nimbo Cartão, para todo o time.');
  await escolhe(p, 'Sem Insights'); confere('(10) com Insights desligado', await frase(p), 'O deck Insights está desligado em Sem Insights. O aprendizado aparece só para quem começar uma iniciativa nesse produto.');
  await p.click(`${ATIVA} [role=radio]:text-is("Cancelada")`); confere('(10) desligado vale também em Cancelada', await frase(p), /^O deck Insights está desligado/); await escolhe(p, 'Nimbo Cartão'); confere('(6) cancelada', await frase(p), 'Mesmo cancelada, o aprendizado vira uma carta em Insights de Nimbo Cartão, para todo o time.');
  await escolhe(p, 'Sem produto'); confere('com texto, sem produto', await frase(p), 'Sem produto, o aprendizado fica só na mesa desta iniciativa.'); await p.click(`${ATIVA} [role=radio]:text-is("Entregue em parte")`); await escolhe(p, 'Nimbo Cartão'); await foto(p, 'finalizar-1280', false); await prox(p, 2);
  await p.click(`${ATIVA} [role=radio]:text-is("Veio em parte")`); await p.fill('#cd-impacto', 'De 9 para 6 dias.'); await prox(p); confere('(6) o resumo diz onde aparece', await reto(p.locator(ATIVA)), /ONDE O APRENDIZADO APARECE Insights de Nimbo Cartão/);
  await gravando(p, `${x.i}/close`, () => p.click(`${D} button:has-text("Finalizar")`)); await fechou(p); await p.waitForSelector('text=/ENCERRADA · ENTREGUE EM PARTE/'); confere('na mesa encerrada, o produto em link', await p.locator('a:text-is("Nimbo Cartão")').getAttribute('href'), `/p/${pr}/ecossistema/${conta}`);

  const insights = `${ECO}/${conta}/insights`, carta = `[data-card-id="iniciativa-${x.id}"]`;
  for (const [quem, w] of [['IC', joana], ['manager', dona]]) {
    const t = await w.aba(); await t.goto(insights); confere(`(4) ${quem}: a face da carta`, await reto(t.locator(carta)), /^ENTREGUE EM PARTE INSIGHT · INICIATIVA Cartão na hora Mostrar o cartão .*Veio em parte · Ciclo Q\d$/);
    await t.click(carta); await t.waitForSelector(FOCO); await t.waitForTimeout(500); const texto = await reto(t.locator(FOCO));
    confere(`(4) ${quem}: em foco, texto inteiro, origem e resultado`, texto.includes('Fim do texto.') && /INICIATIVA ENTREGUE EM PARTE CICLO Q\d · semana \d+ de \d+ APRENDIZADO/i.test(texto) && texto.includes('RESULTADO Veio em parte De 9 para 6 dias.') && !/Fonte|FONTE|Produto|PRODUTO/.test(texto), true);
    confere(`(8) ${quem}: sem "Editar carta", e diz de onde veio`, await t.locator(`${FOCO} button:has-text("Editar")`).count() === 0 && texto.includes('Veio do encerramento da iniciativa. Para mudar o texto, reabra a iniciativa na mesa.'));
    await t.click(`${FOCO} a:text-is("Ver a mesa da iniciativa")`); await t.waitForURL(`**/iniciativas/${x.id}/mesa`); confere(`(4) ${quem}: chega à mesa`, true); await t.close();
  }
  await dona.api('POST', `/api/products/${conta}/cards`, { deck: 'insights', kind: 'Dados', title: 'Carta comum', description: 'Um dado.' });
  const m = await dona.aba(); await m.goto(insights); await m.click('[data-card-id][aria-label$="Carta comum"]'); await m.waitForSelector(FOCO); confere('(8) a carta comum continua com "Editar carta" e sem a mesa', await m.locator(`${FOCO} button:has-text("Editar carta")`).count() === 1 && await m.locator(`${FOCO} a`).count() === 0); await m.keyboard.press('Escape'); await fechou(m, FOCO);

  // mudar o resultado, reabrir, trocar o produto e finalizar de novo
  const r = await dona.api('PATCH', `${x.i}/close`, { result: 'VEIO', impact: 'De 9 para 2 dias.' }); confere('(7) conta o resultado', r.status, 200); await m.reload(); confere('(7) e a carta muda', await reto(m.locator(carta)), / Veio · Ciclo/);
  const antes = (await db.initiative.findUniqueOrThrow({ where: { id: x.id } })).closedAt.getTime();
  await p.click('button:text-is("Reabrir")'); await p.waitForSelector('button:text-is("Finalizar iniciativa")'); await m.reload(); confere('(7) reabrir tira a carta', await m.locator(carta).count(), 0);
  await abre(p, 'Finalizar iniciativa'); igual('(6) ao finalizar de novo, o ligado vem primeiro, marcado e com o texto', [await marcado(p), (await opcoes(p))[0], (await p.inputValue(NOTA)).length], ['Nimbo Cartão', 'Nimbo Cartão', TEXTO.length]);
  await p.fill(NOTA, 'Aprendizado revisto.'); await escolhe(p, 'Nimbo Pix'); await prox(p, 3); await gravando(p, `${x.i}/close`, () => p.click(`${D} button:has-text("Finalizar")`)); await fechou(p);
  await m.goto(`${ECO}/${outro}/insights`); igual('(7) volta uma vez só, no produto novo, atualizada', [await cartas(m), (await reto(m.locator(carta))).includes('Aprendizado revisto.')], [[`iniciativa-${x.id}`], true]); confere('com a data nova', (await db.initiative.findUniqueOrThrow({ where: { id: x.id } })).closedAt.getTime() > antes);
  await m.goto(insights); confere('(7) e sai do antigo', await m.locator(carta).count(), 0);

  // excluir
  await m.goto(url(x.id, 'mesa')); await m.click('button:text-is("Excluir iniciativa")'); confere('(7) a confirmação avisa', await aparece(m, `${D} p:text-is("O aprendizado também sai de Insights de Nimbo Pix.")`)); await m.keyboard.press('Escape'); await fechou(m);
  await dona.api('PATCH', `/api/products/${outro}`, corpo('Nimbo Pix', ['visao', 'apostas'])); await m.reload(); await m.click('button:text-is("Excluir iniciativa")'); confere('(7) com Insights desligado, a outra frase', await aparece(m, `${D} p:text-is("O aprendizado deixa de aparecer para quem começar uma iniciativa em Nimbo Pix.")`)); await foto(m, 'excluir-insights-desligado', false);
  confere('(10) a escolha de quem cria continua com ele', (await (async () => { const t = await teo.aba(); await nova(t); await primeira(t); await escolhe(t, 'Nimbo Pix'); const f = await frase(t); await t.close(); return f; })()), 'Nimbo Pix já tem 1 aprendizado. Veja na próxima pergunta.');
  await m.click(`${D} button:text-is("Excluir iniciativa")`); await m.waitForURL(/iniciativas(\?|$)/); await dona.api('PATCH', `/api/products/${outro}`, corpo('Nimbo Pix')); await m.goto(`${ECO}/${outro}/insights`); confere('(7) excluir tira a carta', await m.locator(carta).count(), 0);

  // sem aprendizado, sem produto, e excluir sem nada ligado
  const vazio = await comMesa('Sem texto'); await dona.api('PATCH', vazio.i, { ecoProductId: conta }); await encerra(vazio.id, '   '); await feita('Sem produto nenhum', null, 'Fica na mesa.'); await m.goto(insights); confere('(5) sem texto ou sem produto, nada aparece', (await cartas(m)).length, 1);
  await m.goto(url(vazio.id, 'mesa')); await m.click('button:text-is("Excluir iniciativa")'); await m.waitForSelector(D); confere('sem aprendizado, a confirmação não fala dele', (await m.locator(D).innerText()).includes('aprendizado'), false); await m.keyboard.press('Escape'); await fechou(m);
  const aberta = await comMesa('Ainda aberta'); await dona.api('PATCH', aberta.i, { ecoProductId: conta }); await encerra(aberta.id, 'Texto que fica.'); await dona.api('DELETE', `${aberta.i}/close`);
  await m.goto(url(aberta.id, 'mesa')); await m.click('button:text-is("Excluir iniciativa")'); await m.waitForSelector(D); confere('reaberta, a confirmação não fala do aprendizado', /O aprendizado (também|deixa)/.test(await m.locator(D).innerText()), false); await m.keyboard.press('Escape'); await fechou(m);
  await p.close(); await m.close();
}

// ---------- 9, 10: totais e "N novas" ----------
async function totais() {
  const conta = await produto('Nimbo Totais'), insights = `${ECO}/${conta}/insights`, p = await teo.aba();
  await dona.api('POST', `/api/products/${conta}/cards`, { deck: 'insights', kind: 'Dados', title: 'Um dado', description: '' }); await dona.api('POST', `/api/products/${conta}/cards`, { deck: 'visao', kind: 'Visão', title: 'Uma visão', description: '' });
  await feita('Antes da visita', conta, 'Visto.'); await p.goto(ECO); const pilha = (nome) => p.locator(`a[aria-label^="Abrir o ${nome}"]`).getAttribute('aria-label');
  const geral = Number((await reto(p.locator('body'))).match(/(\d+) cartas/i)?.[1]), naLista = await p.locator('a[aria-label^="Abrir o produto"]').evaluateAll((l) => l.reduce((s, a) => s + Number(a.getAttribute('aria-label').match(/, (\d+) cartas?$/)[1]), 0)); confere('(9) o total da lista é a soma dos produtos', geral, naLista);
  confere('(9) lista', await pilha('produto Nimbo Totais'), 'Abrir o produto Nimbo Totais, 3 cartas'); await p.goto(`${ECO}/${conta}`); confere('(9) produto', await reto(p.locator('body')), /0?3 cartas/i); confere('(9) pilha de Insights, nunca aberta: sem "novas"', await pilha('deck Insights'), 'Abrir o deck Insights, 2 cartas'); confere('o pé da pilha conta a iniciativa', await reto(p.locator('[data-pile=insights]')), /1 dados · 1 iniciativa|1 iniciativa · 1 dados/);
  const visto = p.waitForResponse((r) => r.url().endsWith('/insights/seen')); await p.goto(insights); await visto; igual('(9) deck e filtros, "Iniciativa" por último', await p.locator('[aria-label="Filtrar cartas"] button').allInnerTexts(), ['Todas · 2', 'Dados · 1', 'Iniciativa · 1']); await p.click('button:text-is("Iniciativa · 1")'); confere('(9) o filtro mostra só ela', (await cartas(p)).length, 1);
  await p.click('[data-card-id]'); await p.waitForSelector(FOCO); confere('no filtro, 1 DE 1', await reto(p.locator(`${FOCO} .coops-fx-foot [role=status]`)), '1 DE 1');
  await dona.api('POST', `/api/products/${conta}/cards`, { deck: 'insights', kind: 'Dados', title: 'Outro dado', description: '' }); await feita('Depois da visita', conta, 'Novo.'); await p.goto(`${ECO}/${conta}`); confere('(9) "novas" soma carta e iniciativa', await pilha('deck Insights'), 'Abrir o deck Insights, 4 cartas · 2 cartas novas'); await foto(p, 'novas-1280', false);
  const visto2 = p.waitForResponse((r) => r.url().endsWith('/insights/seen')); await p.goto(insights); await visto2; confere('a mais nova vem primeiro', await reto(p.locator('[data-card-id]').first()), /Depois da visita/); await p.goto(`${ECO}/${conta}`); confere('(9) depois de ver, sem "novas"', await pilha('deck Insights'), 'Abrir o deck Insights, 4 cartas');
  await dona.api('PATCH', `/api/products/${conta}`, corpo('Nimbo Totais', ['visao'])); await p.reload(); confere('(10) desligado, sai do total', await reto(p.locator('body')), /0?1 carta\b/i); await p.goto(ECO); confere('(10) e da lista', await pilha('produto Nimbo Totais'), 'Abrir o produto Nimbo Totais, 1 carta'); await p.goto(insights); confere('(10) o endereço do deck desligado não mostra nada dele', (await p.content()).includes('Depois da visita'), false); await p.close();
}

// ---------- 11: produto removido ----------
async function removido() {
  const fica = await produto('Fica'), vai = await produto('Vai embora'), p = await joana.aba();
  await nova(p); await p.fill(NOME, 'Não se perde'); await escolhe(p, 'Vai embora'); await prox(p); await p.fill(PROBLEMA, 'Texto longo que não pode sumir.'); await prox(p, 3); await remove(vai);
  const volta = async (q, botao, trecho, msg = CONTINUA) => { await gravando(q, trecho, () => q.click(`${D} button:text-is("${botao}")`), 'recusa'); await q.waitForSelector(`${ATIVA} [role=alert]:text-is("${msg}")`); await q.waitForTimeout(700); };
  await volta(p, 'Criar iniciativa', '/initiatives', SUMIU); igual('(11) criar: volta à escolha, em foco, sem o removido e sem perder o nome', [await marcado(p), await emFoco(p), (await opcoes(p)).includes('Vai embora'), await p.inputValue(NOME)], ['Sem produto', 'Sem produto', false, 'Não se perde']); await foto(p, 'removido-criar-1280', false);
  await escolhe(p, 'Fica'); confere('(11) a mensagem some na próxima escolha', await p.locator(`${ATIVA} [role=alert]:text-is("${SUMIU}")`).count(), 0); await prox(p); confere('(11) o problema ficou', await p.inputValue(PROBLEMA), 'Texto longo que não pode sumir.'); await prox(p, 3); await p.click(`${D} button:text-is("Criar iniciativa")`); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); confere('(11) e cria com o outro', await ligado(p.url().split('/').pop()), fica);

  // rascunho de criar
  const vai2 = await produto('Vai no rascunho'); await nova(p); await p.fill(NOME, 'Rascunhada'); await escolhe(p, 'Vai no rascunho'); await prox(p); await p.fill(PROBLEMA, 'Guardado.'); await p.waitForTimeout(900); await p.keyboard.press('Escape'); await fechou(p); await remove(vai2); await nova(p); await p.waitForTimeout(500);
  igual('(11) rascunho de criar abre na escolha, com a mensagem e o texto', [await p.locator(`${ATIVA} [role=alert]:text-is("${SUMIU}")`).count(), await marcado(p), await p.inputValue(NOME), await emFoco(p)], [1, 'Sem produto', 'Rascunhada', 'Sem produto']); await escolhe(p, 'Sem produto'); await prox(p); confere('(11) com o problema guardado', await p.inputValue(PROBLEMA), 'Guardado.'); await p.fill(NOME, 'Rascunhada').catch(() => {}); await p.keyboard.press('Escape'); await fechou(p);

  // editar e finalizar: volta a valer o que já estava ligado
  for (const [acao, abrir, ultima, passos, trecho] of [['editar', 'Editar', 'Salvar mudanças', 3, ''], ['finalizar', 'Finalizar iniciativa', 'Finalizar e registrar no perfil', 3, '/close']]) {
    const x = await comMesa(`Ligada ao ${acao}`), some = await produto(`Some ao ${acao}`); await dona.api('PATCH', x.i, { ecoProductId: fica }); const q = await dona.aba(); await q.goto(url(x.id, 'mesa')); await abre(q, abrir); await escolhe(q, `Some ao ${acao}`);
    const campo = acao === 'editar' ? NOME : NOTA; await q.fill(campo, 'Texto escrito'); await prox(q); if (acao === 'finalizar') { await prox(q); await q.click(`${ATIVA} [role=radio]:text-is("Ainda é cedo")`); await prox(q); } else await prox(q, passos - 1); await remove(some);
    const atual = await q.locator(`${D} .wz-nav button`).last().innerText(); await volta(q, atual, `/api/initiatives/${x.id}${trecho}`);
    igual(`(11) ${acao}: volta ao produto ligado, e não a "Sem produto"`, [await marcado(q), await emFoco(q), await q.inputValue(campo)], ['Fica', 'Fica', 'Texto escrito']); confere(`(11) ${acao}: nada foi gravado`, await ligado(x.id) === fica && (await db.initiative.findUniqueOrThrow({ where: { id: x.id } })).status === 'ABERTA'); await foto(q, `removido-${acao}-1280`, false);
    // rascunho
    const some2 = await produto(`Rascunho ao ${acao}`); await q.reload(); await abre(q, abrir); while (await q.locator(`${ATIVA} ${campo}`).count() === 0) { await q.click(`${D} button:text-is("Voltar")`); await q.waitForTimeout(600); }
    await escolhe(q, `Rascunho ao ${acao}`); await q.waitForTimeout(900); await q.keyboard.press('Escape'); await fechou(q); await remove(some2); await q.reload(); await abre(q, abrir); await q.waitForTimeout(400);
    igual(`(11) rascunho de ${acao}: mensagem, produto ligado e texto`, [await q.locator(`${ATIVA} [role=alert]:text-is("${CONTINUA}")`).count(), await marcado(q), await q.inputValue(campo)], [1, 'Fica', 'Texto escrito']);
    await prox(q); if (acao === 'finalizar') await prox(q, 2); else await prox(q, passos - 1); await gravando(q, `/api/initiatives/${x.id}${trecho}`, () => q.locator(`${D} .wz-nav button`).last().click()); await fechou(q); confere(`(11) ${acao}: salvar depois mantém o ligado`, await ligado(x.id), fica); await q.close();
  }

  // o produto ligado some: a iniciativa vale como sem produto em todas as telas
  const y = await comMesa('Órfã'), pai = await produto('Pai'); await dona.api('PATCH', y.i, { ecoProductId: pai }); await encerra(y.id, 'Ficou só na mesa.'); await remove(pai);
  const q = await dona.aba(); for (const [tela, u] of [['mesa', url(y.id, 'mesa')], ['confere', url(y.id)], ['lista', LISTA], ['ecossistema', ECO]]) { const r = await q.goto(u); confere(`(11) ${tela}: sem erro e sem a linha do produto`, r.status() === 200 && !(await q.locator('body').innerText()).includes('Produto: Pai')); }
  await q.goto(url(y.id, 'mesa')); await q.click('button:text-is("Excluir iniciativa")'); await q.waitForSelector(D); confere('(11) a confirmação não promete Insights', /Insights|O aprendizado/.test(await q.locator(D).innerText()), false); await q.keyboard.press('Escape'); await fechou(q);
  await q.click('button:text-is("Reabrir")'); await q.waitForSelector('button:text-is("Finalizar iniciativa")'); await abre(q, 'Finalizar iniciativa'); confere('(11) ao finalizar, "Sem produto" e sem mensagem', await marcado(q) === 'Sem produto' && await q.locator(`${ATIVA} [role=alert]`).count() === 0); await q.close(); await p.close();
}

// ---------- 12, 13: API ----------
async function api() {
  const meu = await produto('Da API'), lia = await pessoa('Lia Costa', em('lia')), casa = (await lia.api('POST', '/api/projects', { name: 'Outra Casa', segment: 'Saúde', skills: ['A'] })).d.project.id, alheio = await produto('Alheio', TODOS, casa, lia);
  const morto = await produto('Morto'); await remove(morto); const id = await cria('Da API', meu), x = `/api/initiatives/${id}`, n = () => db.initiative.count({ where: { projectId: pr } }), antes = await n(), fim = { outcome: 'ENTREGUE', note: 'x', participants: [], delivery: '', result: 'CEDO', impact: '' };
  for (const [nome, eco, code] of [['outro projeto', alheio, 'PRODUCT'], ['removido', morto, 'PRODUCT'], ['inexistente', '00000000-0000-4000-8000-000000000000', 'PRODUCT'], ['que não é uuid', 'abc', undefined], ['número', 7, undefined], ['vazio', '', undefined]])
    for (const [rota, m, u, b] of [['criar', 'POST', `/api/projects/${pr}/initiatives`, { product: 'Não nasce', problem: 'p', ecoProductId: eco }], ['editar', 'PATCH', x, { product: 'Não muda', ecoProductId: eco }], ['finalizar', 'POST', `${x}/close`, { ...fim, ecoProductId: eco }]]) {
      const r = await joana.api(m, u, b); igual(`(12) ${rota} com produto ${nome}: 400`, [r.status, r.d.code, code ? r.d.error : ''], [400, code, code ? SUMIU : '']); }
  const i = await db.initiative.findUniqueOrThrow({ where: { id } }); igual('(12) nada foi gravado', [await n(), i.product, i.status, i.ecoProductId], [antes, 'Da API', 'ABERTA', meu]);
  confere('(13) PATCH sem o campo não desliga', (await joana.api('PATCH', x, { problem: 'Outro.' })).status === 200 && await ligado(id) === meu); confere('só o produto já conta como mudança', (await joana.api('PATCH', x, { ecoProductId: null })).status === 200 && await ligado(id) === null); confere('nada no corpo é recusado', (await joana.api('PATCH', x, {})).status, 400); await joana.api('PATCH', x, { ecoProductId: meu });
  confere('pessoa de fora não liga', (await lia.api('PATCH', x, { ecoProductId: null })).status, 404); confere('pessoa de fora não finaliza', (await lia.api('POST', `${x}/close`, fim)).status, 404);
  const anon = await fetch(`${BASE}${x}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"ecoProductId":null}' }); confere('sem sessão: 401', anon.status, 401);
  confere('(13) finalizar sem o campo mantém o produto', (await joana.api('POST', `${x}/close`, fim)).status === 200 && await ligado(id) === meu); const f = await joana.api('PATCH', x, { ecoProductId: null }); igual('(12) encerrada não muda de produto: 409', [f.status, await ligado(id)], [409, meu]);
  confere('a API recusa criar carta do tipo Iniciativa', (await dona.api('POST', `/api/products/${meu}/cards`, { deck: 'insights', kind: 'Iniciativa', title: 'Falsa', description: '' })).status, 400); const c = `/api/products/${meu}/cards/iniciativa-${id}`; confere('(8) a carta de aprendizado não é editada nem removida pela API', (await dona.api('PATCH', c, { deck: 'insights', kind: 'Dados', title: 'z' })).status >= 400 && (await dona.api('DELETE', c)).status >= 400 && (await db.initiative.count({ where: { id } })) === 1);

  // duas pessoas ao mesmo tempo
  const y = await cria('Disputa', null), dois = await produto('Da API 2'), u = `/api/initiatives/${y}`; const e = await Promise.all([joana.api('PATCH', u, { ecoProductId: meu }), teo.api('PATCH', u, { problem: 'Do Téo.' })]); const d = await db.initiative.findUniqueOrThrow({ where: { id: y } }); igual('duas edições juntas não se desfazem', [e.map((r) => r.status), d.ecoProductId, d.problem], [[200, 200], meu, 'Do Téo.']);
  const g = await Promise.all([joana.api('POST', `${u}/close`, { ...fim, note: 'Da Joana', ecoProductId: meu }), teo.api('POST', `${u}/close`, { ...fim, note: 'Do Téo', ecoProductId: dois })]); const h = await db.initiative.findUniqueOrThrow({ where: { id: y } }); igual('dois encerramentos juntos: um vence inteiro', [g.map((r) => r.status).sort(), h.ecoProductId === (h.closeNote === 'Da Joana' ? meu : dois)], [[200, 409], true]);
}

/** Duas abas abertas, rascunho e aba antigos. */
async function juntos() {
  const a = await produto('Aba um'), b = await produto('Aba dois'), x = await comMesa('Duas abas'); await dona.api('PATCH', x.i, { ecoProductId: a }); const j = await joana.aba(), t = await teo.aba(); for (const p of [j, t]) { await p.goto(url(x.id, 'mesa')); await abre(p, 'Editar'); }
  await escolhe(j, 'Aba dois'); await prox(j, 3); await gravando(j, x.i, () => j.click(`${D} button:text-is("Salvar mudanças")`)); await fechou(j);
  await prox(t); await t.fill(PROBLEMA, 'Do Téo.'); await prox(t, 2); await gravando(t, x.i, () => t.click(`${D} button:text-is("Salvar mudanças")`)); await fechou(t); confere('quem só mudou o texto não desfaz o produto da outra pessoa', await ligado(x.id), b); confere('e a mesa mostra o produto novo', await aparece(t, 'a:text-is("Aba dois")'));
  await abre(j, 'Finalizar iniciativa'); await j.fill(NOTA, 'Texto da Joana.'); await encerra(x.id, 'Do Téo, antes.'); await prox(j, 2); await j.click(`${ATIVA} [role=radio]:text-is("Ainda é cedo")`); await prox(j); await gravando(j, `${x.i}/close`, () => j.locator(`${D} .wz-nav button`).last().click(), 'recusa'); confere('finalizada por outra pessoa: aviso, e o deck fica', await aparece(j, `${D} > div [role=alert]`) && await j.locator(D).count() === 1); await j.close(); await t.close();

  // rascunhos sem o campo, como os gravados antes desta entrega
  const u = async (w) => (await db.user.findFirstOrThrow({ where: { email: w.email } })).id, grava = async (w, scope, entityId, payload) => { const chave = { userId: await u(w), scope, entityId }; await db.draft.deleteMany({ where: chave }); await db.draft.create({ data: { ...chave, payload } }); };
  const y = await comMesa('Rascunho antigo'); await dona.api('PATCH', y.i, { ecoProductId: a }); await grava(teo, 'initiative', pr, { form: { product: 'Antiga', problem: 'p', need: '' }, step: 1 }); await grava(teo, 'initiative-edit', y.id, { form: { problem: 'Do rascunho.' }, step: 1 }); const fecha = await db.initiative.findUniqueOrThrow({ where: { id: y.id } }); await grava(teo, 'initiative-close', y.id, { form: { outcome: 'ENTREGUE', note: 'Nota antiga', participants: [], result: 'CEDO', impact: '', delivery: 'Rascunho antigo', base: JSON.stringify([fecha.closeOutcome, fecha.closeNote ?? '', fecha.closeResult, fecha.closeImpact ?? '', fecha.closeDelivery ?? '']) }, step: 0 });
  const p = await teo.aba(); await nova(p); await p.click(`${D} button:text-is("Voltar")`); await p.waitForTimeout(600); igual('(13) rascunho antigo de criar abre sem produto e sem mensagem', [await p.inputValue(NOME), await marcado(p), await p.locator(`${ATIVA} [role=alert]`).count()], ['Antiga', 'Sem produto', 0]);
  await p.goto(url(y.id, 'mesa')); await abre(p, 'Editar'); confere('(13) rascunho antigo de editar', await p.inputValue(PROBLEMA), 'Do rascunho.'); await prox(p, 2); await gravando(p, y.i, () => p.click(`${D} button:text-is("Salvar mudanças")`)); await fechou(p); confere('(13) não desliga o produto', await ligado(y.id), a);
  await abre(p, 'Finalizar iniciativa'); igual('(13) rascunho antigo de finalizar', [await marcado(p), await p.inputValue(NOTA)], ['Aba um', 'Nota antiga']); await prox(p, 3); await gravando(p, `${y.i}/close`, () => p.locator(`${D} .wz-nav button`).last().click()); await fechou(p); confere('(13) finaliza sem desligar', await ligado(y.id), a); await p.close();
}

// ---------- 2: projeto sem produtos ----------
async function semProdutos() {
  const casa = (await dona.api('POST', '/api/projects', { name: 'Sem Produtos', segment: 'Fintech', skills: ['A'] })).d.project.id, p = await dona.aba(); await p.goto(`${BASE}/p/${casa}/iniciativas`); await p.getByRole('button', { name: 'Nova iniciativa' }).first().click(); await p.waitForSelector(ATIVA);
  confere('(2) criar sem a pergunta', await reto(p.locator(ATIVA)), /^PERGUNTA 1 DE 4 INICIATIVA · NOVA Como se chama a iniciativa\? É o nome que aparece na carta\.$/); await foto(p, 'sem-produtos-criar', false); await p.click(`${D} button:text-is("Próxima")`); confere('o erro da pergunta', await aparece(p, `${ATIVA} [role=alert]:text-is("Dê um nome à iniciativa para seguir.")`)); await p.fill(NOME, 'Sozinha'); await prox(p, 4); confere('(2) o resumo sem PRODUTO', /PRODUTO/.test(await p.locator(ATIVA).innerText()), false); await p.click(`${D} button:text-is("Criar iniciativa")`); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); const id = p.url().split('/').pop();
  await abre(p, 'Editar'); confere('(2) editar', /PRODUTO/i.test(await p.locator(ATIVA).innerText()), false); await p.keyboard.press('Escape'); await fechou(p);
  for (const d of await db.agentDoubt.findMany({ where: { initiativeId: id } })) { await dona.api('POST', `/api/initiatives/${id}/doubts/${d.id}/messages`, { text: 'Todos.' }); await dona.api('POST', `/api/initiatives/${id}/doubts/${d.id}/resolve`); } await dona.api('POST', `/api/initiatives/${id}/table`); await p.goto(`${BASE}/p/${casa}/iniciativas/${id}/mesa`);
  await abre(p, 'Finalizar iniciativa'); await p.fill(NOTA, 'Algo.'); confere('(2) finalizar sem a escolha', /PRODUTO/i.test(await p.locator(ATIVA).innerText()), false); await p.click(`${ATIVA} [role=radio]:text-is("Cancelada")`); await prox(p); confere('(2) nem no resumo', /APRENDIZADO/.test(await p.locator(ATIVA).innerText()), false); await gravando(p, '/close', () => p.locator(`${D} .wz-nav button`).last().click()); await fechou(p); await p.close();
}

// ---------- 15: 390 px, teclado e movimento reduzido ----------
async function estreita() {
  const LONGO = 'Nimbo Conta Digital para Pequenos Negócios e Famílias de Todo Brasil'.slice(0, 60), ids = []; for (let k = 1; k <= 12; k++) ids.push(await produto(`${String(k).padStart(2, '0')} ${LONGO}`.slice(0, 60).trim()));
  const mil = `${'Semespacos'.repeat(9)} ${'Quem espera mais de um minuto desiste e não volta. '.repeat(30)}`.slice(0, 1000), nomes = await db.ecoProduct.findUniqueOrThrow({ where: { id: ids[0] } }); await feita('Abertura de conta para pessoas sem documento digital', ids[0], mil, { outcome: 'PARCIAL', result: 'PARTE', impact: mil }); await feita('Outra', ids[0], mil); await feita('Mais uma', ids[0], mil);
  const p = await joana.aba(); await p.setViewportSize({ width: 390, height: 844 }); const teo390 = await comMesa('Mesa estreita'); await dona.api('PATCH', teo390.i, { ecoProductId: ids[0] });
  const medir = async (nome, raiz) => { const r = await p.evaluate((s) => { const el = document.querySelector(s), v = (e) => e.getClientRects().length && !e.closest('[inert]') && !e.closest('[aria-hidden=true]');
    const baixos = [...el.querySelectorAll('button,a,[role=radio],textarea,input')].filter(v).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.textContent.slice(0, 20)} ${e.getBoundingClientRect().height}`);
    const miudos = [...el.querySelectorAll('*')].filter((e) => v(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.slice(0, 20));
    return { lado: document.documentElement.scrollWidth <= innerWidth && el.scrollWidth <= el.clientWidth + 1, baixos, miudos }; }, raiz); igual(`(15) 390 px, ${nome}: sem rolagem lateral, 44 px e 11 px`, r, { lado: true, baixos: [], miudos: [] }); };
  await nova(p); await primeira(p); await p.fill(NOME, 'Foto do documento'); await escolhe(p, nomes.name); await medir('escolha com 12 produtos', ATIVA); await foto(p, 'criar-escolha-390', false); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); confere('(15) foco visível na opção', await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return document.activeElement.getAttribute('role') === 'radio' && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; }));
  await p.keyboard.press('ArrowRight'); confere('(15) a seta troca a opção', (await marcado(p)).startsWith('02 ')); await p.keyboard.press('ArrowLeft'); igual('(15) o grupo tem nome e estado', await p.locator(`${GRUPO} [role=radio][aria-checked=true]`).count(), 1);
  await prox(p); await p.waitForTimeout(600); await medir('aprendizado na pergunta do problema', ATIVA); await p.locator(D).evaluate((e) => { e.scrollTop = 0; }); confere('(15) um aprendizado só, com "Ler todos os 3"', await p.locator(`${ATIVA} .ini-learn-item:visible`).count() === 1 && await p.locator(`${ATIVA} button:text-is("Ler todos os 3")`).isVisible());
  await p.click(`${ATIVA} button:text-is("Ler todos os 3")`); await p.waitForSelector(FOCO); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); await medir('carta em foco', FOCO); await foto(p, 'foco-criar-390', false); await p.keyboard.press('Escape'); await fechou(p, FOCO); await p.keyboard.press('Escape'); await fechou(p);
  await p.goto(url(teo390.id, 'mesa')); confere('(15) a mesa cabe', await cabe(p)); await abre(p, 'Finalizar iniciativa'); await p.fill(NOTA, mil); await medir('finalizar', ATIVA); await foto(p, 'finalizar-390', false); await p.keyboard.press('Escape'); await fechou(p);
  await p.goto(`${ECO}/${ids[0]}/insights`); confere('(15) Insights cabe', await cabe(p)); await foto(p, 'insights-390'); await p.locator('[data-card-id]').last().click(); await p.waitForSelector(FOCO); await p.waitForTimeout(500); await medir('aprendizado em Insights', FOCO); await foto(p, 'insights-foco-390', false); await p.close();

  // movimento reduzido: a carta aparece e some sem animação
  const r = await teo.aba(); await r.emulateMedia({ reducedMotion: 'reduce' }); await nova(r); await primeira(r); await r.fill(NOME, 'Calma'); await escolhe(r, nomes.name); await r.click(`${D} button:text-is("Próxima")`); await r.waitForTimeout(600); await r.click(`${ATIVA} .ini-learn-item`); await r.waitForSelector(FOCO);
  const parada = await r.locator(FOCO).evaluate((e) => { const s = getComputedStyle(e); return s.animationName === 'none' || e.getAnimations().every((a) => a.playState === 'finished' || Number(a.effect.getTiming().duration) <= 1); }); confere('movimento reduzido: a carta abre parada', parada); const sai = Date.now(); await r.keyboard.press('Escape'); await fechou(r, FOCO); confere('e fecha na hora, só ela', Date.now() - sai < 200 && await r.locator(D).count() === 1); await r.close();
  for (const i of ids) await remove(i);
}

/** A regra do Esc mudou na BottomSheet: uma folha sozinha continua fechando, em outras telas. */
async function esc() {
  const conta = await produto('Do Esc'), x = await comMesa('Do Esc'), p = await dona.aba(), P = `${BASE}/p/${pr}`, eu = (await db.person.findFirstOrThrow({ where: { projectId: pr, name: 'Joana Reis' } })).id; await dona.api('POST', `/api/products/${conta}/cards`, { deck: 'insights', kind: 'Dados', title: 'Para editar', description: 'x' });
  const some = async (nome) => { await p.waitForSelector(D); await p.waitForTimeout(400); await p.keyboard.press('Escape'); confere(`Esc fecha: ${nome}`, await p.waitForSelector(D, { state: 'detached', timeout: 3000 }).then(() => true, () => false)); };
  for (const [nome, u, botao] of [['+ Produto', `${P}/ecossistema`, 'button:text-is("+ Produto")'], ['Editar produto', `${P}/ecossistema/${conta}`, 'button:text-is("Editar produto")'], ['+ Insight', `${P}/ecossistema/${conta}/insights`, 'button:text-is("+ Insight")'], ['+ Membro', `${P}/time`, 'button:has-text("+ Membro")'], ['Editar na mesa', url(x.id, 'mesa'), 'button:text-is("Editar")'], ['Finalizar', url(x.id, 'mesa'), 'button:text-is("Finalizar iniciativa")'], ['Excluir', url(x.id, 'mesa'), 'button:text-is("Excluir iniciativa")'], ['Comentar', url(x.id, 'mesa'), '[data-talk]'], ['evento da pessoa', `${P}/pessoas/${eu}/eventos`, 'button:has-text("+ ")']]) { await p.goto(u); await p.locator(botao).first().click(); await some(nome); }
  // folha aberta a partir de uma carta em foco
  await p.goto(`${P}/ecossistema/${conta}/insights`); await p.click('[data-card-id]'); await p.waitForSelector(FOCO); await p.click(`${FOCO} button:has-text("Editar carta")`); await some('Editar carta, aberta da carta em foco'); confere('e não sobra nada aberto', await p.locator('[role=dialog]:visible').count(), 0);
  // Esc com o foco fora de qualquer janela
  await p.click('button:text-is("+ Insight")'); await p.waitForSelector(D); await p.evaluate(() => document.activeElement?.blur()); await some('com o foco no corpo da página'); await p.close();
}

await roda({ criar, finalizar, totais, removido, api, juntos, semProdutos, estreita, esc });
