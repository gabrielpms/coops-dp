// Envio que fica sem resposta (docs/iniciativas/envio-sem-resposta): o rascunho ou o envio param, ou a rede cai, e a pessoa é avisada e tenta de novo. Os números entre parênteses são os critérios de aceite.
// Um fluxo só: node e2e/envio-sem-resposta.mjs finalizar. Capturas: SHOTS=/pasta. Os fluxos rodam ao mesmo tempo, cada um na própria janela, porque quase todo o tempo é de espera.
process.env.S3_PORT = '0'; // aqui nenhum anexo é usado: uma porta livre, para rodar ao lado dos roteiros que dividem a do armazenamento falso
const { b, BASE, cabe, comMesa, confere, db, dona, errors, fim, foto, joana, pr } = await import('./apoio/iniciativas.mjs');
const { aparece, esperaPronta } = await import('./apoio/pagina.mjs');

const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`, SEM = 'Sem conexão. Tente de novo.', AINDA = 'Ainda tentando…';
const AVISO = `${D} [role=alert]:text-is("${SEM}")`, botao = (texto) => `${D} button:text-is("${texto}")`;
const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
const pid = async (name) => (await db.person.findFirstOrThrow({ where: { projectId: pr, name } })).id;
const rascunhos = (entityId, scope) => db.draft.count({ where: { entityId, scope } });
/** Uma janela só deste fluxo: ficar sem rede em uma não mexe nas outras. */
const janela = async (quem, width, height) => {
  const c = await b.newContext({ viewport: { width, height }, storageState: await quem.ctx.storageState() }), p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror em ${new URL(p.url()).pathname}: ${e.message.slice(0, 200)}`)); return p;
};
const prox = async (p, n = 1) => { for (let i = 0; i < n; i++) { await p.click(botao('Próxima')); await p.waitForTimeout(600); } };
const fecha = async (p) => { await p.keyboard.press('Escape'); await p.locator(D).waitFor({ state: 'detached' }); await p.waitForTimeout(400); };
/** Toda gravação de rascunho fica a caminho, sem nunca responder. Devolve como soltar. */
const paraRascunhos = async (p) => { const f = (r) => (r.request().method() === 'GET' ? r.fallback() : undefined); await p.route('**/api/drafts*', f); return () => p.unroute('**/api/drafts*', f); };
const paraEnvio = async (p, { rota, metodo }) => { const f = (r) => (r.request().method() === metodo ? undefined : r.fallback()); await p.route(rota, f); return () => p.unroute(rota, f); };
/** Quantos segundos até o aviso; NaN se não veio em `ate` segundos. */
const avisa = async (p, ate, inicio) => ((await aparece(p, AVISO, ate * 1000)) ? (Date.now() - inicio) / 1000 : NaN);
const entre = (s, de, a) => (s >= de && s <= a) || s;
/** O aviso e o botão de tentar de novo inteiros na tela. */
const aVista = (p, acao) => p.evaluate(([texto, rotulo]) => {
  const inteiro = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
  const s = document.querySelector('.coops-sheet'), acha = (q, t) => [...s.querySelectorAll(q)].find((e) => e.textContent === t);
  return inteiro(acha('[role=alert]', texto)) && inteiro(acha('button', rotulo));
}, [SEM, acao]);

/**
 * O mesmo percurso em cada lugar. `abre` leva até o botão que envia, `mexe` escreve algo que vira rascunho, `guardado` diz se o texto está na tela
 * e `feito` conta o que o servidor gravou.
 */
async function percurso(nome, p, f) {
  const c = (texto, ...v) => confere(`${nome} · ${texto}`, ...v), chegaram = [], ehEnvio = (r) => r.method() === f.metodo && f.alvo.test(new URL(r.url()).pathname);
  p.on('request', (r) => { if (ehEnvio(r)) chegaram.push(r.url()); });
  const toca = async () => { await p.click(botao(f.acao)); return Date.now(); };
  const livre = async (qual) => { c(`${qual} o botão volta`, await p.locator(botao(f.acao)).isEnabled() && await p.locator(botao(f.acao)).getAttribute('aria-disabled') !== 'true'); c(`(11) ${qual} aviso e botão à vista`, await aVista(p, f.acao)); };
  const segura = async (qual) => { await p.keyboard.press('Escape'); await p.waitForTimeout(300); c(`(12) ${qual} a folha não fecha`, await p.locator(D).count(), 1); };

  // 1. o rascunho nunca responde
  await f.abre(p); let solta = await paraRascunhos(p); await f.mexe(p, 'um'); let t = await toca(); await p.waitForTimeout(1500); if (f.rola) await p.locator(D).evaluate((e) => { e.scrollTop = 0; }); await segura('(1) na espera do rascunho,');
  const s1 = await avisa(p, 30, t); c('(1) rascunho parado: avisa em cerca de 8 s', entre(s1, 6, 10)); if (!(s1 <= 10)) return; // sem o aviso, o resto só repetiria a falha
  await livre('(1)'); igual(`${nome} · (1) nada foi enviado nem gravado`, [chegaram.length, await f.feito()], [0, 0]); await foto(p, `${nome}-rascunho-parado`, false); c('não rola para o lado', await cabe(p));
  c('(7) o texto continua depois do aviso', await f.guardado(p, 'um')); await fecha(p); c('(5) com o aviso, a folha volta a fechar', await p.locator(D).count(), 0);
  await f.reabre(p); c('(7) e depois de fechar e reabrir', await f.guardado(p, 'um')); await solta();
  // 4. a rede cai com o rascunho a caminho
  solta = await paraRascunhos(p); await f.mexe(p, 'dois'); await toca(); await p.waitForTimeout(700); t = Date.now(); await p.context().setOffline(true); c('(4) rede cai com o rascunho a caminho: avisa em até 2 s', entre(await avisa(p, 5, t), 0, 2)); await p.context().setOffline(false); await solta();
  igual(`${nome} · (4) nada foi gravado`, [chegaram.length, await f.feito()], [0, 0]);
  // 7. com a rede de volta, o rascunho volta a ser guardado, e sobrevive a recarregar
  await f.mexe(p, 'três'); await p.waitForTimeout(f.guardaEm ?? 1500); await p.reload(); await f.reabre(p); c('(7) o texto está lá depois de recarregar', await f.guardado(p, 'três'));
  // 3, 10 e 12. o envio nunca responde
  solta = await paraEnvio(p, f); t = await toca(); await p.waitForTimeout(8500 - (Date.now() - t)); c('(10) até 10 s, o rótulo é o de sempre', await p.locator(botao(f.espera)).count(), 1);
  await p.waitForTimeout(10_800 - (Date.now() - t)); igual(`${nome} · (10) depois de 10 s, diz que ainda tenta, também ao leitor de tela`, [await p.locator(botao(AINDA)).count(), await p.locator(`${D} [role=status]`).innerText()], [1, AINDA]); await foto(p, `${nome}-ainda`, false);
  await segura('(3) no envio,'); if (f.rola) await p.locator(D).evaluate((e) => { e.scrollTop = 0; });
  c('(3) envio parado: avisa em cerca de 20 s', entre(await avisa(p, 15, t), 18, 23)); await livre('(3)'); igual(`${nome} · (3) foi um envio só, e nada foi gravado`, [chegaram.length, await f.feito()], [1, 0]); await foto(p, `${nome}-envio-parado`, false);
  // 4. a rede cai com o envio a caminho
  await toca(); await p.waitForTimeout(700); t = Date.now(); await p.context().setOffline(true); c('(4) rede cai com o envio a caminho: avisa em até 2 s', entre(await avisa(p, 5, t), 0, 2)); await livre('(4)'); await p.context().setOffline(false); await solta();
  c('(7) o texto continua', await f.guardado(p, 'três')); const antes = chegaram.length;
  // 2. a rede volta
  await toca(); await f.conclui(p); igual(`${nome} · (2) tentar de novo conclui, uma vez só`, [chegaram.length - antes, await f.feito()], [1, 1]);
  await p.waitForTimeout(6000); c('(2) e o rascunho não reaparece', await f.sobra(), 0); // 5 s é o prazo em que os rascunhos da mesa tentam de novo
  await p.context().close();
}

// ---------- os quatro lugares que esperam o rascunho ----------
const mesa = (id) => `${BASE}/p/${pr}/iniciativas/${id}/mesa`, sai = (p) => p.locator(D).waitFor({ state: 'detached' });
const LONGO = 'Quatro em cada dez pessoas abandonam o cadastro na etapa de documentos, e quem volta começa do zero. '.repeat(9);

/** 390 px e muita gente na mesa: o resumo fica longo, e o aviso nasceria abaixo da dobra. */
async function finalizar() {
  const x = await comMesa('Abertura de conta'), gente = await db.person.createManyAndReturn({ data: Array.from({ length: 14 }, (_, i) => ({ projectId: pr, name: `Pessoa ${i + 1} de Albuquerque e Vasconcelos` })) });
  await db.initiativeParticipant.createMany({ data: gente.map((g) => ({ initiativeId: x.id, personId: g.id })) });
  const abre = (p) => p.click('button:text-is("Finalizar iniciativa")').then(() => p.locator(ATIVA).waitFor()).then(() => p.waitForTimeout(600)), p = await janela(dona, 390, 844); await p.goto(mesa(x.id));
  await percurso('finalizar', p, {
    acao: 'Finalizar e registrar no perfil', espera: 'Finalizando…', rota: '**/close', metodo: 'POST', alvo: /\/close$/, rola: true,
    abre: async () => { await abre(p); await prox(p, 2); await p.click(`${ATIVA} [role=radio]:text-is("Veio")`); await prox(p); }, reabre: abre,
    mexe: (_, v) => p.fill('#cd-entrega', `Conta ${v}`).then(() => p.waitForTimeout(800)) /* a gravação sai 600 ms depois de escrever */, guardado: async (_, v) => (await p.inputValue('#cd-entrega')) === `Conta ${v}`,
    feito: () => db.initiative.count({ where: { id: x.id, status: 'ENCERRADA' } }), conclui: () => sai(p), sobra: () => rascunhos(x.id, 'initiative-close'),
  });
  const donos = (await db.delivery.findMany({ where: { initiativeId: x.id, title: 'Conta três' }, select: { personId: true } })).map((d) => d.personId);
  igual('finalizar · (2) uma entrega por pessoa da mesa, com o último texto', [donos.length, new Set(donos).size], Array(2).fill(await db.initiativeParticipant.count({ where: { initiativeId: x.id } })));
}

/** Textos longos em 390 px: rolada durante a espera, a carta esconde o aviso. */
async function editar() {
  const x = await comMesa('Extrato', LONGO), p = await janela(joana, 390, 844), abre = (q) => q.click('.ms-ini button:text-is("Editar")').then(() => q.locator(ATIVA).waitFor()).then(() => q.waitForTimeout(600)); await p.goto(mesa(x.id));
  const pontos = (k) => p.click(`${D} button[aria-label="Ir para a pergunta ${k}"]`).then(() => p.waitForTimeout(600)), NEC = 'textarea[aria-label="Necessidade"]';
  await percurso('editar', p, {
    acao: 'Salvar mudanças', espera: 'Salvando…', rota: `**/api/initiatives/${x.id}`, metodo: 'PATCH', alvo: new RegExp(`/initiatives/${x.id}$`), rola: true,
    abre: async () => { await abre(p); await prox(p, 3); }, reabre: abre, mexe: async (_, v) => { await pontos(3); await p.fill(NEC, `${LONGO} ${v}`); await prox(p); }, guardado: async (_, v) => (await p.inputValue(NEC)).endsWith(` ${v}`),
    feito: () => db.initiative.count({ where: { id: x.id, need: { endsWith: ' três' } } }), conclui: () => sai(p), sobra: () => rascunhos(x.id, 'initiative-edit'),
  });
}

/** O rascunho é o da carta de contexto aberta antes: a folha de excluir espera por ele. */
async function excluir() {
  const x = await comMesa('Pix agendado'), p = await janela(dona, 1280, 900), TEXTO = 'textarea[aria-label="Texto da carta"]', CARTA = '[data-card-id="FLUXO"] button:text-is("Editar")'; await dona.api('PUT', `${x.i}/context/FLUXO`, { text: 'Três telas', links: [] }); await p.goto(mesa(x.id));
  const abre = () => p.click('button:text-is("Excluir iniciativa")').then(() => p.locator(D).waitFor()).then(() => p.waitForTimeout(600)), naCarta = async (faz) => { if (await p.locator(D).count()) await fecha(p); await p.click(CARTA); await p.locator(TEXTO).waitFor(); await p.waitForTimeout(600); const v = await faz(); await fecha(p); await abre(); return v; };
  await percurso('excluir', p, {
    acao: 'Excluir iniciativa', espera: 'Excluindo…', rota: `**/api/initiatives/${x.id}`, metodo: 'DELETE', alvo: new RegExp(`/initiatives/${x.id}$`), guardaEm: 7000,
    abre, reabre: abre, mexe: (_, v) => naCarta(() => p.fill(TEXTO, `Telas ${v}`)), guardado: (_, v) => naCarta(async () => (await p.inputValue(TEXTO)) === `Telas ${v}`),
    feito: async () => 1 - await db.initiative.count({ where: { id: x.id } }), conclui: () => p.waitForURL('**/iniciativas'), sobra: () => db.draft.count({ where: { entityId: x.id } }),
  });
}

/** A tela abriu, mas a busca do rascunho guardado nunca respondeu: excluir também esperava por ela. */
async function busca() {
  const x = await comMesa('Boleto'), c = await b.newContext({ storageState: await dona.ctx.storageState() }), p = await c.newPage(), nunca = () => {}; await p.route('**/api/drafts*', nunca); await p.goto(mesa(x.id)); await p.waitForTimeout(2500);
  await p.click('button:text-is("Excluir iniciativa")'); await p.click(botao('Excluir iniciativa')); confere('busca · (5) rascunho que não carrega: excluir avisa em cerca de 8 s', entre(await avisa(p, 30, Date.now()), 6, 10));
  await p.unroute('**/api/drafts*', nunca); await p.click(botao('Excluir iniciativa')); confere('busca · (2) com a rede de volta, exclui', await p.waitForURL('**/iniciativas', { timeout: 15_000 }).then(() => true, () => false)); confere('busca · e sai do banco', await db.initiative.count({ where: { id: x.id } }), 0); await c.close();
}

/** O mesmo deck serve à pessoa e ao manager: cada um com a própria rota e o próprio rascunho. */
const brainGym = (nome, quem, { acao, espera, rota, scope, botaoNovo, tipo, tabela, passos }) => async () => {
  const id = await pid('Joana Reis'), p = await janela(quem, ...(quem === joana ? [1280, 900] : [390, 844])), T = '[aria-label="Título do conteúdo"]'; await p.goto(`${BASE}/p/${pr}/pessoas/${id}/brain-gym`);
  const abre = async () => { await p.click(botaoNovo); await p.click(`${D} button.coops-card:has-text("${tipo}")`); await p.locator(ATIVA).waitFor(); await p.waitForTimeout(600); };
  await percurso(nome, p, {
    acao, espera, rota: `**/api/people/*/${rota}`, metodo: 'POST', alvo: new RegExp(`/${rota}$`), abre, reabre: abre,
    mexe: async (_, v) => { await p.click(`${D} button[aria-label="Ir para a pergunta 1"]`); await p.waitForTimeout(600); await p.fill(T, `Livro ${v}`); await prox(p, passos); }, guardado: async (_, v) => (await p.inputValue(T)) === `Livro ${v}`,
    feito: () => tabela.count({ where: { personId: id, title: 'Livro três' } }), conclui: () => sai(p), sobra: () => rascunhos(id, scope),
  });
};
const conteudo = brainGym('conteudo', joana, { acao: 'Criar carta', espera: 'Criando carta…', rota: 'study', scope: 'study', botaoNovo: 'button:text-is("+ Conteúdo")', tipo: 'Livro', tabela: db.studyItem, passos: 2 });
const sugestao = brainGym('sugestao', dona, { acao: 'Enviar', espera: 'Enviando…', rota: 'suggestions', scope: 'study-suggestion', botaoNovo: 'button:text-is("+ Sugerir conteúdo")', tipo: 'Livro', tabela: db.studySuggestion, passos: 3 });

/** "Contar o resultado" não tem rascunho no servidor: só o envio pode parar. */
async function resultado() {
  const x = await comMesa('Cartão'); await dona.api('POST', `${x.i}/close`, { outcome: 'ENTREGUE', note: '', participants: [], delivery: '', result: 'CEDO', impact: '' });
  const p = await janela(dona, 390, 844), f = { rota: '**/close', metodo: 'PATCH' }, salvar = botao('Salvar resultado'), abre = () => p.click('button:text-is("Contar o resultado")').then(() => p.locator(D).waitFor()).then(() => p.waitForTimeout(600)); await p.goto(mesa(x.id)); await abre();
  await p.click(`${D} [role=radio]:text-is("Veio")`); await p.fill('#cd-impacto', 'Menos 10%'); const solta = await paraEnvio(p, f); await p.click(salvar); const t = Date.now(); await p.waitForTimeout(500); confere('resultado · o rótulo da espera', await p.locator(botao('Salvando…')).count(), 1);
  await p.waitForTimeout(10_800 - (Date.now() - t)); confere('resultado · (10) depois de 10 s, diz que ainda tenta', await p.locator(botao(AINDA)).count(), 1); await foto(p, 'resultado-ainda', false); await p.keyboard.press('Escape'); await p.waitForTimeout(300); confere('resultado · (12) a folha não fecha', await p.locator(D).count(), 1);
  confere('resultado · avisa em cerca de 20 s', entre(await avisa(p, 15, t), 18, 23)); confere('resultado · aviso e botão à vista', await aVista(p, 'Salvar resultado')); await foto(p, 'resultado-aviso', false); await fecha(p); confere('resultado · (12) com o aviso, volta a fechar', await p.locator(D).count(), 0);
  await abre(); confere('resultado · (7) o texto fica', await p.inputValue('#cd-impacto'), 'Menos 10%'); await solta(); await p.click(salvar); await sai(p); igual('resultado · tentar de novo grava', await db.initiative.findUniqueOrThrow({ where: { id: x.id }, select: { closeResult: true, closeImpact: true } }), { closeResult: 'VEIO', closeImpact: 'Menos 10%' }); await p.context().close();
}

const fluxos = { finalizar, editar, excluir, busca, conteudo, sugestao, resultado }, so = process.argv[2];
await Promise.all(Object.entries(fluxos).filter(([n]) => !so || n === so).map(async ([n, f]) => { try { await f(); } catch (e) { confere(`${n} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => l.includes('envio-sem-resposta')) ?? ''}`, false); } }));
await db.$disconnect(); await fim(b, errors);
