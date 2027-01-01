// Editar e excluir uma iniciativa (docs/iniciativas/editar-excluir-iniciativa), pela interface: deck de editar, confirmação de excluir, permissões e 390 px.
// Uma parte só: node e2e/editar-excluir-iniciativa.mjs excluir. Capturas: SHOTS=/pasta. Os números entre parênteses são os critérios de aceite.
import { aparece, gravando } from './apoio/pagina.mjs';
import { analisa, ate, BASE, cabe, comMesa, confere, db, dona, foto, joana, objetos, poe, pr, roda, teo, url } from './apoio/iniciativas.mjs';

const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`, LISTA = `${BASE}/p/${pr}/iniciativas`;
const PRODUTO = 'input[aria-label="Nome da iniciativa"]', PROBLEMA = 'textarea[aria-label="Problema"]', NECESSIDADE = 'textarea[aria-label="Necessidade"]';
const NAO_ACHA = 'Iniciativa não encontrada. Ela pode ter sido excluída.', ENCERRADA = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.';
const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
const pid = async (nome) => (await db.person.findFirstOrThrow({ where: { projectId: pr, name: nome } })).id;
const gente = { joana: await pid('Joana Reis'), teo: await pid('Téo Martins') };
const cria = async (w, product, mais = {}) => { const r = await w.api('POST', `/api/projects/${pr}/initiatives`, { product, ...mais }); if (r.status !== 201) throw new Error(`criar: ${r.status}`); return r.d.initiative.id; };
const rascunhos = (id) => db.draft.count({ where: { entityId: id } });
const prox = async (p) => { await p.click(`${D} button:text-is("Próxima")`); await p.waitForTimeout(600); };
const fechou = (p) => p.locator(D).waitFor({ state: 'detached' });
const editar = async (p) => { await p.click('button:text-is("Editar"):not([data-card-id] *)'); await p.locator(D).waitFor(); await p.waitForTimeout(600); };
const excluir = async (p) => { await p.click('button:text-is("Excluir iniciativa")'); await p.locator(D).waitFor(); await p.waitForTimeout(600); };
const confirma = (p) => p.click(`${D} button:text-is("Excluir iniciativa")`);
const alerta = (p, texto) => aparece(p, `${D} [role=alert]:text-is("${texto}")`);
const foco = (p) => p.evaluate(() => document.activeElement?.textContent);
/** O que o navegador manda ao salvar a edição. */
const observa = (p) => { const envios = []; p.on('request', (r) => { if (r.method() === 'PATCH' && /\/initiatives\/[0-9a-f-]{36}$/.test(r.url())) envios.push(r.postDataJSON()); }); return envios; };

/** Joana é IC: corrige os textos no "Confere" e na mesa, com rascunho, duas pessoas ao mesmo tempo e falhas. */
async function editarTextos() {
  const id = await cria(dona, 'Cartão', { need: 'Vender mais' }), p = await joana.aba(), envios = observa(p);
  await p.goto(url(id)); await editar(p);
  confere('(1) abre na primeira pergunta, com o texto atual', (await p.locator(ATIVA).innerText()).includes('Como se chama a iniciativa?') && (await p.inputValue(PRODUTO)) === 'Cartão'); confere('(22) uma folha só, com o foco dentro', (await p.locator(D).count()) === 1 && await p.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))); await foto(p, 'editar-1280', false);
  confere('sem "Quem participa?"', !(await p.locator(D).innerText()).includes('Quem participa?'));
  await p.fill(PRODUTO, '  '); await p.click(`${D} button:text-is("Próxima")`); confere('(3) produto vazio não passa', await aparece(p, `${ATIVA} [role=alert]:text-is("Dê um nome à iniciativa para seguir.")`)); await p.fill(PRODUTO, 'Cartão'); await prox(p);
  await p.fill(PROBLEMA, 'Pouca gente pede.'); await p.waitForTimeout(900);
  const guardado = await ate(() => db.draft.findFirst({ where: { scope: 'initiative-edit', entityId: id } })); igual('(7) o rascunho traz só o que mudou', guardado?.payload.form, { problem: 'Pouca gente pede.' });
  await p.keyboard.press('Escape'); await fechou(p); confere('(22) o foco volta ao "Editar"', await foco(p), 'Editar');
  // outra pessoa muda o produto enquanto o rascunho espera
  await dona.api('PATCH', `/api/initiatives/${id}`, { product: 'Cartão novo' }); await p.reload(); await editar(p);
  confere('(7) o rascunho volta ao recarregar, onde parou', await p.inputValue(PROBLEMA) === 'Pouca gente pede.' && (await p.locator(ATIVA).innerText()).includes('Qual é o problema?')); confere('(7) e o resto vem como está na iniciativa', await p.inputValue(PRODUTO), 'Cartão novo');
  await prox(p); confere('a necessidade escrita vem preenchida', await p.inputValue(NECESSIDADE), 'Vender mais'); await p.fill(NECESSIDADE, ''); await prox(p);
  confere('o resumo', await p.locator(ATIVA).innerText(), /Confere as mudanças\?[\s\S]*Cartão novo[\s\S]*Pouca gente pede\.[\s\S]*O agente deduz e pede confirmação/); confere('(8) sem análise, o resumo não fala dela', !/análise/.test(await p.locator(ATIVA).innerText())); await foto(p, 'editar-resumo-1280', false);
  await p.context().setOffline(true); await p.click(`${D} button:text-is("Salvar mudanças")`); confere('(23) sem conexão, avisa e mantém o deck', await alerta(p, 'Sem conexão. Tente de novo.')); await p.context().setOffline(false);
  await gravando(p, `/api/initiatives/${id}`, () => p.click(`${D} button:text-is("Salvar mudanças")`)); await fechou(p);
  igual('(6) só foi o que ela mudou', envios.at(-1), { problem: 'Pouca gente pede.', need: '' }); const i = await db.initiative.findUniqueOrThrow({ where: { id } }); igual('(6) e o produto da outra pessoa ficou', [i.product, i.problem, i.need ?? ''], ['Cartão novo', 'Pouca gente pede.', '']);
  confere('(4) o "Confere" mostra os textos novos e pede confirmação', await aparece(p, 'section[aria-label="O que o agente entendeu"] :text-is("PRECISA CONFIRMAR")') && await aparece(p, 'text=Pouca gente pede.')); await p.waitForTimeout(1200); confere('(7) salvar apaga o rascunho, e ele não volta', await rascunhos(id), 0);
  await editar(p); confere('(7) reabrir começa do início', await p.locator(ATIVA).innerText(), /Como se chama a iniciativa\?/); for (let k = 0; k < 3; k++) await prox(p); const antes = envios.length; await p.click(`${D} button:text-is("Salvar mudanças")`); await fechou(p); confere('(6) salvar sem mudar nada fecha sem gravar', envios.length, antes);

  // na mesa, com uma análise pronta
  const x = await comMesa('Extrato'); await analisa(x.id); await p.goto(url(x.id, 'mesa')); await editar(p); confere('na mesa, a necessidade deduzida não vem como escrita', await p.inputValue(NECESSIDADE), ''); await p.fill(PRODUTO, 'Extrato do mês'); await prox(p); await prox(p); await prox(p);
  confere('(8) com análise pronta, o resumo avisa', await p.locator(ATIVA).innerText(), /A análise que já existe não muda\. Para considerar o que você mudou, analise de novo\./); await gravando(p, `/api/initiatives/${x.id}`, () => p.dblclick(`${D} button:text-is("Salvar mudanças")`)); await fechou(p); confere('(2) a mesa mostra o nome novo e continua aberta', await aparece(p, '.ms-ini >> text=Extrato do mês') && p.url().endsWith('/mesa')); await foto(p, 'mesa-editada-1280');
  // encerrada por outra pessoa com o deck aberto
  await editar(p); await p.fill(PRODUTO, 'Extrato perdido?'); await prox(p); await prox(p); await prox(p); await dona.api('POST', `/api/initiatives/${x.id}/close`, { outcome: 'CANCELADA', note: '', participants: [], delivery: '', result: null, impact: '' });
  await p.click(`${D} button:text-is("Salvar mudanças")`); confere('(9) encerrada: diz por quê', await alerta(p, ENCERRADA)); confere('(9) sem perder o texto', await p.locator(ATIVA).innerText(), /Extrato perdido\?/); await p.waitForTimeout(800); await p.keyboard.press('Escape'); await fechou(p); confere('(9) e o "Editar" sai da mesa', await ate(async () => !(await p.locator('button:text-is("Editar")').count()))); confere('o foco não se perde', await p.evaluate(() => document.activeElement !== document.body));
  await p.goto(LISTA); confere('(2) a lista mostra o nome novo', await aparece(p, 'text=Cartão novo')); await p.close();
}

/** A dona apaga uma iniciativa cheia, com rascunhos na tela, e outra vazia. */
async function excluirTudo() {
  const x = await comMesa('Pix agendado'), p = await dona.aba(), t = await teo.aba();
  await dona.api('PATCH', `/api/initiatives/${x.id}/participants`, { add: [gente.joana], remove: [] }); await dona.api('PUT', `${x.i}/context/FLUXO`, { text: 'Três telas', links: [] }); await dona.api('PUT', `${x.i}/context/METRICAS`, { text: 'Conclusão', links: [] }); await dona.api('POST', `${x.i}/comments`, { thread: 'INICIATIVA', text: 'Vamos?' });
  const anexo = await poe(x, 'tela.png', 'image/png', Buffer.from('x')); await analisa(x.id);
  await t.goto(url(x.id, 'mesa')); // fica com a mesa aberta enquanto ela some
  await p.goto(url(x.id, 'mesa'));
  // rascunhos ainda não enviados: carta de contexto, conversa e o deck de editar
  await p.click('[data-card-id="FLUXO"] button:text-is("Editar")'); await p.fill('textarea[aria-label="Texto da carta"]', 'Quatro telas'); await p.keyboard.press('Escape'); await fechou(p);
  await p.click('button[data-talk="INICIATIVA"]'); await p.fill('textarea[aria-label="Escreva um comentário"]', 'Não enviei'); await p.keyboard.press('Escape'); await fechou(p);
  await editar(p); await p.fill(PRODUTO, 'Pix'); await p.keyboard.press('Escape'); await fechou(p);
  await excluir(p); const texto = (await p.locator(D).innerText()).replace(/\s+/g, ' ');
  confere('(12) diz o nome e o que vai junto', texto, /“Pix agendado” sai da lista de todo o time, com 2 cartas de contexto, 1 arquivo, 1 comentário, as respostas ao agente e a análise\. Não dá para desfazer\./); confere('(15) avisa das entregas', texto, /Entregas concluídas continuam no perfil de cada pessoa\./); confere('na mesa em andamento, oferece finalizar', texto, /Se ela só parou, finalize como Cancelada: o que o time aprendeu fica guardado\./); confere('(12) o foco começa em "Cancelar"', await foco(p), 'Cancelar'); confere('uma folha só', await p.locator(D).count(), 1); await foto(p, 'excluir-1280', false);
  await p.keyboard.press('Enter'); await fechou(p); confere('(12) cancelar não apaga', await db.initiative.count({ where: { id: x.id } }), 1); confere('(22) e o foco volta ao botão', await foco(p), 'Excluir iniciativa');
  await excluir(p); await p.context().setOffline(true); await confirma(p); confere('(23) sem conexão, avisa na folha', await alerta(p, 'Sem conexão. Tente de novo.')); await p.context().setOffline(false); confere('(23) e dá para tentar de novo', await p.locator(`${D} button:text-is("Excluir iniciativa")`).count(), 1);
  await p.dblclick(`${D} button:text-is("Excluir iniciativa")`); await p.waitForURL(LISTA); confere('(13) a lista confirma', await aparece(p, '[role=status]:has-text("Iniciativa excluída.")')); confere('(13) sem a carta', await p.locator('section[aria-label="Lista de iniciativas"] >> text=Pix agendado').count(), 0); await foto(p, 'lista-excluida-1280');
  await p.waitForTimeout(6000); igual('(14) nada sobra, nem rascunho que chega depois', [await db.initiative.count({ where: { id: x.id } }), await rascunhos(x.id), await db.attachment.count({ where: { initiativeId: x.id } })], [0, 0, 0]); confere('(14) nem o arquivo no armazenamento', await ate(async () => !objetos.has(`/coops-teste/${anexo.key}`)));
  await p.reload(); confere('o aviso some ao recarregar', await p.locator('text=Iniciativa excluída.').count(), 0); await p.goto(url(x.id, 'mesa')); confere('(17) o link antigo abre a página de não encontrada', await aparece(p, 'h1:text-is("Página não encontrada")'));
  // quem estava com ela aberta
  await editar(t); await t.fill(PRODUTO, 'Pix do Téo'); await prox(t); await prox(t); await prox(t); await t.click(`${D} button:text-is("Salvar mudanças")`); confere('(17) quem estava com ela aberta lê o motivo', await alerta(t, NAO_ACHA)); confere('(17) sem perder o texto', await t.locator(ATIVA).innerText(), /Pix do Téo/);
  const antes = await rascunhos(x.id); await t.keyboard.press('Escape'); await fechou(t); await t.waitForTimeout(1000); confere('fechar depois disso não grava outro rascunho', (await rascunhos(x.id)) <= antes);
  confere('(16) a Joana é avisada, e a Novidade leva à lista', (await joana.api('GET', '/api/notifications')).d.items.some((n) => n.title === 'Marina Alves excluiu uma iniciativa')); await p.goto(LISTA);
  // vazia, no "Confere"
  const v = await cria(dona, 'Engano'); await p.goto(url(v)); await excluir(p); const vazia = (await p.locator(D).innerText()).replace(/\s+/g, ' '); confere('(12) sem nada dentro, diz que está vazia', vazia, /“Engano” ainda está vazia e sai da lista de todo o time\. Não dá para desfazer\./); confere('antes de abrir a mesa, não oferece finalizar', !/Cancelada/.test(vazia)); await confirma(p); await p.waitForURL(LISTA); confere('(13) volta à lista', await aparece(p, 'text=Iniciativa excluída.'));
  // encerrada
  const f = await comMesa('Encerrada'); await dona.api('POST', `${f.i}/close`, { outcome: 'CANCELADA', note: '', participants: [], delivery: '', result: null, impact: '' }); await p.goto(url(f.id, 'mesa')); await excluir(p); confere('(11) a encerrada também pode sair, sem oferecer finalizar', !/finalize/.test(await p.locator(D).innerText())); await confirma(p); await p.waitForURL(LISTA); confere('(11) e sai', await db.initiative.count({ where: { id: f.id } }), 0);
  await p.close(); await t.close();
}

/** Quem vê "Excluir iniciativa", e o que a API responde a quem não pode. */
async function permissoes() {
  const x = await comMesa('Da Marina'), dela = await cria(joana, 'Da Joana'), p = await joana.aba(), t = await teo.aba(), botao = (pg) => pg.locator('button:text-is("Excluir iniciativa")').count();
  await p.goto(url(x.id, 'mesa')); igual('(1 e 11) IC que não abriu: edita, não exclui', [await p.locator('.ms-ini button:text-is("Editar")').count(), await botao(p)], [1, 0]); await p.goto(url(dela)); confere('(11) quem abriu exclui', await botao(p), 1); await t.goto(url(dela)); confere('(11) outro IC não', await botao(t), 0);
  const r = await joana.api('DELETE', x.i); igual('(11) a tentativa direta', [r.status, r.d.error], [403, 'Só quem abriu a iniciativa ou um manager pode excluir.']);
  await db.initiative.update({ where: { id: dela }, data: { createdById: null } }); await p.reload(); confere('(11) sem autor, o IC não exclui', await botao(p), 0); const m = await dona.aba(); await m.goto(url(dela)); confere('(11) e a manager sim', await botao(m), 1);
  for (const pg of [p, t, m]) await pg.close();
}

/** (22) 390 px, com os textos no limite e sem espaço, e só pelo teclado. */
async function estreito() {
  const LONGO = `Abertura${'x'.repeat(152)}`, x = await comMesa(LONGO, `Problema${'y'.repeat(992)}`), p = await dona.aba(); await p.setViewportSize({ width: 390, height: 844 });
  const passo = async (nome) => { const c = p.locator(ATIVA), f = p.locator(D); const ok = await cabe(p) && ((await f.count()) ? await f.evaluate((e) => [...e.querySelectorAll('p, h2, button')].filter((n) => !n.closest('[aria-hidden=true]')).every((n) => n.scrollWidth <= n.clientWidth + 1 && n.getBoundingClientRect().right <= innerWidth)) : true) && ((await c.count()) ? await c.evaluate((e) => e.scrollWidth <= e.clientWidth + 1) : true); confere(`(22) 390 px, nada vaza: ${nome}`, ok); await foto(p, `390-${nome}`, !(await f.count())); };
  const alvos = async (nome, sel) => confere(`(22) alvos de 44 px: ${nome}`, (await p.locator(sel).evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().height)))).every((h) => h >= 44));
  await p.goto(url(x.id, 'mesa')); await passo('mesa'); await alvos('mesa', 'button:text-is("Editar"), button:text-is("Excluir iniciativa")');
  await p.locator('.ms-ini button:text-is("Editar")').focus(); await p.keyboard.press('Enter'); await p.locator(D).waitFor(); await p.waitForTimeout(700); await passo('editar-produto'); await prox(p); await passo('editar-problema'); await prox(p); await p.fill(NECESSIDADE, 'z'.repeat(1005)); confere('(3) limite da necessidade', (await p.inputValue(NECESSIDADE)).length, 1000); await prox(p); await passo('editar-resumo'); await alvos('deck', `${D} .wz-nav .coops-btn`); await gravando(p, x.i, () => p.click(`${D} button:text-is("Salvar mudanças")`)); await fechou(p);
  await p.locator('button:text-is("Excluir iniciativa")').focus(); await p.keyboard.press('Enter'); await p.locator(D).waitFor(); await p.waitForTimeout(700); confere('(22) teclado: o foco entra em "Cancelar"', await foco(p), 'Cancelar'); await passo('excluir'); await alvos('folha de excluir', `${D} .coops-btn, ${D} .coops-x`); await p.keyboard.press('Escape'); await fechou(p); confere('(22) e volta ao botão', await foco(p), 'Excluir iniciativa');
  await p.goto(url(await cria(dona, LONGO))); await passo('confere'); await alvos('confere', 'button:text-is("Editar"), button:text-is("Excluir iniciativa")'); await p.locator('button:text-is("Excluir iniciativa")').focus(); await p.keyboard.press('Enter'); await p.locator(D).waitFor(); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForURL(LISTA); confere('(13) pelo teclado, exclui e volta à lista', await aparece(p, 'text=Iniciativa excluída.')); await passo('lista'); await p.close();
}

await roda({ editar: editarTextos, excluir: excluirTudo, permissoes, estreito });
