// O ano da pessoa: a etiqueta da conversa no hero do perfil e a carta que ela abre (docs/iniciativas/linha-do-tempo). O número no começo de cada checagem é o critério de aceite.
// Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; node e2e/linha-do-tempo.mjs. Só no banco descartável: grava fatos com datas antigas direto nele.
// BASE troca o endereço; SHOTS, o começo do nome das telas gravadas.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { confere, fim } = placar(), { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-linha-', x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`;
const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const mk = async (nome) => {
  const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${nome}) ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d|ERR_/.test(m.text())) errors.push(`console (${nome}) ${m.text().slice(0, 300)}`); });
  await p.goto(B + '/entrar'); return p;
};
const j = async (p, m, u, d) => { const r = await p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, j: await r.json().catch(() => null) }; }, [m, u, d]); if (r.s >= 400) throw new Error(`${m} ${u}: ${r.s} ${JSON.stringify(r.j)}`); return r.j; };
const entra = async (n) => { const p = await mk(n); await j(p, 'POST', '/api/auth/login', { email: em(n), password: PASS }); await j(p, 'POST', '/api/me/password', { newPassword: 'so-da-pessoa-1' }); return p; };

// ---------- os 12 meses, no horário de Brasília
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), [Y, M] = hoje.split('-').map(Number);
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const meses = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(Y, M - 12 + i, 1)).toISOString().slice(0, 7)), nm = (i) => MES[+meses[i].slice(5) - 1];
/** Dia `d` do mês `i` (0 a 11; negativo é antes da linha), ao meio-dia de Brasília. */
const em12 = (i, d) => new Date(Date.UTC(Y, M - 12 + i, d, 15)), registro = (i, d) => new Date(Date.UTC(Y, M - 12 + i, d)), curto = (i, d) => `${d} ${nm(i).slice(0, 3)}`;

// ---------- pessoas
const dona = await mk('dona'); await j(dona, 'POST', '/api/auth/signup', { name: 'Dona Olga', email: em('dona'), role: 'MANAGER', password: PASS });
const P = `/api/projects/${(await j(dona, 'POST', '/api/projects', { name: 'Nimbo', segment: 'x', skills: ['s'] })).project.id}`, pr = P.split('/').pop();
const membro = async (n, name) => (await j(dona, 'POST', `${P}/members`, { name, email: em(n), password: PASS })).person.id;
const davi = await membro('davi', 'Davi Rocha'), eva = await membro('eva', 'Eva Lins'), lia = await membro('lia', 'Lia Prado');
const lid = (name, n, memberIds) => ({ name, email: em(n), password: PASS, squadIds: [], memberIds });
const lBia = (await j(dona, 'POST', `${P}/leaderships`, lid('Bia Lima', 'bia', [davi, lia]))).leadership.id; await j(dona, 'POST', `${P}/leaderships`, lid('Caio Dias', 'caio', []));
const bia = await entra('bia'), caio = await entra('caio'), pd = await entra('davi'), pe = await entra('eva');
const url = (id) => `/p/${pr}/pessoas/${id}`, vai = (p, id = davi) => p.goto(B + url(id)), abre = async (p, id) => { await vai(p, id); await p.click('.yt'); await p.waitForSelector('.coops-focus .yt-top'); };

// ---------- o que a tela mostra
const DIA = 86_400_000, linhas = (p) => p.locator('.yt-list > li').evaluateAll((l) => l.map((li) => { const t = (q) => li.querySelector(q)?.textContent.replace(/\u00a0/g, ' '); const a = li.querySelector('a'); return [a.firstElementChild.innerText.replace('\n', ' '), t('b'), t('small')].filter(Boolean).join(' | ') + (a.hasAttribute('data-antes') ? ' (antes)' : ''); }).join('\n'));
const etiqueta = (p) => p.locator('.yt > span:first-child').innerText(), nome = (p) => p.locator('.yt').evaluate((e) => e.getAttribute('aria-label') ?? e.textContent), icones = (p) => p.locator('.yt-news svg').count();
const titulo = (p) => p.locator('.yt-top h2').innerText(), frase = (p) => p.locator('.yt-msg').allInnerTexts().then(String), rodape = (p) => p.locator('.yt-foot a').evaluateAll((l) => l.map((a) => `${a.textContent} > ${a.getAttribute('href').split('/').pop()}`).join());
const foco = (p) => p.evaluate(() => document.activeElement.getAttribute('aria-label') ?? (document.activeElement.textContent || document.activeElement.id)), naEtiqueta = (p) => p.evaluate(() => document.activeElement.classList.contains('yt'));
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.coops-focus')].every((e) => e.scrollWidth <= e.clientWidth)), fechada = (p) => p.locator('.coops-focus').waitFor({ state: 'detached' }).then(() => true, () => false);
const foto = async (p, n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${S}${n}.png` }); };

// ---------- o que o servidor manda à página: o HTML e a resposta da navegação interna (RSC)
const mandado = (p, id = davi) => p.evaluate((u) => Promise.all([{}, { RSC: '1' }].map(async (headers) => (await fetch(u, { headers, cache: 'no-store' })).text())), url(id));
const linha = (rsc) => { const r = /"year":(\{"items":\[.*?\],"talk":(?:null|\{[^}]*\}),"news":\[[^\]]*\]\})/s.exec(rsc)?.[1]; if (!r) throw new Error('A resposta RSC mudou de forma: não achei o ano da pessoa'); return r; }, ano = async (p, id) => linha((await mandado(p, id))[1]);
/** O que foi mandado, sem o que muda a cada pedido (o `next dev` põe a hora no endereço dos arquivos): o ano inteiro e tudo o que se lê no HTML, com os atributos. */
const comparavel = async (p, id) => {
  const [html, rsc] = await mandado(p, id);
  const limpo = html.replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/\?v=\d+/g, ''), lido = [...limpo.matchAll(/>([^<]+)</g), ...limpo.matchAll(/ ((?:aria-[\w-]+|data-[\w-]+|title|alt|href|style|class)="[^"]*")/g)].map((m) => m[1]).sort();
  return JSON.stringify([linha(rsc), lido]);
};
/** Palavras que só existem quando a saúde vai junto. */
const vazou = async (p, id) => /"SAUDE"|Check-in de saúde|trocando de contexto|semanas leves/.test((await mandado(p, id)).join('\n'));

console.log('\n— Sem conversa e sem fatos');
await vai(pe, eva); confere('3 a própria pessoa não vê a etiqueta', await pe.locator('.yt').count(), 0); await j(pe, 'POST', `/api/people/${eva}/health/consent`);
await abre(dona, eva); confere('2 manager: etiqueta', await etiqueta(dona), 'Nenhuma conversa ainda'); confere('2 título e frase', `${await titulo(dona)} · ${await frase(dona)}`, 'O ano de Eva · Power ups, estudos e promoções de Eva aparecem aqui. Depois do primeiro check-in, o que mudar fica no topo.'); confere('2 sem lista', await dona.locator('.yt-list').count(), 0);
confere('2 o pé leva ao primeiro check-in', await rodape(dona), 'Fazer o primeiro check-in > eventos?novo=checkin'); await foto(dona, 'vazio'); await dona.click('.yt-foot a'); await dona.waitForURL('**/eventos*'); confere('2 abre as perguntas do check-in', await aparece(dona, '[role=dialog] :text("CHECK-IN")')); confere('o endereço é limpo', await dona.waitForURL(`**${url(eva)}/eventos`).then(() => true, () => dona.url()));
await dona.reload(); confere('atualizar não reabre', await dona.locator('[role=dialog]').count(), 0);
await j(dona, 'POST', `/api/people/${eva}/events`, { type: 'CHECKIN', title: 'Conversa', date: hoje, pedidos: [], radar: [], combinados: ['Um'], proximo: [] });
await vai(dona, eva); confere('1 no dia', await etiqueta(dona), 'Conversa hoje'); await abre(pe, eva); confere('3 a pessoa, só com a conversa', [await nome(pe), await titulo(pe), await frase(pe), await rodape(pe)].join(' · '), 'Meu ano · Meu ano · Seus power ups, estudos, promoções e check-ins de saúde aparecem aqui, do mais novo ao mais antigo. · '); confere('6 singular', await linhas(pe), `${+hoje.slice(8)} ${MES[M - 1].slice(0, 3)} | Última conversa | 1 combinado em aberto`);

console.log('\n— Doze meses');
const base = { personId: davi }, ev = (i, d, type, title, data = {}, extra = {}) => db.personEvent.create({ data: { ...base, type, title, date: registro(i, d), data, ...extra } });
const pu = (i, d, type, name, extra = {}) => db.powerUp.create({ data: { ...base, type, name, createdAt: em12(i, d), ...extra } }), es = (i, d, type, title, extra = {}) => db.studyItem.create({ data: { ...base, type, title, createdAt: em12(i, d), ...extra } });
await pu(3, 4, 'MENTORIA', 'Mentoria com a Bia Nunes', { frequency: 'Quinzenal' });
const curso = await pu(6, 12, 'CURSO', 'Facilitação para times', { progress: 100, completedAt: em12(9, 20) }); await es(6, 12, 'CURSO', 'Facilitação para times', { progress: 10, completedAt: em12(9, 20), powerUpId: curso.id });
await pu(9, 24, 'PROJETO', 'Guilda de acessibilidade', { progress: 20 }); await pu(5, 2, 'PROJETO', 'Power up removido', { deletedAt: new Date() });
await es(4, 9, 'LIVRO', 'Escrevendo para interfaces', { progress: 10, completedAt: em12(7, 22) }); const video = await es(9, 11, 'VIDEO', 'Métricas para designers', { progress: 6 });
await es(-3, 5, 'LIVRO', 'Estudo antigo'); await es(5, 5, 'ARTIGO', 'Estudo removido', { deletedAt: new Date() });
await ev(9, 16, 'PROMOCAO', 'Promoção a sênior', { de: 'Designer pleno', para: 'Designer sênior' }); await ev(5, 6, 'PROMOCAO', 'Promoção arquivada', {}, { archivedAt: new Date() }); await ev(13, 1, 'PROMOCAO', 'Promoção futura');
await ev(9, 6, 'CHECKIN', 'Conversa', { combinados: ['Um', 'Dois'], pedidos: ['Três'] }); await ev(13, 2, 'CHECKIN', 'Conversa futura'); await ev(10, 6, 'CHECKIN', 'Conversa arquivada', {}, { archivedAt: new Date() });
await j(pd, 'POST', `/api/people/${davi}/health/consent`);

const saude = (i, d, n, note, id = davi) => db.healthCheckin.create({ data: { personId: id, cycle: `${meses[i].slice(0, 4)}-Q${Math.ceil(+meses[i].slice(5) / 3)}`, saude: n, design: n, produto: n, negocio: n, note, createdAt: em12(i, d) } });
await saude(1, 10, 2, 'Muita coisa ao mesmo tempo, trocando de contexto.'); await saude(4, 3, 1, 'Primeira do mês'); await saude(4, 16, 3, null); await saude(10, 8, 4, 'As semanas leves voltaram.');

const conversa = (d, x = {}) => db.personEvent.updateMany({ where: { personId: davi, title: 'Conversa' }, data: { date: d, ...x } });
const dias = (i, d) => (Date.parse(hoje) - registro(i, d).getTime()) / DIA;
const SAU = 'Check-in de saúde | Só Davi e você veem', DEPOIS = [`${curto(9, 24)} | Guilda de acessibilidade | Entrou · Projeto paralelo · 20% hoje`, `${curto(9, 20)} | Facilitação para times | Concluiu · Curso`, `${curto(9, 16)} | Promoção a sênior | De Designer pleno para Designer sênior`, `${curto(9, 11)} | Métricas para designers | Entrou · Vídeo · 60% hoje`];
const ANTES = [`${curto(7, 22)} | Escrevendo para interfaces | Concluiu · Livro`, `${curto(6, 12)} | Facilitação para times | Entrou · Curso`, `${curto(4, 16)} | ${SAU}`, `${curto(4, 9)} | Escrevendo para interfaces | Entrou · Livro`, `${curto(3, 4)} | Mentoria com a Bia Nunes | Entrou · Mentoria · a cada 15 dias`, `${curto(1, 10)} | ${SAU}`];
const TALK = `${curto(9, 6)} | Última conversa | 2 combinados e 1 pedido em aberto`;
await vai(bia); confere('1 dias desde a conversa', await etiqueta(bia), `Conversa há ${dias(9, 6)} dias`); confere('4 um ícone por tipo', await icones(bia), 3); confere('4 o nome diz o que os ícones mostram', await nome(bia), `Conversa há ${dias(9, 6)} dias. Desde então: promoção, power up e estudo`);
confere('13 sem seta nem aria-expanded', await bia.locator('.yt').evaluate((e) => `${e.getAttribute('aria-haspopup')} ${e.hasAttribute('aria-expanded')}`), 'dialog false');
confere('14 ordem das etiquetas', (await bia.locator('.yt-tags > *').allInnerTexts()).map((t) => t.replace(/\d+/, 'N')).join(' · '), /(Coops|casa) · Conversa há N dias · \+ Colocar em um squad$/);
await foto(bia, '1280-hero'); await abre(bia); confere('5 todos os fatos, com a conversa no lugar', await linhas(bia), [`${curto(10, 8)} | ${SAU}`, ...DEPOIS, TALK, ...ANTES.map((t) => `${t} (antes)`)].join('\n'));
confere('título, sem frase, e o pé', [await titulo(bia), await frase(bia), await rodape(bia)].join(' · '), 'O que mudou desde a conversa ·  · + Novo registro > eventos?novo=1'); confere('acima do título', await bia.locator('.yt-top span').innerText(), 'DAVI ROCHA · ÚLTIMOS 12 MESES');
confere('13 nada se expande na carta', await bia.locator('.coops-focus').locator('[aria-expanded], details, select').count(), 0); confere('11 removido, arquivado e futuro fora dos dados', /removido|arquivada|futura|antigo/.test(await ano(bia)), false);
const lido = (q) => bia.locator(q).first().getAttribute('aria-label'), falado = (i, d) => `${d} de ${nm(i)}`;
confere('14 nomes lidos', [await lido('[data-kind=POWERUP]'), await lido('[data-kind=ESTUDO]'), await lido('[data-kind=PROMOCAO]'), await lido('[data-kind=SAUDE]'), await lido('.yt-talk')].join('\n'), [`${falado(9, 24)}: Guilda de acessibilidade. Entrou · Projeto paralelo · 20% hoje. Ir para Power ups`, `${falado(9, 11)}: Métricas para designers. Entrou · Vídeo · 60% hoje. Abrir Brain gym`, `${falado(9, 16)}: Promoção a sênior. De Designer pleno para Designer sênior. Abrir Registros`, `${falado(10, 8)}: Check-in de saúde. Só Davi e você veem. Abrir Saúde`, `${falado(9, 6)}: última conversa. 2 combinados e 1 pedido em aberto. Abrir Registros`].join('\n'));
confere('texto alinhado à esquerda', await bia.locator('.yt-tx').first().evaluate((e) => getComputedStyle(e).textAlign), /^(start|left)$/); await foto(bia, '1280');

console.log('\n— Abrir e fechar');
await bia.keyboard.press('Escape'); confere('13 Esc fecha', await fechada(bia)); confere('13 o foco volta à etiqueta', await naEtiqueta(bia)); await bia.keyboard.press('Enter'); confere('13 Enter abre', await aparece(bia, '.coops-focus')); await bia.keyboard.press('Tab'); confere('13 o Tab começa no Fechar', await foco(bia), 'Fechar'); await bia.keyboard.press('Enter'); confere('13 o X fecha e devolve o foco', await fechada(bia) && await naEtiqueta(bia));
await bia.keyboard.press(' '); await aparece(bia, '.coops-focus'); await bia.mouse.click(8, 450); confere('13 clique fora fecha e devolve o foco', await fechada(bia) && await naEtiqueta(bia));
await bia.click('.yt'); await bia.keyboard.press('Shift+Tab'); confere('13 o foco não sai da carta', await foco(bia), '+ Novo registro'); await bia.click('.yt-top .coops-x'); await fechada(bia);
await bia.emulateMedia({ reducedMotion: 'no-preference' }); await vai(bia); await bia.click('.yt'); await bia.waitForTimeout(600); await bia.locator('.yt').evaluate(() => { window.saiu = false; new MutationObserver(() => { const c = document.querySelector('.coops-focus'); if (c && /coopsFocusOut/.test(c.style.animation)) window.saiu = true; }).observe(document.body, { subtree: true, attributes: true }); });
await bia.click('.yt-top .coops-x'); await fechada(bia); confere('o X volta com a animação', await bia.evaluate(() => window.saiu)); await bia.click('.yt'); await bia.waitForTimeout(600); await bia.locator('[data-kind=POWERUP]').first().click(); await fechada(bia); confere('5 power up fecha e leva à seção', await bia.waitForFunction(() => { const s = document.getElementById('power-ups'), t = s.getBoundingClientRect().top; return document.activeElement === s && t >= 0 && t < innerHeight; }, null, { timeout: 5000 }).then(() => true, () => foco(bia))); await bia.emulateMedia({ reducedMotion: 'reduce' });
for (const [q, fimUrl] of [['[data-kind=SAUDE]', 'saude'], ['[data-kind=ESTUDO]', 'brain-gym'], ['[data-kind=PROMOCAO]', 'eventos'], ['.yt-talk', 'eventos']]) { await abre(bia); await bia.locator(q).first().click(); confere(`5 ${q} abre ${fimUrl}`, await bia.waitForURL(`**${url(davi)}/${fimUrl}`).then(() => true, () => bia.url())); }
await abre(bia); await bia.click('.yt-foot a'); confere('o pé abre a escolha do tipo', await aparece(bia, '[role=dialog] :text("Que tipo de registro você quer fazer?")')); confere('e limpa o endereço', await bia.waitForURL(`**${url(davi)}/eventos`).then(() => true, () => bia.url())); await bia.goBack(); confere('voltar leva ao perfil', await aparece(bia, '.yt'));

console.log('\n— Etiqueta conforme a última conversa');
const conta = async (n) => { await conversa(new Date(Date.parse(hoje) - n * DIA)); await vai(bia); return etiqueta(bia); };
confere('1 ontem', await conta(1), 'Conversa ontem'); confere('4 sem novidade, só os dias', await icones(bia), 0); confere('1 dois dias', await conta(2), 'Conversa há 2 dias'); confere('1 365 dias', await conta(365), 'Conversa há 365 dias'); confere('1 366 dias', await conta(366), 'Conversa há mais de um ano');
const velha = new Date(Date.parse(hoje) - 500 * DIA).toISOString().slice(0, 10); await conta(500); await abre(bia); confere('5 conversa antiga fecha a lista, com o ano', (await linhas(bia)).split('\n').at(-1), `${+velha.slice(8)} ${MES[+velha.slice(5, 7) - 1].slice(0, 3)} ${velha.slice(0, 4)} | Última conversa | 2 combinados e 1 pedido em aberto`); await foto(bia, 'antiga');
await conversa(registro(9, 24)); await abre(bia); confere('5 o mesmo dia fica abaixo e não é novo', (await linhas(bia)).split('\n').slice(0, 3).join('\n'), [`${curto(10, 8)} | ${SAU}`, `${curto(9, 24)} | Última conversa | 2 combinados e 1 pedido em aberto`, `${DEPOIS[0]} (antes)`].join('\n'));
confere('7 e 9 só a saúde mudou: etiqueta, título e frase não contam', [await nome(bia), await titulo(bia), await frase(bia)].join(' · '), `Conversa há ${dias(9, 24)} dias · O ano de Davi · Nada novo em power ups, estudos e promoções desde a conversa.`); await foto(bia, 'so-saude');
await conversa(registro(9, 15), { data: {} }); await abre(bia); confere('4 dois do mesmo tipo são um ícone', await nome(bia), /Desde então: promoção e power up$/); confere('6 nada em aberto: não diz nada', (await linhas(bia)).includes(`${curto(9, 15)} | Última conversa\n`));
await conversa(registro(9, 6), { archivedAt: new Date() }); await abre(bia); confere('2 sem conversa, com fatos', [await nome(bia), await titulo(bia), await frase(bia), await rodape(bia)].join(' · '), 'Nenhuma conversa ainda · O ano de Davi · Depois do primeiro check-in, o que mudar fica no topo. · Fazer o primeiro check-in > eventos?novo=checkin'); confere('todas com destaque', await bia.locator('[data-antes], .yt-talk').count(), 0);
await conversa(registro(9, 6), { archivedAt: null, data: { combinados: ['Um', 'Dois'], pedidos: ['Três'] } });

console.log('\n— Sigilo da saúde');
confere('8 a liderança direta recebe', await vazou(bia)); confere('8 a própria pessoa também', await vazou(pd)); confere('9 sem nota nem observação', /Média \d|contexto|semanas leves|Primeira do/.test(await ano(bia) + await ano(pd)), false);
// a mesma leitura sem nenhuma resposta e com todas: tem de ser igual
const guardada = await db.healthCheckin.findMany({ where: { personId: davi } }); await db.healthCheckin.deleteMany({ where: { personId: davi } }); const sem = { dona: await comparavel(dona), caio: await comparavel(caio) }; confere('8 a comparação é estável', sem.caio === await comparavel(caio)); await db.healthCheckin.createMany({ data: guardada });
confere('8 quem criou o projeto recebe o mesmo com e sem respostas', await comparavel(dona) === sem.dona); confere('8 outro manager também', await comparavel(caio) === sem.caio); confere('8 nenhuma palavra da saúde nos dados', await vazou(dona) || await vazou(caio), false);
await abre(caio); confere('8 nem na lista', await linhas(caio), [...DEPOIS, TALK, ...ANTES.filter((t) => !t.includes('saúde')).map((t) => `${t} (antes)`)].join('\n')); await foto(caio, 'sem-saude');
await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [lia])); confere('8 trocar a liderança tira na hora', await vazou(bia), false); confere('8 e dá a quem passou a ser', await vazou(dona)); await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [davi, lia])); confere('8 e devolve', await vazou(bia));
await db.person.update({ where: { id: davi }, data: { healthConsentAt: null } }); confere('8 sem o acordo, a liderança não recebe', /"SAUDE"/.test(await ano(bia)), false); confere('8 a pessoa continua recebendo', /"SAUDE"/.test(await ano(pd))); await db.person.update({ where: { id: davi }, data: { healthConsentAt: new Date() } });

console.log('\n— A própria pessoa');
await abre(pd); confere('3 "Meu ano", sem contagem nem ícones', `${await nome(pd)} ${await icones(pd)}`, 'Meu ano 0'); confere('3 sem frase nem pé', `${await frase(pd)}${await rodape(pd)}`, ''); confere('acima do título, sem o nome', await pd.locator('.yt-top span').innerText(), 'ÚLTIMOS 12 MESES'); confere('a conversa só marca o ponto', await linhas(pd), [`${curto(10, 8)} | ${SAU}`, ...DEPOIS, TALK, ...ANTES].join('\n').replaceAll('Só Davi e você veem', 'Só você e Bia Lima veem')); await foto(pd, 'meu-ano');
await pd.goto(B + url(eva)); confere('12 não abre a de outra pessoa', pd.url().endsWith(url(eva)) && await pd.locator('.yt').count() > 0, false); confere('12 nem recebe os dados dela', /Eva Lins/.test((await mandado(pd, eva)).join('\n')), false);
await pd.goto(`${B}${url(davi)}/eventos?novo=checkin`); confere('?novo=checkin não abre para quem não pode registrar', `${await pd.locator('[role=dialog]').count()} ${new URL(pd.url()).search}`, '0 ');
const progresso = (n) => j(pd, 'PATCH', `/api/people/${davi}/study/${video.id}`, { progress: n }), dia = `${+hoje.slice(8)} ${MES[M - 1].slice(0, 3)}`, temHoje = async () => (await linhas(pd)).startsWith(`${dia} | Métricas para designers | Concluiu · Vídeo\n`);
await progresso(10); await abre(pd); confere('10 concluir cria o fato no dia', await temHoje()); await j(pd, 'PATCH', `/api/people/${davi}/study/${video.id}`, { notes: 'x' }); await progresso(5); await abre(pd); confere('10 voltar o progresso tira', /Métricas para designers \| Concluiu/.test(await linhas(pd)), false); await progresso(10); await abre(pd); confere('10 concluir de novo traz', await temHoje());

console.log('\n— 390 px, toque, lista longa e textos longos');
await pd.setViewportSize({ width: 390, height: 844 }); await vai(pd); confere('14 "Meu ano" ao lado do tempo de casa', await pd.locator('.yt-tags').evaluate((e) => { const [a, b] = [...e.children].slice(-2).map((x) => x.getBoundingClientRect()); return Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 2 && a.right <= b.left; })); await foto(pd, '390-meu-ano');
const cel = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', storageState: await bia.context().storageState() }), t = esperaPronta(await cel.newPage());
await vai(t); await foto(t, '390-hero'); await t.tap('.yt'); confere('13 toque abre', await aparece(t, '.coops-focus')); confere('14 sem rolagem lateral', await semRolagem(t)); await foto(t, '390');
const LONGO = 'Comunidade de prática de acessibilidade, inclusão e linguagem simples do banco inteiro', URLONGA = 'https://exemplo.com/artigos/2026/como-medir-experiencia-sem-perder-o-contexto-da-pesquisa-com-usuarios';
await db.person.update({ where: { id: davi }, data: { name: 'Maria Fernanda de Albuquerque Cavalcanti' } }); await db.powerUp.updateMany({ where: { personId: davi, type: 'PROJETO', deletedAt: null }, data: { name: LONGO } }); for (let i = 0; i < 22; i++) await es(3 + (i % 5), 2 + i, 'ARTIGO', i ? `Estudo ${i}` : URLONGA);
for (const [p, n] of [[t, '390'], [bia, '1280']]) {
  await abre(p); confere(`13 ${n}: textos longos quebram, sem vazar`, await semRolagem(p) && await p.locator('.yt-tx, .yt-tx b, .yt-top h2').evaluateAll((l) => l.every((e) => e.scrollWidth <= e.clientWidth + 1))); await foto(p, `${n}-longa`);
  await p.locator('.coops-focus').evaluate((e) => e.scrollTo(0, 500)); confere(`13 ${n}: rola com o título e o botão à vista`, await p.evaluate(() => { const c = document.querySelector('.coops-focus'), dentro = (q) => { const r = document.querySelector(q).getBoundingClientRect(), b = c.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1; }; return c.scrollTop > 300 && dentro('.yt-top h2') && dentro('.yt-foot a'); })); await foto(p, `${n}-rolada`);
  confere(`14 ${n}: textos com 11 px ou mais`, await p.locator('.yt, .yt *, .coops-focus *').evaluateAll((l) => l.filter((e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim())).every((e) => parseFloat(getComputedStyle(e).fontSize) >= 11)));
  confere(`14 ${n}: alvos de 44 px`, await p.locator('.yt, .coops-focus :is(a, button)').evaluateAll((l) => l.filter((e) => { const a = getComputedStyle(e, '::after'), h = e.matches('.yt') ? parseFloat(a.height) : e.getBoundingClientRect().height; return Math.round(h) < 44; }).map((e) => e.textContent).join()), '');
}
await t.setViewportSize({ width: 320, height: 640 }); await abre(t); confere('14 320 px sem rolagem lateral', await semRolagem(t)); await cel.close();
await db.$disconnect(); await fim(b, errors);
