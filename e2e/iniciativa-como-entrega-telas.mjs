// Iniciativa como entrega desde a criação (docs/iniciativas/iniciativa-como-entrega), pela interface: deck, mesa, perfil, Entregas, Registros, ciclos e Novidades.
// Uma parte só: node e2e/iniciativa-como-entrega-telas.mjs estreito. Capturas: SHOTS=/pasta. Os números entre parênteses são os critérios de aceite. As regras pela API estão em iniciativa-como-entrega.mjs.
import { aparece, gravando } from './apoio/pagina.mjs';
import { ate, BASE, cabe, confere, db, dona, foto, joana, pr, roda, st, teo, url } from './apoio/iniciativas.mjs';

const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`, MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const igual = (nome, veio, quer) => confere(nome, JSON.stringify(veio), JSON.stringify(quer));
for (const [w, nome] of [[dona, 'Marina Alves'], [joana, 'Joana Reis'], [teo, 'Téo Martins']]) w.pid = (await db.person.findFirstOrThrow({ where: { projectId: pr, name: nome } })).id;
const perfil = (w, tela = '') => `${BASE}/p/${pr}/pessoas/${w.pid}${tela && `/${tela}`}`, HOJE = new Date().toISOString().slice(0, 10), HOJE_CARTA = `${HOJE.slice(8, 10)}\\s*${MES[Number(HOJE.slice(5, 7)) - 1]}`;
const prox = async (p) => { await p.click(`${D} button:text-is("Próxima")`); await p.waitForTimeout(600); };
const marcados = async (p) => (await p.locator(`${ATIVA} [role=checkbox][aria-checked=true]`).allInnerTexts()).sort().join();
const de = (w, id) => db.delivery.findMany({ where: { personId: w.pid, initiativeId: id, deletedAt: null } });
const cartaDe = (p, titulo) => p.locator(`button[aria-label="Abrir a entrega ${titulo}"]`);
const cartas = async (p, w) => { await p.goto(perfil(w, 'entregas')); return (await p.locator('[data-card-id]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')); };
const abre = async (p, w, titulo) => { await p.goto(perfil(w, 'entregas')); await cartaDe(p, titulo).click(); await p.waitForSelector('[role=dialog]'); await p.waitForTimeout(500); return p.locator('[role=dialog]').innerText(); };
const rodape = async (p, w) => { await p.goto(perfil(w)); return (await p.locator('[aria-label="Abrir o deck de Entregas"]').innerText()).replace(/\s+/g, ' '); };
const cria = async (w, product, gente) => { const r = await w.api('POST', `/api/projects/${pr}/initiatives`, { product, problem: 'Muita gente abandona.', participants: gente.map((x) => x.pid) }); if (r.status !== 201) throw new Error(`criar: ${r.status}`); return r.d.initiative.id; };
const mesaAberta = async (id) => { for (const d of await db.agentDoubt.findMany({ where: { initiativeId: id } })) { await dona.api('POST', `/api/initiatives/${id}/doubts/${d.id}/messages`, { text: 'Pessoas abrindo a conta.' }); await dona.api('POST', `/api/initiatives/${id}/doubts/${d.id}/resolve`); } if ((await dona.api('POST', `/api/initiatives/${id}/table`)).status > 201) throw new Error('a mesa não abriu'); };
/** Deck "Nova iniciativa" até o resumo. */
const preenche = async (p, product, marcar) => { await p.goto(`${BASE}/p/${pr}/iniciativas`); await p.getByRole('button', { name: 'Nova iniciativa', exact: true }).click(); await p.fill('input[aria-label="Produto da iniciativa"]', product); await prox(p); await p.fill('textarea[aria-label="Problema"]', 'Quatro em dez abandonam.'); await prox(p); await prox(p); for (const n of marcar) await p.click(`${ATIVA} [role=checkbox]:text-is("${n}")`); await prox(p); };
const ligadas = async (p, id) => { await p.goto(url(id, 'mesa')); const s = p.locator('section[aria-label="Entregas ligadas"]'); return (await s.count()) ? (await s.innerText()).replace(/\s+/g, ' ') : ''; };

/** Joana é IC: cria pelo deck, com a falha no meio, e cada um vê a entrega em andamento. */
async function criar() {
  const p = await joana.aba(), t = await teo.aba(), m = await dona.aba(), NOME = 'Abertura de conta';
  confere('(11) sem nenhuma em andamento, a carta não fala disso', !/em andamento/.test(await rodape(p, joana)));
  // (15) a entrega não pode ser gravada
  await db.$executeRawUnsafe(`CREATE FUNCTION coops_tela_${st}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."title" = '${NOME}' AND EXISTS (SELECT 1 FROM "Person" WHERE "id" = NEW."personId" AND "projectId" = '${pr}') THEN RAISE EXCEPTION 'falha de teste'; END IF; RETURN NEW; END $$`); await db.$executeRawUnsafe(`CREATE TRIGGER coops_tela_${st} BEFORE INSERT ON "Delivery" FOR EACH ROW EXECUTE FUNCTION coops_tela_${st}()`);
  try {
    await preenche(p, NOME, ['Téo Martins']); await gravando(p, `/projects/${pr}/initiatives`, () => p.click(`${D} button:text-is("Criar iniciativa")`), 'recusa');
    confere('(15) a mensagem de erro aparece na tela', await aparece(p, `${D} [role=alert]`)); const aviso = await p.locator(`${D} [role=alert]`).innerText().catch(() => ''); console.log('     mensagem:', aviso); confere('(15) e não culpa a conexão', aviso, 'Não deu para criar. Tente de novo.'); await foto(p, 'criar-falha-1280', false);
    confere('(15) com o deck preenchido', await p.locator(ATIVA).innerText(), /Abertura de conta[\s\S]*Quatro em dez abandonam\.[\s\S]*Joana Reis, Téo Martins/); confere('(15) a iniciativa não nasceu', await db.initiative.count({ where: { projectId: pr } }), 0);
    await p.waitForTimeout(700); await p.reload(); await p.locator('button:text-is("Nova iniciativa"), button:text-is("Continuar")').first().click(); await p.locator(D).waitFor(); await ate(async () => /Joana Reis, Téo Martins/.test(await p.locator(D).innerText())); confere('(15) e o rascunho sobrevive a recarregar', await p.locator(D).innerText(), /Abertura de conta[\s\S]*Quatro em dez abandonam\.[\s\S]*Joana Reis, Téo Martins/);
  } finally { await db.$executeRawUnsafe(`DROP FUNCTION coops_tela_${st}() CASCADE`); }
  await p.context().setOffline(true); await p.click(`${D} button:text-is("Criar iniciativa")`); confere('sem conexão, a mensagem é outra, com o deck preenchido', await aparece(p, `${D} [role=alert]:text-is("Sem conexão. Tente de novo.")`) && /Joana Reis, Téo Martins/.test(await p.locator(ATIVA).innerText())); await foto(p, 'criar-sem-conexao-1280', false); await p.context().setOffline(false);
  await p.dblclick(`${D} button:text-is("Criar iniciativa")`); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); const id = p.url().split('/').pop();
  igual('(1) tentar de novo cria, e o clique duplo não repete', [await db.initiative.count({ where: { projectId: pr } }), await db.delivery.count({ where: { initiativeId: id } })], [1, 2]);
  // as Entregas de cada um
  for (const [w, pg] of [[joana, p], [teo, t]]) { const l = await cartas(pg, w); confere(`(1) ${w.nome}: uma carta em andamento, com o nome e a data de hoje`, l.length === 1 && new RegExp(`${HOJE_CARTA} ENTREGA · EM ANDAMENTO ${NOME} ${NOME}`, 'i').test(l[0]) || l); }
  igual('(1) quem não foi marcada não tem nada', await cartas(m, dona), []); confere('o banner diz "faz e entrega"', await aparece(p, 'text=O que você faz e entrega nas iniciativas do squad, com o impacto de cada entrega.')); await foto(p, 'entregas-1280');
  const foco = await abre(p, joana, NOME); confere('(14) para a própria pessoa, sem cobrança', foco.includes('Se já dá para ver algum sinal, registre aqui.') && !/pendente/i.test(foco) || foco); confere('(1) com "Abrir mesa da iniciativa"', await p.locator('[role=dialog] a:text-is("Abrir mesa da iniciativa")').getAttribute('href'), `/p/${pr}/iniciativas/${id}/mesa`); await foto(p, 'foco-propria-1280', false);
  const outro = await abre(m, teo, NOME); confere('(14) a manager lê "Ainda em andamento", sem poder editar', outro.includes('Ainda em andamento') && !/pendente/i.test(outro) && !outro.includes('Editar entrega') || outro); await foto(m, 'foco-manager-1280', false);
  confere('(11) o perfil conta a que está em andamento (IC)', await rodape(p, joana), /1 entrega · 1 em andamento$/); confere('(11) e para a manager', await rodape(m, teo), /1 entrega · 1 em andamento$/); await foto(m, 'perfil-1280');
  // Registros e ciclos
  await p.goto(perfil(joana, 'eventos')); confere('(12) fora de Registros', !(await p.locator('main, body').first().innerText()).includes(NOME));
  // Novidades
  igual('(10) o Téo só é chamado; Joana não recebe nada', [(await teo.api('GET', '/api/notifications')).d.items.map((n) => n.title), (await joana.api('GET', '/api/notifications')).d.items.length], [['Joana Reis chamou você para uma iniciativa'], 0]);
  // mesa
  await mesaAberta(id); const doManager = await ligadas(m, id); confere('(13) manager: uma carta só, com os nomes', (await m.locator('section[aria-label="Entregas ligadas"] article').count()) === 1 && /O que esta iniciativa leva para o perfil de cada pessoa\. ENTREGA · EM ANDAMENTO Abertura de conta (Joana Reis Téo Martins|Téo Martins Joana Reis)$/i.test(doManager) || doManager); await foto(m, 'mesa-manager-1280');
  const doIc = await ligadas(t, id); confere('(13) IC: só a própria', /O que esta iniciativa leva para o seu perfil\. ENTREGA · EM ANDAMENTO Abertura de conta Téo Martins$/i.test(doIc) || doIc); await foto(t, 'mesa-ic-1280');
  // editar participantes: a Marina entra e o Téo, que não mexeu, sai
  await m.click('button:text-is("Editar participantes")'); await m.locator(`${D}[aria-label="Quem participa?"]`).waitFor(); await m.click(`${D} [role=checkbox]:text-is("Marina Alves")`); await m.click(`${D} [role=checkbox]:text-is("Téo Martins")`); await gravando(m, '/participants', () => m.dblclick(`${D} button:text-is("Salvar")`)); await m.locator(D).waitFor({ state: 'detached' });
  confere('(3 e 5) a mesa acompanha sem recarregar', await ate(async () => /(Joana Reis Marina Alves|Marina Alves Joana Reis)$/.test((await m.locator('section[aria-label="Entregas ligadas"]').innerText()).replace(/\s+/g, ' ')))); igual('(3) quem entrou ganhou a sua; (5) quem saiu a perdeu', [(await cartas(m, dona)).length, (await cartas(t, teo)).length], [1, 0]);
  // a pessoa completa a entrega na tela e o que ela escreveu fica depois de sair da mesa
  await abre(p, joana, NOME); await p.click('.imp-cta'); await p.fill('textarea[aria-label="Impacto da entrega"]', 'Já caiu 5%'); await gravando(p, '/deliveries/', () => p.click('button:text-is("Salvar impacto")')); await p.reload(); confere('(14) o sinal registrado fica depois de recarregar', await abre(p, joana, NOME), /Já caiu 5%/);
  for (const x of [p, t, m]) await x.close(); return id;
}

/** Finalizar, reabrir e cancelar pelos decks, com a manager e com um IC. */
async function encerrar() {
  const id = await cria(joana, 'Extrato novo', [joana, teo, dona]); await mesaAberta(id); const antes = await Promise.all([joana, teo, dona].map(async (w) => (await de(w, id))[0].id));
  const p = await joana.aba(), t = await teo.aba(), m = await dona.aba();
  // o Téo troca o título no próprio deck, sem encostar no resto
  await abre(t, teo, 'Extrato novo'); await t.click('[role=dialog] button:text-is("Editar entrega")'); await t.locator(D).waitFor(); await t.fill('#dw-titulo', 'O meu extrato'); for (let k = 0; k < 4; k++) await prox(t); await gravando(t, '/deliveries/', () => t.click(`${D} button:text-is("Salvar alterações")`)); await t.locator(D).waitFor({ state: 'detached' });
  // finalizar, por um IC
  await p.goto(url(id, 'mesa')); await p.click('button:text-is("Finalizar iniciativa")'); await prox(p); confere('o texto de "Quem participou?"', await p.locator(ATIVA).innerText(), /A entrega de cada pessoa marcada é concluída no perfil\. Ela pode ajustar ou tirar\./); confere('com quem está na mesa', await marcados(p), 'Joana Reis,Marina Alves,Téo Martins'); await foto(p, 'finalizar-quem-1280', false); await prox(p);
  await p.click(`${ATIVA} [role=radio]:text-is("Veio")`); await p.fill('#cd-impacto', 'Menos 20% de ligações'); await prox(p); await p.fill('#cd-entrega', 'Extrato no ar'); await gravando(p, '/close', () => p.dblclick(`${D} button:text-is("Finalizar e registrar no perfil")`)); await p.locator(D).waitFor({ state: 'detached' });
  igual('(6) as mesmas entregas, sem outra', [await Promise.all([joana, teo, dona].map(async (w) => (await de(w, id)).map((d) => d.id).join())), await db.delivery.count({ where: { initiativeId: id } })], [antes, 3]); confere('(6) a mesa mostra entregue', await ate(async () => /ENTREGA · ENTREGUE Extrato no ar/i.test((await p.locator('section[aria-label="Entregas ligadas"]').innerText()).replace(/\s+/g, ' ')))); await foto(p, 'encerrada-1280');
  confere('(6) na tela da Joana, uma carta entregue, com a data do dia', (await cartas(p, joana)).filter((c) => new RegExp(`${HOJE_CARTA} ENTREGA · ENTREGUE Extrato no ar Extrato novo`, 'i').test(c)).length, 1); confere('(6) com o impacto', await abre(p, joana, 'Extrato no ar'), /Menos 20% de ligações/);
  confere('(7) o título do Téo fica, com o resto preenchido', await abre(t, teo, 'O meu extrato'), /Menos 20% de ligações[\s\S]*Status Entregue/i);
  // Novidade
  await t.goto(`${BASE}/hub`); await t.click('button[aria-label*="ovidades"]'); confere('(10) a Novidade diz quem concluiu', await aparece(t, 'text=/Joana Reis concluiu uma entrega do seu perfil/')); await foto(t, 'novidade-1280', false); await t.click('text=/Joana Reis concluiu uma entrega do seu perfil/'); await t.waitForURL(`**/pessoas/${teo.pid}/entregas`); confere('(10) e abre as Entregas', await aparece(t, 'button[aria-label="Abrir a entrega O meu extrato"]'));
  confere('(10) quem finalizou não recebe', (await joana.api('GET', '/api/notifications')).d.items.some((n) => /concluiu/.test(n.title)), false);
  await p.goto(perfil(joana, 'eventos')); confere('(12) concluída, aparece em Registros', await aparece(p, 'text=Extrato no ar')); confere('(11) e sai da conta das em andamento', !(await db.delivery.count({ where: { personId: teo.pid, deletedAt: null, status: 'EM_ANDAMENTO' } })) && !/em andamento/.test(await rodape(t, teo)));
  // reabrir uma finalizada não muda; cancelar tira a intocada
  await m.goto(url(id, 'mesa')); await gravando(m, '/close', () => m.click('button:text-is("Reabrir")')); await m.waitForSelector('button:text-is("Finalizar iniciativa")'); confere('(9) reabrir a finalizada não muda a mesa', await ligadas(m, id), /ENTREGA · ENTREGUE Extrato no ar/i);

  const c = await cria(dona, 'Seguro viagem', [joana, teo, dona]); await mesaAberta(c); await abre(p, joana, 'Seguro viagem'); await p.click('.imp-cta'); await p.fill('textarea[aria-label="Impacto da entrega"]', 'Primeiro sinal'); await gravando(p, '/deliveries/', () => p.click('button:text-is("Salvar impacto")'));
  await m.goto(url(c, 'mesa')); await m.click('button:text-is("Finalizar iniciativa")'); await m.click(`${ATIVA} [role=radio]:text-is("Cancelada")`); await prox(m); confere('o texto da carta final ao cancelar', await m.locator(ATIVA).innerText(), /Nada vai para o perfil de ninguém\. As entregas em andamento saem, e a que a pessoa já completou fica pausada\.\s+Se isso mudar o perfil de outra pessoa com conta na Coops, ela recebe uma novidade\./); await foto(m, 'cancelar-1280', false); await gravando(m, '/close', () => m.click(`${D} button:text-is("Finalizar")`)); await m.locator(D).waitFor({ state: 'detached' });
  confere('(8) a mesa fica só com a pausada', await ate(async () => /ENTREGA · PAUSADA Seguro viagem Joana Reis$/i.test((await m.locator('section[aria-label="Entregas ligadas"]').innerText()).replace(/\s+/g, ' ')))); igual('(8) nas Entregas: pausada na Joana, nada no Téo', [(await cartas(p, joana)).filter((x) => /PAUSADA Seguro viagem/i.test(x)).length, (await cartas(t, teo)).filter((x) => /Seguro viagem/.test(x)).length], [1, 0]); confere('(11) a carta do perfil conta a pausada', await rodape(p, joana), /1 pausada$/);
  await abre(p, joana, 'Seguro viagem'); await p.click('[role=dialog] button:text-is("Editar")'); await p.fill('textarea[aria-label="Impacto da entrega"]', 'Primeiro sinal, revisto'); await gravando(p, '/deliveries/', () => p.click('button:text-is("Salvar impacto")')); // com a iniciativa cancelada: não pode prender a entrega em "Pausada"
  await gravando(m, '/close', () => m.click('button:text-is("Reabrir")')); await m.waitForSelector('button:text-is("Finalizar iniciativa")'); confere('(9) reabrir a cancelada devolve as três, em andamento', await ate(async () => { const x = (await m.locator('section[aria-label="Entregas ligadas"]').innerText()).replace(/\s+/g, ' '); return /EM ANDAMENTO Seguro viagem/i.test(x) && ['Joana Reis', 'Téo Martins', 'Marina Alves'].every((n) => x.includes(n)) && !/PAUSADA/i.test(x); })); confere('(9) sem perder o que ela escreveu', await abre(p, joana, 'Seguro viagem'), /Primeiro sinal, revisto[\s\S]*Status Em andamento/i);
  // tirar do perfil pela tela, e finalizar
  await abre(t, teo, 'Seguro viagem'); await t.click('[role=dialog] button:text-is("Tirar do perfil")'); await gravando(t, '/deliveries/', () => t.click('[role=dialog] button:text-is("Tirar")')); await t.locator('[role=dialog]').waitFor({ state: 'detached' }); await teo.api('POST', `/api/initiatives/${c}/close`, { outcome: 'PARCIAL', note: '', participants: [joana.pid, teo.pid, dona.pid], delivery: 'Seguro no ar', result: 'CEDO', impact: '' }); confere('(4) tirada pela pessoa, não volta ao finalizar', (await cartas(t, teo)).filter((x) => /Seguro/.test(x)).length, 0);
  for (const x of [p, t, m]) await x.close();
}

/** (12) No ciclo em que começou e, concluída, no ciclo em que terminou. */
async function ciclos() {
  const id = await cria(joana, 'Trabalho longo', [joana]), p = await joana.aba(), m = await dona.aba(), antes = new Date(Date.now() - 200 * 86_400_000), nascido = (await db.project.findUniqueOrThrow({ where: { id: pr } })).createdAt;
  await db.project.update({ where: { id: pr }, data: { createdAt: new Date(antes.getTime() - 86_400_000) } }); const [d] = await de(joana, id); await db.delivery.update({ where: { id: d.id }, data: { date: antes, createdAt: antes } }); await db.initiativeParticipant.updateMany({ where: { initiativeId: id }, data: { deliveryDate: antes } });
  await p.goto(perfil(joana, 'ciclos')); const abas = await p.locator('[role=tablist][aria-label="Ciclos"] a').evaluateAll((l) => l.map((a) => a.href)), acha = async (pg, titulo) => { const em = []; for (const [k, a] of abas.entries()) { await pg.goto(a); const s = pg.locator('section[aria-label="Entregas"] article').filter({ hasText: titulo }); if (await s.count()) em.push(`${k}: ${(await s.first().innerText()).replace(/\s+/g, ' ')}`); } return em; };
  const inicio = await acha(p, 'Trabalho longo'); console.log('     em andamento:', inicio); confere('(12) em andamento: só no ciclo em que começou', inicio.length === 1 && !inicio[0].startsWith('0:') && /EM ANDAMENTO/i.test(inicio[0])); confere('(14) e o histórico também não cobra o impacto', !/Impacto pendente/i.test(inicio.join())); const c = Number(inicio[0]?.split(':')[0]); await p.goto(abas[c] ?? abas[0]); await foto(p, 'ciclos-inicio-1280');
  await joana.api('POST', `/api/initiatives/${id}/close`, { outcome: 'ENTREGUE', note: '', participants: [joana.pid], delivery: 'Trabalho feito', result: 'VEIO', impact: 'Foi' }); const final = await acha(m, 'Trabalho feito'); console.log('     concluída:', final); confere('(12) concluída: só no ciclo em que terminou', final.length === 1 && final[0].startsWith('0:') && /ENTREGUE/i.test(final[0])); await m.goto(abas[0]); await foto(m, 'ciclos-fim-1280');
  await db.project.update({ where: { id: pr }, data: { createdAt: nascido } }); await p.close(); await m.close();
}

/** (16) 390 px, com o nome no limite do campo, com e sem espaço. */
async function estreito() {
  const LONGO = `Abertura${'x'.repeat(152)}`, FRASE = 'Abertura de conta para pessoas que ainda não têm documento digital e precisam de ajuda da agência para concluir o cadastro inteiro sem voltar outro dia no bancoo'.slice(0, 160);
  const j = await joana.aba(), t = await teo.aba(), m = await dona.aba(); for (const x of [j, t, m]) await x.setViewportSize({ width: 390, height: 844 });
  const passo = async (p, nome, foto1 = true) => { const c = p.locator(ATIVA), ok = await cabe(p) && ((await c.count()) ? await c.evaluate((e) => e.scrollWidth <= e.clientWidth + 1) : true); confere(`(16) 390 px sem rolagem lateral: ${nome}`, ok); if (foto1) await foto(p, `390-${nome.replace(/\W+/g, '-')}`, !(await c.count()) && !(await p.locator('[role=dialog]').count())); };
  await j.goto(`${BASE}/p/${pr}/iniciativas`); await j.getByRole('button', { name: 'Nova iniciativa', exact: true }).click(); await j.fill('input[aria-label="Produto da iniciativa"]', `${LONGO}zzz`); await prox(j); await prox(j); await prox(j); await j.click(`${ATIVA} [role=checkbox]:text-is("Téo Martins")`); await passo(j, 'deck-quem'); await prox(j); await passo(j, 'deck-resumo'); await j.click(`${D} button:text-is("Criar iniciativa")`); await j.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); const id = j.url().split('/').pop();
  confere('o nome no limite vai inteiro para o perfil', (await de(teo, id))[0]?.title, LONGO); await cria(joana, FRASE, [joana, teo]); await mesaAberta(id);
  for (const [p, w, quem] of [[t, teo, 'ic'], [m, teo, 'manager']]) {
    await rodape(p, w); await passo(p, `perfil-${quem}`); await cartas(p, w); await passo(p, `entregas-${quem}`);
    for (const [n, titulo] of [['longo', LONGO], ['frase', FRASE]]) { const x = await abre(p, w, titulo); confere(`(16) o foco traz o nome inteiro (${quem}, ${n})`, x.includes(titulo)); const dlg = p.locator('[role=dialog] .coops-fx-body'); confere(`(16) e cabe na carta (${quem}, ${n})`, await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)); await passo(p, `foco-${quem}-${n}`); }
    await ligadas(p, id); await passo(p, `mesa-${quem}`); await p.goto(perfil(w, 'ciclos')); const atual = await p.locator('[role=tablist][aria-label="Ciclos"] a').first().getAttribute('href'); await p.goto(BASE + atual); const n = await p.locator('section[aria-label="Entregas"] article').evaluateAll((l) => l.map((e) => e.scrollWidth <= e.clientWidth + 1)); confere(`(16) o nome cabe na carta do ciclo (${quem})`, n.length > 0 && n.every(Boolean) || n); await passo(p, `ciclos-${quem}`);
  }
  await m.goto(url(id, 'mesa')); await m.click('button:text-is("Editar participantes")'); await m.locator(D).waitFor(); await passo(m, 'editar-participantes'); await m.keyboard.press('Escape'); await m.locator(D).waitFor({ state: 'detached' });
  await m.click('button:text-is("Finalizar iniciativa")'); await m.locator(D).waitFor(); await prox(m); await passo(m, 'finalizar-quem'); await prox(m); await m.click(`${ATIVA} [role=radio]:text-is("Ainda é cedo")`); await prox(m); await passo(m, 'finalizar-resumo'); await gravando(m, '/close', () => m.click(`${D} button:text-is("Finalizar e registrar no perfil")`)); await m.locator(D).waitFor({ state: 'detached' });
  await t.goto(`${BASE}/hub`); await t.click('button[aria-label*="ovidades"]'); await aparece(t, 'text=/Marina Alves concluiu uma entrega do seu perfil/'); await passo(t, 'novidade'); await cartas(t, teo); await passo(t, 'entregas-concluida'); await t.goto(perfil(teo, 'eventos')); await passo(t, 'registros');
  // teclado: abrir a carta e fechar com Esc devolve o foco
  await t.goto(perfil(teo, 'entregas')); await cartaDe(t, FRASE).focus(); await t.keyboard.press('Enter'); await t.waitForSelector('[role=dialog]'); await t.waitForTimeout(500); await t.keyboard.press('Escape'); await t.locator('[role=dialog]').waitFor({ state: 'detached' }); confere('teclado: Enter abre, Esc fecha e o foco volta à carta', await t.evaluate(() => document.activeElement?.getAttribute('aria-label')), `Abrir a entrega ${FRASE}`);
  for (const x of [j, t, m]) await x.close();
}

/** As Novidades do cancelamento na tela (docs/iniciativas/aviso-de-cancelamento), com os nomes no limite, em 1280 e 390 px. */
async function avisos() {
  const NOME = `Maximiliana ${'Albuquerque '.repeat(4)}`.slice(0, 52).trim(), LONGO = 'Câmbio para quem viaja '.repeat(7).slice(0, 160).trim(), TUDO_JUNTO = `Cambio${'x'.repeat(154)}`;
  const m = await dona.aba(), t = await teo.aba(), j = await joana.aba();
  await db.user.update({ where: { email: dona.email }, data: { name: NOME } });
  try {
    for (const [w, h, produto] of [[1280, 900, LONGO], [390, 844, TUDO_JUNTO]]) {
      for (const p of [m, t, j]) await p.setViewportSize({ width: w, height: h });
      const id = await cria(dona, produto, [joana, teo, dona]); const [d] = await de(joana, id); await joana.api('PATCH', `/api/people/${joana.pid}/deliveries/${d.id}`, { impact: 'Primeiro sinal' });
      await mesaAberta(id); await m.goto(url(id, 'mesa')); await m.click('button:text-is("Finalizar iniciativa")'); await m.click(`${ATIVA} [role=radio]:text-is("Cancelada")`); await prox(m);
      confere(`(A9) ${w}: a última carta diz que as pessoas são avisadas, sem rolagem lateral`, /ela recebe uma novidade\./.test(await m.locator(ATIVA).innerText()) && await cabe(m) && await m.locator(ATIVA).evaluate((e) => e.scrollWidth <= e.clientWidth + 1)); await foto(m, `aviso-deck-${w}`, false);
      await gravando(m, '/close', () => m.click(`${D} button:text-is("Finalizar")`)); await m.locator(D).waitFor({ state: 'detached' });
      for (const [p, fato, destino] of [[t, 'A entrega saiu do seu perfil · ', `/p/${pr}/iniciativas/${id}/mesa`], [j, 'A sua entrega ficou pausada · ', `/p/${pr}/pessoas/${joana.pid}/entregas`]]) {
        await p.goto(`${BASE}/hub`); await p.click('button[aria-label*="ovidades"]'); const carta = p.locator(`${D} a[href="${destino}"]`, { hasText: 'cancelou uma iniciativa' }).first(); await carta.waitFor(); await p.waitForTimeout(700);
        const texto = (await carta.innerText()).replace(/\s+/g, ' '); confere(`(A9) ${w}: a carta diz quem, e o que houve com a entrega vem antes do nome`, texto.includes(`${NOME} cancelou uma iniciativa`) && texto.includes(fato) && texto.includes('INICIATIVA') || texto);
        const mede = await carta.evaluate((a, f) => { const r = a.getBoundingClientRect(), no = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let n; while ((n = no.nextNode()) && !n.data.includes(f)); const g = document.createRange(); g.setStart(n, n.data.indexOf(f)); g.setEnd(n, n.data.indexOf(f) + f.length); const x = g.getBoundingClientRect(), c = n.parentElement.getBoundingClientRect(); return { lado: a.scrollWidth <= a.clientWidth + 1, dentro: r.left >= 0 && r.right <= innerWidth, fato: x.bottom <= c.bottom + 1 && x.right <= c.right + 1 && c.bottom <= r.bottom + 1 }; }, fato.trim());
        confere(`(A9) ${w}: sem rolagem lateral, e o que houve aparece inteiro`, mede.lado && mede.dentro && mede.fato && await cabe(p) || mede); await foto(p, `aviso-carta-${fato.includes('pausada') ? 'pausada' : 'saiu'}-${w}`, false);
        const idas = []; p.on('response', (x) => { if (x.status() >= 300 && x.status() < 400 && x.status() !== 304) idas.push(x.url()); }); await carta.click(); await p.waitForURL(`**${destino}`);
        if (p === t) confere(`(A1) ${w}: tocar abre a mesa encerrada, sem redirecionar`, await aparece(p, 'text=/ENCERRADA · CANCELADA/') && !idas.length || idas);
        else confere(`(A2) ${w}: tocar abre as Entregas, com a pausada`, await ate(async () => /PAUSADA/i.test(await cartaDe(p, produto).innerText().catch(() => '')))); p.removeAllListeners('response');
      }
    }
  } finally { await db.user.update({ where: { email: dona.email }, data: { name: 'Marina Alves' } }); }
  for (const x of [m, t, j]) await x.close();
}

await roda({ criar, encerrar, ciclos, estreito, avisos });
