// Acertos pequenos (docs/iniciativas/acertos-pequenos/especificacao.md), pela interface, em 1280 e 390 px.
// O número no começo de cada checagem é o critério de aceite; o 7 é só servidor (tests/iniciativa-sumiu.test.ts).
// Uso, no shell que carregou scripts/ambiente-teste.sh:
//   node e2e/acertos-pequenos.mjs [lista|avisar|lideranca|limite|teclas|duvida|perfil]   (sem nome, roda tudo). SHOTS=/pasta guarda as telas.
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
import { pequenos } from './apoio/medidas.mjs';
import { ate, b, BASE, comMesa, confere, db, dona, em, errors, foto, joana, pr, roda, teo, url } from './apoio/iniciativas.mjs';
const LARGURAS = [[1280, 900], [390, 844]], D = 'section[role=dialog]', PROVISORIA = 'provisoria-123';
const igual = (nome, obtido, esperado) => confere(nome, JSON.stringify(obtido), JSON.stringify(esperado));
/** As duas larguras ao mesmo tempo, quando uma não mexe no que a outra lê. */
const nasDuas = (f) => Promise.all(LARGURAS.map(([w, h]) => f(w, h)));
const larga = async (quem, w, h) => { const p = await quem.aba(); await p.setViewportSize({ width: w, height: h }); return p; };
/** Critério 12: nada pequeno, cortado ou com rolagem lateral. `fora`: o que está na página atrás da janela. */
const medidas = async (p, nome, fora = /^$/) => igual(`12 · ${nome}: medidas`, (await pequenos(p)).filter((x) => !fora.test(x)), []);
const naTela = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
/** Dá 6 s para aparecer e continuar à vista por 0,8 s; se não, diz onde ficou. Esperar só a tela parar não serve: com a máquina cheia, a caixa fica parada antes de a tela rolar até ela. */
const onde = async (p, l) => { for (let k = 0, seguidas = 0; k < 60; k++) { seguidas = await naTela(l) ? seguidas + 1 : 0; if (seguidas === 8) return 'à vista'; await p.waitForTimeout(100); } return l.evaluate((e) => { const r = e.getBoundingClientRect(); return `fora da tela: de ${Math.round(r.top)} a ${Math.round(r.bottom)} px, em ${innerHeight}`; }); };
/** Aparelho lento: a página trava 300 ms logo depois do próximo `evento`. */
const trava = (p, evento) => p.evaluate((ev) => addEventListener(ev, () => setTimeout(() => { const t = performance.now(); while (performance.now() - t < 300); }), { capture: true, once: true }), evento);
const focado = (l) => l.evaluate((e) => e === document.activeElement);
const fechou = (p) => p.locator(D).waitFor({ state: 'detached' });
const proxima = async (p, n = 1) => { for (let k = 0; k < n; k++) { await p.click(`${D} button:text-is("Próxima")`); await p.waitForTimeout(600); } };
const pessoaDe = (nome) => db.person.findFirstOrThrow({ where: { projectId: pr, name: nome } });
const jo = await pessoaDe('Joana Reis'), te = await pessoaDe('Téo Martins'), perfil = (x, tela = '') => `${BASE}/p/${pr}/pessoas/${x.id}${tela}`;

// ---------- 1 e 2 · lista de espera ----------
async function lista() {
  const L = 'dialog[open]', abrir = '.promessa .btn >> nth=0', envia = `${L} button[type=submit]`, erro = (c) => `#wl-erro-${c}`, naLista = (p) => p.evaluate(() => !!document.activeElement?.closest('dialog[open]'));
  /** Dá a volta inteira, para a frente e para trás: o foco não sai da lista e passa pelo X. */
  const volta = async (p, nome) => {
    const n = await p.locator(`${L} :is(button, input, select)`).count(), ruim = [];
    for (const t of ['Tab', 'Shift+Tab']) { let x = false; for (let k = 0; k < n + 3; k++) { await p.keyboard.press(t); if (!await naLista(p)) ruim.push(`${t} ${k + 1} saiu`); x ||= await focado(p.locator(`${L} .fecha button`)); } if (!x) ruim.push(`${t} não passou pelo X`); }
    igual(`1 · ${nome}: Tab e Shift+Tab dão a volta`, ruim, []);
  };
  await nasDuas((w, h) => Promise.all(['light', 'dark'].map(async (colorScheme) => {
    const n = `${w} ${colorScheme === 'dark' ? 'escura' : 'clara'}`, ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme }), p = esperaPronta(await ctx.newPage());
    p.setDefaultTimeout(20_000); p.on('pageerror', (e) => errors.push(`pageerror (lista) ${e.message}`));
    await p.goto(BASE); await p.locator(abrir).focus(); await p.keyboard.press('Enter'); await p.locator(L).waitFor(); await p.waitForTimeout(600);
    const faltas = () => p.locator(`${L} .erro`).evaluateAll((l) => l.map((e) => e.id.slice(8)).join());
    await p.click(envia); await p.waitForTimeout(150);
    igual(`2 · ${n}: as três mensagens de uma vez, só a do foco anunciada`, [await faltas(), await p.locator(`${L} [role=alert]`).evaluateAll((l) => l.map((e) => e.id).join())], ['email,papel,aceite', 'wl-erro-email']);
    await foto(p, `b-email-${w}-${colorScheme}`, false); if (colorScheme === 'light') await medidas(p, `lista com erros em ${w}`, /"Entrar"/);
    for (const [c, alvo, corrige] of [['email', '#wl-email', () => p.fill('#wl-email', `${w}${colorScheme}${em('lista')}`)], ['papel', '#wl-papeis button >> nth=0', () => p.click('#wl-papeis button >> nth=1')], ['aceite', '#wl-aceite', () => p.check('#wl-aceite')]]) {
      await p.click(envia); await p.waitForTimeout(150);
      igual(`2 · ${n}: ${c}, foco no campo, mensagem à vista e ligada`, [await focado(p.locator(alvo)), await naTela(p.locator(alvo)), await naTela(p.locator(erro(c))), await p.locator(alvo).getAttribute('aria-describedby')], [true, true, true, `wl-erro-${c}`]);
      await foto(p, `b-${c}-${w}-${colorScheme}`, false);
      const antes = await faltas(); await corrige(); await p.locator(erro(c)).waitFor({ state: 'detached' }); igual(`2 · ${n}: corrigir ${c} tira só essa mensagem`, await faltas(), antes.split(',').slice(1).join());
    }
    // servidor e conexão: perto do botão de enviar
    for (const [caso, responde, frase] of [['servidor', (r) => r.fulfill({ status: 500, json: { error: 'Não deu para salvar. Tente de novo.' } }), /Não deu para salvar/], ['conexão', (r) => r.abort(), /Sem conexão/]]) {
      await p.route('**/api/wishlist', responde); await p.click(envia); const m = p.locator(`${L} .erro[role=alert]`); await m.filter({ hasText: frase }).waitFor(); await p.unroute('**/api/wishlist');
      const d = await m.evaluate((e) => document.querySelector('dialog .envia').getBoundingClientRect().top - e.getBoundingClientRect().bottom); confere(`2 · ${n}: erro de ${caso} logo acima do envio`, d >= 0 && d < 40 && await naTela(m));
    }
    if (colorScheme === 'light') {
      await volta(p, `${n}, formulário`);
      await p.fill('#wl-email', 'x'); await p.click(envia); await p.locator(erro('email')).waitFor(); await p.keyboard.press('Escape'); await p.locator(L).waitFor({ state: 'detached' });
      confere(`1 · ${n}: Esc fecha e o foco volta ao botão`, await focado(p.locator(abrir)));
      await p.keyboard.press('Enter'); await p.locator(L).waitFor(); igual(`2 · ${n}: reabrir limpa as mensagens`, await faltas(), ''); await p.fill('#wl-email', `${w}${em('lista')}`);
      await gravando(p, '/api/wishlist', () => p.click(envia)); await p.locator('#wl-copia').waitFor(); await volta(p, `${n}, inscrito`);
      await p.click('#wl-sair'); await gravando(p, '/api/wishlist', () => p.click(`${L} .envia button:has-text("Sair da lista")`)); await p.locator('#wl-fora').waitFor(); await volta(p, `${n}, fora da lista`);
      await p.keyboard.press('Escape'); await p.locator(L).waitFor({ state: 'detached' }); confere(`1 · ${n}: Esc no fim também devolve o foco`, await focado(p.locator(abrir)));
    }
    await ctx.close();
  })));
}

// ---------- 3 · "Avisar o manager" ----------
async function avisar() {
  const LONGO = 'Maria Aparecida Conceição dos Santos Albuquerque Cavalcanti de Vasconcelos', lider = await db.leadership.create({ data: { projectId: pr, personId: te.id, members: { create: { personId: jo.id } } } });
  const quem = await db.user.findFirstOrThrow({ where: { email: dona.email } });
  for (const [w, h] of LARGURAS) {
    const p = await larga(joana, w, h), toast = p.locator('.coops-atoast.is-on'), pede = () => p.locator('.coops-acard', { hasText: 'Figma' }).getByText('Avisar o manager').click();
    await p.goto(`${BASE}/p/${pr}/iniciativas`); await p.click('.coops-apill'); await p.waitForTimeout(500);
    await pede(); await toast.waitFor(); confere(`3 · ${w}: diz o nome da dona, com outra liderança no projeto`, await toast.innerText(), 'Aviso enviado para Marina Alves.'); await p.waitForTimeout(2600); confere(`3 · ${w}: continua na tela depois de 2 s`, await toast.count(), 1); await toast.waitFor({ state: 'detached' });
    await db.user.update({ where: { id: quem.id }, data: { name: LONGO } });
    await pede(); await toast.waitFor(); confere(`3 · ${w}: nome longo inteiro, dentro da tela`, !!await ate(async () => (await toast.innerText()).includes(LONGO) && await naTela(toast) && toast.evaluate((e) => e.scrollWidth <= e.clientWidth && e.offsetWidth <= 440), 3000)); await foto(p, `c-longo-${w}`, false);
    await db.user.update({ where: { id: quem.id }, data: { name: 'Marina Alves' } });
    await p.route('**/alerts/notify', (r) => r.fulfill({ status: 500, json: { error: 'x' } })); await pede(); await toast.filter({ hasText: 'Não deu' }).waitFor(); confere(`3 · ${w}: se falhar, a mensagem de antes`, await toast.innerText(), 'Não deu para avisar agora. Tente de novo.'); await p.close();
  }
  await db.leadership.delete({ where: { id: lider.id } });
}

// ---------- 4 · nova liderança ----------
async function lideranca() {
  await nasDuas(async (w, h) => {
    const p = await larga(dona, w, h), nome = `Bianca Rocha ${w}`, textos = [], carta = async () => textos.push(await p.locator(`${D} .coops-wz-card:not([inert])`).innerText(), await p.locator(`${D} .wz-nav`).innerText());
    await p.goto(`${BASE}/admin/${pr}`); await p.click('button:text-is("+ Adicionar liderança")'); await p.locator(D).waitFor(); await p.waitForTimeout(600);
    await carta(); confere(`4 · ${w}: a primeira carta diz quem passa o acesso`, textos[0], /Crie uma senha provisória e passe o e-mail e a senha para ela\./); await foto(p, `d-primeira-${w}`, false); await medidas(p, `nova liderança em ${w}`);
    await p.click('button:text-is("Eu serei a liderança")'); await carta(); confere(`4 · ${w}: "Eu serei a liderança"`, textos.at(-2), /continua entrando com a sua conta\./); await p.click('button:text-is("✓ Eu serei a liderança")');
    await p.fill('input[aria-label="Nome da liderança"]', nome); await p.fill('#lw-email', em(`lid${w}`)); await p.fill('#lw-senha', PROVISORIA);
    for (let k = 0; k < 4; k++) { await proxima(p); await carta(); }
    confere(`4 · ${w}: o resumo mostra e-mail e senha, e que a Coops não envia`, textos.at(-2).includes(em(`lid${w}`)) && textos.at(-2).includes(PROVISORIA) && textos.at(-2).includes('a Coops não envia e-mail')); await foto(p, `d-resumo-${w}`, false);
    igual(`4 · ${w}: nenhum passo fala em convite`, textos.filter((t) => /convite/i.test(t)), []);
    await gravando(p, '/leaderships', () => p.click('button:text-is("Adicionar liderança")')); await p.click(`button[aria-label="Associar squads e pessoas a ${nome}"]`); await p.locator(D).waitFor(); await proxima(p, 4);
    confere(`4 · ${w}: editar segue com "Salvar liderança" e sem senha`, await p.locator(`${D} button:text-is("Salvar liderança")`).count() === 1 && !/senha/.test(await p.locator(`${D} .coops-wz-card:not([inert])`).innerText())); await p.close();
  });
}

// ---------- 5 · limite de 20 itens ----------
const itens = (n, t) => Array.from({ length: n }, (_, k) => `${t} ${k + 1}`), CHEIA = 'Esta lista chegou a 20 itens, o limite. Para incluir outro, remova um.';
const LISTAS = [['pedidos', 'ped', 'Pedido', 'Pedidos'], ['radar', 'rad', 'Item de radar', 'Radar'], ['combinados', 'comb', 'Combinado', 'Combinados'], ['proximo', 'prox', 'Item do próximo encontro', 'Próximo encontro']];
async function limite() {
  const ativa = (p) => p.locator(`${D} .coops-wz-card:not([inert])`), guarda = (x, form, step) => dona.api('PUT', '/api/drafts', { scope: 'event:CHECKIN', entityId: x.id, payload: { form: { title: 'Prioridades', ...form }, step } });
  const abre = async (p, x) => { await p.goto(perfil(x, '/eventos')); await p.click('button:text-is("+ Registro")'); await p.click('.ev-opt:has-text("Check-in")'); await p.locator('.coops-wz-card').first().waitFor(); await p.waitForTimeout(700); };
  for (const [k, , , nome] of LISTAS) { const r = await dona.api('POST', `/api/people/${te.id}/events`, { type: 'CHECKIN', title: 'x', [k]: itens(21, 'i') }); confere(`5 · a API recusa 21 em ${k} e diz a lista`, `${r.status} ${r.d.error}`, `400 A lista “${nome}” aceita até 20 itens.`); }
  await nasDuas(async (w, h) => {
    const p = await larga(dona, w, h), alvo = w > 900 ? te : jo;
    await guarda(alvo, Object.fromEntries(LISTAS.map(([k]) => [k, itens(19, k)])), 2); await abre(p, alvo);
    for (const [k, id, campo] of LISTAS) {
      const c = ativa(p), caixa = p.locator(`#ev-${id}-limite`), entrada = c.locator(`input[aria-label="${campo}"]`);
      confere(`5 · ${w} · ${k}: com 19, sem contador nem aviso`, await caixa.count() === 0 && !/limite| de 20/.test(await c.innerText()));
      await entrada.fill('O vigésimo'); await entrada.press('Enter'); await caixa.waitFor(); igual(`5 · ${w} · ${k}: ao chegar a 20, a caixa diz o limite e recebe o foco`, [await caixa.innerText(), await focado(caixa), await entrada.count(), /O vigésimo/.test(await c.innerText())], [CHEIA, true, 0, true]);
      confere(`5 · ${w} · ${k}: a caixa está à vista`, await onde(p, caixa), 'à vista'); if (k === 'pedidos') { await foto(p, `e-cheia-${w}`, false); await medidas(p, `lista cheia em ${w}`); }
      await c.locator('button[aria-label^="Remover "]').last().click(); await entrada.waitFor(); confere(`5 · ${w} · ${k}: ao remover um, o campo volta com o foco`, await focado(entrada));
      if (k === 'pedidos') { await trava(p, 'submit'); await entrada.fill('De novo'); await entrada.press('Enter'); await caixa.waitFor(); confere(`5 · ${w}: o 20º com a página travada, a caixa fica à vista`, await onde(p, caixa), 'à vista'); await c.locator('button[aria-label^="Remover "]').last().click(); await entrada.waitFor(); }
      await proxima(p);
    }
    // rascunho antigo, acima do limite
    await gravando(p, '/api/drafts', () => p.keyboard.press('Escape')); await fechou(p); await p.waitForLoadState('networkidle'); await guarda(alvo, { pedidos: itens(3, 'p'), radar: itens(22, 'r') }, 6); await abre(p, alvo);
    let pediu = 0; p.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/events')) pediu++; });
    await p.click(`${D} button:text-is("Registrar")`); const caixa = p.locator('#ev-rad-limite'); await caixa.waitFor(); const lugar = await onde(p, caixa);
    igual(`5 · ${w}: "Registrar" volta à lista acima do limite, sem chamar a API`, [await caixa.innerText(), await focado(caixa), lugar, pediu, await ativa(p).locator('button[aria-label^="Remover "]').count()], ['Esta lista tem 22 itens, e o limite é 20. Remova 2 para registrar.', true, 'à vista', 0, 22]); await foto(p, `e-acima-${w}`, false);
    await p.click(`${D} .wz-dots button >> nth=6`); await p.waitForTimeout(700); await trava(p, 'click'); await p.click(`${D} button:text-is("Registrar")`); confere(`5 · ${w}: "Registrar" com a página travada, a caixa fica à vista`, await onde(p, caixa), 'à vista'); confere(`5 · ${w}: e com o foco`, await focado(caixa)); await foto(p, `e-travada-${w}`, false);
    for (let k = 0; k < 2; k++) await ativa(p).locator('button[aria-label^="Remover "]').last().click(); confere(`5 · ${w}: com 20, a caixa muda a frase`, await caixa.innerText(), CHEIA);
    await proxima(p, 3); await gravando(p, '/events', () => p.click(`${D} button:text-is("Registrar")`)); await fechou(p);
    await dona.api('DELETE', `/api/drafts?scope=event:CHECKIN&entityId=${alvo.id}`); for (const e of await db.personEvent.findMany({ where: { personId: alvo.id } })) await db.personEvent.delete({ where: { id: e.id } });
    await p.close();
  });
  // itens que continuam do último check-in não contam
  await dona.api('POST', `/api/people/${te.id}/events`, { type: 'CHECKIN', title: 'Anterior', pedidos: itens(2, 'antigo') }); const ev = await db.personEvent.findFirstOrThrow({ where: { personId: te.id, title: 'Anterior' } });
  await guarda(te, { pedidos: itens(20, 'novo'), retoma: { eventId: ev.id, marcas: {} } }, 3); const p = await larga(dona, 390, 844); await abre(p, te);
  confere('5 · com itens que continuam, a caixa fala em itens novos', await p.locator('#ev-ped-limite').innerText(), 'Esta lista chegou a 20 itens novos, o limite. Para incluir outro, remova um.'); await p.close();
}

// ---------- 6 · teclas na aba "Conversa" ----------
async function teclas() {
  const x = await comMesa('Abertura de conta'); await joana.api('POST', `${x.i}/moment`); await joana.api('POST', `${x.i}/plays`, { toolId: 'jtbd' });
  await nasDuas(async (w, h) => {
    const p = await larga(joana, w, h); await p.goto(url(x.id, 'momento')); await p.click('button[aria-label="Abrir Jobs to be done"]'); await p.waitForTimeout(900);
    const ve = () => p.locator('.s11-key').evaluateAll((l) => l.filter((e) => e.checkVisibility({ visibilityProperty: true })).length), caixas = () => p.locator('.s11-side').evaluateAll((l) => { const t = document.querySelector('.s11-stage').getBoundingClientRect(); return l.map((e) => { const r = e.getBoundingClientRect(); return [r.left - t.left, r.width, ...(innerWidth > 900 ? [r.height] : [])].map(Math.round); }); });
    const aba = async (t) => { await p.locator(`${D} [role=tab]:has-text("${t}")`).click(); await p.waitForTimeout(500); }, esperado = w > 900 ? 2 : 0, antes = await caixas();
    igual(`6 · ${w}: teclas em "Como seguir"`, await ve(), esperado); await aba('Conversa'); igual(`6 · ${w}: somem na "Conversa", sem mexer nos botões`, [await ve(), await caixas()], [0, antes]);
    igual(`6 · ${w}: os rótulos ficam`, await p.locator('.s11-side b').allInnerTexts(), ['← Descartar', 'Para a mesa →']); await foto(p, `f-conversa-${w}`, false); await medidas(p, `conversa em ${w}`); await aba('Suas notas'); igual(`6 · ${w}: voltam em "Suas notas"`, await ve(), esperado); await p.close();
  });
}

// ---------- 8 · dúvida já respondida ----------
async function duvida() {
  const PROBLEMA = 'Metade das pessoas para na foto do documento.', FRASE = 'Esta dúvida já foi respondida: alguém preencheu o problema em “Editar”.', TEXTO = 'Quem abre a conta pelo celular desiste na selfie.';
  const nova = async (product) => { const id = (await dona.api('POST', `/api/projects/${pr}/initiatives`, { product })).d.initiative.id; return { id, i: `/api/initiatives/${id}`, dela: (await db.agentDoubt.findFirstOrThrow({ where: { initiativeId: id }, orderBy: { position: 'asc' } })).id }; };
  const preenche = (x) => dona.api('PATCH', x.i, { product: 'Selfie', problem: PROBLEMA, need: '' }), rascunho = async (x) => (await joana.api('GET', `/api/drafts?scope=initiative:doubts&entityId=${x.id}`)).d.draft?.payload?.[x.dela];
  await nasDuas(async (w, h) => {
    const p = await larga(joana, w, h), folha = p.locator(D), responder = p.locator('button:text-is("Responder")').first(), cartas = p.locator('section[aria-label="O que o agente entendeu"]');
    await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    // com texto escrito: a folha fica, mostra o que mudou e deixa copiar
    const x = await nova('Selfie'); await p.goto(url(x.id)); await responder.click(); await p.fill('#conf-reply', TEXTO); await ate(() => rascunho(x)); if ((await preenche(x)).status !== 200) throw new Error('o problema não foi preenchido');
    await gravando(p, '/messages', () => p.click('button:text-is("Enviar")'), 'recusa'); const aviso = folha.locator('.coops-anotice'); await aviso.waitFor(); await folha.getByText(PROBLEMA).waitFor();
    confere(`8 · ${w}: a folha explica`, await aviso.innerText(), FRASE); confere(`8 · ${w}: o foco vai ao aviso`, await aviso.evaluate((e) => e.parentElement === document.activeElement));
    igual(`8 · ${w}: pergunta, texto só leitura e botões`, [await folha.getByText('Qual problema essa iniciativa resolve, e para quem?').count(), await p.inputValue('#conf-reply'), await p.locator('#conf-reply').evaluate((e) => e.readOnly), await folha.locator('button:text-is("Enviar"), button:text-is("Sim, resolver dúvida")').count()], [1, TEXTO, true, 0]);
    await p.waitForTimeout(500); await foto(p, `h-folha-${w}`, false); await medidas(p, `dúvida que saiu em ${w}`);
    await p.click('button:text-is("Copiar texto")'); confere(`8 · ${w}: copia o texto`, await aparece(p, 'button:text-is("Copiado ✓")') && await p.evaluate(() => navigator.clipboard.readText()) === TEXTO);
    await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('negado')); }); await p.locator('button:text-is("Copiar texto")').click(); confere(`8 · ${w}: cópia negada seleciona o texto`, !!await ate(() => p.locator('#conf-reply').evaluate((e) => e === document.activeElement && e.selectionStart === 0 && e.selectionEnd === e.value.length && e.value.length > 0)));
    if (w === 390) await p.keyboard.press('Escape'); else await folha.locator('button:text-is("Fechar")').click(); await fechou(p);
    confere(`8 · ${w}: fechar devolve o foco às cartas`, await focado(cartas)); confere(`8 · ${w}: e descarta o rascunho`, !!await ate(async () => !(await rascunho(x)))); confere(`8 · ${w}: a pessoa segue: a próxima dúvida abre`, await (async () => { await responder.click(); await p.fill('#conf-reply', 'Quem tem celular antigo.'); await gravando(p, '/messages', () => p.click('button:text-is("Enviar")')); return true; })());
    // resolver, sem texto: a folha fecha e a página diz. Hoje "Editar" só tira a dúvida sem resposta; aqui ela sai direto do banco
    const tira = (v) => db.agentDoubt.delete({ where: { id: v.dela } });
    const y = await nova('Selfie'); await joana.api('POST', `${y.i}/doubts/${y.dela}/messages`, { text: TEXTO }); await p.goto(url(y.id)); await responder.click(); await p.locator('button:text-is("Sim, resolver dúvida")').waitFor(); await preenche(y); await tira(y);
    await gravando(p, '/resolve', () => p.click('button:text-is("Sim, resolver dúvida")'), 'recusa'); await fechou(p); const naPagina = p.locator('span[role=alert]'); await naPagina.waitFor(); await cartas.getByText(PROBLEMA, { exact: true }).waitFor(); await p.waitForTimeout(300);
    confere(`8 · ${w}: resolver a que saiu fecha a folha e explica na página`, await naPagina.innerText(), FRASE); confere(`8 · ${w}: à vista`, !!await ate(() => naTela(naPagina))); await foto(p, `h-pagina-${w}`, false);
    // reabrir
    const z = await nova('Selfie'); await joana.api('POST', `${z.i}/doubts/${z.dela}/messages`, { text: TEXTO }); await joana.api('POST', `${z.i}/doubts/${z.dela}/resolve`); await p.goto(url(z.id)); await p.locator('button:text-is("Reabrir dúvida")').waitFor(); await tira(z);
    await gravando(p, '/resolve', () => p.click('button:text-is("Reabrir dúvida")'), 'recusa'); await naPagina.waitFor(); await p.locator('button:text-is("Reabrir dúvida")').waitFor({ state: 'detached' }); confere(`8 · ${w}: reabrir a que saiu explica na página`, await naPagina.innerText(), FRASE); confere(`8 · ${w}: e o foco fica nas cartas`, await focado(cartas)); await p.close();
  });
}

// ---------- 10 e 11 · perfil ----------
async function perfilDela() {
  const decks = '#mb-decks', estudos = async (lista) => { await db.studyItem.deleteMany({ where: { personId: jo.id } }); const t = Date.now(); for (const [k, progress] of lista.entries()) await db.studyItem.create({ data: { personId: jo.id, type: 'LIVRO', title: `Livro ${k}`, total: 10, progress, createdAt: new Date(t - (lista.length - k) * 1000) } }); }; // um segundo entre eles: criados no mesmo milésimo, a ordem seria sorteada
  const uma = await db.skill.findMany({ where: { projectId: pr } }); confere('10 · (preparo: o projeto tem uma skill)', uma.length, 1);
  // progresso de cada livro, do mais antigo ao mais recente → número, rótulo, filtro, e o livro da carta: o mais recente do grupo do número
  const casos = [[[0, 0, 3, 5, 10], '2', 'ESTUDANDO', 'Estudando', 'Livro 3', 50], [[5, 3, 0, 10], '2', 'ESTUDANDO', 'Estudando', 'Livro 1', 30], [[5, 10, 0], '1', 'ESTUDANDO', 'Estudando', 'Livro 0', 50], [[0, 0, 10], '2', 'NA FILA', 'Na fila', 'Livro 1', 0], [[10, 10], '0', 'ESTUDANDO', 'Estudando', 'Livro 1', 100]];
  // a página abre uma vez por estado e muda de largura
  const p = await joana.aba(), m = await dona.aba(), vazio = (x) => x.locator('article[aria-label="Deck de skills vazio"]');
  const skills = async (caso, eu, ela) => { await Promise.all([p, m].map((x) => x.goto(perfil(jo)))); for (const [width, height] of LARGURAS) { for (const x of [p, m]) await x.setViewportSize({ width, height }); confere(`10 · ${width}: ${caso}, a própria pessoa`, await vazio(p).innerText(), eu); confere(`10 · ${width}: ${caso}, manager`, await vazio(m).innerText(), ela); } };
  await skills('uma skill', /Faça sua autoavaliação na skill do projeto\./, /(^|\n)1 skill do projeto esperando sua avaliação\./);
  const outra = await db.skill.create({ data: { projectId: pr, name: 'Pesquisa', position: 1 } }); await skills('duas', /nas 2 skills do projeto\./, /(^|\n)2 skills do projeto esperando sua avaliação\./); await db.skill.delete({ where: { id: outra.id } });
  for (const [progresso, numero, rotulo, filtro, livro, pct] of casos) {
    await estudos(progresso); await Promise.all([p.goto(perfil(jo)), m.goto(perfil(jo, '/brain-gym'))]);
    for (const [width, height] of LARGURAS) {
      for (const x of [p, m]) await x.setViewportSize({ width, height }); const carta = p.locator('a[aria-label^="Abrir o deck de Brain gym"]').first();
      confere(`11 · ${width}: [${progresso}] mostra ${numero} ${rotulo}, com ${livro} em ${pct}%`, (await carta.innerText()).replace(/\s+/g, ' '), new RegExp(`${numero} ${rotulo} .*${livro} ${pct}% · ${progresso.length} conteúdos`)); confere(`11 · ${width}: igual ao filtro "${filtro}" do Brain gym`, (await m.locator(`[role=tab]:has-text("${filtro}")`).innerText()).replace(/\s+/g, ' '), `${filtro} · ${numero}`);
      if (rotulo === 'NA FILA') { await carta.scrollIntoViewIfNeeded(); await foto(p, `k-fila-${width}`, false); await medidas(p, `perfil em ${width}`); }
    }
  }
  await p.close(); await m.close();
}

// sem nome, em dois grupos: dentro de cada um, nenhuma parte mexe no que a outra lê
const partes = { lista, avisar, lideranca, limite, teclas, duvida, perfil: perfilDela }, grupo = (...l) => () => Promise.all(l.map((f) => f()));
await roda(process.argv[2] ? partes : { 'lista, avisar, lideranca e limite': grupo(lista, avisar, lideranca, limite), 'teclas, duvida e perfil': grupo(teclas, duvida, perfilDela) });
