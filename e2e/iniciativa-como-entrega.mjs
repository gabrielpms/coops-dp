// Iniciativa como entrega desde a criação (docs/iniciativas/iniciativa-como-entrega): a entrega de cada participante, da criação ao encerramento, pela API.
// Uma parte só: node e2e/iniciativa-como-entrega.mjs concluir. Os números entre parênteses são os critérios de aceite.
import { ate, BASE, confere, db, dona, joana, pessoa, pr, roda, st, teo } from './apoio/iniciativas.mjs';

const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
for (const [w, nome] of [[dona, 'Marina Alves'], [joana, 'Joana Reis'], [teo, 'Téo Martins']]) w.pid = (await db.person.findFirstOrThrow({ where: { projectId: pr, name: nome } })).id;
const caio = { pid: (await db.person.create({ data: { projectId: pr, name: 'Caio Sem Conta' } })).id };
const HOJE = new Date().toISOString().slice(0, 10), dia = (d) => d.toISOString().slice(0, 10), ANTES = '2026-01-10';

const cria = (w, product, gente) => w.api('POST', `/api/projects/${pr}/initiatives`, { product, problem: 'Muita gente abandona.', ...(gente && { participants: gente.map((x) => x.pid) }) });
const nova = async (product, gente = [joana, teo], w = joana) => { const r = await cria(w, product, gente); if (r.status !== 201) throw new Error(`criar ${product}: ${r.status}`); return r.d.initiative.id; };
const edita = (id, add, remove = [], w = joana) => w.api('PATCH', `/api/initiatives/${id}/participants`, { add: add.map((x) => x.pid), remove: remove.map((x) => x.pid) });
const fecha = (id, gente, x = {}, w = joana) => w.api('POST', `/api/initiatives/${id}/close`, { outcome: 'ENTREGUE', note: '', participants: gente.map((p) => p.pid), delivery: 'Nome final', result: 'VEIO', impact: 'Mudou 10%', ...x });
const cancela = (id) => fecha(id, [], { outcome: 'CANCELADA' }), reabre = (id, w = joana) => w.api('DELETE', `/api/initiatives/${id}/close`);
const de = (w, id) => db.delivery.findMany({ where: { personId: w.pid, initiativeId: id, deletedAt: null } });
const resumo = async (w, id) => (await de(w, id)).map((d) => [d.title, d.status, d.impact, dia(d.date)]);
const estados = (id, ...gente) => Promise.all(gente.map(async (w) => (await de(w, id)).map((d) => d.status).join()));
/** Muda a entrega como o deck da pessoa: manda tudo, com o que ela trocou. */
const muda = async (w, id, x) => { const [d] = await de(w, id); return w.api('PATCH', `/api/people/${w.pid}/deliveries/${d.id}`, { title: d.title, description: d.description ?? '', initiativeId: id, status: d.status, role: d.role ?? '', impact: d.impact ?? '', date: dia(d.date), links: [], ...x }); };
const tira = async (w, id) => { const [d] = await de(w, id); return w.api('DELETE', `/api/people/${w.pid}/deliveries/${d.id}`); };
const doPerfil = async (w, inicio) => (await w.api('GET', '/api/notifications')).d.items.filter((n) => n.title.includes('do seu perfil') || n.title.includes('no seu perfil')).filter((n) => n.detail?.startsWith(inicio));
/** O dia em que a entrega nasceu fica para trás, como em uma iniciativa que dura. */
const envelhece = async (id) => { const d = new Date(`${ANTES}T12:00:00.000Z`); await db.delivery.updateMany({ where: { initiativeId: id }, data: { date: d, createdAt: d } }); await db.initiativeParticipant.updateMany({ where: { initiativeId: id, deliveryDate: { not: null } }, data: { deliveryDate: d } }); };

async function criar() {
  const id = await nova('Abertura de conta', [joana, teo, caio]);
  for (const w of [joana, teo, caio]) igual(`(1) entrega em andamento de quem foi marcado, com ou sem conta (${w.nome ?? 'sem conta'})`, await resumo(w, id), [['Abertura de conta', 'EM_ANDAMENTO', null, HOJE]]);
  igual('(1) quem não foi marcado não ganha nada', await resumo(dona, id), []);
  const html = async (w, quem) => (await w.ctx.request.get(`${BASE}/p/${pr}/pessoas/${quem.pid}`)).text(); confere('(11) o perfil conta as em andamento', /ongoing\\":1/.test(await html(dona, teo)));
  igual('(10) ao ser marcado, só a Novidade de participante', (await teo.api('GET', '/api/notifications')).d.items.map((n) => n.title), ['Joana Reis chamou você para uma iniciativa']);
  const forasteiro = await pessoa('Olavo de Fora', `ice-fora${st}@x.com`), outro = (await forasteiro.api('POST', '/api/projects', { name: 'Outra', segment: 'Saúde', skills: ['A'], invites: [] })).d.project.id, deFora = { pid: (await db.person.create({ data: { projectId: outro, name: 'De Fora' } })).id };
  await db.person.updateMany({ where: { id: dona.pid }, data: { deletedAt: new Date() } }); const sem = await cria(dona, 'Sem ninguém'); await db.person.update({ where: { id: dona.pid }, data: { deletedAt: null } });
  igual('(2) quem cria não é do time e ninguém foi marcado: nasce, e nenhum perfil muda', [sem.status, await db.delivery.count({ where: { initiativeId: sem.d.initiative.id } })], [201, 0]);
  const recusas = [await cria(joana, 'Recusada', [joana, deFora]), await cria(forasteiro, 'Recusada', []), await edita(id, [deFora]), await edita(id, [dona], [], forasteiro), await reabre(id, forasteiro)];
  igual('gente de outro projeto: recusa sem gravar', [recusas.map((r) => r.status), await db.initiative.count({ where: { projectId: pr, product: 'Recusada' } }), await db.delivery.count({ where: { personId: deFora.pid } }), (await de(dona, id)).length], [[400, 404, 400, 404, 404], 0, 0, 0]);

  // a entrega não pode ser gravada: a iniciativa também não nasce, e o rascunho do deck fica
  const RUIM = `Falha ${st}`, conta = async () => [await db.initiative.count({ where: { projectId: pr } }), await db.initiativeParticipant.count({ where: { person: { projectId: pr } } }), await db.agentDoubt.count({ where: { initiative: { projectId: pr } } }), await db.notification.count({ where: { projectId: pr } })];
  await db.$executeRawUnsafe(`CREATE FUNCTION coops_falha_${st}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."title" = '${RUIM}' THEN RAISE EXCEPTION 'falha de teste'; END IF; RETURN NEW; END $$`); await db.$executeRawUnsafe(`CREATE TRIGGER coops_falha_${st} BEFORE INSERT ON "Delivery" FOR EACH ROW EXECUTE FUNCTION coops_falha_${st}()`);
  const eu = await db.user.findUniqueOrThrow({ where: { email: joana.email } }); await db.draft.create({ data: { userId: eu.id, scope: 'initiative', entityId: pr, payload: { product: RUIM } } });
  try { const antes = await conta(), r = await cria(joana, RUIM, [joana, teo]); confere('(15) a entrega falha: erro, e não sucesso', r.status, 500); igual('(15) e nada fica pela metade', await conta(), antes); confere('(15) o rascunho do deck continua', await db.draft.count({ where: { userId: eu.id, scope: 'initiative', entityId: pr } }), 1); }
  finally { await db.$executeRawUnsafe(`DROP FUNCTION coops_falha_${st}() CASCADE`); }
  const longo = 'L'.repeat(160); igual('nome no limite do campo vai inteiro', (await resumo(joana, await nova(longo)))[0][0], longo);
}

async function participantes() {
  const id = await nova('Pix agendado', [joana]);
  const rs = await Promise.all([edita(id, [teo]), edita(id, [teo]), edita(id, [teo, caio], [], dona), edita(id, [caio], [], teo), edita(id, [teo])]); igual('(3) cinco pedidos ao mesmo tempo dão certo', rs.map((r) => r.status), [200, 200, 200, 200, 200]);
  igual('(3) e cada pessoa tem uma só', [(await resumo(teo, id)).length, (await resumo(caio, id)).length, await db.delivery.count({ where: { initiativeId: id } })], [1, 1, 3]); await edita(id, [teo]); confere('(3) salvar de novo não cria outra', (await de(teo, id)).length, 1);
  // própria, registrada à mão antes de ser marcada
  const outra = await nova('Cartão virtual', [joana]); await teo.api('POST', `/api/people/${teo.pid}/deliveries`, { title: 'A minha', status: 'EM_ANDAMENTO', initiativeId: outra }); const minha = await de(teo, outra); await edita(outra, [teo]);
  igual('(4) quem já tem a sua não ganha outra, e a dela não muda', await de(teo, outra), minha); await cancela(outra); igual('(8) nem ao cancelar', await de(teo, outra), minha); await reabre(outra); await fecha(outra, [joana, teo]); igual('(4) nem ao reabrir e finalizar', await de(teo, outra), minha);
  // tirada do perfil
  confere('(4) o Téo tira a entrega', (await tira(teo, id)).status, 200); await edita(id, [], [teo]); await edita(id, [teo]); confere('(4) sair e entrar não devolve', (await de(teo, id)).length, 0); await fecha(id, [joana, teo]); confere('(4) nem finalizar', (await de(teo, id)).length, 0); await reabre(id); await cancela(id); await reabre(id); confere('(4) nem reabrir uma cancelada', (await de(teo, id)).length, 0);
  // sair da mesa
  const sai = await nova('Boleto', [joana, teo, caio]); await muda(teo, sai, {}); await muda(joana, sai, { role: 'Pesquisa' }); await edita(sai, [], [joana, teo, caio]);
  igual('(5) sair leva a intocada, mesmo salva sem mudar nada; a mexida fica como está', await estados(sai, joana, teo, caio), ['EM_ANDAMENTO', '', '']); await edita(sai, [teo, joana]); igual('voltar devolve uma', await estados(sai, joana, teo), ['EM_ANDAMENTO', 'EM_ANDAMENTO']);
}

async function concluir() {
  const id = await nova('Extrato', [dona, joana, teo, caio]); await envelhece(id); const ids = await Promise.all([dona, joana, teo, caio].map(async (w) => (await de(w, id))[0].id));
  await muda(teo, id, { title: 'O meu extrato' }); await muda(dona, id, { impact: 'Impacto meu', date: '2026-02-01', role: 'Facilitei' }); await fecha(id, [dona, joana, teo, caio], { outcome: 'PARCIAL' });
  igual('(6) a mesma entrega passa a entregue, com a data do dia', [await resumo(joana, id), await resumo(caio, id)], [[['Nome final', 'ENTREGUE', 'Mudou 10%', HOJE]], [['Nome final', 'ENTREGUE', 'Mudou 10%', HOJE]]]); igual('(6) sem registro novo', [await Promise.all([dona, joana, teo, caio].map(async (w) => (await de(w, id))[0].id)), await db.delivery.count({ where: { initiativeId: id } })], [ids, 4]);
  igual('(7) título da pessoa fica', await resumo(teo, id), [['O meu extrato', 'ENTREGUE', 'Mudou 10%', HOJE]]); igual('(7) impacto e data da pessoa ficam', await resumo(dona, id), [['Nome final', 'ENTREGUE', 'Impacto meu', '2026-02-01']]);
  igual('(10) quem teve a entrega concluída é avisado, e a carta abre as Entregas', (await doPerfil(teo, 'O meu extrato')).map((n) => [n.title, n.href]), [['Joana Reis concluiu uma entrega do seu perfil', `/p/${pr}/pessoas/${teo.pid}/entregas`]]); confere('(10) quem finaliza não', (await doPerfil(joana, 'Nome final')).length, 0);
  const antes = await Promise.all([dona, joana, teo].map((w) => resumo(w, id))); await reabre(id); igual('(9) reabrir uma finalizada não muda nenhum perfil', await Promise.all([dona, joana, teo].map((w) => resumo(w, id))), antes); await fecha(id, [dona, joana, teo, caio]); igual('(9) finalizar de novo não repete', [await db.delivery.count({ where: { initiativeId: id } }), (await doPerfil(teo, 'O meu extrato')).length], [4, 1]);
  await reabre(id); await edita(id, [], [joana]); confere('(5) depois de concluída, a intocada também sai', (await de(joana, id)).length, 0);
  // estado escolhido pela pessoa
  const dela = await nova('Portabilidade', [joana, teo, dona]); await envelhece(dela); await muda(joana, dela, { status: 'PAUSADA' }); await muda(teo, dela, { status: 'ENTREGUE' }); await fecha(dela, [joana, teo, dona], { delivery: 'Porta no ar' }, dona);
  igual('(7) "Pausada" e "Entregue" marcadas pela pessoa ficam, com a data dela; o resto é preenchido', [await resumo(joana, dela), await resumo(teo, dela)], [[['Porta no ar', 'PAUSADA', 'Mudou 10%', ANTES]], [['Porta no ar', 'ENTREGUE', 'Mudou 10%', ANTES]]]); confere('(10) e não há Novidade de conclusão', (await doPerfil(teo, 'Porta')).length, 0);
  // quem só aparece no encerramento
  const fim = await nova('Fatura', [joana]); await fecha(fim, [joana, teo], { delivery: 'Fatura no ar' }); igual('(10) entrega nova no encerramento: a Novidade de hoje', [await resumo(teo, fim), (await doPerfil(teo, 'Fatura')).map((n) => n.title)], [[['Fatura no ar', 'ENTREGUE', 'Mudou 10%', HOJE]], ['Joana Reis colocou uma entrega no seu perfil']]);
  // dois ao mesmo tempo
  const dois = await nova('Dois ao mesmo tempo'), rs = await Promise.all([fecha(dois, [joana, teo], { delivery: 'Dupla' }), fecha(dois, [joana, teo], { delivery: 'Dupla' }, teo), fecha(dois, [joana, teo], { delivery: 'Dupla' }, dona), edita(dois, [caio])]);
  confere('finalizar ao mesmo tempo: um vale', rs.slice(0, 3).filter((r) => r.status === 200).length, 1); igual('e cada pessoa segue com uma só', [(await de(joana, dois)).length, (await de(teo, dois)).length], [1, 1]);
}

/** As Novidades do cancelamento (docs/iniciativas/aviso-de-cancelamento). Os números com "A" são os critérios daquela especificação. */
async function avisos() {
  const chave = (id) => ({ groupKey: `iniciativa-cancelada:${id}` }), naoLidas = (id) => db.notification.count({ where: { ...chave(id), readAt: null } });
  const avisosDe = async (w, nome) => (await w.api('GET', '/api/notifications')).d.items.filter((n) => n.title.includes('cancelou uma iniciativa') && n.detail.endsWith(` · ${nome}`)).map((n) => [n.title, n.detail, n.href]);
  const conta = async (w) => (await w.api('GET', '/api/notifications?count=1')).d.unread, le = (w) => w.api('POST', '/api/notifications/read', { all: true });
  const entregas = (w) => `/p/${pr}/pessoas/${w.pid}/entregas`, mesa = (id) => `/p/${pr}/iniciativas/${id}/mesa`, QUEM = 'Joana Reis cancelou uma iniciativa', SAIU = 'A entrega saiu do seu perfil', PAUSOU = 'A sua entrega ficou pausada';

  // quem recebe: a Marina não mexeu, o Téo completou. A Joana cancela, o Caio não tem conta
  const id = await nova('Câmbio', [dona, joana, teo, caio]); await muda(teo, id, { role: 'Pesquisa' }); await cancela(id);
  igual('(A1 e A2) quem perdeu a entrega vai à mesa; quem ficou com ela pausada, às Entregas', [await avisosDe(dona, 'Câmbio'), await avisosDe(teo, 'Câmbio')], [[[QUEM, `${SAIU} · Câmbio`, mesa(id)]], [[QUEM, `${PAUSOU} · Câmbio`, entregas(teo)]]]);
  igual('(A3) quem cancelou e quem não tem conta não recebem', [await avisosDe(joana, 'Câmbio'), await db.notification.count({ where: chave(id) })], [[], 2]);
  const r = await dona.ctx.request.get(BASE + mesa(id), { maxRedirects: 0 }); igual('(A1) a mesa nunca aberta abre sem redirecionar', [r.status(), (await db.initiative.findUniqueOrThrow({ where: { id } })).tableOpenedAt], [200, null]);
  // reabrir: a lida fica, a não lida sai com o contador
  await le(dona); const antes = await conta(teo); await reabre(id);
  igual('(A5) reabrir apaga a não lida, e o contador acompanha; a lida fica', [await avisosDe(teo, 'Câmbio'), await conta(teo), (await avisosDe(dona, 'Câmbio')).length], [[], antes - 1, 1]);
  await cancela(id); igual('(A5) cancelar de novo gera outra, com uma não lida por pessoa', [(await avisosDe(dona, 'Câmbio')).length, (await avisosDe(teo, 'Câmbio')).length, await naoLidas(id)], [2, 1, 2]);
  await dona.api('DELETE', `/api/initiatives/${id}`); igual('(A6) excluir tira todas, e só fica a de exclusão', [await db.notification.count({ where: chave(id) }), (await teo.api('GET', '/api/notifications')).d.items.filter((n) => n.detail?.includes('Câmbio')).map((n) => n.title)], [0, ['Marina Alves excluiu uma iniciativa']]);

  // quem não teve a entrega mudada: pausada por ela, entregue por ela, tirada antes e registrada à mão
  const quieta = await nova('Cheque', [dona, teo]); await muda(dona, quieta, { status: 'PAUSADA' }); await muda(teo, quieta, { status: 'ENTREGUE' }); await cancela(quieta);
  const outra = await nova('Cofrinho', [joana, dona]); await tira(dona, outra); await teo.api('POST', `/api/people/${teo.pid}/deliveries`, { title: 'A minha', status: 'EM_ANDAMENTO', initiativeId: outra }); await edita(outra, [teo]); await cancela(outra);
  igual('(A3) já pausada, já entregue, tirada antes ou registrada à mão: ninguém recebe', [await db.notification.count({ where: chave(quieta) }), await db.notification.count({ where: chave(outra) })], [0, 0]);
  const fora = await nova('Saiu do projeto', [dona, teo]); await db.person.update({ where: { id: teo.pid }, data: { deletedAt: new Date() } }); await cancela(fora); await db.person.update({ where: { id: teo.pid }, data: { deletedAt: null } });
  igual('(A3) quem saiu do projeto não recebe', (await db.notification.findMany({ where: chave(fora) })).map((n) => n.personId), [dona.pid]);
  const boas = []; for (const outcome of ['ENTREGUE', 'PARCIAL']) { const x = await nova(`Fim ${outcome}`, [dona, teo]); await fecha(x, [dona], { outcome }); boas.push(await db.notification.count({ where: chave(x) })); } igual('(A4) entregue, ou em parte, não gera aviso, nem para quem foi desmarcado', boas, [0, 0]);

  // ao mesmo tempo
  const dois = await nova('Duplo', [dona, teo, joana]), rs = await Promise.all([cancela(dois), cancela(dois)]);
  igual('(A7) dois cancelamentos juntos: um vale, e cada pessoa tem uma Novidade', [rs.map((x) => x.status).sort(), (await db.notification.findMany({ where: chave(dois) })).map((n) => [n.personId, n.count]).sort()], [[200, 409], [[dona.pid, 1], [teo.pid, 1]].sort()]);
  const sobras = []; for (let k = 0; k < 16; k++) { const x = await nova(`Vai e volta ${k}`, [dona, teo]); await Promise.all([cancela(x), new Promise((ok) => setTimeout(ok, k * 3)).then(() => reabre(x, dona))]); const aberta = (await db.initiative.findUniqueOrThrow({ where: { id: x } })).status === 'ABERTA', n = await naoLidas(x); sobras.push([aberta, n]); }
  console.log('       cancelar e reabrir juntos [aberta, não lidas]:', JSON.stringify(sobras)); confere('(A5) cancelar e reabrir juntos: aberta não deixa não lida, e cancelada avisa as duas', sobras.every(([aberta, n]) => n === (aberta ? 0 : 2)));

  // reaberta entre o cancelamento e a gravação do aviso: o teste segura a trava da carta (`lockGroup`) até a iniciativa reabrir
  const meio = await nova('Reaberta no meio', [teo]), conta1 = await db.user.findUniqueOrThrow({ where: { email: teo.email } }); let fim1;
  await db.$transaction(async (tx) => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`novidade|${conta1.id}|iniciativa-cancelada:${meio}`}, 0))`; fim1 = cancela(meio); confere('(A5) o cancelamento já vale antes do aviso', await ate(async () => (await db.initiative.findUniqueOrThrow({ where: { id: meio } })).status === 'ENCERRADA')); await reabre(meio, dona); }, { timeout: 15_000 });
  igual('(A5) reaberta antes de o aviso ser gravado: ele não entra', [(await fim1).status, await db.notification.count({ where: chave(meio) })], [200, 0]);

  // a Novidade não pode ser gravada
  const falha = await nova('Sem aviso', [dona]); await db.$executeRawUnsafe(`CREATE FUNCTION coops_aviso_${st}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."groupKey" = 'iniciativa-cancelada:${falha}' THEN RAISE EXCEPTION 'falha de teste'; END IF; RETURN NEW; END $$`); await db.$executeRawUnsafe(`CREATE TRIGGER coops_aviso_${st} BEFORE INSERT ON "Notification" FOR EACH ROW EXECUTE FUNCTION coops_aviso_${st}()`);
  try { igual('(A8) sem conseguir gravar a Novidade, o cancelamento vale', [(await cancela(falha)).status, (await de(dona, falha)).length, await db.notification.count({ where: chave(falha) })], [200, 0, 0]); }
  finally { await db.$executeRawUnsafe(`DROP FUNCTION coops_aviso_${st}() CASCADE`); }
}

async function cancelar() {
  const id = await nova('Seguro', [dona, joana, teo, caio]); await muda(joana, id, { role: 'Pesquisa' }); await muda(dona, id, { status: 'PAUSADA' }); await muda(teo, id, { impact: 'Já dá sinal' }); await cancela(id);
  igual('(8) cancelar: intocada sai, completada pausa, a que a pessoa pausou fica', await estados(id, dona, joana, teo, caio), ['PAUSADA', 'PAUSADA', 'PAUSADA', '']); igual('(8) e o que ela escreveu fica', [(await de(joana, id))[0].role, (await de(teo, id))[0].impact], ['Pesquisa', 'Já dá sinal']);
  const rs = await Promise.all([reabre(id), reabre(id, teo), reabre(id, dona)]); igual('(9) reabrir três vezes ao mesmo tempo', rs.map((r) => r.status), [200, 200, 200]); igual('(9) devolve sem repetir; a que a própria pessoa pausou, não', await estados(id, dona, joana, teo, caio), ['PAUSADA', 'EM_ANDAMENTO', 'EM_ANDAMENTO', 'EM_ANDAMENTO']);
  await fecha(id, [dona, joana, teo, caio]); igual('(9) e finalizar completa as mesmas', await estados(id, dona, joana, teo, caio), ['PAUSADA', 'ENTREGUE', 'ENTREGUE', 'ENTREGUE']); await reabre(id); await cancela(id); igual('(8) cancelar depois de concluída: a intocada sai, a completada segue entregue', await estados(id, joana, teo, caio), ['ENTREGUE', 'ENTREGUE', '']);
  // pausada pelo cancelamento, e a pessoa registra o impacto antes de reabrirem: quem pausou segue sendo a Coops
  const pausa = await nova('Consórcio', [teo]); await muda(teo, pausa, { role: 'Pesquisa' }); await cancela(pausa); const [dp] = await de(teo, pausa); await teo.api('PATCH', `/api/people/${teo.pid}/deliveries/${dp.id}`, { impact: 'Ficou o aprendizado' }); await reabre(pausa); confere('(9) pausada pelo cancelamento volta a andar, mesmo se a pessoa registrou o impacto no meio', await estados(pausa, teo).then(String), 'EM_ANDAMENTO'); await fecha(pausa, [teo]); confere('(6) e finalizar a conclui', await estados(pausa, teo).then(String), 'ENTREGUE');
  await avisos();
  // cancelar enquanto a pessoa edita: o que ela salvou nunca se perde
  for (let k = 0; k < 12; k++) { const x = await nova(`Corrida ${k}`, [teo]), [r] = await Promise.all([muda(teo, x, { role: `Papel ${k}` }), cancela(x)]), d = await db.delivery.findFirst({ where: { initiativeId: x } }); confere(`cancelar durante uma edição (${k}): ou fica com o texto dela, ou ela é avisada`, r.status === 200 ? d.role === `Papel ${k}` && !d.deletedAt : r.status === 404 && !!d.deletedAt); }
}

// ---------- iniciativas de antes desta mudança ----------
async function antigas() {
  const aberta = await db.initiative.create({ data: { projectId: pr, product: 'Antiga aberta', participants: { create: [{ personId: joana.pid }, { personId: teo.pid }] } } });
  await edita(aberta.id, [caio, teo]); igual('aberta: só quem é marcado agora ganha a entrega', await estados(aberta.id, joana, teo, caio), ['', '', 'EM_ANDAMENTO']); await fecha(aberta.id, [joana, teo, caio], { delivery: 'Antiga no ar' }); igual('e ao finalizar todos têm uma', await estados(aberta.id, joana, teo, caio), ['ENTREGUE', 'ENTREGUE', 'ENTREGUE']);
  // encerrada pela versão anterior: entrega com a data de criação e linha sem `deliveryDate`
  const quando = new Date(`${ANTES}T12:00:00Z`), velha = await db.initiative.create({ data: { projectId: pr, product: 'Antiga encerrada', status: 'ENCERRADA', closeOutcome: 'ENTREGUE', closeResult: 'VEIO', closeDelivery: 'No ar', closeImpact: 'Antes', closedAt: quando } });
  for (const w of [joana, teo, caio]) { const d = await db.delivery.create({ data: { personId: w.pid, initiativeId: velha.id, title: 'No ar', status: 'ENTREGUE', impact: 'Antes', date: quando, createdAt: quando } }); await db.initiativeParticipant.create({ data: { initiativeId: velha.id, personId: w.pid, deliveryId: d.id } }); }
  await muda(teo, velha.id, { role: 'Meu papel' }); await reabre(velha.id); await fecha(velha.id, [joana, teo], { delivery: 'No ar 2' }); igual('encerrada: finalizar de novo só atualiza, sem mexer na data', [await resumo(joana, velha.id), await resumo(caio, velha.id)], [[['No ar 2', 'ENTREGUE', 'Mudou 10%', ANTES]], []]);
  await reabre(velha.id); await cancela(velha.id); igual('e cancelar tira só a intocada', await estados(velha.id, joana, teo), ['', 'ENTREGUE']); await reabre(velha.id); igual('reaberta, volta em andamento', await estados(velha.id, joana, teo), ['EM_ANDAMENTO', 'ENTREGUE']);
}

await roda({ criar, participantes, concluir, cancelar, antigas });
