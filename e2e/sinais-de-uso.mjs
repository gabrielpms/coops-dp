// Sinais de uso (docs/iniciativas/sinais-de-uso): as somas por mês, quem vê cada recorte, o que chega ao navegador e a data padrão às 22h de Brasília.
// Uso: source scripts/ambiente-teste.sh && npx next start -p 3000; node e2e/sinais-de-uso.mjs. Só no banco descartável: grava datas passadas direto nele. Capturas: SHOTS=/pasta/prefixo-.
// "Toda a Coops" precisa de COOPS_EQUIPE com o mesmo e-mail aqui e no servidor; sem ela, o roteiro confere que ninguém vê o recorte e avisa o que ficou fora.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { confere, fim } = placar(), { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-uso-', x = Date.now(), em = (n) => `uso-${n}${x}@t.co`, EQUIPE = (process.env.COOPS_EQUIPE ?? '').split(',')[0].trim();
const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const igual = (nome, a, e) => confere(nome, JSON.stringify(a), JSON.stringify(e));

// ---------- meses: o calendário de Brasília (UTC-3), contado a partir de agora ----------
const LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const agoraBr = new Date(Date.now() - 3 * 3_600_000), HOJE = agoraBr.toISOString().slice(0, 10), Y = agoraBr.getUTCFullYear(), M = agoraBr.getUTCMonth();
/** Instante UTC em um mês relativo ao atual (0 é este, -1 o anterior). Dia 0 é o último do mês antes. */
const em_ = (add, d = 15, h = 12, min = 0) => new Date(Date.UTC(Y, M + add, d, h, min)), iso = (add, d) => em_(add, d).toISOString().slice(0, 10);
const nomeMes = (add) => { const d = em_(add); return `${LONGO[d.getUTCMonth()]} de ${d.getUTCFullYear()}`; }, soMes = (add) => nomeMes(add).split(' ')[0];
const diasUtc = (n) => new Date(Date.now() - n * 864e5);

// ---------- contas ----------
const call = (cookie) => async (m, u, body) => { const r = await fetch(B + u, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body && JSON.stringify(body) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = null; } if (u.startsWith('/api') && r.status >= 400) throw new Error(`${m} ${u}: ${r.status} ${t.slice(0, 200)}`); return { s: r.status, d, t, para: r.headers.get('location'), cookie: r.headers.get('set-cookie')?.split(';')[0] }; };
const conta = async (name, email) => { const r = await call()('POST', '/api/auth/signup', { name, email, password: 'senha-forte-123', role: 'MANAGER' }); return { name, email, cookie: r.cookie, api: call(r.cookie) }; };
const projeto = async (w, name) => (await w.api('POST', '/api/projects', { name, segment: 'Fintech', skills: ['Pesquisa'] })).d.project.id;
const pessoas = async (projectId, lista) => { const r = {}; for (const [k, name, extra] of lista) r[k] = (await db.person.create({ data: { projectId, name, createdAt: em_(-12), ...extra } })).id; return r; };
const membro = async (w, pr, name, n) => { // IC com conta própria
  const pid = (await w.api('POST', `/api/projects/${pr}/members`, { name, email: em(n), password: 'provisoria-123' })).d.person.id, um = await call()('POST', '/api/auth/login', { email: em(n), password: 'provisoria-123' });
  const dois = await call(um.cookie)('POST', '/api/me/password', { newPassword: 'so-da-pessoa-1' }), cookie = dois.cookie ?? um.cookie; return { name, pid, cookie, api: call(cookie) };
};
const tela = async (w, width = 1280, mais = {}) => {
  const c = await b.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', ...mais }); if (w) { const [name, value] = w.cookie.split(/=(.*)/s); await c.addCookies([{ name, value, url: B }]); }
  const p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror ${p.url()} ${e.message.slice(0, 300)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push('console ' + m.text().slice(0, 300)); }); return p;
};
const evento = (personId, date, data = {}, mais = {}) => db.personEvent.create({ data: { personId, type: 'CHECKIN', title: 'TITULO-SIGILOSO', date: new Date(date), data, createdById: 'x', ...mais } });
const voltou = (...estados) => ({ pedidos: ['PEDIDO-SIGILOSO'], retomados: estados.map((estado) => ({ lista: 'PEDIDO', texto: 'PEDIDO-SIGILOSO', desde: '2026-12-01', estado })) });
const encerrada = (projectId, closedAt, quem, closeResult, closeOutcome = 'ENTREGUE') => db.initiative.create({ data: { projectId, product: 'INICIATIVA-SIGILOSA', status: closedAt ? 'ENCERRADA' : 'ABERTA', closedAt, closeOutcome: closedAt && closeOutcome, closeResult, participants: { create: quem.map((personId) => ({ personId })) } } });

// ---------- leitura da tela ----------
const SINAIS = { c: 'Check-in no mês', r: 'Combinados retomados', i: 'Iniciativas em conjunto e com resultado' }, uso = (q) => `${B}/admin/uso${q ? `?projeto=${q}` : ''}`;
const limpa = (s) => s.replace(/\s+/g, ' ').trim();
/** Uma carta como ela se lê: número, legenda, mês anterior, as seis frases do leitor de tela e o rodapé. Null se o sinal está vazio. */
const carta = async (p, k) => { const c = p.getByRole('article', { name: SINAIS[k], exact: true }); if (!await c.count()) return null; return { n: limpa((await c.locator('.ds-card-num').innerText())), antes: limpa(await c.locator('.us-before').evaluate((e) => [...e.childNodes].filter((n) => n.nodeType !== 8 && !n.className).map((n) => n.textContent).join(''))), barras: (await c.locator('.us-bars .us-sr').allTextContents()).map(limpa), pe: (await c.locator('.ds-card-foot > span').allTextContents()).map(limpa) }; };
/** "n/total" de cada mês, do mais antigo ao atual; "-" é mês sem total. */
const serie = (c) => c.barras.map((t) => { const m = t.match(/: (\d+) de (\d+) /); return m ? `${m[1]}/${m[2]}` : '-'; }).join(' ');
const todas = async (p) => ({ c: await carta(p, 'c'), r: await carta(p, 'r'), i: await carta(p, 'i') });
const pilulas = (p) => p.locator('[role=tablist] [role=tab]').allInnerTexts();
const escolhida = (p) => p.locator('[role=tab][aria-selected=true]').innerText();
/** Tudo o que o servidor manda: o HTML e a resposta da navegação interna (RSC). */
const mandado = async (w, q) => (await Promise.all([{}, { RSC: '1' }].map(async (h) => (await fetch(uso(q), { headers: { ...h, cookie: w.cookie } })).text()))).join('\n');
const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const parte = async (nome, f) => { console.log(`\n— ${nome}`); try { await f(); } catch (e) { confere(`${nome}: rodou até o fim`, e.message.split('\n').slice(0, 4).join(' ')); } };

// ---------- dados ----------
const dona = await conta('Olga Dona', em('dona')), outro = await conta('Otávio Outro', em('outro')), convidada = await conta('Clara Convidada', em('conv'));
const LONGO_NOME = 'Projeto com um nome bem comprido para ver como a pílula se comporta no celular';
const A = await projeto(dona, 'Nimbo Pay'), C = await projeto(dona, LONGO_NOME), F = await projeto(outro, 'Projeto Alheio'), X = await projeto(dona, 'Projeto Excluído');
await db.person.updateMany({ where: { projectId: { in: [A, C, F, X] } }, data: { createdAt: em_(-12) } });
const donaPid = (await db.person.findFirstOrThrow({ where: { projectId: A } })).id;
const a = await pessoas(A, [['ana', 'Zuleica Prado'], ['rui', 'Ubirajara Lopes'], ['leo', 'Leocádia Maia'], ['saiu', 'Saionara Reis', { deletedAt: em_(-2, 20) }], ['nova', 'Novália Sá', { createdAt: new Date() }]]);
// A · check-ins
await evento(a.leo, iso(-5, 1)); await evento(a.leo, iso(-5, 0)); // o primeiro dia da janela conta; a véspera, não
await evento(a.ana, iso(-2, 10)); await evento(a.ana, iso(-2, 11)); await evento(a.saiu, iso(-2, 12)); await evento(a.rui, iso(-2, 12), voltou('FEITO'), { archivedAt: new Date() });
const um = (await dona.api('POST', `/api/people/${a.ana}/events`, { type: 'CHECKIN', title: 'Um', date: iso(-1, 1), pedidos: ['p1', 'p2'], radar: [], combinados: ['c1', 'c2', 'c3'], proximo: [] })).d.event.id;
const dois = (await dona.api('POST', `/api/people/${a.ana}/events`, { type: 'CHECKIN', title: 'Dois', date: iso(-1, 20), pedidos: [], radar: [], combinados: [], proximo: [], retoma: { eventId: um, itens: [{ lista: 'PEDIDO', i: 0, estado: 'FEITO' }, { lista: 'COMBINADO', i: 0, estado: 'FEITO' }, { lista: 'COMBINADO', i: 1, estado: 'NAO_VALE' }] } })).d.event.id;
await evento(a.rui, iso(0, 0)); await evento(a.nova, iso(-1, 15)); await evento(donaPid, iso(-1, 15), voltou('FEITO', 'FEITO'));
// A · iniciativas
const cedo = await encerrada(A, em_(-1), [a.ana, a.rui], 'CEDO'); for (const r of ['VEIO', 'PARTE', 'NAO', null]) await encerrada(A, em_(-1), [a.ana, a.rui], r);
await encerrada(A, em_(-1), [a.ana], 'VEIO'); await encerrada(A, em_(-1), [a.ana, a.rui], null, 'CANCELADA'); await encerrada(A, null, [a.ana, a.rui], null);
await encerrada(A, em_(0, 1, 2, 59), [a.ana], null); await encerrada(A, em_(-5, 1, 2, 59), [a.ana, a.rui], 'VEIO'); // 23h59 de Brasília no último dia do mês
// saúde de verdade no banco, para ver que não sai dele
await db.person.update({ where: { id: a.ana }, data: { healthConsentAt: new Date() } }); await db.healthCheckin.create({ data: { personId: a.ana, cycle: `${Y}-Q${Math.floor(M / 3) + 1}`, saude: 1, design: 1, produto: 1, negocio: 1 } });
// C · 31 pessoas e um check-in; F · números que não podem aparecer para a dona, que também é pessoa do projeto
const c = await pessoas(C, [['bia', 'Bibiana Cruz']]); await db.person.createMany({ data: Array.from({ length: 30 }, (_, i) => ({ projectId: C, name: `Figurante ${i}`, createdAt: em_(-12) })) }); await evento(c.bia, iso(-3, 15), voltou('CONTINUA', 'NAO_VALE', 'FEITO'));
const f = await pessoas(F, [['f1', 'Fabrícia Fora'], ['f2', 'Fausto Fora'], ['dona', 'Olga Dona', { userId: (await db.user.findUniqueOrThrow({ where: { email: dona.email } })).id }]]); for (const k of ['f1', 'f2']) await evento(f[k], iso(-4, 15), voltou('FEITO', 'FEITO', 'FEITO', 'FEITO'));
const xp = await pessoas(X, [['x1', 'Xênia Excluída']]); await evento(xp.x1, iso(-1, 15), voltou('FEITO')); await encerrada(X, em_(-1), [xp.x1], 'VEIO'); await db.project.update({ where: { id: X }, data: { deletedAt: new Date() } });

const m = await tela(dona);
await parte('Mês a mês em um projeto', async () => {
  await m.goto(uso(A)); let t = await todas(m);
  confere('C1, C2 · uma vez por pessoa; quem saiu e quem entrou com check-in antigo contam; arquivado e dona, não', serie(t.c), '1/4 0/4 0/4 2/4 3/4 0/4');
  confere('C7 · frases do mais antigo ao atual', t.c.barras.map((s) => s.split(':')[0]).join('|'), [-5, -4, -3, -2, -1, 0].map((k) => nomeMes(k) + (k ? '' : ', até hoje')).join('|'));
  confere('C12 · mês anterior abaixo do título', t.c.antes, `Em ${soMes(-1)}: 3 de 4`); confere('C4 · mês do retorno: 2 de 5', serie(t.r), '- - - - 2/5 -'); confere('número grande sem total', t.r.n, '– NADA RETOMADO');
  confere('C5 · só duas pessoas e resultado', serie(t.i), '- - - - 3/7 -'); confere('número grande sem encerrada', t.i.n, '– NENHUMA ENCERRADA');
  await dona.api('PATCH', `/api/initiatives/${cedo.id}/close`, { result: 'VEIO', impact: '' }); await m.reload(); confere('C6 · contar depois muda o mês do encerramento', serie(await carta(m, 'i')), '- - - - 4/7 -');
  // este mês, pela plataforma: ana, rui e nova hoje; o que ficou em aberto de ana volta
  const hoje = {}; for (const k of ['ana', 'rui', 'nova']) hoje[k] = (await dona.api('POST', `/api/people/${a[k]}/events`, { type: 'CHECKIN', title: 'Hoje', date: HOJE, pedidos: [], radar: [], combinados: [], proximo: [] })).d.event.id;
  await encerrada(A, new Date(), [a.ana], 'VEIO'); await encerrada(A, new Date(), [a.ana, a.rui], 'CEDO'); await m.reload(); t = await todas(m);
  confere('check-in de hoje entra no mês', [serie(t.c), t.c.n].join(' | '), '1/4 0/4 0/4 2/4 3/4 3/4 | 3 DE 4 PESSOAS'); confere('C3 · 30 dias ou mais, no singular', t.c.pe.join('|'), '1 pessoa está hoje há 30 dias ou mais sem check-in');
  confere('C11 · zero com total aparece como zero', [serie(t.r), t.r.n, t.r.pe].join(' | '), '- - - - 2/5 0/2 | 0 FEITOS DE 2 | 2 continuam · 0 não valem mais'); confere('C5 · as partes', [t.i.n, t.i.pe].join(' | '), '0 DE 2 ENCERRADAS | 1 com mais de uma pessoa · 1 com resultado registrado');
  await m.screenshot({ path: S + '1280.png', fullPage: true });
  await dona.api('POST', `/api/people/${a.ana}/events`, { type: 'CHECKIN', title: 'Hoje de novo', date: HOJE, pedidos: [], radar: [], combinados: [], proximo: [], retoma: { eventId: hoje.ana, itens: [{ lista: 'PEDIDO', i: 0, estado: 'FEITO' }] } }); await m.reload(); t = await todas(m);
  confere('C4 · o que continua conta em cada check-in; segundo check-in não soma pessoa', [t.r.n, t.r.pe, t.c.n].join(' | '), '1 FEITO DE 4 | 3 continuam · 0 não valem mais | 3 DE 4 PESSOAS');
  await dona.api('PATCH', `/api/people/${a.ana}/events/${dois}`, { archived: true }); await m.reload(); confere('C4 · arquivar tira a retomada', serie(await carta(m, 'r')), '- - - - - 1/4'); confere('C12 · sem registro', (await carta(m, 'r')).antes, `Em ${soMes(-1)}: sem registro`); await dona.api('PATCH', `/api/people/${a.ana}/events/${dois}`, { archived: false });
});

await parte('Encerrar e reabrir pela plataforma', async () => {
  const id = (await encerrada(A, null, [a.ana], null)).id, i = `/api/initiatives/${id}/close`;
  await dona.api('POST', i, { outcome: 'ENTREGUE', note: '', delivery: 'Entrega', result: 'PARTE', impact: '', participants: [a.ana, a.rui] }); await m.goto(uso(A)); confere('encerrar com duas pessoas e resultado entra agora', [(await carta(m, 'i')).n, (await carta(m, 'i')).pe].join(' | '), '1 DE 3 ENCERRADAS | 2 com mais de uma pessoa · 2 com resultado registrado');
  await dona.api('DELETE', i); await m.reload(); confere('reabrir tira da conta', (await carta(m, 'i')).n, '0 DE 2 ENCERRADAS');
});

await parte('30 dias sem check-in, igual a Time', async () => {
  const quem = await conta('Tânia Time', em('tempo')), T = await projeto(quem, 'Prazos'), antes = em_(-12); await db.person.updateMany({ where: { projectId: T }, data: { createdAt: antes } });
  const t = await pessoas(T, [['d29', 'Vinte Nove'], ['d30', 'Trinta Dias'], ['nunca', 'Nunca Teve', { createdAt: diasUtc(30) }], ['nova', 'Quase Nova', { createdAt: diasUtc(29) }], ['saiu', 'Foi Embora', { deletedAt: new Date() }]]); await evento(t.d29, diasUtc(29).toISOString().slice(0, 10)); await evento(t.d30, diasUtc(30).toISOString().slice(0, 10));
  const p = await tela(quem); await p.goto(uso()); confere('C3 · conta 30 dias, nunca teve e ignora quem saiu', (await carta(p, 'c')).pe[0], '2 pessoas estão hoje há 30 dias ou mais sem check-in');
  await p.goto(`${B}/p/${T}/time`); await p.waitForSelector('[data-card-id^="person-"]'); confere('C3 · Time mostra as mesmas', await p.locator('[data-card-id^="person-"]').evaluateAll((l) => l.filter((e) => /Sem check-in há|Nenhum check-in ainda/.test((e.querySelector('[data-card-face]') ?? e).getAttribute('aria-label'))).length), 2); await p.context().close();
});

await parte('Recorte e acesso', async () => {
  await m.goto(uso()); igual('C8 · os projetos dela, na ordem', await pilulas(m), ['Todos os seus projetos', 'Nimbo Pay', LONGO_NOME]); const tudo = await todas(m); confere('soma dos dois projetos', [serie(tudo.c), serie(tudo.r)].join(' | '), '1/35 0/35 1/35 2/35 3/35 3/35 | - - 1/3 - 2/5 1/4'); // 4 + 31
  confere('C10 · projeto excluído não entra', serie(tudo.i), /^- - - - 4\/7 0\/2$/); confere('carta de check-in sem a linha de projetos', tudo.c.pe.length, 1);
  await m.click(`[role=tab]:text-is("${LONGO_NOME}")`); await m.waitForURL(`**/admin/uso?projeto=${C}`); await m.waitForSelector(`[role=tab][aria-selected=true]:text-is("${LONGO_NOME}")`); confere('clicar troca o recorte', serie(await carta(m, 'c')), '0/31 0/31 1/31 0/31 0/31 0/31'); confere('valor pequeno tem ao menos 4 px', await m.locator('.us-fill').first().evaluate((e) => e.getBoundingClientRect().height >= 4)); confere('sem encerrada em seis meses, diz o que falta', await aparece(m, 'text=Nenhuma iniciativa foi encerrada nestes seis meses.'));
  await m.goBack(); await m.waitForSelector('[role=tab][aria-selected=true]:text-is("Todos os seus projetos")'); igual('voltar do navegador', await todas(m), tudo);
  for (const [nome, q] of [['de outro dono, onde ela é só pessoa', F], ['excluído', X], ['coops sem ser da equipe', 'coops'], ['inexistente', 'nada'], ['repetido', `${F}&projeto=${A}`]]) {
    await m.goto(uso(q)); igual(`C8 · projeto ${nome} no endereço cai em "Todos"`, [await escolhida(m), await todas(m)], ['Todos os seus projetos', tudo]); const t = await mandado(dona, q); confere(`C8 · e não manda nada dele (${nome})`, /Projeto Alheio|Projeto Excluído|Toda a Coops|Houve check-in em/.test(t), false);
  }
  const o = await tela(outro); await o.goto(uso()); const dele = await todas(o); confere('um projeto só: sem filtro', await o.locator('[role=tablist]').count(), 0); confere('e o dono de lá vê os números', [serie(dele.c), serie(dele.r)].join(' | '), '0/3 2/3 0/3 0/3 0/3 0/3 | - 8/8 - - - -'); await o.goto(uso(A)); igual('C8 · e não os de A', await todas(o), dele); await o.context().close();
  const ic = await membro(outro, F, 'Iara Integrante', 'iara'); for (const h of [{}, { RSC: '1' }]) { const r = await fetch(uso(F), { redirect: 'manual', headers: { ...h, cookie: ic.cookie } }), t = await r.text(); confere(`C8 · IC não recebe a tela (${h.RSC ? 'RSC' : 'HTML'})`, /us-grid|"usage"/.test(t), false); const s = await fetch(uso(F), { redirect: 'manual', headers: h }); confere(`C8 · sem sessão também não (${h.RSC ? 'RSC' : 'HTML'})`, /us-grid|"usage"/.test(await s.text()), false); }
  const pi = await tela(ic); await pi.goto(uso()); await pi.waitForURL('**/admin'); confere('C8 · IC vai para a Administração dele, sem a carta', await pi.locator('button[aria-label="Abrir os sinais de uso"]').count(), 0); await pi.context().close();
  const sem = await tela(); await sem.goto(uso()); await sem.waitForURL('**/cadastro*'); confere('C8 · sem sessão vai para o cadastro', true); await sem.context().close();
  await db.project.update({ where: { id: F }, data: { owner: { connect: { email: dona.email } } } }); await m.goto(uso()); confere('passar o projeto adiante muda quem vê', (await pilulas(m)).includes('Projeto Alheio')); await db.project.update({ where: { id: F }, data: { owner: { connect: { email: outro.email } } } });
});

await parte('Sem dados', async () => {
  const p = await tela(convidada); await db.person.create({ data: { projectId: F, name: convidada.name, user: undefined, userId: (await db.user.findUniqueOrThrow({ where: { email: convidada.email } })).id } });
  await p.goto(B + '/admin'); confere('manager só convidada: sem a carta', await p.locator('button[aria-label="Abrir os sinais de uso"]').count(), 0);
  await p.goto(uso(F)); confere('C11 · sem projeto: convite a criar um', await aparece(p, 'h2:text-is("Os sinais começam em um projeto")')); confere('sem filtro, sinais nem explicação', await p.locator('[role=tablist], article, .us-how').count(), 0); await p.screenshot({ path: S + 'sem-projeto.png' }); await p.click('button:text-is("Criar projeto")'); await p.waitForURL('**/admin'); confere('o botão leva à Administração', true);
  const V = await projeto(convidada, 'Vazio'); await p.goto(uso()); confere('C11 · só a dona: monte o time', await aparece(p, 'text=Ainda não há pessoas no time.')); confere('C11 · os três dizem o que falta, sem barra nem 0%', await p.locator('.ds-empty').count() === 3 && await p.locator('.us-bars').count() === 0 && !/0 ?%/.test(await p.locator('body').innerText()));
  await pessoas(V, [['z', 'Zélia Zero']]); await p.reload(); confere('C11 · com pessoas: nenhum check-in', await aparece(p, 'text=Nenhum check-in nestes seis meses.')); await p.screenshot({ path: S + 'vazio.png', fullPage: true }); await p.context().close();
});

const SIGILO = ['Zuleica', 'Ubirajara', 'Leocádia', 'Saionara', 'Novália', 'Bibiana', 'Figurante', 'Fabrícia', 'Fausto', 'Otávio', 'Clara Convidada', 'SIGILOS', 'healthConsent', '"saude"', 'negocio', ...Object.values(a), ...Object.values(c), ...Object.values(f), donaPid];
const vaza = (t, mais = []) => [...SIGILO, ...mais].filter((k) => t.includes(k) || t.includes(JSON.stringify(k).slice(1, -1))).join();
/** O texto sem as tags e sem os estilos: "saúde" em qualquer grafia, na tela ou nos dados. */
const saude = (t) => /sa[uú]de|em baixa/i.test(t.replace(/<style.*?<\/style>/gs, '').replace(/--deck-saude/g, ''));
await parte('O que chega ao navegador', async () => {
  for (const [nome, q] of [['todos', ''], ['um projeto', A], ['outro projeto', C], ['projeto alheio', F], ['coops', 'coops']]) { const t = await mandado(dona, q); confere(`C14 · ${nome}: nenhum nome nem identificador de pessoa`, vaza(t.replaceAll(F, '')), ''); confere(`C14 · ${nome}: nada de saúde`, saude(t), false); confere(`C14 · ${nome}: a leitura achou a página`, t.includes('Como cada número é contado') && t.includes('"usage":{')); }
});

await parte('Toda a Coops', async () => {
  await m.goto(uso()); confere('C9 · quem não é da equipe não vê a opção', (await pilulas(m)).includes('Toda a Coops'), false);
  if (!EQUIPE) { console.log('(Toda a Coops fora: defina COOPS_EQUIPE aqui e no servidor)'); return; }
  await db.user.deleteMany({ where: { email: EQUIPE } }); const eq = await conta('Equipe Coops', EQUIPE), p = await tela(eq);
  await p.goto(B + '/admin'); await p.click('button[aria-label="Abrir os sinais de uso"]'); await p.waitForURL('**/admin/uso'); confere('C9 · a carta aparece mesmo sem projeto', true); igual('C9 · com as duas opções', await pilulas(p), ['Todos os seus projetos', 'Toda a Coops']); confere('sem projeto próprio: convite', await aparece(p, 'h2:text-is("Os sinais começam em um projeto")'));
  await p.click('[role=tab]:text-is("Toda a Coops")'); await p.waitForURL('**/admin/uso?projeto=coops'); await p.waitForSelector('[role=tab][aria-selected=true]:text-is("Toda a Coops")');
  // a conta refeita em SQL. Outros roteiros gravam no mesmo banco: só compara quando ele não mudou durante a leitura
  const conta_ = async () => { const [r] = await db.$queryRaw`SELECT
      (SELECT count(*)::int FROM "Project" WHERE "deletedAt" IS NULL) AS projetos,
      (SELECT count(DISTINCT p."projectId")::int FROM "PersonEvent" e JOIN "Person" p ON p.id = e."personId" JOIN "Project" j ON j.id = p."projectId" WHERE j."deletedAt" IS NULL AND e.type = 'CHECKIN' AND e."archivedAt" IS NULL AND to_char(e.date, 'YYYY-MM') = ${HOJE.slice(0, 7)} AND p."userId" IS DISTINCT FROM j."ownerId") AS ativos`;
    const pes = await db.$queryRaw`SELECT to_char(e.date, 'YYYY-MM') AS mes, count(DISTINCT e."personId")::int AS n FROM "PersonEvent" e JOIN "Person" p ON p.id = e."personId" JOIN "Project" j ON j.id = p."projectId" WHERE j."deletedAt" IS NULL AND e.type = 'CHECKIN' AND e."archivedAt" IS NULL AND p."userId" IS DISTINCT FROM j."ownerId" GROUP BY 1`;
    const ini = await db.$queryRaw`SELECT to_char(i."closedAt" - interval '3 hours', 'YYYY-MM') AS mes, count(*)::int AS total FROM "Initiative" i JOIN "Project" j ON j.id = i."projectId" WHERE j."deletedAt" IS NULL AND i.status = 'ENCERRADA' AND i."closeOutcome" IS DISTINCT FROM 'CANCELADA' GROUP BY 1`;
    const meses = [-5, -4, -3, -2, -1, 0].map((k) => iso(k, 15).slice(0, 7)); return JSON.stringify([`Houve check-in em ${r.ativos} de ${r.projetos} ${r.projetos === 1 ? 'projeto' : 'projetos'} neste mês`, meses.map((k) => pes.find((l) => l.mes === k)?.n ?? 0), meses.map((k) => ini.find((l) => l.mes === k)?.total ?? 0)]); };
  let antes, depois, lido; for (let i = 0; i < 15; i++) { antes = await conta_(); await p.reload(); const t = await todas(p), n = (s, j) => s.split(' ').map((v) => (v === '-' ? 0 : +v.split('/')[j])); lido = JSON.stringify([t.c.pe[1], n(serie(t.c), 0), n(serie(t.i), 1)]); depois = await conta_(); if (antes === depois) break; }
  confere('C9 · a soma é a de todos os projetos ativos', lido, depois); await p.screenshot({ path: S + 'coops.png', fullPage: true });
  const t = await mandado(eq, 'coops'); confere('C9, C14 · sem nome de projeto nem de pessoa', vaza(t, ['Nimbo Pay', 'Projeto Alheio', LONGO_NOME, 'Olga', A, C, F]), ''); confere('C14 · nada de saúde', saude(t), false);
  await db.user.update({ where: { email: EQUIPE }, data: { managedLogin: true } }); await p.goto(uso('coops')); confere('conta criada pela liderança não vale', await p.locator('[role=tablist], article').count(), 0); confere('nem nos dados', /Houve check-in em|Toda a Coops/.test(await mandado(eq, 'coops')), false);
  await p.context().close(); await db.user.deleteMany({ where: { email: EQUIPE } });
});

await parte('Aparência, teclado e leitor de tela', async () => {
  await m.goto(B + '/admin'); const abre = m.locator('button[aria-label="Abrir os sinais de uso"]'); confere('a carta não entra na conta de projetos', await aparece(m, '[role=tab]:has-text("Projetos · 2")')); confere('e vem depois dos projetos, antes de "Novo projeto"', await m.evaluate(() => { const l = [...document.querySelectorAll('button')].map((e) => e.getAttribute('aria-label') ?? e.innerText), i = l.indexOf('Abrir os sinais de uso'); return l[i - 1].startsWith('Gerenciar o projeto') && l[i + 1].includes('Novo projeto'); })); await m.screenshot({ path: S + 'admin.png', fullPage: true });
  await abre.focus(); await m.keyboard.press('Shift+Tab'); await m.keyboard.press('Tab'); confere('C15 · o foco aparece na carta: ela sobe e inclina, como as outras', await abre.evaluate((e) => e.matches(':focus-visible') && getComputedStyle(e).transform !== 'none')); await m.keyboard.press('Enter'); await m.waitForURL('**/admin/uso'); confere('Enter abre', await aparece(m, 'h1:text-is("Sinais de uso")')); await m.waitForLoadState('networkidle');
  const vistos = [], foco = () => m.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return e === document.body ? null : { nome: (e.getAttribute('aria-label') ?? e.textContent).trim(), visivel: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 && s.outlineColor !== 'rgba(0, 0, 0, 0)' && r.width > 0, seletor: e.matches(':focus-visible') }; });
  await m.evaluate(() => document.activeElement.blur()); for (let i = 0; i < 20; i++) { await m.keyboard.press('Tab'); const v = await foco(); if (!v || vistos.some((o) => o.nome === v.nome)) break; vistos.push(v); }
  confere('C15 · Tab passa por voltar e pelos recortes', ['Administração', 'Todos os seus projetos', 'Nimbo Pay', LONGO_NOME].filter((n) => !vistos.some((v) => v.nome.includes(n))).join(), ''); confere('C15 · foco visível em todos', vistos.filter((v) => !v.visivel || !v.seletor).map((v) => v.nome).join(), '');
  await m.locator('[role=tab]:text-is("Nimbo Pay")').focus(); await m.keyboard.press('Enter'); await m.waitForURL(`**/admin/uso?projeto=${A}`); confere('C15 · Enter troca o recorte', await aparece(m, '[role=tab][aria-selected=true]:text-is("Nimbo Pay")'));
  const leitor = await m.locator('.us-card').evaluateAll((l) => l.every((e) => e.querySelector('h2') && e.querySelectorAll('ol[aria-label] > li').length === 6 && [...e.querySelectorAll('li')].every((li) => li.querySelector('.us-sr').textContent && li.querySelector('[aria-hidden=true] .us-track')))); confere('C15 · seis valores em texto, com o desenho oculto', leitor); confere('C7 · "até hoje" só no mês atual', await m.locator('.us-card').first().locator('.us-month:has-text("até hoje")').count(), 1); confere('o ano aparece sob janeiro, menos no mês atual', await m.locator('.us-card').first().locator('li').evaluateAll((l) => l.filter((e) => /\d{4}/.test(e.querySelector('.us-month').textContent)).length), M === 0 ? 0 : M < 6 && M > 0 ? 1 : 0);
  for (const largura of [1280, 390]) {
    const p = await tela(dona, largura); for (const [nome, url] of [['Administração', B + '/admin'], ['todos', uso()], ['um projeto', uso(A)]]) { await p.goto(url); confere(`C15 · ${largura} px, ${nome}: sem rolagem lateral`, await cabe(p)); }
    // a marca do topo, de todas as telas, tem 34 px de altura e fica fora desta conta
    confere(`C15 · ${largura} px: alvos de 44 px`, await p.locator('a:visible:not([aria-label="Ir para o hub de projetos"]), button:visible').evaluateAll((l) => l.map((e) => [e.getAttribute('aria-label') ?? e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.height > 1 && (r.height < 43.5 || r.width < 43.5)).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`).join()), '');
    confere(`C15 · ${largura} px: textos com 11 px ou mais`, await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = new Set(); for (let n; (n = w.nextNode());) { const e = n.parentElement; if (n.textContent.trim() && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11) r.add(n.textContent.trim()); } return [...r].join(); }), '');
    confere(`C15 · ${largura} px: nada cortado nas cartas`, await p.locator('.us-card, .us-card *:not(.us-sr):not(.us-track)').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1 && !e.closest('.us-sr') && !e.closest('svg')).map((e) => e.className || e.tagName).join()), '');
    if (largura === 1280) confere('barras na mesma linha', await p.locator('.us-bars').evaluateAll((l) => new Set(l.map((e) => Math.round(e.getBoundingClientRect().top))).size), 1); await p.screenshot({ path: `${S}${largura}-projeto.png`, fullPage: true }); await p.context().close();
  }
});

await parte('22h do último dia do mês, em Brasília', async () => {
  const quem = await conta('Vera Virada', em('virada')), V = await projeto(quem, 'Virada'); const ic = await membro(quem, V, 'Nádia Noite', 'noite'), ic2 = await membro(quem, V, 'Nilo Noite', 'noite2'); const ULTIMO = iso(0, 0), noite = new Date(Date.UTC(Y, M, 1, 1)); // já é o dia 1º em UTC
  const prox = async (p, n) => { for (let i = 0; i < n; i++) { await p.click('.coops-sheet button:text-is("Próxima")'); await p.waitForTimeout(300); } };
  for (const [fuso, w] of [['America/Sao_Paulo', ic], ['UTC', ic2]]) {
    const p = await tela(quem, 1280, { timezoneId: fuso }); await p.clock.setFixedTime(noite); await p.goto(`${B}/p/${V}/pessoas/${w.pid}/eventos`); await p.click('button:text-is("+ Registro")'); await p.click('.coops-sheet button.coops-card:has-text("Check-in")'); await p.waitForSelector('input[aria-label="Título do registro"]');
    const [, mes, d] = ULTIMO.split('-'); confere(`C13 · check-in, ${fuso}: a carta diz o dia`, await aparece(p, `.coops-sheet :text("${+d} de ${LONGO[+mes - 1]} de ${ULTIMO.slice(0, 4)}")`)); await p.fill('input[aria-label="Título do registro"]', 'Conversa da noite'); await prox(p, 6); await p.click('.coops-sheet button:text-is("Registrar")'); await p.waitForSelector('button[aria-label="Abrir o registro Conversa da noite"]');
    confere(`C13 · check-in, ${fuso}: grava o dia de Brasília`, (await db.personEvent.findFirstOrThrow({ where: { personId: w.pid } })).date.toISOString().slice(0, 10), ULTIMO); await p.context().close();
    const e = await tela(w, 1280, { timezoneId: fuso }); await e.clock.setFixedTime(noite); await e.goto(`${B}/p/${V}/pessoas/${w.pid}/entregas`); await e.click('button:text-is("+ Nova entrega")'); await e.fill('#dw-titulo', 'Entrega da noite'); await prox(e, 4); await e.click('button:text-is("Criar entrega")'); await e.waitForSelector('button[aria-label="Abrir a entrega Entrega da noite"]');
    confere(`C13 · entrega, ${fuso}: grava o dia de Brasília`, (await db.delivery.findFirstOrThrow({ where: { personId: w.pid } })).date.toISOString().slice(0, 10), ULTIMO); await e.context().close();
  }
  const p = await tela(quem); await p.goto(uso()); confere('C13 · e o check-in fica no mês que acabou', serie(await carta(p, 'c')).split(' ').slice(4).join(' '), '2/2 0/2'); await p.context().close();
});
await db.$disconnect(); await fim(b, errors);
