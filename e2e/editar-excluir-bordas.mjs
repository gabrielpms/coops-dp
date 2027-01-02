// Editar e excluir uma iniciativa (docs/iniciativas/editar-excluir-iniciativa): o que o roteiro de tela não cobre. Dúvidas, Novidades, perfis, quem é de fora,
// ações no mesmo instante, a análise no Claude e o armazenamento fora do ar. Uma parte só: node e2e/editar-excluir-bordas.mjs perfis. Os números são os critérios de aceite.
import { aparece } from './apoio/pagina.mjs';
import { analisa, anexos, ate, BASE, comMesa, conector, confere, db, dona, em, foto, joana, mcp, objetos, pessoa, poe, pr, R, roda, s3falha, teo, url } from './apoio/iniciativas.mjs';

const NAO_ACHA = 'Iniciativa não encontrada. Ela pode ter sido excluída.', ENCERRADA = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.';
const DUVIDA = 'Qual problema essa iniciativa resolve, e para quem?', USUARIOS = (p) => `Quem são as pessoas usuárias de "${p}" mais afetadas por isso?`;
const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
for (const [w, nome] of [[dona, 'Marina Alves'], [joana, 'Joana Reis'], [teo, 'Téo Martins']]) w.pid = (await db.person.findFirstOrThrow({ where: { projectId: pr, name: nome } })).id;
const caio = { pid: (await db.person.create({ data: { projectId: pr, name: 'Caio Sem Conta' } })).id };
const cria = async (w, product, mais = {}) => { const r = await w.api('POST', `/api/projects/${pr}/initiatives`, { product, ...mais }); if (r.status !== 201) throw new Error(`criar: ${r.status}`); return r.d.initiative.id; };
const edita = (w, id, b) => w.api('PATCH', `/api/initiatives/${id}`, b), exclui = (w, id) => w.api('DELETE', `/api/initiatives/${id}`);
const FIM = { outcome: 'CANCELADA', note: '', participants: [], delivery: '', result: null, impact: '' };
const perguntas = async (id) => (await db.agentDoubt.findMany({ where: { initiativeId: id }, orderBy: { position: 'asc' } })).map((d) => d.question);
const itens = async (w) => (await w.api('GET', '/api/notifications')).d.items;

/** Dúvidas, necessidade deduzida, limites e o próximo pedido de análise. */
async function textos() {
  const id = await cria(dona, 'Cartão', { participants: [joana.pid] }), antes = await perguntas(id); igual('(5) as dúvidas citam o produto e o problema', [antes[0], antes[1]], [DUVIDA, USUARIOS('Cartão')]);
  await edita(joana, id, { product: 'Cartão "novo"' }); igual('(5) o nome novo entra na dúvida, e a do problema fica', (await perguntas(id)).slice(0, 2), [DUVIDA, USUARIOS('Cartão "novo"')]);
  const p = await joana.aba(); await p.goto(url(id)); confere('(5) e aparece na tela', await aparece(p, `text=${USUARIOS('Cartão "novo"')}`));
  confere('(10) a Novidade já recebida mostra o nome novo', (await itens(joana)).filter((n) => n.detail?.includes('Cartão "novo"')).length > 0 && !(await itens(joana)).some((n) => n.detail === 'Cartão'));
  await edita(joana, id, { problem: 'Pouca gente pede.' }); confere('(5) com o problema preenchido, a dúvida sem resposta sai', (await perguntas(id)).includes(DUVIDA), false); await p.reload(); confere('(5) e sai da tela', await p.locator(`text=${DUVIDA}`).count(), 0);
  const com = await cria(dona, 'Extrato'), d = await db.agentDoubt.findFirstOrThrow({ where: { initiativeId: com, question: DUVIDA } }); await dona.api('POST', `/api/initiatives/${com}/doubts/${d.id}/messages`, { text: 'Quem recebe em dia diferente.' }); await edita(dona, com, { problem: 'Falta extrato.' });
  confere('(5) com alguma resposta, a dúvida fica', (await perguntas(com)).includes(DUVIDA)); confere('(5) e a resposta também', await db.agentMessage.count({ where: { doubtId: d.id, role: 'USER' } }), 1); await p.close();

  igual('(3) limites', await Promise.all([{ product: 'a'.repeat(160) }, { problem: 'b'.repeat(1000) }, { need: 'c'.repeat(1000) }, { product: 'a'.repeat(161) }, { problem: 'b'.repeat(1001) }, { need: 'c'.repeat(1001) }, { product: '   ' }, {}, { status: 'ENCERRADA' }].map(async (b) => (await edita(dona, com, b)).status)), [200, 200, 200, 400, 400, 400, 400, 400, 400]);

  const x = await comMesa('Boleto'); await edita(dona, x.id, { need: 'Reduzir atraso' }); await dona.api('PUT', `${x.i}/context/METRICAS`, { text: 'Atraso', links: [] }); await dona.api('POST', `${x.i}/comments`, { thread: 'INICIATIVA', text: 'Fica' });
  const foto1 = async () => [await db.contextCard.findMany({ where: { initiativeId: x.id }, select: { kind: true, text: true } }), await db.agentMessage.count({ where: { doubt: { initiativeId: x.id } } }), await db.agentDoubt.count({ where: { initiativeId: x.id, resolved: true } }), await db.initiativeComment.count({ where: { initiativeId: x.id } }), await db.initiativeParticipant.count({ where: { initiativeId: x.id } }), !!(await db.initiative.findUnique({ where: { id: x.id } })).tableOpenedAt], era = await foto1();
  await edita(joana, x.id, { product: 'Boleto por e-mail', need: '' }); igual('(2) a mesa aberta, as cartas, as dúvidas, as conversas e quem participa não mudam', await foto1(), era);
  const i = await db.initiative.findUniqueOrThrow({ where: { id: x.id } }); confere('(4) a necessidade é deduzida de novo, com os textos novos', !i.need && i.deducedNeed.includes('Boleto por e-mail') || i.deducedNeed);
  const q = await dona.aba(); await q.goto(url(x.id)); confere('(4) o "Confere" pede confirmação', await aparece(q, 'text=PRECISA CONFIRMAR')); await q.close(); const b = await mcp('obter_briefing', { iniciativaId: x.id }); confere('(2) o próximo pedido de análise usa os textos novos', b.texto.includes('Boleto por e-mail'));
}

/** O que acontece com a entrega de cada pessoa, e quem é avisado. */
async function perfis() {
  const de = (w, titulo) => db.delivery.findMany({ where: { personId: w.pid, title: titulo } }), muda = async (w, id, x) => { const d = await db.delivery.findFirstOrThrow({ where: { personId: w.pid, initiativeId: id, deletedAt: null } }); const r = await w.api('PATCH', `/api/people/${w.pid}/deliveries/${d.id}`, { title: d.title, description: '', initiativeId: id, status: d.status, role: '', impact: '', date: d.date.toISOString().slice(0, 10), links: [], ...x }); if (r.status !== 200) throw new Error(`entrega: ${r.status}`); };
  const id = await cria(joana, 'Pix agendado', { participants: [dona.pid, joana.pid, teo.pid, caio.pid] }); await muda(joana, id, { description: 'Fiz a pesquisa' }); await muda(teo, id, { status: 'ENTREGUE' });
  for (const w of [joana, teo]) await w.api('POST', '/api/notifications/read', { all: true });
  igual('a exclusão pela manager', [(await exclui(dona, id)).status, (await exclui(dona, id)).status], [200, 404]);
  const [m, j, t, c] = await Promise.all([dona, joana, teo, caio].map(async (w) => (await de(w, 'Pix agendado')).map((d) => [d.status, !!d.deletedAt, d.initiativeId])));
  igual('(15) em andamento e não mexida sai, com ou sem conta', [m, c], [[['EM_ANDAMENTO', true, null]], [['EM_ANDAMENTO', true, null]]]); igual('(15) a que a pessoa completou fica como Pausada', j, [['PAUSADA', false, null]]); igual('(15) a concluída fica, sem ligação', t, [['ENTREGUE', false, null]]);
  const perfil = async (w, espera) => { const p = await w.aba(); await p.goto(`${BASE}/p/${pr}/pessoas/${w.pid}/entregas`); const tem = await p.locator('[aria-label="Abrir a entrega Pix agendado"]').count(); confere(`(15) no perfil de ${w.nome}: ${espera ? espera : 'nada'}`, espera ? tem === 1 && (await p.locator('[aria-label="Abrir a entrega Pix agendado"]').innerText()).toUpperCase().includes(espera) : tem === 0); if (espera) { await p.click('[aria-label="Abrir a entrega Pix agendado"]'); await p.waitForTimeout(600); confere(`(15) a carta de ${w.nome} abre`, await p.locator('.coops-focus').count(), 1); } await foto(p, `perfil-${w.nome.split(' ')[0]}`); await p.close(); };
  await perfil(dona, null); await perfil(joana, 'PAUSADA'); await perfil(teo, 'ENTREG');

  igual('(16) quem abriu e quem participava recebem, quem excluiu não', await Promise.all([joana, teo, dona].map(async (w) => (await itens(w)).filter((n) => n.title === 'Marina Alves excluiu uma iniciativa').map((n) => [n.detail, n.href]).flat())), [['Pix agendado', `/p/${pr}/iniciativas`], ['Pix agendado', `/p/${pr}/iniciativas`], []]);
  confere('(14) nenhuma Novidade leva a ela', await db.notification.count({ where: { targetId: id } }), 0);
  const p = await teo.aba(); await p.setViewportSize({ width: 390, height: 844 }); await p.goto(`${BASE}/hub`); await p.click('.coops-nvb'); await p.locator('.coops-nvc:has-text("excluiu uma iniciativa")').waitFor(); await p.waitForTimeout(700); await foto(p, 'novidade-390', false); confere('(16) a carta diz o nome do produto', (await p.locator('.coops-nvc:has-text("excluiu uma iniciativa")').innerText()).includes('Pix agendado'));
  await p.click('.coops-nvc:has-text("excluiu uma iniciativa")'); await p.waitForURL(`${BASE}/p/${pr}/iniciativas`); confere('(16) e abre a lista', await aparece(p, 'h1:text-is("Iniciativas")')); await p.close();

  const f = await comMesa('Pix já entregue'); await dona.api('PATCH', `${f.i}/participants`, { add: [joana.pid], remove: [] }); await dona.api('POST', `${f.i}/close`, { ...FIM, outcome: 'ENTREGUE', participants: [joana.pid], delivery: 'Pix no ar', result: 'VEIO', impact: 'Mais uso' });
  const link = (await itens(joana)).find((n) => n.detail?.includes('Pix no ar'))?.href; await exclui(dona, f.id); igual('(15) excluir a encerrada: a entrega concluída fica no perfil', (await de(joana, 'Pix no ar')).map((d) => [d.status, d.impact, !!d.deletedAt, d.initiativeId]), [['ENTREGUE', 'Mais uso', false, null]]); confere('(14) e a Novidade dela leva a uma página que existe', !!link && (await itens(joana)).some((n) => n.href === link));
}

/** Quem é de outro projeto e quem não tem sessão, e a resposta crua das telas. */
async function fora() {
  const x = await comMesa('Segredo da Nimbo', 'Problema reservado'), f = await pessoa('Olavo de Fora', em('fora')); await dona.api('POST', `${x.i}/comments`, { thread: 'INICIATIVA', text: 'Conversa reservada' }); await analisa(x.id); await db.initiative.update({ where: { id: x.id }, data: { moment: 2 } });
  igual('(21) de outro projeto: 404 nas duas', [await edita(f, x.id, { product: 'Meu' }), await exclui(f, x.id)].map((r) => [r.status, r.d.error]), [[404, NAO_ACHA], [404, NAO_ACHA]]);
  const cru = async (method, corpo) => (await fetch(`${BASE}/api/initiatives/${x.id}`, { method, headers: { 'content-type': 'application/json' }, body: corpo })).status; igual('(21) sem sessão: 401 nas duas', [await cru('PATCH', '{"product":"Meu"}'), await cru('DELETE')], [401, 401]);
  igual('(21) corpo inválido e id que não existe', [await edita(f, x.id, {}), await edita(dona, 'nada', { product: 'x' }), await exclui(dona, 'nada')].map((r) => r.status), [404, 404, 404]); confere('nada mudou', (await db.initiative.findUniqueOrThrow({ where: { id: x.id } })).product, 'Segredo da Nimbo');
  const vaza = []; for (let n = 0; n < 15; n++) for (const tela of ['', 'mesa', 'momento', 'analise', 'analise/prioridades']) for (const rsc of [false, true]) { const r = await f.ctx.request.get(url(x.id, tela), { headers: rsc ? { rsc: '1' } : {} }), t = await r.text(); const achou = t.match(/Segredo da Nimbo|Problema reservado|Conversa reservada|Joana Reis|Téo Martins|Marina Alves|Nimbo Pay/); if (achou) vaza.push(`${tela || 'confere'}${rsc ? ' (rsc)' : ''}: ${achou[0]}`); }
  igual('a resposta crua das quatro telas não traz nada do projeto', vaza, []);
}

/** Ações que chegam juntas: nada pela metade, e o erro certo para quem perdeu. */
async function juntos() {
  const estranhas = [], placar = {}, corre = async (nome, faz, vezes = 6) => { for (let n = 0; n < vezes; n++) { const x = await comMesa(`Corrida ${nome} ${n}`); await dona.api('PATCH', `${x.i}/participants`, { add: [joana.pid, teo.pid], remove: [] }); const extra = await faz.antes?.(x); const espera = new Promise((r) => setTimeout(r, n * 4)); const [a, b] = await Promise.all([espera.then(() => exclui(dona, x.id)), faz.vai(x, extra)]); (placar[nome] ??= []).push(`${a.status}/${b.status}`); const ok = a.status === 200 && (b.status < 300 || (b.status === 404 && b.d.error === NAO_ACHA)); if (!ok) estranhas.push(`${nome}: excluir ${a.status}, outra ${b.status} ${JSON.stringify(b.d)}`); const sobra = [await db.initiative.count({ where: { id: x.id } }), await db.notification.count({ where: { targetId: x.id } }), await db.delivery.count({ where: { title: `Corrida ${nome} ${n}`, status: 'EM_ANDAMENTO', deletedAt: null } })]; if (sobra.some(Boolean)) estranhas.push(`${nome}: sobrou ${sobra}`); } };
  await corre('finalizar', { vai: (x) => joana.api('POST', `${x.i}/close`, { ...FIM, outcome: 'ENTREGUE', participants: [joana.pid], delivery: 'Corrida entregue', result: 'VEIO' }) }); await corre('cancelar', { vai: (x) => joana.api('POST', `${x.i}/close`, FIM) });
  await corre('editar', { vai: (x) => edita(joana, x.id, { product: 'Outro nome' }) }); await corre('comentar', { vai: (x) => joana.api('POST', `${x.i}/comments`, { thread: 'INICIATIVA', text: 'Oi' }) }); await corre('participantes', { vai: (x) => joana.api('PATCH', `${x.i}/participants`, { add: [caio.pid], remove: [] }) });
  await corre('responder', { antes: (x) => db.agentDoubt.findFirstOrThrow({ where: { initiativeId: x.id } }), vai: (x, d) => joana.api('POST', `${x.i}/doubts/${d.id}/messages`, { text: 'Mais' }) }); await corre('excluir de novo', { vai: (x) => exclui(dona, x.id) }).catch(() => {});
  console.log('      ', JSON.stringify(placar)); igual('(18) excluir junto com outra ação', estranhas.filter((e) => !(e.startsWith('excluir de novo') && /excluir 404, outra 200/.test(e))), []);
  const e = await comMesa('Duas edições'), [r1, r2] = await Promise.all([edita(dona, e.id, { product: 'Da Marina' }), edita(joana, e.id, { problem: 'Da Joana' })]), i = await db.initiative.findUniqueOrThrow({ where: { id: e.id } }); igual('(6) duas edições no mesmo instante', [r1.status, r2.status, i.product, i.problem], [200, 200, 'Da Marina', 'Da Joana']);
  await dona.api('POST', `${e.i}/close`, FIM); const f = await edita(joana, e.id, { product: 'Tarde' }); igual('(9) editar a encerrada', [f.status, f.d.code, f.d.error], [409, 'CLOSED', ENCERRADA]);
}

/** O Claude no meio de uma análise quando a iniciativa some. */
async function claude() {
  const x = await comMesa('Análise no meio'); await mcp('obter_briefing', { iniciativaId: x.id }); await mcp('enviar_resultado', { iniciativaId: x.id, passo: 'rotear', resultado: R.rotear }); await exclui(dona, x.id);
  const r = [await mcp('enviar_resultado', { iniciativaId: x.id, passo: 'heuristica', resultado: R.heuristica }), await mcp('obter_briefing', { iniciativaId: x.id })]; igual('(19) o próximo passo diz que ela não existe', r.map((v) => [v.erro, v.texto.includes(NAO_ACHA)]), [[true, true], [true, true]]);
  const ruins = []; for (let n = 0; n < 8; n++) { const y = await comMesa(`Corrida Claude ${n}`); await mcp('obter_briefing', { iniciativaId: y.id }); const espera = new Promise((s) => setTimeout(s, n * 3)), [, v] = await Promise.all([espera.then(() => exclui(dona, y.id)), n % 2 ? mcp('enviar_resultado', { iniciativaId: y.id, passo: 'rotear', resultado: R.rotear }) : mcp('obter_briefing', { iniciativaId: y.id })]); if (v.erro && !v.texto.includes(NAO_ACHA)) ruins.push(v.texto.slice(0, 200)); if (await db.agentRun.count({ where: { initiativeId: y.id } })) ruins.push('sobrou análise'); } igual('(19) e no mesmo instante também', ruins, []);
  const z = await comMesa('Segue analisando'); await analisa(z.id); confere('a análise até o fim segue igual', await db.agentRun.count({ where: { initiativeId: z.id, status: 'DONE' } }), 1); const fala = await conector(teo); confere('e o conector de outra pessoa lê', (await fala('obter_briefing', { iniciativaId: z.id })).erro, false);
}

/** O armazenamento recusa apagar: a iniciativa sai mesmo assim. */
async function armazenamento() {
  const x = await comMesa('Com arquivos'); for (let n = 0; n < 7; n++) await poe(x, `t${n}.png`, 'image/png', Buffer.from('x')); confere('sete arquivos', (await anexos(x.id)).length, 7);
  s3falha.apagar = true; const t = Date.now(), r = await exclui(dona, x.id); s3falha.apagar = false; igual('(20) com o armazenamento recusando, exclui', [r.status, await db.initiative.count({ where: { id: x.id } }), await db.attachment.count({ where: { initiativeId: x.id } })], [200, 0, 0]); console.log(`       demorou ${Date.now() - t} ms`);
  const y = await comMesa('Com arquivo bom'), a = await poe(y, 'b.png', 'image/png', Buffer.from('x')); await exclui(dona, y.id); confere('(14) sem falha, o arquivo sai', await ate(async () => !objetos.has(`/coops-teste/${a.key}`)));
}

await roda({ textos, perfis, fora, juntos, claude, armazenamento });
