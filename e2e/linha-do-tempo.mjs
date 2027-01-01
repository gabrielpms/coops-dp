// O ano da pessoa em uma linha: a seção "Linha do tempo" do perfil (docs/iniciativas/linha-do-tempo). O número no começo de cada checagem é o critério de aceite.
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
const url = (id) => `/p/${pr}/pessoas/${id}`, abre = async (p, id = davi) => { await p.goto(B + url(id)); await p.waitForSelector('.yl'); };

// ---------- o que a tela mostra
const ASSUNTO = { SAUDE: 'Saúde', POWERUP: 'Power ups', ESTUDO: 'Brain gym', PROMOCAO: 'Promoções' };
const fato = (p, k) => p.locator(`[data-kind=${k}]`), le = async (p, k) => (await fato(p, k).innerText()).split('\n').map((t) => t.trim()).filter((t) => t && t !== ASSUNTO[k] && t !== 'Neste mês:').join(' | ');
const doMes = (p, k) => fato(p, k).evaluate((e) => e.hasAttribute('data-novo')), faixa = (p) => p.locator('.yl-meses'), barra = (p) => p.locator('.yl input[type=range]');
const mes = async (p) => Number(await barra(p).inputValue()), fala = (p) => barra(p).getAttribute('aria-valuetext'), altura = (p) => p.locator('.yl').evaluate((e) => Math.round(e.getBoundingClientRect().height));
const ponto = async (p, i) => { await faixa(p).scrollIntoViewIfNeeded(); const r = await faixa(p).boundingBox(); return [r.x + (r.width * (i + 0.5)) / 12, r.y + r.height / 2]; }, vai = async (p, i) => p.mouse.click(...await ponto(p, i));
const pontos = (p) => p.locator('.yl-mes').evaluateAll((l) => l.map((e) => e.querySelectorAll('.yl-pontos i').length).join(''));
const foco = (p) => p.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.id), semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const foto = async (p, n) => { await p.waitForTimeout(300); await p.locator('.yl').screenshot({ path: `${S}${n}.png` }); };

// ---------- o que o servidor manda à página: o HTML e a resposta da navegação interna (RSC)
const mandado = (p, id = davi) => p.evaluate((u) => Promise.all([{}, { RSC: '1' }].map(async (headers) => (await fetch(u, { headers, cache: 'no-store' })).text())), url(id));
const linha = (rsc) => { const r = /"year":(\{"months":.*?"lastCheckin":(?:null|"[^"]*")\})/s.exec(rsc)?.[1]; if (!r) throw new Error('A resposta RSC mudou de forma: não achei a linha do tempo'); return r; }, ano = async (p, id) => linha((await mandado(p, id))[1]);
/** O que foi mandado, sem o que muda a cada pedido (o `next dev` põe a hora no endereço dos arquivos): a linha do tempo inteira e tudo o que se lê no HTML, com os atributos. */
const comparavel = async (p, id) => {
  const [html, rsc] = await mandado(p, id);
  const limpo = html.replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/\?v=\d+/g, ''), lido = [...limpo.matchAll(/>([^<]+)</g), ...limpo.matchAll(/ ((?:aria-[\w-]+|data-[\w-]+|title|alt|href|style|class)="[^"]*")/g)].map((m) => m[1]).sort();
  return JSON.stringify([linha(rsc), lido]);
};
/** Palavras que só existem quando a saúde vai junto. */
const VAZOU = /Média \d|trocando de contexto|semanas leves|"SAUDE"|data-kind=\\?"SAUDE|de saúde, os power ups/, vazou = async (p, id) => VAZOU.test((await mandado(p, id)).join('\n'));

console.log('\n— Sem fatos');
await abre(pe, eva); confere('10 a própria pessoa', await aparece(pe, '.yl .ds-empty:text-is("Seus check-ins de saúde, power ups, estudos e promoções aparecem aqui, mês a mês.")')); confere('10 sem faixa nem última conversa', await pe.locator('.yl-meses, .yl-last').count(), 0);
await j(pe, 'POST', `/api/people/${eva}/health/consent`); await abre(dona, eva); confere('10 manager que vê a saúde', await aparece(dona, '.yl .ds-empty:text-is("Os check-ins de saúde, os power ups, os estudos e as promoções de Eva aparecem aqui, mês a mês.")'));
await abre(caio, eva); confere('10 manager que não vê', await aparece(caio, '.yl .ds-empty:text-is("Os power ups, os estudos e as promoções de Eva aparecem aqui, mês a mês.")'));
await j(dona, 'POST', `/api/people/${eva}/events`, { type: 'CHECKIN', title: 'Conversa', date: hoje, pedidos: [], radar: [], combinados: [], proximo: [] }); await abre(dona, eva); confere('10 só com a conversa, continua vazia', await dona.locator('.yl-meses, .yl-last').count(), 0);

console.log('\n— Doze meses e quatro assuntos');
const base = { personId: davi }, ev = (i, d, type, title, data = {}, extra = {}) => db.personEvent.create({ data: { ...base, type, title, date: registro(i, d), data, ...extra } });
const pu = (i, d, type, name, extra = {}) => db.powerUp.create({ data: { ...base, type, name, createdAt: em12(i, d), ...extra } }), es = (i, d, type, title, extra = {}) => db.studyItem.create({ data: { ...base, type, title, createdAt: em12(i, d), ...extra } });
await pu(3, 4, 'MENTORIA', 'Mentoria com a Bia Nunes', { frequency: 'Quinzenal' });
const curso = await pu(6, 12, 'CURSO', 'Facilitação para times', { progress: 100, completedAt: em12(9, 20) }); await es(6, 12, 'CURSO', 'Facilitação para times', { progress: 10, completedAt: em12(9, 20), powerUpId: curso.id });
await pu(9, 24, 'PROJETO', 'Guilda de acessibilidade', { progress: 20 }); await pu(5, 2, 'PROJETO', 'Power up removido', { deletedAt: new Date() });
await es(4, 9, 'LIVRO', 'Escrevendo para interfaces', { progress: 10, completedAt: em12(7, 22) }); const video = await es(9, 11, 'VIDEO', 'Métricas para designers', { progress: 6 });
await es(-3, 5, 'LIVRO', 'Estudo antigo'); await es(5, 5, 'ARTIGO', 'Estudo removido', { deletedAt: new Date() });
await ev(9, 16, 'PROMOCAO', 'Promoção a sênior', { de: 'Designer pleno', para: 'Designer sênior' }); await ev(5, 6, 'PROMOCAO', 'Promoção arquivada', {}, { archivedAt: new Date() }); await ev(13, 1, 'PROMOCAO', 'Promoção futura');
await ev(9, 6, 'CHECKIN', 'Conversa'); await ev(10, 6, 'CHECKIN', 'Conversa arquivada', {}, { archivedAt: new Date() });
await j(pd, 'POST', `/api/people/${davi}/health/consent`);

const saude = (i, d, n, note, id = davi) => db.healthCheckin.create({ data: { personId: id, cycle: `${meses[i].slice(0, 4)}-Q${Math.ceil(+meses[i].slice(5) / 3)}`, saude: n, design: n, produto: n, negocio: n, note, createdAt: em12(i, d) } });
await saude(1, 10, 2, 'Muita coisa ao mesmo tempo, trocando de contexto.'); await saude(4, 3, 1, 'Primeira do mês'); await saude(4, 16, 3, null); await saude(10, 8, 4, 'As semanas leves voltaram.');

await abre(bia); confere('1 doze meses, terminando no atual', (await bia.locator('.yl-sigla').allInnerTexts()).join(), meses.map((_, i) => nm(i).slice(0, 3)).join()); confere('1 abre no mês atual', await mes(bia), 11); confere('1 um ponto por assunto em cada mês com fato', await pontos(bia), '010120110310');
confere('2 mês sem fato: o mais recente até ali', await le(bia, 'PROMOCAO'), `${curto(9, 16)} | Promoção a sênior | De Designer pleno para Designer sênior`); confere('2 sem destaque', await doMes(bia, 'PROMOCAO'), false);
confere('2 power up em andamento', await le(bia, 'POWERUP'), `Entrou em ${curto(9, 24)} | Guilda de acessibilidade | Projeto paralelo · 20% hoje`); confere('2 estudo em andamento', await le(bia, 'ESTUDO'), `Entrou em ${curto(9, 11)} | Métricas para designers | Vídeo · 60% hoje`);
await foto(bia, '1280'); await vai(bia, 10); confere('2 clique escolhe o mês', await mes(bia), 10); confere('2 o que é do mês: "Neste mês" e a data', await fato(bia, 'SAUDE').locator('.yl-data').textContent(), `Neste mês: ${curto(10, 8)}`);
confere('2 destaque sem depender da cor', await fato(bia, 'SAUDE').evaluate((e) => [getComputedStyle(e.querySelector('.yl-tit')).fontWeight, getComputedStyle(e.querySelector('.yl-data')).backgroundColor !== 'rgba(0, 0, 0, 0)'].join()), '700,true'); confere('2 os outros ficam lisos', await fato(bia, 'ESTUDO').evaluate((e) => [getComputedStyle(e.querySelector('.yl-tit')).fontWeight, getComputedStyle(e.querySelector('.yl-data')).backgroundColor !== 'rgba(0, 0, 0, 0)'].join()), '500,false');
await vai(bia, 2); confere('2 antes do primeiro fato', await le(bia, 'POWERUP'), `Nada registrado desde ${nm(0)}`); confere('2 estudo de antes dos 12 meses não aparece', await le(bia, 'ESTUDO'), `Nada registrado desde ${nm(0)}`); await vai(bia, 0); confere('2 no primeiro mês', await le(bia, 'SAUDE'), `Nada registrado em ${nm(0)}`);
await vai(bia, 4); confere('2 dois check-ins de saúde no mês: vale o último', await le(bia, 'SAUDE'), `${curto(4, 16)} | Média 3,0 de 5`);
await vai(bia, 9); confere('7 curso do power up e a conclusão dele', await le(bia, 'POWERUP'), `Entrou em ${curto(9, 24)} | Guilda de acessibilidade | Projeto paralelo · 20% hoje | Ver os 2`);
await vai(bia, 6); confere('7 o curso aparece só em Power ups', await le(bia, 'POWERUP') + (await le(bia, 'ESTUDO')), new RegExp(`^Entrou em ${curto(6, 12)} \\| Facilitação para times \\| CursoEntrou em ${curto(4, 9)} \\| Escrevendo`)); await vai(bia, 7); confere('6 conclusão no dia dela', await le(bia, 'ESTUDO'), `Concluiu em ${curto(7, 22)} | Escrevendo para interfaces | Livro`);
confere('8 removido, arquivado e futuro não vão à linha', /removido|arquivada|futura/.test(await ano(bia)), false);

console.log('\n— Última conversa');
confere('9 data no cabeçalho, do último não arquivado', await bia.locator('.yl-last').innerText(), `Última conversa em ${curto(9, 6)}`); confere('9 balão no mês dela', await bia.locator('.yl-mes:has(.yl-fala) .yl-sigla').allInnerTexts().then(String), nm(9).slice(0, 3)); confere('9 trecho até hoje', await bia.locator('.yl-desde').getAttribute('style'), /--de: ?9/);
await bia.click('.yl .coops-info'); confere('9 o "i" explica o trecho', await bia.locator('.yl [role=tooltip]').innerText(), 'Os últimos 12 meses. Arraste ou toque num mês para ver o que havia de mais recente até ali. O trecho lilás vai da última conversa até hoje.'); await bia.keyboard.press('Escape'); await bia.mouse.move(5, 5);
await db.personEvent.updateMany({ where: { personId: davi, title: 'Conversa' }, data: { archivedAt: new Date() } }); await abre(bia); confere('9 sem check-in: nenhum marco nem espaço', await bia.locator('.yl-last, .yl-fala, .yl-desde, .yl-meses[data-mark]').count(), 0); await bia.click('.yl .coops-info'); confere('9 nem a frase do trecho', /lilás/.test(await bia.locator('.yl [role=tooltip]').innerText()), false);
await db.personEvent.updateMany({ where: { personId: davi, title: 'Conversa' }, data: { archivedAt: null } });

console.log('\n— Vários fatos, texto cortado e altura');
await abre(bia); const alturas = new Set(); for (let i = 0; i < 12; i++) { await vai(bia, i); alturas.add(await altura(bia)); } confere('a altura não muda de um mês para outro', alturas.size, 1);
await vai(bia, 9); const mais = (k) => fato(bia, k).locator('.yl-mais'); confere('3 nome do botão', await mais('POWERUP').getAttribute('aria-label'), `Ver os 2: Power ups, ${nm(9)}`); await mais('POWERUP').focus(); await bia.keyboard.press('Enter');
confere('3 todos, do mais novo ao mais antigo', await le(bia, 'POWERUP'), `Entrou em ${curto(9, 24)} | Guilda de acessibilidade | Projeto paralelo · 20% hoje | Concluiu em ${curto(9, 20)} | Facilitação para times | Curso | Ver menos`); confere('3 o foco fica no botão, aberto', [await foco(bia), await mais('POWERUP').getAttribute('aria-expanded')].join(), `Ver menos: Power ups, ${nm(9)},true`); await foto(bia, 'aberto');
await bia.keyboard.press('Enter'); confere('3 fecha com o foco no lugar', await foco(bia), `Ver os 2: Power ups, ${nm(9)}`); await bia.keyboard.press('Enter'); await vai(bia, 8); await vai(bia, 9); confere('3 trocar de mês fecha', await mais('POWERUP').getAttribute('aria-expanded'), 'false');
const LONGO = 'Tive semanas muito pesadas com a virada do sistema, três frentes abertas e pouca definição do que vinha primeiro. Melhorou quando combinamos uma prioridade por vez, mas ainda preciso de ajuda.';
confere('texto que cabe não tem "Ver tudo"', await mais('PROMOCAO').count(), 0); await db.healthCheckin.updateMany({ where: { personId: davi, note: { startsWith: 'As semanas' } }, data: { note: LONGO } }); await db.powerUp.updateMany({ where: { personId: davi, type: 'PROJETO', deletedAt: null }, data: { name: 'Programa intensivo de facilitação e liderança para times de produto distribuídos' } });
await abre(bia); confere('12 texto cortado ganha "Ver tudo"', [await mais('SAUDE').innerText(), await mais('POWERUP').innerText()].join(), 'Ver tudo,Ver tudo'); await mais('SAUDE').click(); confere('12 mostra tudo', (await le(bia, 'SAUDE')).includes(LONGO) && await fato(bia, 'SAUDE').locator('.yl-det').evaluate((e) => e.scrollHeight <= e.clientHeight + 1));
await mais('POWERUP').click(); confere('3 um assunto aberto por vez', await bia.locator('.yl-mais[aria-expanded=true]').count(), 1); confere('12 textos longos sem rolagem lateral', await semRolagem(bia)); await foto(bia, 'longo');

console.log('\n— Teclado, arraste e links');
await vai(bia, 9); confere('12 depois do clique, o foco vai ao controle', await foco(bia), 'Mês da linha do tempo'); confere('o clique não mostra o contorno do teclado', await bia.locator('.yl-janela').evaluate((e) => getComputedStyle(e).outlineStyle), 'none'); await bia.keyboard.press('ArrowLeft'); await bia.keyboard.press('ArrowLeft'); await bia.keyboard.press('ArrowRight'); confere('12 setas andam um mês', await mes(bia), 8); await bia.keyboard.press('Home'); confere('12 Home', await mes(bia), 0);
confere('12 mês sem novidade, para o leitor de tela', await fala(bia), `${nm(0)} de ${meses[0].slice(0, 4)}. Nada novo neste mês.`); await bia.keyboard.press('ArrowLeft'); confere('12 não passa da ponta', await mes(bia), 0); await bia.keyboard.press('End'); confere('12 End', await mes(bia), 11);
await bia.keyboard.press('ArrowLeft'); await bia.keyboard.press('ArrowLeft'); confere('12 o leitor de tela ouve a conversa e os fatos', await fala(bia), `${nm(9)} de ${meses[9].slice(0, 4)}. Última conversa em 6 de ${nm(9)}. Power ups: Programa intensivo de facilitação e liderança para times de produto distribuídos e mais 1. Brain gym: Métricas para designers. Promoções: Promoção a sênior.`);
confere('12 contorno de foco na janela', await bia.locator('.yl-janela').evaluate((e) => getComputedStyle(e).outlineStyle), 'solid'); const tab = async () => { await bia.keyboard.press('Tab'); return foco(bia); };
confere('12 ordem do Tab', [await tab(), await tab(), await tab()].join(' > '), `Saúde: abrir o deck > Power ups: ir para a seção, acima nesta página > Ver os 2: Power ups, ${nm(9)}`);
const [x0, y0] = await ponto(bia, 9), [x1] = await ponto(bia, 3); await bia.mouse.move(x0, y0); await bia.mouse.down(); await bia.mouse.move(x1, y0, { steps: 12 }); confere('12 arrastar acompanha o mouse', await mes(bia), 3); await bia.mouse.move(5, y0); confere('12 fora da faixa, para na ponta', await mes(bia), 0); await bia.mouse.up(); await bia.mouse.move(x0, y0); confere('12 depois de soltar, não anda', await mes(bia), 0);
await fato(bia, 'POWERUP').locator('.yl-nome').click(); confere('Power ups leva à seção do perfil', await foco(bia), 'Power ups'); confere('seção à vista', await bia.locator('#power-ups').evaluate((e) => { const t = e.getBoundingClientRect().top; return t >= 0 && t < innerHeight; }));
for (const [k, fimUrl] of [['SAUDE', 'saude'], ['ESTUDO', 'brain-gym'], ['PROMOCAO', 'eventos']]) { await abre(bia); await fato(bia, k).locator('.yl-nome').click(); confere(`${ASSUNTO[k]} leva ao deck`, await bia.waitForURL(`**${url(davi)}/${fimUrl}`).then(() => true, () => bia.url())); }

console.log('\n— Sigilo da saúde');
confere('4 a liderança direta recebe', await vazou(bia)); confere('4 a própria pessoa também', await vazou(pd));
// a mesma leitura sem nenhuma resposta e com todas: tem de ser igual
const guardada = await db.healthCheckin.findMany({ where: { personId: davi } }); await db.healthCheckin.deleteMany({ where: { personId: davi } }); const sem = { dona: await comparavel(dona), caio: await comparavel(caio) }; confere('4 a comparação é estável', sem.caio === await comparavel(caio)); await db.healthCheckin.createMany({ data: guardada });
confere('4 quem criou o projeto recebe o mesmo com e sem respostas', await comparavel(dona) === sem.dona); confere('4 outro manager também', await comparavel(caio) === sem.caio); confere('4 nenhuma palavra da saúde nos dados', await vazou(dona) || await vazou(caio), false);
await abre(caio); confere('4 três assuntos', (await caio.locator('.yl-nome').allInnerTexts()).join(), 'Power ups,Brain gym,Promoções'); confere('4 sem ponto da saúde', await pontos(caio), '000110110300'); await vai(caio, 1); confere('4 nem no leitor de tela', await fala(caio), `${nm(1)} de ${meses[1].slice(0, 4)}. Nada novo neste mês.`); await foto(caio, 'sem-saude');
await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [lia])); confere('4 trocar a liderança tira na hora', await vazou(bia), false); confere('4 e dá a quem passou a ser', await vazou(dona)); await j(dona, 'PATCH', `${P}/leaderships/${lBia}`, lid('Bia Lima', 'bia', [davi, lia])); confere('4 e devolve', await vazou(bia));
await db.person.update({ where: { id: davi }, data: { healthConsentAt: null } }); confere('5 sem o acordo, a liderança não recebe', /"SAUDE"|Média/.test(await ano(bia)), false); await abre(pd); await vai(pd, 1); confere('5 a pessoa continua vendo', await le(pd, 'SAUDE'), /Média 2,0 de 5/); await db.person.update({ where: { id: davi }, data: { healthConsentAt: new Date() } });

console.log('\n— IC');
confere('11 vê a linha no próprio perfil', (await pd.locator('.yl-nome').allInnerTexts()).join(), 'Saúde,Power ups,Brain gym,Promoções'); await pd.goto(B + url(eva)); confere('11 não abre a de outra pessoa', pd.url().endsWith(url(eva)) && await pd.locator('.yl').count() > 0, false); confere('11 nem recebe os dados dela', /Eva Lins/.test((await mandado(pd, eva)).join('\n')), false);
const progresso = (n) => j(pd, 'PATCH', `/api/people/${davi}/study/${video.id}`, { progress: n }), dia = `${+hoje.slice(8)} ${MES[M - 1].slice(0, 3)}`;
await progresso(10); await abre(pd); confere('6 concluir cria o fato no dia', await le(pd, 'ESTUDO'), `Concluiu em ${dia} | Métricas para designers | Vídeo`); confere('6 destacado no mês atual', await doMes(pd, 'ESTUDO')); await j(pd, 'PATCH', `/api/people/${davi}/study/${video.id}`, { notes: 'x' }); await progresso(5); await abre(pd); confere('6 voltar o progresso tira', await le(pd, 'ESTUDO'), `Entrou em ${curto(9, 11)} | Métricas para designers | Vídeo · 50% hoje`);

console.log('\n— 390 px e toque');
await abre(bia); const aperta = new Set(); for (const w of [1280, 1160, 1140, 1000, 960, 800, 700, 620, 390, 320]) { await bia.setViewportSize({ width: w, height: 844 }); await barra(bia).focus(); await bia.keyboard.press('Home'); for (let i = 0; i < 12; i++) { if (await bia.locator('.yl-topo').evaluateAll((l) => l.some((e) => e.scrollWidth > e.clientWidth + 1))) aperta.add(`${w} px, ${nm(i)}`); await bia.keyboard.press('ArrowRight'); } } confere('12 nome e data cabem lado a lado em qualquer largura', [...aperta].join(), '');
await bia.setViewportSize({ width: 390, height: 844 }); await abre(bia); confere('12 sem rolagem lateral', await semRolagem(bia)); const baixas = new Set(); for (let i = 0; i < 12; i++) { await vai(bia, i); baixas.add(await altura(bia)); } confere('12 a altura não muda', baixas.size, 1); await vai(bia, 9); await foto(bia, '390');
confere('12 faixa com 44 px ou mais', (await faixa(bia).boundingBox()).height >= 44); confere('12 textos com 11 px ou mais', await bia.locator('.yl *').evaluateAll((l) => l.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).every((e) => parseFloat(getComputedStyle(e).fontSize) >= 11)));
confere('12 alvos de toque com 44 px', await bia.locator('.yl-nome, .yl-mais').evaluateAll((l) => l.filter((e) => { const s = getComputedStyle(e, '::after'); return Math.round(parseFloat(s.height)) < 44 || Math.round(parseFloat(s.width)) < 44; }).map((e) => `${e.textContent} ${getComputedStyle(e, '::after').width}×${getComputedStyle(e, '::after').height}`).join()), '');
await bia.click('.yl .coops-info'); confere('12 balão do "i" inteiro na tela', await bia.locator('.yl [role=tooltip]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })); await bia.keyboard.press('Escape'); await abre(caio); await caio.setViewportSize({ width: 390, height: 844 }); await foto(caio, '390-sem-saude');
const cel = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', storageState: await bia.context().storageState() }), t = esperaPronta(await cel.newPage()); await abre(t);
await t.touchscreen.tap(...await ponto(t, 4)); confere('12 toque escolhe o mês', await mes(t), 4); const cdp = await cel.newCDPSession(t), dedo = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.length ? [{ x: p[0], y: p[1] }] : [] });
const [tx, ty] = await ponto(t, 4), [tx2] = await ponto(t, 8); await dedo('touchStart', tx, ty); for (let i = 1; i <= 10; i++) await dedo('touchMove', tx + ((tx2 - tx) * i) / 10, ty); confere('12 arrastar com o dedo acompanha', await mes(t), 8); await dedo('touchEnd');
const [rx, ry] = await ponto(t, 2), rolou = await t.evaluate(() => scrollY); await dedo('touchStart', rx, ry); confere('12 encostar o dedo ainda não troca', await mes(t), 8); for (let i = 1; i <= 12; i++) { await dedo('touchMove', rx, ry - i * 15); await t.waitForTimeout(16); } await dedo('touchEnd'); await t.waitForTimeout(300);
confere('12 rolar a página pela faixa não troca o mês', [await t.evaluate(() => scrollY) > rolou, await mes(t)].join(), 'true,8'); await cel.close();
await db.$disconnect(); await fim(b, errors);
