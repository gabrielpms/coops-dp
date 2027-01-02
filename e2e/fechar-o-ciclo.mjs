// Fechar o ciclo (docs/iniciativas/fechar-o-ciclo): o check-in retoma o anterior (C1 a C14) e o encerramento da iniciativa registra a entrega no perfil (E1 a E16).
// Precisa de DATABASE_URL e SESSION_SECRET do banco descartável. Capturas: SHOTS=/pasta/prefixo-. Só uma parte: `node e2e/fechar-o-ciclo.mjs C2 E10`.
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, buscaSemRede, esperaPronta } from './apoio/pagina.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-fc-', SO = process.argv.slice(2);
const { confere, fim } = placar(); const db = new PrismaClient(), b = await chromium.launch(), errors = [], st = Date.now();

// ---------- pessoas ----------
const call = (cookie) => async (m, u, body) => { const r = await fetch(BASE + u, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body && JSON.stringify(body) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, t }; };
const codigo = async (email) => { const i = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); return i ? `${i.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${i.id}`).digest('base64url')}` : undefined; };
const conta = async (name, email) => { const r = await fetch(BASE + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password: 'senha-forte-123', role: 'MANAGER', invite: await codigo(email) }) }); if (r.status !== 201) throw new Error(await r.text()); const cookie = r.headers.get('set-cookie').split(';')[0]; return { name, email, cookie, api: call(cookie) }; };
const em = (n) => `fc-${n}${st}@x.com`;
const bruno = await conta('Bruno Gestor', em('bruno'));
const pr = (await bruno.api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'], invites: [['Ana Reis', 'ana', 'IC'], ['Caio Lima', 'caio', 'IC'], ['Duda Prado', 'duda', 'MANAGER']].map(([name, e, position]) => ({ name, email: em(e), position })) })).d.project.id;
const ana = await conta('Ana Reis', em('ana')), caio = await conta('Caio Lima', em('caio')), duda = await conta('Duda Prado', em('duda'));
const fora = await conta('Olavo de Fora', em('fora')); const prFora = (await fora.api('POST', '/api/projects', { name: 'Outra Casa', segment: 'Saúde', skills: ['A'], invites: [{ name: 'Iara Fora', email: em('iara'), position: 'IC' }] })).d.project.id;
const iara = await conta('Iara Fora', em('iara')), anon = { api: call() };
for (const [w, p] of [[bruno, pr], [ana, pr], [caio, pr], [duda, pr], [fora, prFora], [iara, prFora]]) { const x = await db.person.findFirstOrThrow({ where: { projectId: p, user: { email: w.email } } }); Object.assign(w, { pid: x.id, uid: x.userId }); }
const tela = async (w, width = 1280, height = 900) => {
  const c = await b.newContext({ viewport: { width, height } }); const [name, value] = w.cookie.split(/=(.*)/s); await c.addCookies([{ name, value, url: BASE }]);
  const p = esperaPronta(await c.newPage()); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errors.push(`pageerror ${p.url()} ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|500)|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && !buscaSemRede(p, m)) errors.push('console ' + m.text().slice(0, 300)); }); return p;
};
const foto = (p, n) => p.screenshot({ path: `${S}${n}.png` });
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const dia = (n) => { const d = new Date(Date.now() - n * 864e5); return d.toISOString().slice(0, 10); };
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const porExtenso = (iso) => `${+iso.slice(8, 10)} de ${MES[+iso.slice(5, 7) - 1]}`;
const novaPessoa = async (name) => (await db.person.create({ data: { projectId: pr, name } })).id;

// ---------- decks ----------
const D = '.coops-sheet', ATIVA = `${D} .coops-wz-card[aria-hidden=false]`;
const carta = (p) => p.locator(ATIVA).innerText();
const prox = async (p, n = 1) => { for (let i = 0; i < n; i++) { await p.click(`${D} button:text-is("Próxima")`); await p.waitForTimeout(600); } };
const ponto = async (p, k) => { await p.click(`${D} button[aria-label="Ir para a pergunta ${k}"]`); await p.waitForTimeout(600); };
const fecha = async (p) => { await p.keyboard.press('Escape'); await p.waitForSelector(D, { state: 'detached' }); await p.waitForTimeout(400); };
const eventos = (pid, projeto = pr) => `${BASE}/p/${projeto}/pessoas/${pid}/eventos`;
const abreCheckin = async (p, pid) => { if (pid) await p.goto(eventos(pid)); await p.click('button:text-is("+ Registro")'); await p.click(`${D} button.coops-card:has-text("Check-in")`); await p.waitForSelector(ATIVA); await p.waitForTimeout(300); };
const registra = async (p, titulo) => { await p.click(`${D} button:text-is("Registrar")`); await p.waitForSelector(D, { state: 'detached' }); await p.waitForSelector(`button[aria-label="Abrir o registro ${titulo}"]`); await p.waitForTimeout(500); };
// a data de hoje em Brasília, como o app manda (components/person/todayIso.ts): sem ela, das 21h à meia-noite o servidor grava o dia seguinte e este check-in passa na frente dos feitos na tela
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const checkin = async (w, pid, body) => (await w.api('POST', `/api/people/${pid}/events`, { type: 'CHECKIN', date: hoje(), ...body }));
const dados = async (id) => (await db.personEvent.findUniqueOrThrow({ where: { id } })).data;
const ultimo = (pid) => db.personEvent.findFirstOrThrow({ where: { personId: pid, type: 'CHECKIN' }, orderBy: { createdAt: 'desc' } });
const marca = (p, texto, estado) => p.locator(`${ATIVA} [role=radiogroup]`).filter({ has: p.locator('[role=radio]') }).and(p.getByRole('radiogroup', { name: texto })).locator(`[role=radio]:text-is("${estado}")`).click();
const estado = async (p, texto) => p.getByRole('radiogroup', { name: texto }).locator('[role=radio][aria-checked=true]').innerText();
const igual = (nome, a, e) => confere(nome, JSON.stringify(a), JSON.stringify(e));
// as duas partes rodam ao mesmo tempo, cada uma com as próprias telas de Bruno e de Ana: em sequência, passariam do limite de rodar.mjs
const partes = { C: [], E: [] }, bloco = (nome, f) => { if (!SO.length || SO.includes(nome)) partes[nome[0]].push([nome, f]); };
const rodaParte = async (lista) => { if (!lista.length) return; const m = await tela(bruno), a = await tela(ana); for (const [nome, f] of lista) try { await f(m, a); } catch (e) { confere(`${nome}: rodou até o fim`, e.message.split('\n').slice(0, 4).join(' ')); } };

const PED = 'Rever a priorização do trimestre', C1 = 'Testar o bloco de pesquisa', C2 = 'Dividir a sustentação', PX = 'Ana traz o roteiro', d30 = dia(30), d15 = dia(15);
const base = (extra = {}) => ({ title: 'Primeiro', date: d30, body: '', pedidos: [PED], radar: ['Carga alta'], combinados: [C1, C2], proximo: [PX], ...extra });

// ==================== C · CHECK-IN ====================
bloco('C1', async (m, a) => { // e C2, C3, C5, C11, C12: a mesma conversa, do começo ao fim
  const um = (await checkin(bruno, ana.pid, base())).d.event.id;
  await abreCheckin(m, ana.pid); let t = await carta(m); await foto(m, 'c1-retomada');
  confere('C1 · abre na carta de retomada, com a data do check-in', t.includes('Como ficou o que vocês combinaram?') && t.includes(`Do check-in de ${porExtenso(d30)}. O que você não mudar continua em aberto.`) || t);
  confere('C1 · grupos e itens', ['PEDIDOS DE ANA', PED, 'COMBINADOS', C1, C2, 'PARA ESTE ENCONTRO', PX, `desde ${porExtenso(d30)}`].filter((x) => !t.includes(x)).join() || true);
  igual('C1 · tudo em "Continua"', await Promise.all([PED, C1, C2].map((x) => estado(m, x))), ['Continua', 'Continua', 'Continua']);
  confere('C1 · o item do próximo encontro não tem opções', await m.locator(`${ATIVA} [role=radiogroup]`).count(), 3);
  await ponto(m, 5); t = await carta(m); confere('C11 · avançar sem tema leva à carta do tema', t.includes('Qual o tema central da conversa?') && t.includes('Dê um título ao registro para seguir.') || t);
  await m.fill('input[aria-label="Título do registro"]', 'Segundo'); await ponto(m, 1); await marca(m, C1, 'Feito'); await marca(m, C2, 'Não vale mais');
  await ponto(m, 4); t = await carta(m); confere('C5 · o pedido que continua está no topo', t.includes('CONTINUAM · 1') && t.includes(PED) || t); confere('C5 · sem botão de remover', await m.locator(`${ATIVA} button[aria-label^="Remover"]`).count(), 0);
  await m.fill(`${ATIVA} input[aria-label="Pedido"]`, 'Pedido novo'); await m.keyboard.press('Enter'); await foto(m, 'c5-pedidos'); confere('C5 · o novo tem botão de remover, e só ele', await m.locator(`${ATIVA} button[aria-label^="Remover"]`).count(), 1);
  await ponto(m, 6); t = await carta(m); confere('C5 · combinado encerrado sai da carta de combinados', !t.includes(C1) && !t.includes(C2) && !t.includes('CONTINUAM') || t);
  await ponto(m, 1); await marca(m, PED, 'Feito'); await ponto(m, 4); confere('C5 · ao marcar "Feito", o pedido sai da carta de pedidos', !(await carta(m)).includes(PED)); await ponto(m, 1); await marca(m, PED, 'Continua');
  await ponto(m, 8); t = await carta(m); await foto(m, 'c5-resumo'); confere('C5 · o resumo conta os que continuam e os novos', /2 · 1 continua, 1 novo/.test(t) || t);
  await registra(m, 'Segundo');
  const dois = await ultimo(ana.pid), x = dois.data; igual('C2 · pedidos e combinados do novo check-in', [x.pedidos, x.combinados], [[PED, 'Pedido novo'], []]);
  igual('C2 · os três itens com o resultado', x.retomados.map((r) => [r.texto, r.estado, r.desde]), [[PED, 'CONTINUA', d30], [C1, 'FEITO', d30], [C2, 'NAO_VALE', d30]]); confere('C2 · guarda de qual check-in retomou', x.retomaDe, um);
  igual('C2 · a carta do check-in anterior não muda', (await dados(um)).combinados, [C1, C2]);
  await m.reload(); await m.click('button[aria-label="Abrir o registro Segundo"]'); await m.waitForTimeout(500); t = await m.locator('.coops-focus').innerText(); await foto(m, 'c2-foco');
  confere('C2 · na tela: bloco de retomada antes de PEDIDOS', t.includes('RETOMADO DO ÚLTIMO CHECK-IN · 1 DE 3 FEITOS') && t.indexOf('RETOMADO') < t.indexOf('PEDIDOS ·') && /Feito/.test(t) && /Não vale mais/.test(t) && /Continua/.test(t) && !t.includes('COMBINADOS ·') || t);
  // C12
  await a.goto(eventos(ana.pid)); await a.click('button[aria-label="Abrir o registro Segundo"]'); await a.waitForTimeout(500); confere('C12 · a pessoa vê os retomados e os resultados', (await a.locator('.coops-focus').innerText()).includes('1 DE 3 FEITOS')); await foto(a, 'c12-ana');
  igual('C12 · quem não pode registrar check-in', [(await checkin(ana, ana.pid, base())).s, (await checkin(caio, ana.pid, base())).s, (await checkin(fora, ana.pid, base())).s, (await checkin(iara, ana.pid, base())).s, (await checkin(anon, ana.pid, base())).s], [403, 403, 404, 404, 401]);
  const htmlAna = (await ana.api('GET', `/p/${pr}/pessoas/${ana.pid}/eventos`)).t; confere('C12 · a retomada não vai na página da própria pessoa', /retomada\\":null/.test(htmlAna));
  // C3
  await abreCheckin(m, ana.pid); t = await carta(m); confere('C3 · só os pedidos voltam, o antigo com a data do primeiro check-in', t.includes(PED) && t.includes(`desde ${porExtenso(d30)}`) && t.includes('Pedido novo') && !t.includes(C1) && !t.includes(C2) || t); await foto(m, 'c3');
  await fecha(m);
});
bloco('C4', async (m, a) => {
  const pid = await novaPessoa('Rita Sousa'); await checkin(bruno, pid, base());
  await abreCheckin(m, pid); await prox(m); await m.fill('input[aria-label="Título do registro"]', 'Sem mexer'); await prox(m, 4); await m.fill(`${ATIVA} input[aria-label="Combinado"]`, 'Combinado novo'); await m.keyboard.press('Enter'); await prox(m, 2);
  // C10: erro e sem conexão
  const url = '**/api/people/*/events'; const antes = await db.personEvent.count({ where: { personId: pid } });
  await m.route(url, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), { times: 1 }); await m.click(`${D} button:text-is("Registrar")`); confere('C10 · erro da API avisa', await aparece(m, `${D} [role=alert]:has-text("Não deu para salvar. Tente de novo.")`));
  await m.context().setOffline(true); await m.click(`${D} button:text-is("Registrar")`); confere('C10 · sem conexão avisa', await aparece(m, `${D} [role=alert]:has-text("Sem conexão. Tente de novo.")`)); await m.context().setOffline(false);
  confere('C10 · nada foi gravado', await db.personEvent.count({ where: { personId: pid } }), antes);
  await m.dblclick(`${D} button:text-is("Registrar")`); await m.waitForSelector('button[aria-label="Abrir o registro Sem mexer"]'); await m.waitForTimeout(600);
  const x = (await ultimo(pid)).data; igual('C4 · tudo passa ao novo, antes do que é novo', [x.pedidos, x.combinados], [[PED], [C1, C2, 'Combinado novo']]); confere('C4 · clique duplo registra um só', await db.personEvent.count({ where: { personId: pid } }), antes + 1);
  // aba antiga: sem `retoma`, tudo continua
  const velho = await checkin(bruno, pid, { title: 'Aba antiga', pedidos: ['Da aba antiga'] }); igual('sem `retoma` (aba antiga), tudo continua', [velho.s, (await dados(velho.d.event.id)).pedidos, (await dados(velho.d.event.id)).combinados], [201, [PED, 'Da aba antiga'], [C1, C2, 'Combinado novo']]);
});
bloco('C6', async (m, a) => {
  const pid = await novaPessoa('Sem Nada'); await abreCheckin(m, pid); confere('C6 · sem check-in anterior: abre no tema', (await carta(m)).includes('Qual o tema central')); confere('C6 · 7 cartas, como hoje', await m.locator(`${D} .coops-wz-card`).count(), 7); await fecha(m);
  await checkin(bruno, pid, { title: 'Vazio', date: d30, radar: ['Só radar'] }); await abreCheckin(m, pid); confere('C6 · anterior sem itens a retomar: abre no tema', (await carta(m)).includes('Qual o tema central')); await fecha(m);
  await checkin(bruno, pid, { title: 'Só próximo', date: d15, proximo: [PX] }); await abreCheckin(m, pid); const t = await carta(m); await foto(m, 'c6-so-proximo');
  confere('C6 · só itens do próximo encontro', t.includes('O que ficou para este encontro?') && t.includes(`Do check-in de ${porExtenso(d15)}.`) && !t.includes('O que você não mudar') && t.includes(PX) && !t.includes('COMBINADOS') || t); confere('C6 · sem opções nessa carta', await m.locator(`${ATIVA} [role=radio]`).count(), 0);
  await prox(m); await m.fill('input[aria-label="Título do registro"]', 'Depois do próximo'); await ponto(m, 8); await registra(m, 'Depois do próximo'); await m.click('button[aria-label="Abrir o registro Depois do próximo"]'); await m.waitForTimeout(500); confere('C6 · sem itens retomados, a carta não mostra o bloco', !(await m.locator('.coops-focus').innerText()).includes('RETOMADO'));
});
bloco('C7', async (m, a) => { // pela tela: arquivar o último, e depois os dois
  const pid = await novaPessoa('Lia Arquivo'); await checkin(bruno, pid, base()); await checkin(bruno, pid, { title: 'O mais novo', date: d15, combinados: ['Só do novo'], retoma: undefined });
  await abreCheckin(m, pid); confere('C7 · antes de arquivar, vale o último', (await carta(m)).includes('Só do novo')); await fecha(m);
  await m.click('button[aria-label="Abrir o registro O mais novo"]'); await m.click('.coops-focus button:text-is("Arquivar")'); await m.waitForSelector('button[aria-label="Abrir o registro O mais novo"]', { state: 'detached' });
  await abreCheckin(m); let t = await carta(m); confere('C7 · arquivado o último, sem recarregar, vale o anterior', !t.includes('Só do novo') && t.includes(C1) && t.includes(porExtenso(d30)) || t); await foto(m, 'c7'); await fecha(m);
  await abreCheckin(m, pid); t = await carta(m); confere('C7 · e depois de recarregar', !t.includes('Só do novo') && t.includes(C1) || t); await marca(m, C1, 'Feito'); await prox(m); await m.fill('input[aria-label="Título do registro"]', 'Depois do arquivo'); await ponto(m, 8); await registra(m, 'Depois do arquivo');
  const x = (await ultimo(pid)).data; igual('C7 · registra a partir do anterior', [x.pedidos, x.combinados], [[PED], [C2]]);
  for (const e of await db.personEvent.findMany({ where: { personId: pid, archivedAt: null } })) await bruno.api('PATCH', `/api/people/${pid}/events/${e.id}`, { archived: true });
  await abreCheckin(m, pid); confere('C7 · todos arquivados: abre no tema', (await carta(m)).includes('Qual o tema central')); await fecha(m);
});
bloco('C8', async (m, a) => {
  const pid = await novaPessoa('Téo Rascunho'); await checkin(bruno, pid, base());
  await abreCheckin(m, pid); await marca(m, C1, 'Feito'); await prox(m); await m.fill('input[aria-label="Título do registro"]', 'Rascunho vivo'); await ponto(m, 1); await fecha(m);
  await abreCheckin(m); confere('C8 · fechar e reabrir mantém a marcação', await estado(m, C1), 'Feito'); await fecha(m); await m.waitForTimeout(500);
  await abreCheckin(m, pid); confere('C8 · e depois de recarregar', await estado(m, C1), 'Feito'); await ponto(m, 3); await m.fill('textarea[aria-label="Resumo da conversa"]', 'Texto do rascunho'); await fecha(m); await m.waitForTimeout(500);
  await checkin(duda, pid, { title: 'Da Duda', combinados: ['Combinado da Duda'], retoma: undefined });
  await abreCheckin(m, pid); const t = await carta(m); confere('C8 · com check-in novo, abre na retomada com os itens dele', t.includes('Combinado da Duda') && t.includes(C1) || t); igual('C8 · tudo em "Continua"', [await estado(m, C1), await estado(m, 'Combinado da Duda')], ['Continua', 'Continua']);
  await ponto(m, 2); const titulo = await m.inputValue('input[aria-label="Título do registro"]'); await ponto(m, 3); igual('C8 · o resto do rascunho se mantém', [titulo, await m.inputValue('textarea[aria-label="Resumo da conversa"]')], ['Rascunho vivo', 'Texto do rascunho']); await fecha(m);
});
bloco('C9', async (m, a) => {
  const pid = await novaPessoa('Nina Disputa'); await checkin(bruno, pid, base());
  await abreCheckin(m, pid); await marca(m, C1, 'Feito'); await prox(m); await m.fill('input[aria-label="Título do registro"]', 'Do Bruno'); await ponto(m, 6); await m.fill(`${ATIVA} input[aria-label="Combinado"]`, 'Escrito pelo Bruno'); await m.keyboard.press('Enter'); await ponto(m, 8);
  await checkin(duda, pid, { title: 'Da Duda', combinados: ['Novo da Duda'], retoma: undefined }); const antes = await db.personEvent.count({ where: { personId: pid } });
  await m.click(`${D} button:text-is("Registrar")`); confere('C9 · avisa na primeira carta', await aparece(m, `${ATIVA} [role=alert]:has-text("Saiu um check-in novo enquanto você escrevia. Confira o que ficou em aberto.")`)); confere('C9 · com os itens atuais', await aparece(m, `${ATIVA} >> text=Novo da Duda`)); await m.waitForTimeout(600); await foto(m, 'c9');
  confere('C9 · em "Continua"', await estado(m, C1), 'Continua'); confere('C9 · nada foi gravado', await db.personEvent.count({ where: { personId: pid } }), antes);
  await marca(m, 'Novo da Duda', 'Feito'); await ponto(m, 6); const t = await carta(m); confere('C9 · mantém o que ele escreveu', t.includes('Escrito pelo Bruno') && !t.includes('Novo da Duda') || t); await ponto(m, 2); confere('C9 · mantém o tema', await m.inputValue('input[aria-label="Título do registro"]'), 'Do Bruno');
  await ponto(m, 8); await registra(m, 'Do Bruno'); igual('C9 · registrar de novo grava', (await ultimo(pid)).data.combinados, [C1, C2, 'Escrito pelo Bruno']);
  // API: item que não existe, repetido, e dois ao mesmo tempo
  const u = await ultimo(pid), r = (itens, eventId = u.id) => checkin(bruno, pid, { title: 'x', retoma: { eventId, itens } });
  const n = await db.personEvent.count({ where: { personId: pid } }), f = { lista: 'COMBINADO', i: 0, estado: 'FEITO' };
  igual('C9 · recusas da API', (await Promise.all([r([{ ...f, i: 9 }]), r([f, f]), r([{ ...f, estado: 'OUTRO' }]), r([], 'nao-existe')])).map((x) => [x.s, x.d.error]), [[400, 'Dados inválidos'], [400, 'Dados inválidos'], [400, 'Escolha uma das opções.'], [409, 'Saiu um check-in novo enquanto você escrevia. Confira o que ficou em aberto.']]);
  confere('C9 · recusas não gravam', await db.personEvent.count({ where: { personId: pid } }), n);
  igual('C9 · dois registros ao mesmo tempo: um vale', (await Promise.all([r([f]), checkin(duda, pid, { title: 'y', retoma: { eventId: u.id, itens: [] } })])).map((x) => x.s).sort(), [201, 409]);
});
bloco('C13', async (m, a) => { // um check-in gravado como antes desta mudança, e outros tipos de registro
  const pid = await novaPessoa('Velha Guarda'); await db.personEvent.create({ data: { personId: pid, type: 'CHECKIN', title: 'Antigo', date: new Date(d30), createdById: bruno.uid, data: { body: 'Resumo antigo', pedidos: ['Pedido antigo'], radar: ['Radar antigo'], combinados: ['Combinado antigo'], proximo: [] } } });
  await db.personEvent.create({ data: { personId: pid, type: 'CHECKIN', title: 'Muito antigo', date: new Date(dia(60)), data: {} } });
  await m.goto(eventos(pid)); for (const [t, tem] of [['Antigo', ['Resumo antigo', 'PEDIDOS · 1', 'NO RADAR · 1', 'COMBINADOS · 1']], ['Muito antigo', ['Muito antigo']]]) { await m.click(`button[aria-label="Abrir o registro ${t}"]`); await m.waitForTimeout(500); const x = await m.locator('.coops-focus').innerText(); confere(`C13 · "${t}" abre como hoje, sem bloco de retomada`, tem.every((k) => x.includes(k)) && !x.includes('RETOMADO') || x); await m.keyboard.press('Escape'); await m.waitForSelector('.coops-focus', { state: 'detached' }); }
  await abreCheckin(m); confere('C13 · o antigo é retomado', (await carta(m)).includes('Combinado antigo') && (await carta(m)).includes(`desde ${porExtenso(d30)}`)); await fecha(m);
  for (const [tipo, n, q] of [['Feedback', 5, 'Qual o título do feedback?'], ['Promoção', 5, 'Qual a promoção?'], ['Mérito', 4, 'Qual o mérito?'], ['Mudança de time', 5, 'Qual a mudança?']]) { await m.click('button:text-is("+ Registro")'); await m.click(`${D} button.coops-card:has-text("${tipo}")`); await m.waitForSelector(ATIVA); confere(`C13 · ${tipo} abre como hoje`, (await carta(m)).includes(q) && await m.locator(`${D} .coops-wz-card`).count() === n); await fecha(m); }
  igual('C13 · outros tipos gravam sem campos de retomada', await Promise.all(['FEEDBACK', 'PROMOCAO', 'MERITO', 'MUDANCA_TIME'].map(async (type) => { const r = await bruno.api('POST', `/api/people/${pid}/events`, { type, title: type }); const x = await dados(r.d.event.id); return [r.s, 'retomados' in x, 'retomaDe' in x]; })), Array(4).fill([201, false, false]));
});
// O navegador às vezes lê 43,9999 num alvo de 44 px: a medida vale até o centésimo.
const alvos = (p, sel) => p.locator(sel).evaluateAll((els, px = (n) => Math.round(n * 100) / 100) => els.map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.slice(0, 20) || e.getAttribute('aria-label'), w: px(r.width), h: px(r.height), x: px(r.x), r: px(r.right) }; }).filter((r) => r.h < 44 || r.w < 24 || r.x < 0 || r.r > innerWidth));
/** Nada fica cortado para o lado dentro da folha: nem na carta, nem nos botões de baixo. */
const cabe = (p) => p.evaluate(() => { const s = document.querySelector('.coops-sheet'), c = s.querySelector('.coops-wz-card[aria-hidden=false]'); const fora = [...s.querySelectorAll('.wz-nav button, .coops-wz-card[aria-hidden=false] *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.textContent.slice(0, 30)); return fora.length || c.scrollWidth > c.clientWidth + 1 ? JSON.stringify({ fora: fora.slice(0, 5), carta: [c.scrollWidth, c.clientWidth] }) : true; });
const contorno = (p) => p.evaluate(() => { const s = getComputedStyle(document.activeElement); return parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none'; });
bloco('C14', async (m, a) => {
  const pid = await novaPessoa('Muitos Itens'), longo = (i) => `Item ${i} ${'palavra comprida '.repeat(20)}`.slice(0, 270) + 'x'.repeat(30);
  await checkin(bruno, pid, base({ pedidos: [1, 2, 3, 4, 5].map(longo), combinados: [6, 7, 8, 9, 10].map(longo), proximo: [longo(11)] }));
  const p = await tela(bruno, 390, 844); await abreCheckin(p, pid); await foto(p, 'c14-390');
  confere('C14 · 10 grupos', await p.locator(`${ATIVA} [role=radiogroup]`).count(), 10); confere('C14 · sem rolagem lateral', await semRolagem(p) && await cabe(p)); igual('C14 · alvos de 44 px dentro da tela', await alvos(p, `${ATIVA} [role=radio], ${D} .wz-nav button:not([aria-label])`), []);
  const g = p.locator(`${ATIVA} [role=radiogroup]`); igual('C14 · cada item é um grupo com nome', await p.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => !document.getElementById(x.getAttribute('aria-labelledby'))?.textContent).length, `${ATIVA} [role=radiogroup]`), 0);
  // teclado: Tab entra no grupo uma vez, as setas mudam a opção
  await g.nth(0).locator('[role=radio]').first().focus(); await p.keyboard.press('ArrowRight'); confere('C14 · a seta marca a próxima opção', await g.nth(0).locator('[aria-checked=true]').innerText(), 'Feito'); confere('C14 · foco visível', await contorno(p)); await foto(p, 'c14-foco');
  await p.keyboard.press('Tab'); confere('C14 · Tab vai para o item seguinte', await p.evaluate((s) => [...document.querySelectorAll(s)].findIndex((x) => x.contains(document.activeElement)), `${ATIVA} [role=radiogroup]`), 1); await p.keyboard.press('ArrowLeft'); confere('C14 · a seta dá a volta', await g.nth(1).locator('[aria-checked=true]').innerText(), 'Não vale mais');
  confere('C14 · a opção marcada leva um ✓, além da cor', await g.nth(0).locator('[aria-checked=true]').evaluate((e) => getComputedStyle(e, '::before').content.includes('✓')));
  await g.nth(9).scrollIntoViewIfNeeded(); await foto(p, 'c14-fim'); await prox(p); await p.fill('input[aria-label="Título do registro"]', 'Longo'); for (let k = 3; k <= 8; k++) { await ponto(p, k); confere(`C14 · carta ${k} cabe em 390 px`, await cabe(p)); if (k === 4) await foto(p, 'c14-pedidos'); }
  await foto(p, 'c14-resumo'); await registra(p, 'Longo'); await p.click('button[aria-label="Abrir o registro Longo"]'); await p.waitForTimeout(600); await foto(p, 'c14-carta'); confere('C14 · a carta registrada cabe em 390 px', await p.locator('.coops-focus').evaluate((e) => e.scrollWidth <= e.clientWidth) && await semRolagem(p)); await p.context().close();
});

// ==================== E · ENCERRAMENTO ====================
const iniciativa = async (product, w = ana, extra = {}) => (await db.initiative.create({ data: { projectId: pr, product, problem: 'Muita gente abandona.', tableOpenedAt: new Date(), createdById: w.uid, ...extra } })).id;
const mesa = (id) => `${BASE}/p/${pr}/iniciativas/${id}/mesa`, entregas = (pid) => `${BASE}/p/${pr}/pessoas/${pid}/entregas`;
const doPerfil = (pid, id) => db.delivery.findMany({ where: { personId: pid, initiativeId: id, deletedAt: null } });
const fechar = (w, id, x = {}) => w.api('POST', `/api/initiatives/${id}/close`, { outcome: 'ENTREGUE', note: '', participants: [ana.pid, bruno.pid], delivery: 'Entrega X', result: 'VEIO', impact: 'Impacto 1', ...x });
const abreFinal = async (p, id) => { if (id) await p.goto(mesa(id)); await p.click('button:text-is("Finalizar iniciativa")'); await p.waitForSelector(ATIVA); await p.waitForTimeout(300); };
const marcados = (p) => p.locator(`${ATIVA} [role=checkbox][aria-checked=true]`).allInnerTexts();
const naFaixa = async (p) => (await p.locator('[role=group][aria-label="Participantes"] li').allInnerTexts()).map((t) => t.trim()).join(', ');
const novidades = async (w, title) => (await w.api('GET', '/api/notifications')).d.items.filter((n) => n.detail?.includes(title));
const editar = (w, d, x = {}) => w.api('PATCH', `/api/people/${w.pid}/deliveries/${d.id}`, { title: d.title, description: '', initiativeId: d.initiativeId, status: d.status, role: '', impact: d.impact ?? '', date: d.date.toISOString().slice(0, 10), links: [], ...x });

bloco('E1', async (m, a) => { // E1, E2, E3, E7 e E13 (manager), pela tela
  const id = await iniciativa('Abertura de conta'); await abreFinal(m, id); let t = await carta(m); await foto(m, 'e1-fim');
  confere('E1 · abre em "Como essa iniciativa terminou?"', t.includes('Como essa iniciativa terminou?')); await m.fill('textarea[aria-label="O que ficou de aprendizado"]', 'Testar antes ajuda'); await prox(m); t = await carta(m); await foto(m, 'e1-quem');
  igual('E1 · Ana e Bruno marcados', (await marcados(m)).sort(), ['Ana Reis', 'Bruno Gestor']); igual('E1 · marcados primeiro, os outros desmarcados', [(await m.locator(`${ATIVA} [role=checkbox]`).allInnerTexts()).slice(0, 2).sort(), await m.locator(`${ATIVA} [role=checkbox][aria-checked=false]:text-is("Caio Lima")`).count()], [['Ana Reis', 'Bruno Gestor'], 1]);
  confere('E1 · ninguém de outro projeto', !t.includes('Olavo') && !t.includes('Iara')); await prox(m); confere('E1 · resultado sem nada marcado', await m.locator(`${ATIVA} [role=radio][aria-checked=true]`).count(), 0); await foto(m, 'e1-resultado');
  await prox(m); confere('E6 · sem resultado não avança e diz por quê', (await carta(m)).includes('Escolha uma opção para seguir.') && (await carta(m)).includes('O resultado veio?')); await foto(m, 'e6-erro');
  await m.click(`${ATIVA} [role=radio]:text-is("Veio")`); await m.fill('#cd-impacto', 'Conversão de 40 para 52%'); await prox(m); t = await carta(m); await foto(m, 'e2-resumo');
  confere('E2 · resumo', t.includes('O que vai para o perfil?') && t.includes('Ana Reis, Bruno Gestor') && t.includes('Entregue') && t.includes('Veio') || t); confere('E2 · nome já preenchido', await m.inputValue('#cd-entrega'), 'Abertura de conta');
  await m.fill('#cd-entrega', '  '); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); confere('E6 · nome da entrega vazio não finaliza', await aparece(m, `${ATIVA} [role=alert]:has-text("Dê um nome à entrega para seguir.")`) && (await db.initiative.findUnique({ where: { id } })).status === 'ABERTA');
  await m.fill('#cd-entrega', 'Conta aberta em 3 passos'); await m.dblclick(`${D} button:text-is("Finalizar e registrar no perfil")`); await m.waitForSelector(D, { state: 'detached' }); confere('E7 · sem recarregar, a mesa vira encerrada', await aparece(m, 'text=/ENCERRADA · ENTREGUE$/')); await m.waitForTimeout(400);
  t = await m.locator('main, body').first().innerText(); await foto(m, 'e7-mesa'); confere('E7 · participantes, resultado, o que mudou e aprendizado', ['PARTICIPARAM · 2', 'RESULTADO', 'Veio', 'Conversão de 40 para 52%', 'APRENDIZADO', 'Testar antes ajuda', 'Mudar o resultado'].filter((k) => !t.includes(k)).join() || true); confere('E7 · os nomes ficam na faixa', await naFaixa(m), 'Ana Reis, Bruno Gestor');
  for (const w of [ana, bruno]) { const d = await doPerfil(w.pid, id); igual(`E2 · entrega de ${w.name}`, [d.length, d[0]?.title, d[0]?.status, d[0]?.impact, d[0]?.date.toISOString().slice(0, 10)], [1, 'Conta aberta em 3 passos', 'ENTREGUE', 'Conversão de 40 para 52%', dia(0)]); }
  confere('E2 · quem não foi marcado não recebe', (await doPerfil(caio.pid, id)).length, 0);
  confere('E1 · o rascunho do encerramento sai', await db.draft.count({ where: { scope: 'initiative-close', entityId: id } }), 0);
  igual('E3 · só Ana recebe a Novidade', [(await novidades(ana, 'Conta aberta em 3 passos')).map((n) => [n.title, n.href]), (await novidades(bruno, 'Conta aberta em 3 passos')).length], [[['Bruno Gestor colocou uma entrega no seu perfil', `/p/${pr}/pessoas/${ana.pid}/entregas`]], 0]);
  await a.goto(`${BASE}/hub`); await a.click('button[aria-label*="ovidades"]'); await a.click('text=/colocou uma entrega no seu perfil/'); await a.waitForURL('**/entregas'); confere('E3 · a Novidade abre as Entregas dela, com a carta lá', await aparece(a, '[aria-label="Abrir a entrega Conta aberta em 3 passos"]')); await foto(a, 'e3-entregas');
  // com alguém na mesa, vem quem está nela, e quem finaliza não entra sozinho (docs/iniciativas/decidir-em-conjunto, critério 15)
  const id2 = await iniciativa('Com participantes'); await caio.api('PATCH', `/api/initiatives/${id2}/participants`, { add: [caio.pid, ana.pid], remove: [] }); await abreFinal(m, id2); await prox(m); igual('E1 · com participantes marcados, vêm eles e mais ninguém', (await marcados(m)).sort(), ['Ana Reis', 'Caio Lima']); await fecha(m);
});
bloco('E4', async (m, a) => {
  const id = await iniciativa('Pix agendado'), T = 'Pix no ar'; await fechar(bruno, id, { delivery: T }); const carta1 = `[aria-label="Abrir a entrega ${T}"]`, [d] = await doPerfil(ana.pid, id);
  // quem não pode tirar
  igual('E4 · manager, colega, gente de fora e sem sessão não tiram', await Promise.all([bruno, caio, fora, iara, anon].map(async (w) => (await w.api('DELETE', `/api/people/${ana.pid}/deliveries/${d.id}`)).s)), [403, 403, 404, 404, 401]); confere('E4 · e a entrega segue lá', (await doPerfil(ana.pid, id)).length, 1);
  confere('E4 · entrega de outra pessoa pelo próprio perfil: 404', (await caio.api('DELETE', `/api/people/${caio.pid}/deliveries/${d.id}`)).s, 404);
  await m.goto(entregas(ana.pid)); await m.click(carta1); await m.waitForTimeout(500); confere('E4 · o manager não vê "Tirar do perfil" nem "Editar"', await m.locator('.coops-focus button:text-is("Tirar do perfil"), .coops-focus button:text-is("Editar entrega")').count(), 0); await m.keyboard.press('Escape');
  // Ana edita: papel, impacto e título, pela tela
  await a.goto(entregas(ana.pid)); await a.click(carta1); await a.waitForTimeout(500); await foto(a, 'e4-foco'); await a.click('.coops-focus button:text-is("Editar entrega")'); await a.waitForSelector(ATIVA); await a.fill('#dw-titulo', 'Pix no ar, do meu jeito'); await prox(a, 4); await a.click(`${D} .wz-nav button >> nth=-1`); await a.waitForSelector(D, { state: 'detached' }); confere('E4 · edita como qualquer outra', await aparece(a, '[aria-label="Abrir a entrega Pix no ar, do meu jeito"]')); confere('E4 · continua ligada à iniciativa', (await doPerfil(ana.pid, id))[0]?.title, 'Pix no ar, do meu jeito');
  // tirar: confirma, cancela, erro, sem conexão, vale
  confere('E4 · a Novidade não lida está na caixa', (await novidades(ana, T)).length, 1);
  await a.click('[aria-label="Abrir a entrega Pix no ar, do meu jeito"]'); await a.waitForTimeout(500); await a.click('button:text-is("Tirar do perfil")'); confere('E4 · pede confirmação', await aparece(a, 'text=Tirar esta entrega do seu perfil?')); confere('E4 · o foco vai para "Cancelar"', await a.evaluate(() => document.activeElement.textContent), 'Cancelar'); await foto(a, 'e4-confirma');
  await a.keyboard.press('Enter'); confere('E4 · cancelar volta', await aparece(a, 'button:text-is("Tirar do perfil")') && (await doPerfil(ana.pid, id)).length === 1); // o foco volta no quadro seguinte, e em máquina cheia o quadro passa dos 100 ms
  await a.waitForFunction(() => document.activeElement.textContent === 'Tirar do perfil', null, { timeout: 5000 }).catch(() => {}); confere('E4 · e o foco volta ao botão', await a.evaluate(() => document.activeElement.textContent), 'Tirar do perfil');
  await a.click('button:text-is("Tirar do perfil")'); await a.route('**/deliveries/*', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), { times: 1 }); await a.click('button:text-is("Tirar")'); confere('E4 · erro avisa e mantém', await aparece(a, '.coops-focus [role=alert]:has-text("Não deu para tirar. Tente de novo.")'));
  await a.context().setOffline(true); await a.click('button:text-is("Tirar")'); confere('E4 · sem conexão avisa', await aparece(a, '.coops-focus [role=alert]:has-text("Sem conexão. Tente de novo.")')); await a.context().setOffline(false);
  await a.click('button:text-is("Tirar")'); await a.waitForSelector('.coops-focus', { state: 'detached' }); await a.waitForSelector('[aria-label="Abrir a entrega Pix no ar, do meu jeito"]', { state: 'detached' }); confere('E4 · some de Entregas sem recarregar', true); await a.reload(); confere('E4 · e depois de recarregar', await a.locator('[aria-label="Abrir a entrega Pix no ar, do meu jeito"]').count(), 0);
  await a.goto(eventos(ana.pid)); confere('E4 · some de Registros', await a.locator('[aria-label^="Abrir o registro Pix no ar"]').count(), 0); confere('E4 · a Novidade não lida sai da caixa', (await novidades(ana, T)).length, 0); confere('E4 · tirar de novo: 404', (await ana.api('DELETE', `/api/people/${ana.pid}/deliveries/${d.id}`)).s, 404);
  await a.goto(`${BASE}/p/${pr}/pessoas/${ana.pid}`); confere('E4 · some do perfil', !(await a.locator('body').innerText()).includes('Pix no ar')); confere('E4 · a de Bruno não muda', (await doPerfil(bruno.pid, id)).length, 1);
  await m.goto(mesa(id)); confere('E4 · a mesa continua mostrando que Ana participou', await naFaixa(m), 'Ana Reis, Bruno Gestor');
});
bloco('E5', async (m, a) => {
  const id = await iniciativa('Cartão virtual'); await abreFinal(m, id); await m.click(`${ATIVA} [role=radio]:text-is("Cancelada")`); confere('E5 · só duas cartas', await m.locator(`${D} .coops-wz-card`).count(), 2); await prox(m); const t = await carta(m); await foto(m, 'e5-cancelada');
  confere('E5 · avisa que nada vai ao perfil', t.includes('Confere o encerramento?') && t.includes('Nada vai para o perfil de ninguém.') && !t.includes('RESULTADO') && !t.includes('QUEM RECEBE') || t); await m.click(`${D} button:text-is("Finalizar")`); await m.waitForSelector(D, { state: 'detached' }); confere('E5 · encerrada', await aparece(m, 'text=/ENCERRADA · CANCELADA/'));
  confere('E5 · nenhuma entrega', await db.delivery.count({ where: { initiativeId: id } }), 0); await m.waitForTimeout(400); const b1 = await m.locator('body').innerText(); confere('E5 · a mesa não mostra resultado nem participantes', !/PARTICIPARAM|RESULTADO|Contar o resultado|Mudar o resultado/.test(b1)); await foto(m, 'e5-mesa');
  igual('E5 · não dá para contar o resultado de uma cancelada', (({ s, d }) => [s, d.error])(await bruno.api('PATCH', `/api/initiatives/${id}/close`, { result: 'VEIO', impact: '' })), [409, 'Uma iniciativa cancelada não tem resultado.']);
  const id2 = await iniciativa('Cancelada com lixo'); igual('E5 · a API ignora participantes na cancelada', [(await fechar(bruno, id2, { outcome: 'CANCELADA' })).s, await db.initiativeParticipant.count({ where: { initiativeId: id2 } }), (await db.initiative.findUnique({ where: { id: id2 } })).closeResult], [200, 0, null]);
});
bloco('E6', async (m, a) => {
  const id = await iniciativa('Sem ninguém'); await abreFinal(m, id); await prox(m); for (const n of await marcados(m)) await m.click(`${ATIVA} [role=checkbox]:text-is("${n}")`); await prox(m); await ponto(m, 4); confere('E6 · nem pelos marcadores passa sem resultado', (await carta(m)).includes('Escolha uma opção para seguir.')); await m.click(`${ATIVA} [role=radio]:text-is("Não veio")`); await prox(m); const t = await carta(m); await foto(m, 'e6-ninguem');
  confere('E6 · sem ninguém: avisa que nada vai ao perfil', t.includes('Confere o encerramento?') && t.includes('Nada vai para o perfil de ninguém.') && t.replace(/\s+/g, ' ').includes('a que a pessoa já completou fica como está.') && !/pausada|novidade/.test(t) && await m.locator('#cd-entrega').count() === 0 || t); await m.click(`${D} button:text-is("Finalizar")`); await m.waitForSelector(D, { state: 'detached' }); await aparece(m, 'text=/ENCERRADA/'); await m.waitForTimeout(400); const x = await m.locator('body').innerText(); confere('E6 · finaliza, e a mesa não tem linha de participantes vazia', x.includes('Não veio') && !x.includes('PARTICIPARAM') && !x.includes('APRENDIZADO') || x);
  const i2 = await iniciativa('API'); igual('E6 · a API recusa sem resultado e sem nome', [(await fechar(bruno, i2, { result: null })).s, (await fechar(bruno, i2, { delivery: ' ' })).s, (await fechar(bruno, i2, { participants: [ana.pid, ana.pid] })).s, (await db.initiative.findUnique({ where: { id: i2 } })).status], [400, 400, 400, 'ABERTA']);
});
bloco('E7', async (m, a) => { // encerradas antes desta mudança
  const D0 = { status: 'ENCERRADA', closedAt: new Date(d30) }, velhas = [['Velha com nota', { closeOutcome: 'ENTREGUE', closeNote: 'Aprendizado antigo' }, 'ENCERRADA · ENTREGUE · Aprendizado antigo'], ['Velha sem nota', { closeOutcome: 'PARCIAL' }, 'ENCERRADA · ENTREGUE EM PARTE'], ['Velha cancelada', { closeOutcome: 'CANCELADA', closeNote: 'Faltou gente' }, 'ENCERRADA · CANCELADA · Faltou gente']];
  for (const [n, x, linha] of velhas) { const id = await iniciativa(n, ana, { ...D0, ...x }); velhas[n] = id; await m.goto(mesa(id)); const t = await m.locator('body').innerText(); if (n === 'Velha com nota') await foto(m, 'e7-antiga'); confere(`E7 · "${n}" abre como hoje, sem linhas vazias`, t.split('\n').includes(linha) && !/PARTICIPARAM|RESULTADO|APRENDIZADO|Contar o resultado|Mudar o resultado/.test(t) || t.slice(0, 500)); }
  await m.goto(`${BASE}/p/${pr}/iniciativas`); await m.click('[role=tab]:has-text("Encerradas")'); confere('E7 · na lista, a antiga não pede resultado', !(await m.locator(`[data-card-id="${velhas['Velha com nota']}"]`).innerText()).includes('A CONFIRMAR'));
  const id = velhas['Velha com nota']; await m.goto(mesa(id)); await m.click('button:text-is("Reabrir")'); await m.waitForSelector('button:text-is("Finalizar iniciativa")'); await abreFinal(m); confere('E7 · reaberta, o deck traz o aprendizado antigo', await m.inputValue('textarea[aria-label="O que ficou de aprendizado"]'), 'Aprendizado antigo'); await prox(m); igual('E7 · e sugere quem abriu e quem finaliza', (await marcados(m)).sort(), ['Ana Reis', 'Bruno Gestor']); await prox(m); await m.click(`${ATIVA} [role=radio]:text-is("Veio")`); await prox(m); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); await m.waitForSelector(D, { state: 'detached' }); confere('E7 · e registra no perfil', (await doPerfil(ana.pid, id)).length, 1);
});
bloco('E8', async (m, a) => {
  const id = await iniciativa('Boleto novo'); await fechar(bruno, id, { result: 'CEDO', impact: '', delivery: 'Boleto no ar', participants: [ana.pid, bruno.pid, caio.pid] });
  const [dc] = await doPerfil(caio.pid, id); await caio.api('PATCH', `/api/people/${caio.pid}/deliveries/${dc.id}`, { impact: 'Impacto do Caio' });
  await m.goto(`${BASE}/p/${pr}/iniciativas`); await m.click('[role=tab]:has-text("Encerradas")'); confere('E8 · a carta mostra RESULTADO A CONFIRMAR', (await m.locator(`[data-card-id="${id}"]`).innerText()).includes('RESULTADO A CONFIRMAR')); await foto(m, 'e8-lista');
  await m.goto(mesa(id)); confere('E8 · a mesa mostra "Ainda é cedo" e "Contar o resultado"', (await m.locator('body').innerText()).includes('Ainda é cedo')); await m.click('button:text-is("Contar o resultado")'); await m.waitForSelector(D); await m.waitForTimeout(500); confere('E8 · nada vem marcado', await m.locator(`${D} [role=radio][aria-checked=true]`).count(), 0);
  await m.click(`${D} button:text-is("Salvar resultado")`); confere('E8 · sem escolha, diz por quê', await aparece(m, `${D} [role=alert]:has-text("Escolha uma opção para seguir.")`)); await m.click(`${D} [role=radio]:text-is("Veio em parte")`); await m.fill('#cd-impacto', 'Menos 10% de atraso'); await foto(m, 'e8-folha');
  await fecha(m); await m.click('button:text-is("Contar o resultado")'); await m.waitForSelector(D); confere('E15 · fechar a folha e reabrir mantém', await m.inputValue('#cd-impacto'), 'Menos 10% de atraso');
  await m.context().setOffline(true); await m.click(`${D} button:text-is("Salvar resultado")`); confere('E15 · sem conexão avisa na folha', await aparece(m, `${D} [role=alert]:has-text("Sem conexão. Tente de novo.")`)); await m.context().setOffline(false);
  await m.click(`${D} button:text-is("Salvar resultado")`); await m.waitForSelector(D, { state: 'detached' }); confere('E8 · o resultado muda na mesa sem recarregar', await aparece(m, 'text=Menos 10% de atraso') && await aparece(m, 'button:text-is("Mudar o resultado")') && !(await m.locator('body').innerText()).includes('Ainda é cedo')); await foto(m, 'e8-mesa');
  igual('E8 · o impacto chega às que não têm um próprio', [(await doPerfil(ana.pid, id))[0].impact, (await doPerfil(bruno.pid, id))[0].impact, (await doPerfil(caio.pid, id))[0].impact], ['Menos 10% de atraso', 'Menos 10% de atraso', 'Impacto do Caio']);
  await m.goto(`${BASE}/p/${pr}/iniciativas`); await m.click('[role=tab]:has-text("Encerradas")'); confere('E8 · a etiqueta some', !(await m.locator(`[data-card-id="${id}"]`).innerText()).includes('A CONFIRMAR'));
  await ana.api('PATCH', `/api/initiatives/${id}/close`, { result: 'VEIO', impact: 'Menos 15%' }); igual('E8 · mudar de novo troca só o que veio do encerramento', [(await doPerfil(ana.pid, id))[0].impact, (await doPerfil(caio.pid, id))[0].impact], ['Menos 15%', 'Impacto do Caio']);
  const aberta = await iniciativa('Aberta'); igual('E8 · aberta não tem resultado', (({ s, d }) => [s, d.error])(await bruno.api('PATCH', `/api/initiatives/${aberta}/close`, { result: 'VEIO', impact: '' })), [409, 'Essa iniciativa está aberta. Finalize para contar o resultado.']);
});
bloco('E9', async (m, a) => { // o que a pessoa escreveu não muda: título, impacto e papel, cada um numa pessoa
  const id = await iniciativa('Limite do cartão'), T = 'Limite novo', todos = [ana, bruno, caio, duda].map((w) => w.pid); await fechar(bruno, id, { delivery: T, impact: 'Antes', participants: todos });
  const pega = async (w) => { const [d] = await doPerfil(w.pid, id); return [d.title, d.impact, d.role]; }, d1 = async (w) => (await doPerfil(w.pid, id))[0];
  await editar(ana, await d1(ana), { title: 'Título da Ana' }); await editar(caio, await d1(caio), { impact: 'Impacto do Caio' }); await editar(duda, await d1(duda), { role: 'Pesquisa' });
  // pela tela: reabre e finaliza com outro nome e outro impacto
  await m.goto(mesa(id)); await m.click('button:text-is("Reabrir")'); await m.waitForSelector('button:text-is("Finalizar iniciativa")'); igual('E10 · reabrir não altera nenhum perfil', await Promise.all([ana, bruno, caio, duda].map(pega)), [['Título da Ana', 'Antes', null], [T, 'Antes', null], [T, 'Impacto do Caio', null], [T, 'Antes', 'Pesquisa']]);
  await abreFinal(m); await prox(m); igual('E10 · participantes preenchidos', (await marcados(m)).sort(), ['Ana Reis', 'Bruno Gestor', 'Caio Lima', 'Duda Prado']); await prox(m); igual('E10 · resultado e impacto preenchidos', [await m.locator(`${ATIVA} [role=radio][aria-checked=true]`).innerText(), await m.inputValue('#cd-impacto')], ['Veio', 'Antes']); await m.fill('#cd-impacto', 'Depois'); await prox(m); confere('E10 · nome preenchido', await m.inputValue('#cd-entrega'), T); await foto(m, 'e10-resumo'); await m.fill('#cd-entrega', 'Limite 2.0'); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); await m.waitForSelector(D, { state: 'detached' });
  igual('E9 · finalizar de novo respeita o que cada pessoa escreveu', await Promise.all([ana, bruno, caio, duda].map(pega)), [['Título da Ana', 'Depois', null], ['Limite 2.0', 'Depois', null], ['Limite 2.0', 'Impacto do Caio', null], ['Limite 2.0', 'Depois', 'Pesquisa']]); confere('E10 · ninguém recebe entrega repetida', await db.delivery.count({ where: { initiativeId: id } }), 4);
  await editar(ana, await d1(ana), { impact: 'Agora da Ana' }); await bruno.api('PATCH', `/api/initiatives/${id}/close`, { result: 'NAO', impact: 'Contado depois' }); igual('E9 · contar o resultado depois também', await Promise.all([ana, bruno, caio, duda].map(pega)), [['Título da Ana', 'Agora da Ana', null], ['Limite 2.0', 'Contado depois', null], ['Limite 2.0', 'Impacto do Caio', null], ['Limite 2.0', 'Contado depois', 'Pesquisa']]);
  confere('E10 · finalizar de novo não repete a Novidade', (await ana.api('GET', '/api/notifications')).d.items.filter((n) => /Limite/.test(n.detail ?? '')).length, 1);
});
bloco('E10', async (m, a) => {
  const id = await iniciativa('Extrato'), T = 'Extrato no ar'; const reabre = () => bruno.api('DELETE', `/api/initiatives/${id}/close`), n = async (w) => (await doPerfil(w.pid, id)).length;
  await fechar(bruno, id, { delivery: T, participants: [ana.pid, bruno.pid, caio.pid] }); await editar(caio, (await doPerfil(caio.pid, id))[0], { role: 'Prototipei' });
  await reabre(); await fechar(bruno, id, { delivery: T, participants: [bruno.pid, duda.pid] }); igual('E10 · desmarcada intocada sai, mexida fica, acrescentada recebe', [await n(ana), await n(bruno), await n(caio), await n(duda)], [0, 1, 1, 1]);
  confere('E10 · a acrescentada recebe a Novidade', (await novidades(duda, T)).length, 1); confere('E10 · a mesa só lista quem está marcado', await db.initiativeParticipant.count({ where: { initiativeId: id } }), 2); confere('E10 · a Novidade não lida de quem perdeu a entrega sai', (await novidades(ana, T)).length, 0);
  await reabre(); await fechar(bruno, id, { delivery: T, participants: [ana.pid, bruno.pid, caio.pid, duda.pid] }); igual('E10 · marcadas de novo: uma entrega cada', [await n(ana), await n(bruno), await n(caio), await n(duda)], [1, 1, 1, 1]);
  await reabre(); await fechar(bruno, id, { outcome: 'CANCELADA' }); igual('E10 · virou Cancelada: só fica a mexida', [await n(ana), await n(bruno), await n(caio), await n(duda)], [0, 0, 1, 0]); const x = await db.initiative.findUnique({ where: { id } }); igual('Decisão · cancelar zera resultado, impacto e nome', [x.closeResult, x.closeImpact, x.closeDelivery], [null, null, null]);
});
bloco('E11', async (m, a) => {
  const id = await iniciativa('Portabilidade'), T = 'Portabilidade no ar', reabre = () => bruno.api('DELETE', `/api/initiatives/${id}/close`);
  await ana.api('POST', `/api/people/${ana.pid}/deliveries`, { title: 'A minha, da Ana', status: 'EM_ANDAMENTO', initiativeId: id }); const antes = await doPerfil(ana.pid, id);
  await fechar(bruno, id, { delivery: T, participants: [ana.pid, bruno.pid, caio.pid] }); igual('E11 · quem já tinha a sua não recebe outra, e a dela não muda', await doPerfil(ana.pid, id), antes); confere('E11 · e não é avisada', (await novidades(ana, T)).length, 0);
  await bruno.api('PATCH', `/api/initiatives/${id}/close`, { result: 'VEIO', impact: 'Outro' }); igual('E11 · contar o resultado não mexe na dela', (await doPerfil(ana.pid, id))[0].impact, antes[0].impact);
  const [d] = await doPerfil(caio.pid, id); await caio.api('DELETE', `/api/people/${caio.pid}/deliveries/${d.id}`); const n = async () => (await doPerfil(caio.pid, id)).length;
  await reabre(); await fechar(bruno, id, { delivery: T, participants: [ana.pid, bruno.pid, caio.pid] }); confere('E11 · quem tirou não recebe de novo', await n(), 0);
  await reabre(); await fechar(bruno, id, { delivery: T, participants: [bruno.pid] }); await reabre(); await fechar(bruno, id, { delivery: T, participants: [bruno.pid, caio.pid] }); confere('Decisão · nem desmarcado e marcado outra vez', await n(), 0);
  await reabre(); await fechar(bruno, id, { outcome: 'CANCELADA' }); await reabre(); await fechar(bruno, id, { delivery: 'Outro nome', participants: [ana.pid, bruno.pid, caio.pid] }); confere('Decisão · nem depois de cancelar e finalizar de novo', await n(), 0); igual('E11 · a de Ana segue intacta no fim', [(await doPerfil(ana.pid, id)).length, (await doPerfil(ana.pid, id))[0].title], [1, 'A minha, da Ana']);
});
bloco('E12', async (m, a) => {
  const id = await iniciativa('Dois ao mesmo tempo'), rs = await Promise.all([fechar(bruno, id), fechar(ana, id), fechar(duda, id), fechar(bruno, id)]);
  igual('E12 · só um encerramento vale', [rs.filter((r) => r.s === 200).length, rs.filter((r) => r.s === 409 && r.d.error === 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.').length], [1, 3]); igual('E12 · sem entrega repetida', [await db.delivery.count({ where: { initiativeId: id } }), await db.initiativeParticipant.count({ where: { initiativeId: id } })], [2, 2]);
  const id2 = await iniciativa('Dois na tela'); await abreFinal(m, id2); await prox(m, 2); await m.click(`${ATIVA} [role=radio]:text-is("Veio")`); await prox(m); await fechar(ana, id2, { delivery: 'Da Ana' }); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); confere('E12 · a outra pessoa vê a mensagem', await aparece(m, `${D} [role=alert]:has-text("Esta iniciativa foi encerrada. Reabra para fazer mudanças.")`)); await foto(m, 'e12'); confere('E12 · e a mesa atrás já mostra encerrada', await aparece(m, 'text=/^ENCERRADA · ENTREGUE/'));
  await m.reload(); confere('E12 · recarregada, mostra o encerramento que valeu', await aparece(m, 'text=/^ENCERRADA · ENTREGUE/')); await m.click('button:text-is("Reabrir")'); await m.waitForSelector('button:text-is("Finalizar iniciativa")'); await abreFinal(m); await ponto(m, 4).catch(() => {}); confere('Decisão · o rascunho de antes do último encerramento é descartado', await m.inputValue('#cd-entrega'), 'Da Ana'); await fecha(m);
});
bloco('E13', async (m, a) => {
  const id = await iniciativa('Permissões'), conta1 = async () => [await db.delivery.count({ where: { initiativeId: id } }), await db.initiativeParticipant.count({ where: { initiativeId: id } }), (await db.initiative.findUnique({ where: { id } })).status];
  const corpo = { participants: [] }; igual('E13 · de outro projeto 404, sem sessão 401 (finalizar, contar, reabrir)', await Promise.all([fora, iara, anon].flatMap((w) => [fechar(w, id, corpo), w.api('PATCH', `/api/initiatives/${id}/close`, { result: 'VEIO', impact: '' }), w.api('DELETE', `/api/initiatives/${id}/close`)]).map(async (x) => (await x).s)), [404, 404, 404, 404, 404, 404, 401, 401, 401]);
  const MSG = 'Alguém da lista não está mais no projeto. Confira quem participou.', saiu = await db.person.create({ data: { projectId: pr, name: 'Quem Saiu', deletedAt: new Date() } });
  igual('E13 · alguém de outro projeto é recusado', (({ s, d }) => [s, d.error])(await fechar(bruno, id, { participants: [ana.pid, fora.pid] })), [400, MSG]); igual('E13 · e quem saiu do projeto também', (await fechar(bruno, id, { participants: [ana.pid, saiu.id] })).s, 400); igual('E13 · sem gravar nada', await conta1(), [0, 0, 'ABERTA']); confere('E13 · ninguém recebe Novidade', (await db.notification.count({ where: { userId: fora.uid } })), 0);
  // na tela de outro projeto
  const f = await tela(fora); await f.goto(mesa(id)); const t = await f.locator('body').innerText(); confere('E13 · a mesa não abre para quem é de fora', !t.includes('Permissões') && !t.includes('Ana Reis') && await f.locator('button:text-is("Finalizar iniciativa")').count() === 0 || t.slice(0, 200)); const cru = (await fora.api('GET', mesa(id).replace(BASE, ''))).t; confere('E13 · nem na resposta do servidor', !/Ana Reis|Caio Lima|Permissões/.test(cru)); await f.context().close();
  // IC finaliza pela tela; alguém sai do projeto com o deck aberto
  const vai = await novaPessoa('Vai Sair'); await abreFinal(a, id); await prox(a); await a.click(`${ATIVA} [role=checkbox]:text-is("Vai Sair")`); await prox(a); await a.click(`${ATIVA} [role=radio]:text-is("Veio")`); await a.fill('#cd-impacto', 'Texto da Ana'); await prox(a); await db.person.update({ where: { id: vai }, data: { deletedAt: new Date() } });
  await a.click(`${D} button:text-is("Finalizar e registrar no perfil")`); confere('E13 · na tela, quem saiu: avisa e volta a "Quem participou?"', await aparece(a, `${D} [role=alert]:has-text("${MSG}")`)); await a.waitForSelector(`${ATIVA}:has-text("Quem participou?")`); await a.waitForSelector(`${ATIVA} [role=checkbox]:text-is("Vai Sair")`, { state: 'detached' }); await foto(a, 'e13-saiu'); await prox(a); confere('E13 · e nada do que foi escrito se perde', await a.inputValue('#cd-impacto'), 'Texto da Ana'); await prox(a);
  await a.click(`${D} button:text-is("Finalizar e registrar no perfil")`); await a.waitForSelector(D, { state: 'detached' }); confere('E13 · o IC finaliza', await aparece(a, 'text=/ENCERRADA · ENTREGUE/')); confere('E13 · com a entrega de Ana', (await doPerfil(ana.pid, id)).length, 1);
});
bloco('E14', async (m, a) => {
  await db.person.update({ where: { id: ana.pid }, data: { title: 'CARGO-SECRETO', mainSkill: 'SKILL-SECRETA', phone: undefined } }).catch(() => db.person.update({ where: { id: ana.pid }, data: { title: 'CARGO-SECRETO', mainSkill: 'SKILL-SECRETA' } })); await bruno.api('POST', `/api/people/${ana.pid}/events`, { type: 'FEEDBACK', title: 'FEEDBACK-SECRETO' });
  const id = await iniciativa('Sigilo'), r = await fechar(bruno, id, { delivery: 'NOME-DO-ENCERRAMENTO', participants: [ana.pid, bruno.pid] }); confere('E14 · a resposta do encerramento é só { ok }', r.t, '{"ok":true}'); const [d] = await doPerfil(ana.pid, id); await editar(ana, d, { title: 'TITULO-DA-ANA', impact: 'IMPACTO-DA-ANA', role: 'PAPEL-DA-ANA' });
  const p2 = await bruno.api('PATCH', `/api/initiatives/${id}/close`, { result: 'VEIO', impact: 'x' }); confere('E14 · a de contar o resultado também', p2.t, '{"ok":true}');
  for (const w of [caio, bruno]) { const h = (await w.api('GET', mesa(id).replace(BASE, ''))).t; igual(`E14 · a página da mesa não traz nada do perfil (${w.name})`, ['CARGO-SECRETO', 'SKILL-SECRETA', 'FEEDBACK-SECRETO', 'IMPACTO-DA-ANA', 'PAPEL-DA-ANA', ana.email, ana.uid, ...(w === bruno ? [] : ['TITULO-DA-ANA', d.id])].filter((k) => h.includes(k)), []); confere(`E14 · as pessoas vão só com id e nome (${w.name})`, /people\\":\[(\{\\"id\\":\\"[0-9a-f-]{36}\\",\\"name\\":\\"[^"]*\\"\},?)+\]/.test(h)); }
});
bloco('E15', async (m, a) => {
  const id = await iniciativa('Rascunho de encerramento'); await abreFinal(m, id); await m.click(`${ATIVA} [role=radio]:text-is("Entregue em parte")`); await m.fill('textarea[aria-label="O que ficou de aprendizado"]', 'Aprendi X'); await prox(m); await m.click(`${ATIVA} [role=checkbox]:text-is("Caio Lima")`); await prox(m); await m.click(`${ATIVA} [role=radio]:text-is("Não veio")`); await m.fill('#cd-impacto', 'Nada mudou'); await prox(m); await m.fill('#cd-entrega', 'Nome meu'); await fecha(m); await m.waitForTimeout(500);
  const le = async () => { const r = [await m.inputValue('#cd-entrega')]; await ponto(m, 1); r.push(await m.locator(`${ATIVA} [role=radio][aria-checked=true]`).innerText(), await m.inputValue('textarea[aria-label="O que ficou de aprendizado"]')); await ponto(m, 2); r.push((await marcados(m)).sort().join()); await ponto(m, 3); r.push(await m.locator(`${ATIVA} [role=radio][aria-checked=true]`).innerText(), await m.inputValue('#cd-impacto')); await ponto(m, 4); return r; }, quer = ['Nome meu', 'Entregue em parte', 'Aprendi X', 'Ana Reis,Bruno Gestor,Caio Lima', 'Não veio', 'Nada mudou'];
  await abreFinal(m); igual('E15 · fechar e reabrir mantém tudo', await le(), quer); await fecha(m); await m.waitForTimeout(500); await abreFinal(m, id); igual('E15 · e depois de recarregar', await le(), quer);
  await m.route('**/close', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), { times: 1 }); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); confere('E15 · erro avisa', await aparece(m, `${D} [role=alert]:has-text("Não deu para salvar. Tente de novo.")`)); await m.context().setOffline(true); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); confere('E15 · sem conexão avisa', await aparece(m, `${D} [role=alert]:has-text("Sem conexão. Tente de novo.")`)); await m.context().setOffline(false);
  igual('E15 · nada se perde', await le(), quer); await m.click(`${D} button:text-is("Finalizar e registrar no perfil")`); await m.waitForSelector(D, { state: 'detached' }); confere('E15 · e tentar de novo finaliza', await aparece(m, 'text=/ENCERRADA · ENTREGUE EM PARTE/')); confere('E15 · "Entregue em parte" vai ao perfil como Entregue', (await doPerfil(caio.pid, id))[0]?.status, 'ENTREGUE');
});
bloco('E16', async (m, a) => {
  await db.person.createMany({ data: Array.from({ length: 30 }, (_, i) => ({ projectId: pr, name: i === 3 ? 'Wolfeschlegelsteinhausenbergerdorffwelchevoralternwaren' : `Pessoa ${i} de Albuquerque Cavalcanti e Vasconcelos Nogueira da Silva` })) });
  const id = await iniciativa('Muita gente'), p = await tela(bruno, 390, 844); await abreFinal(p, id); confere('E16 · carta 1 cabe', await cabe(p)); await foto(p, 'e16-1'); await prox(p); await foto(p, 'e16-2'); confere('E16 · quem participou: sem rolagem lateral', await semRolagem(p) && await cabe(p)); igual('E16 · alvos de 44 px', await alvos(p, `${ATIVA} [role=checkbox], ${ATIVA} input, ${D} .wz-nav button:not([aria-label])`), []);
  confere('E16 · 30 pessoas ou mais, com busca', await p.locator(`${ATIVA} [role=checkbox]`).count() >= 30 && await p.locator('input[aria-label="Buscar pessoa"]').isVisible()); await p.fill('input[aria-label="Buscar pessoa"]', 'lIMA'); igual('E16 · busca sem ligar para maiúsculas', await p.locator(`${ATIVA} [role=checkbox]`).allInnerTexts(), ['Caio Lima']); await p.fill('input[aria-label="Buscar pessoa"]', 'zzz'); confere('E16 · busca sem ninguém avisa', (await carta(p)).includes('Ninguém com esse nome no projeto.')); await p.fill('input[aria-label="Buscar pessoa"]', '');
  // teclado
  await p.focus('input[aria-label="Buscar pessoa"]'); await p.keyboard.press('Tab'); confere('E16 · foco visível na caixa', await contorno(p)); await foto(p, 'e16-foco'); const x = p.locator(`${ATIVA} [role=checkbox]`).nth(5); const nome = await x.innerText(); await x.focus(); await p.keyboard.press('Space'); confere('E16 · Espaço marca', await x.getAttribute('aria-checked'), 'true'); confere('E16 · sem mudar de lugar', await x.innerText(), nome); confere('E16 · a marcada leva um ✓, além da cor', await x.evaluate((e) => getComputedStyle(e, '::before').content.includes('✓')));
  await p.locator(`${ATIVA} [role=checkbox][aria-checked=false]`).evaluateAll(async (els) => { for (const e of els) { e.click(); await new Promise((r) => setTimeout(r, 20)); } }); confere('E16 · todas marcadas', await p.locator(`${ATIVA} [role=checkbox][aria-checked=false]`).count(), 0); await prox(p); confere('E16 · resultado cabe', await cabe(p)); await p.click(`${ATIVA} [role=radio]:text-is("Veio")`); await foto(p, 'e16-3'); await prox(p); confere('E16 · resumo com todos cabe', await cabe(p)); igual('E16 · botões do resumo com 44 px', await alvos(p, `${D} .wz-nav button:not([aria-label])`), []); await foto(p, 'e16-4'); await p.locator(`${D} .wz-nav`).scrollIntoViewIfNeeded(); await foto(p, 'e16-4b');
  await p.click(`${D} button:text-is("Finalizar e registrar no perfil")`); await p.waitForSelector(D, { state: 'detached', timeout: 30000 }); await aparece(p, 'text=/ENCERRADA/'); await p.waitForTimeout(500); await p.screenshot({ path: `${S}e16-mesa.png`, fullPage: true }); confere('E16 · a mesa encerrada cabe', await semRolagem(p)); await p.click('button:text-is("Mudar o resultado")'); await p.waitForTimeout(700); confere('E16 · a folha do resultado cabe', await semRolagem(p)); await foto(p, 'e16-folha'); await p.keyboard.press('Escape');
  await p.goto(`${BASE}/p/${pr}/iniciativas`); await p.click('[role=tab]:has-text("Encerradas")'); confere('E16 · a lista de encerradas cabe', await semRolagem(p)); await p.screenshot({ path: `${S}e16-lista.png`, fullPage: true });
  await p.goto(entregas(bruno.pid)); await p.click('[aria-label="Abrir a entrega Muita gente"]'); await p.waitForTimeout(500); await p.click('button:text-is("Tirar do perfil")'); await p.waitForTimeout(300); confere('E16 · "Tirar do perfil" cabe em 390 px', await p.locator('.coops-focus').evaluate((e) => e.scrollWidth <= e.clientWidth)); igual('E16 · com alvos de 44 px', await alvos(p, '.coops-focus button:text-is("Tirar"), .coops-focus button:text-is("Cancelar"), .coops-focus button:text-is("Editar entrega")'), []); await foto(p, 'e16-tirar'); await p.context().close();
});
await Promise.all([rodaParte(partes.C), rodaParte(partes.E)]);
await db.$disconnect(); await fim(b, errors);
