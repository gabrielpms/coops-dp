// Posição e nível: quem pode gravar, o que chega a outro IC (páginas, RSC, API e MCP), dados pessoais, exclusão no banco, remoções ao mesmo tempo e teclado.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
import { placar } from './apoio/placar.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-pessoa-posicao-acesso-', x = Date.now(), PASS = 'senha-forte-123', em = (n) => `${n}${x}@x.com`;
const b = await chromium.launch(), erros = [], { confere, fim } = placar(), db = new PrismaClient();
const mk = async (opts = {}) => { const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 }, ...opts })).newPage()); p.setDefaultTimeout(20000); p.on('pageerror', (e) => erros.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) erros.push('console ' + m.text()); }); return p; };
const api = (p, metodo, url, corpo) => p.evaluate(async ([m, u, c]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, ...(c !== undefined ? { body: JSON.stringify(c) } : {}) }); const t = await r.text(); let data = null; try { data = JSON.parse(t); } catch {} return { status: r.status, data, t }; }, [metodo, url, corpo]);
const conta = async (nome, n, role) => { const p = await mk(); await p.goto(BASE + '/entrar'); await api(p, 'POST', '/api/auth/signup', { name: nome, email: em(n), password: PASS, role }); return p; };
const entra = async (n, nova = 'so-da-pessoa-123') => { const p = await mk(); await p.goto(BASE + '/entrar'); await api(p, 'POST', '/api/auth/login', { email: em(n), password: PASS }); await api(p, 'POST', '/api/me/password', { newPassword: nova }); return p; };
const tag = (p) => p.locator('.h06 button.pn-tag'), foco = (p) => p.locator('.coops-focus[role=dialog]'), texto = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();
/** Abre a carta em foco pela tag do banner, lê tudo (e conta as ações, fora o X) e fecha. */
const detalhe = async (p) => { await tag(p).click(); await foco(p).waitFor(); await p.waitForTimeout(500); const r = { t: await texto(foco(p)), acoes: await foco(p).locator('button:not(.coops-x), a').count() }; await p.keyboard.press('Escape'); await foco(p).waitFor({ state: 'detached' }); return r; };

// ---- Gente: Ana (criou) e Bia (lidera) são managers; Marina e Caio, ICs; Zeca é manager de outro projeto
const ana = await conta('Ana Gestora', 'aca', 'MANAGER'), zeca = await conta('Zeca Fora', 'acz', 'MANAGER'), anon = await mk(); await anon.goto(BASE + '/entrar');
const projeto = async (p, name) => (await api(p, 'POST', '/api/projects', { name, segment: 'Fintech', skills: ['Pesquisa'] })).data.project.id;
const pr = await projeto(ana, 'Nimbo'), fora = await projeto(zeca, 'Outro');
const membro = async (p, id, name, n) => (await api(p, 'POST', `/api/projects/${id}/members`, { name, title: 'Designer', email: em(n), password: PASS })).data.person.id;
const marina = await membro(ana, pr, 'Marina Duarte', 'acm'), caio = await membro(ana, pr, 'Caio Reis', 'acc'), rui = await membro(ana, pr, 'Rui Saiu', 'acr'), deFora = await membro(zeca, fora, 'Lia Fora', 'acl');
await api(ana, 'POST', `/api/projects/${pr}/leaderships`, { name: 'Bia Lima', email: em('acb'), password: PASS, squadIds: [], memberIds: [marina] });
const q = await entra('acm'), c = await entra('acc'), bia = await entra('acb'), idBia = (await db.person.findFirst({ where: { projectId: pr, email: em('acb') } })).id;
await api(ana, 'POST', `/api/projects/${pr}/squads`, { name: 'Checkout', memberIds: [marina, caio] });
const sq = (await db.squad.findFirst({ where: { projectId: pr } })) ?? (await db.squad.create({ data: { projectId: pr, name: 'Checkout', mission: '', color: '#8FE3C8' } }).catch(() => null));
if (sq) for (const personId of [marina, caio]) if (!(await db.squadMembership.findFirst({ where: { squadId: sq.id, personId } }))) await db.squadMembership.create({ data: { squadId: sq.id, personId } });

// Nomes que não aparecem em nenhum outro lugar: achar um deles é vazamento
const cria = async (p, id, name, levels) => { const pid = (await api(p, 'POST', `/api/projects/${id}/positions`, { name, responsibilities: `Resp ${name}`, levels: levels.map((n) => ({ name: n, responsibilities: `Texto ${n}` })) })).data.position.id; return { pid, levels: await db.jobLevel.findMany({ where: { positionId: pid }, orderBy: { order: 'asc' } }) }; };
const A = await cria(ana, pr, 'ZQPOSALFA', ['ZQNIVUM', 'ZQNIVDOIS', 'ZQNIVTRES', 'ZQNIVQUATRO']), B = await cria(ana, pr, 'ZQPOSBETA', ['ZQBETAUM']), F = await cria(zeca, fora, 'ZQPOSFORA', ['ZQFORAUM']);
const put = (p, pessoa, levelId, proj = pr) => api(p, 'PUT', `/api/projects/${proj}/people/${pessoa}/position`, { levelId });
const gravado = async (id) => { const { positionId, levelId } = await db.person.findUnique({ where: { id } }); return `${positionId}/${levelId}`; };

// ---- Permissões
const L = A.levels.map((l) => l.id);
confere('sem sessão: 401', (await put(anon, marina, L[0])).status, 401);
for (const [n, p, alvo] of [['IC em si', q, marina], ['IC em outra pessoa', c, marina]]) for (const v of [L[0], null]) confere(`${n} (${v ? 'define' : 'tira'}): 403`, (await put(p, alvo, v)).status, 403);
confere('manager de fora do projeto: 404', (await put(zeca, marina, L[0])).status, 404);
confere('nível de outro projeto: 400', (await put(ana, marina, F.levels[0].id)).status, 400);
confere('pessoa de outro projeto: 404', (await put(ana, deFora, L[0])).status, 404);
confere('pelo próprio projeto, não alcança pessoa de outro: 404', (await put(zeca, marina, F.levels[0].id, fora)).status, 404);
for (const v of [L[0], null]) { const r = await put(bia, idBia, v); confere('manager em si: 403', `${r.status} ${r.data?.error}`, '403 Outro manager define a sua posição e o seu nível.'); }
confere('nenhuma recusa gravou', [await gravado(marina), await gravado(idBia)].join(), 'null/null,null/null');
for (const corpo of [{}, { levelId: 'x' }, { levelId: 5 }, { levelId: ['a'] }, 'texto']) confere(`corpo inválido ${JSON.stringify(corpo)}: 400`, (await api(ana, 'PUT', `/api/projects/${pr}/people/${marina}/position`, corpo)).status, 400);
confere('rui ganha nível', (await put(ana, rui, L[1])).status, 200);
const uRui = (await db.person.findUnique({ where: { id: rui } })).userId; await api(ana, 'DELETE', `/api/projects/${pr}/users/${uRui}`);
confere('pessoa removida: 404', (await put(ana, rui, L[0])).status, 404);

// ---- Novidades
const avisos = () => db.notification.findMany({ where: { type: 'POSICAO', personId: marina } });
confere('outro manager também define', (await put(bia, marina, L[1])).status, 200); confere('definir avisa', (await avisos()).length, 1);
await put(ana, marina, L[1]); confere('o mesmo nível não avisa', (await avisos()).reduce((n, a) => n + a.count, 0), 1);
await put(ana, marina, null); confere('tirar não avisa', (await avisos()).reduce((n, a) => n + a.count, 0), 1); confere('tirar limpa os dois no banco', await gravado(marina), 'null/null');
await put(ana, marina, L[2]); const av = await avisos(); confere('mudar avisa de novo', av.reduce((n, a) => n + a.count, 0), 2); confere('nada do nível guardado no aviso', /ZQ/.test(JSON.stringify(av)), false); confere('só a pessoa recebe', new Set(av.map((a) => a.userId)).size === 1 && av[0].userId === (await db.person.findUnique({ where: { id: marina } })).userId);
await put(ana, marina, L[1]); await put(ana, idBia, L[3]);

// ---- Vazamento para outro IC (só "ZQ" não basta: o id aleatório que o Next põe em cada resposta RSC pode ter essas letras)
const ids = [A.pid, B.pid, ...L, B.levels[0].id], achou = (t) => [...new Set([...(t.match(/ZQ(?:POS|NIV|BETA|FORA|RENO)[A-Z]+/g) ?? []), ...ids.filter((i) => t.includes(i))])].join();
const le = (p, url, rsc) => p.evaluate(async ([u, h]) => { const r = await fetch(u, { headers: h ? { RSC: '1' } : {} }); return { s: r.status, u: r.url, t: await r.text() }; }, [url, rsc]);
const P = `/p/${pr}`, decks = ['', '/skills', '/jornada', '/brain-gym', '/entregas', '/eventos', '/saude', '/ciclos'];
const paginas = ['/hub', '/admin', `/admin/${pr}`, `/admin/${pr}?aba=posicoes`, `${P}/time`, `${P}/iniciativas`, `${P}/ecossistema`, ...(sq ? [`${P}/squads/${sq.id}`, `${P}/squads/${sq.id}/ciclos`] : []), ...[marina, caio, idBia].flatMap((i) => decks.map((d) => `${P}/pessoas/${i}${d}`))];
const rotas = ['/api/me', '/api/projects', `/api/projects/${pr}`, `/api/projects/${pr}/positions`, `/api/projects/${pr}/positions/${A.pid}`, `/api/projects/${pr}/members`, `/api/projects/${pr}/squads`, `/api/projects/${pr}/alerts`, `/api/projects/${pr}/people/${marina}/position`, `/api/projects/${pr}/people/${marina}/squad`, `/api/people/${marina}/journey`, `/api/people/${marina}/ratings`, `/api/people/${marina}/events`, '/api/notifications', '/api/me/export?formato=json', '/api/me/export', `/api/drafts?scope=position&entityId=${pr}`];
await c.goto(`${BASE}${P}/time`); let vistos = 0; const vazou = [];
for (const [lista, modos] of [[paginas, [false, true]], [rotas, [false]]]) for (const u of lista) for (const rsc of modos) { const r = await le(c, u, rsc); if (r.s === 200) vistos++; if (achou(r.t)) vazou.push(`${u}${rsc ? ' (RSC)' : ''}: ${achou(r.t)}`); }
confere(`outro IC: nada em ${paginas.length * 2 + rotas.length} respostas (${vistos} com 200)`, vazou.join(' | '), '');
confere('outro IC lê a própria página do time', vistos > 10);
const mcp = async (p) => { const token = (await api(p, 'POST', '/api/me/integrations/mcp', { name: 'qa' })).data.token; const rpc = async (method, params) => (await fetch(`${BASE}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json(); const tools = (await rpc('tools/list')).result.tools; let t = JSON.stringify(tools); for (const f of tools) for (const a of [{}, { projectId: pr }, { projetoId: pr, pessoaId: marina, personId: marina }]) t += JSON.stringify(await rpc('tools/call', { name: f.name, arguments: a })); return { n: tools.length, t }; };
for (const [n, p] of [['IC', c], ['manager', ana]]) { const r = await mcp(p); confere(`MCP de ${n}: ${r.n} ferramentas, nada de posição`, r.n > 0 ? achou(r.t) : 'sem ferramentas', ''); }

// ---- O que chega à própria pessoa (todos os níveis da posição dela, e só dela) e ao manager que a vê
const escada = (t) => ['ZQPOSALFA', 'ZQNIVUM', 'ZQNIVDOIS', 'ZQNIVTRES', 'ZQNIVQUATRO'].filter((n) => !t.includes(n)).join(), outras = (t) => [B.pid, B.levels[0].id, 'ZQPOSBETA', 'ZQBETAUM'].filter((n) => t.includes(n)).join(), contagem = (t) => /\\?"people\\?":\d/.test(t);
for (const rsc of [false, true]) { const r = await le(q, `${P}/pessoas/${marina}`, rsc); const m = `própria pessoa${rsc ? ' (RSC)' : ''}`; confere(`${m}: todos os níveis da posição dela`, escada(r.t), ''); confere(`${m}: nada de outras posições`, outras(r.t), ''); confere(`${m}: sem contagem`, contagem(r.t), false); }
for (const rsc of [false, true]) { const r = await le(bia, `${P}/pessoas/${idBia}`, rsc); const m = `manager no próprio perfil${rsc ? ' (RSC)' : ''}`; confere(`${m}: todos os níveis da posição dele`, escada(r.t), ''); confere(`${m}: nada de outras posições`, outras(r.t), ''); confere(`${m}: sem contagem`, contagem(r.t), false); }
for (const rsc of [false, true]) { const r = await le(ana, `${P}/pessoas/${marina}`, rsc), m = `manager em outra pessoa${rsc ? ' (RSC)' : ''}`; confere(`${m}: recebe as posições do projeto`, /ZQPOSALFA/.test(r.t) && /ZQPOSBETA/.test(r.t)); confere(`${m}: sem contagem`, contagem(r.t), false); }
await bia.goto(`${BASE}${P}/pessoas/${idBia}`); confere('manager no próprio perfil, com posição: lê sem ações', await detalhe(bia).then((d) => `${d.t} ${d.acoes}`), /^PERFIL › PAPEL E NÍVEL ZQPOSALFA, ZQNIVQUATRO Nível 4 de 4 NÍVEL ATUAL O que ZQNIVQUATRO entrega Texto ZQNIVQUATRO É o nível mais alto desta posição\. RESPONSABILIDADES, EM TODOS OS NÍVEIS Resp ZQPOSALFA OUTROS NÍVEIS 1 ZQNIVUM .* Só você e os managers do projeto veem 0$/);
const sem = (s) => s.replace(' Empresa Sem data de entrada Informar', '').replace(/ Mudar( nível)?/g, '').replace(/Só .*/, '');
await q.goto(`${BASE}${P}/pessoas/${marina}`); await ana.goto(`${BASE}${P}/pessoas/${marina}`); const lidoQ = await detalhe(q), lidoAna = await detalhe(ana); confere('pessoa e manager leem o mesmo', sem(lidoQ.t) === sem(lidoAna.t) && /ZQNIVDOIS.*ZQNIVTRES.*ZQNIVUM.*ZQNIVQUATRO/.test([...lidoQ.t.matchAll(/ZQNIV\w+/g)].join()) || [lidoQ.t, lidoAna.t].join(' ≠ ')); confere('a pessoa não tem ações; o manager tem squad, data e nível', `${lidoQ.acoes} ${lidoAna.acoes}`, '0 3');

// ---- Renomear, reordenar e descrever mantêm o vínculo
await api(ana, 'PATCH', `/api/projects/${pr}/positions/${A.pid}`, { name: 'ZQPOSNOVA', responsibilities: '', levels: [[1, 'ZQRENOMEADO', 'Nova descrição'], [0, 'ZQNIVUM', 'Um'], [2, 'ZQNIVTRES', ''], [3, 'ZQNIVQUATRO', '']].map(([i, name, responsibilities]) => ({ id: L[i], name, responsibilities })) });
await ana.reload(); confere('renomear, reordenar e descrever refletem', (await detalhe(ana)).t, /, ZQRENOMEADO Posição: ZQPOSNOVA · nível 1 de 4 .* PRÓXIMO NÍVEL O que falta para ZQNIVUM Um NÍVEL ATUAL O que ZQRENOMEADO entrega Nova descrição /); confere('… sem mexer no vínculo', await gravado(marina), `${A.pid}/${L[1]}`);

// ---- Contagem não inclui quem saiu
await ana.goto(`${BASE}/admin/${pr}?aba=posicoes`); await ana.click('button[data-card-id][aria-label="Ver e editar a posição ZQPOSNOVA"]'); await ana.waitForTimeout(700);
let dito = ''; ana.once('dialog', (d) => { dito = d.message(); void d.dismiss(); }); await ana.click('button:text-is("Remover esta posição")'); confere('a confirmação conta só quem está no projeto', dito, /\? 2 pessoas ficam sem posição/); confere('cancelar não remove', await db.jobPosition.count({ where: { id: A.pid } }), 1);

// ---- Clique duplo e só teclado
await ana.goto(`${BASE}${P}/pessoas/${caio}`); let puts = 0; ana.on('request', (r) => { if (r.method() === 'PUT' && r.url().endsWith('/position')) puts++; });
const tecla = async (k, n = 1) => { for (let i = 0; i < n; i++) await ana.keyboard.press(k); }, ate = async (nome) => { for (let i = 0; i < 40; i++) { if ((await ana.evaluate(() => document.activeElement?.innerText?.trim() ?? '')) === nome) return true; await tecla('Tab'); } return false; };
await tag(ana).focus(); await tecla('Enter'); await foco(ana).waitFor(); confere('teclado: chega a "Definir posição"', await ate('Definir posição')); await tecla('Enter'); await ana.waitForTimeout(700);
confere('teclado: chega às posições', await ate('ZQPOSNOVA')); confere('teclado: foco visível', await ana.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none')); await tecla('Space'); await ate('Próxima'); await tecla('Enter'); await ana.waitForTimeout(700);
confere('teclado: chega aos níveis', await ate('1. ZQRENOMEADO')); await tecla('Space'); await ate('Próxima'); await tecla('Enter'); await ana.waitForTimeout(700);
await ana.locator('[role=dialog] button:text-is("Salvar")').dblclick(); await ana.waitForSelector('[role=dialog]', { state: 'detached' }); confere('clique duplo em Salvar grava uma vez', puts, 1); confere('… e grava certo', await gravado(caio), `${A.pid}/${L[1]}`);

// ---- Movimento reduzido
const r = await mk({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }); await r.goto(BASE + '/entrar'); await api(r, 'POST', '/api/auth/login', { email: em('aca'), password: PASS }); await r.goto(`${BASE}${P}/pessoas/${caio}`);
// 50 ms depois de abrir já está no lugar, e fechar não espera a saída de 260 ms
const parado = await r.evaluate(async () => { const t = document.querySelector('.h06 button.pn-tag'), espera = (ms) => new Promise((ok) => setTimeout(ok, ms)); t.click(); await espera(50); const d = document.querySelector('.coops-focus'), c = [d, d.querySelector('.coops-fx-body'), document.querySelector('.coops-overlay')].map((e) => getComputedStyle(e).animationName).join(), m = getComputedStyle(d).transform; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await espera(50); return `${c} ${m} ${document.querySelectorAll('.coops-focus').length} ${[t, t.querySelector('svg')].map((e) => getComputedStyle(e).transitionProperty + getComputedStyle(e).transitionDuration).join()}`; });
confere('movimento reduzido: a carta entra e sai sem animação', parado, /^none,none,none none 0 /); confere('… e a tag não se move', await (async () => { await tag(r).hover(); return tag(r).evaluate((e) => [e, e.querySelector('svg')].map((x) => `${getComputedStyle(x).transform}/${getComputedStyle(x).transitionDuration}`).join()); })(), /^none\/0s,none\/0s$/);
await r.screenshot({ path: `${S}390.png`, fullPage: true });

// ---- Baixar e excluir com registros guardados, no banco de verdade
const baixa = async (f) => (await api(q, 'GET', `/api/me/export?formato=${f}`));
const cartaJ = (await baixa('json')).data.projetos.find((p) => p.nome === 'Nimbo').cartas[0]; confere('JSON traz posição e nível', `${cartaJ.posicao}/${cartaJ.nivel}`, 'ZQPOSNOVA/ZQRENOMEADO');
confere('HTML traz os dois com rótulo', /<dt>Posição<\/dt><dd>ZQPOSNOVA<\/dd><dt>Nível<\/dt><dd>ZQRENOMEADO<\/dd>/.test((await baixa('html')).t));
const ev = await db.personEvent.create({ data: { personId: marina, type: 'CHECKIN', title: 'Registro guardado', date: new Date(), data: {}, createdById: (await db.user.findUnique({ where: { email: em('acb') } })).id } });
const ped = await api(q, 'POST', '/api/me/deletion', { currentPassword: 'so-da-pessoa-123' }); confere('pedido de exclusão criado', ped.status, 201);
const resp = await api(bia, 'POST', `/api/deletions/${ped.data.deletion.id}`, { approve: true, projectId: pr, keepRecords: true }); confere('a liderança aprova guardando os registros', resp.status, 200);
confere('conta excluída', await db.user.findUnique({ where: { email: em('acm') } }), null);
const guardada = await db.person.findUnique({ where: { id: marina } }); confere('guardada sem posição nem nível', `${guardada?.name} ${guardada?.positionId}/${guardada?.levelId} ${!!guardada?.deletedAt}`, 'Marina Duarte null/null true'); confere('o registro continua', !!(await db.personEvent.findUnique({ where: { id: ev.id } })));

// ---- Gravar e remover ao mesmo tempo: nunca 500, nunca nível sem a posição dele
const status = new Set(), ruins = []; for (let i = 0; i < 15; i++) {
  const T = await cria(ana, pr, `Corrida ${i}`, ['a', 'b']), remove = i % 2 ? api(ana, 'DELETE', `/api/projects/${pr}/positions/${T.pid}`) : api(ana, 'PATCH', `/api/projects/${pr}/positions/${T.pid}`, { name: `Corrida ${i}`, responsibilities: '', levels: [{ id: T.levels[0].id, name: 'a', responsibilities: '' }] });
  const res = await Promise.all([put(ana, caio, T.levels[1].id), remove, put(bia, caio, T.levels[1].id)]); res.forEach((z) => status.add(z.status));
  const p = await db.person.findUnique({ where: { id: caio }, include: { level: true } }); if (p.level && p.level.positionId !== p.positionId) ruins.push(i); if (i % 2 && p.positionId === T.pid) ruins.push(i);
}
confere('corrida: só 200 e 400', [...status].sort().join(), /^200(,400)?$/); confere('corrida: nível e posição sempre batem', ruins.join(), '');

// ---- Remover pela API: nível deixa a posição; posição limpa os dois
await put(ana, caio, L[2]); await put(ana, idBia, L[2]); await api(ana, 'PATCH', `/api/projects/${pr}/positions/${A.pid}`, { name: 'ZQPOSNOVA', responsibilities: '', levels: [{ id: L[1], name: 'X', responsibilities: '' }] });
confere('remover o nível deixa só a posição', `${await gravado(caio)} ${await gravado(idBia)}`, `${A.pid}/null ${A.pid}/null`); await bia.reload(); confere('manager no próprio perfil sem nível: sem ação', await detalhe(bia).then((d) => `${d.t} ${d.acoes}`), /ZQPOSNOVA Falta o nível Seu nível ainda não foi escolhido A liderança do projeto define\. .* 0$/);
await api(ana, 'DELETE', `/api/projects/${pr}/positions/${A.pid}`); confere('remover a posição limpa os dois', await gravado(caio), 'null/null'); confere('e a pessoa continua', await db.person.count({ where: { id: { in: [caio, idBia] }, deletedAt: null } }), 2);
await db.$disconnect(); await fim(b, erros);
