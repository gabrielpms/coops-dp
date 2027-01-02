// Em 390 px, nenhum controle com menos de 44 px, nenhum texto com menos de 11 px, nada fora da borda (docs/iniciativas/toque-no-celular/especificacao.md).
// Mede as telas paradas e os decks de perguntas, carta por carta. Uma tela nova entra na lista TELAS; um deck novo, na lista DECKS. SHOTS=/tmp/pasta grava as telas.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { esperaPronta } from './apoio/pagina.mjs';
import { pequenos } from './apoio/medidas.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), { confere, fim } = placar();
const BASE = process.env.BASE ?? 'http://localhost:3000', st = Date.now(), SENHA = 'senha-forte-123', b = await chromium.launch(), errors = [], db = new PrismaClient();
const SHEET = 'section[role=dialog]', FOCO = 'div[role=dialog]', LONGO = 'Conta encerrada no mês, dividida pelas contas ativas no primeiro dia, sem contar as que nunca fizeram um pagamento. '.repeat(8).trim();
const aba = async () => { const p = esperaPronta(await (await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage()); p.setDefaultTimeout(20_000); p.on('pageerror', (e) => errors.push(e.message)); return p; };
const api = async (p, method, url, body) => { const r = await p.evaluate(async ([m, u, d]) => { const x = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { ok: x.ok, s: x.status, d: await x.json().catch(() => null) }; }, [method, url, body]); if (!r.ok) throw new Error(`${method} ${url}: ${r.s} ${JSON.stringify(r.d)}`); return r.d; };
const mede = async (p, nome) => { await p.waitForTimeout(350); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${nome.replace(/[^\wÀ-ú]+/g, '-')}.png` }); confere(nome, (await pequenos(p)).join(' | '), ''); };
const CARTA = '.coops-wz-card:not([inert])', naCarta = (p) => p.evaluate(() => [...document.querySelectorAll('.coops-wz-card')].findIndex((c) => !c.inert));
const cadastra = async (p, nome, email) => { await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', nome); await p.fill('#cad-email', email); await p.fill('#cad-senha', SENHA); await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle'); };

// ---------- telas de entrada
const m = await aba();
await m.goto(BASE + '/cadastro'); await mede(m, 'cadastro'); await m.goto(BASE + '/entrar'); await mede(m, 'entrar');
await cadastra(m, 'Marina Duarte', `toque-m${st}@x.com`); await mede(m, 'primeiro acesso');

// ---------- um projeto com uma carta em cada deck
await api(m, 'POST', '/api/projects', { name: 'GrupoFinanceiroNacionalDePagamentos'.repeat(2), segment: 'Fintech', skills: ['Pesquisa'] }); // nome sem espaço, para o hub
const pr = (await api(m, 'POST', '/api/projects', { name: 'Banco Aurora', segment: 'Fintech', skills: ['Pesquisa com usuários', 'Facilitação'] })).project.id, P = `/p/${pr}`;
const ana = (await api(m, 'POST', `/api/projects/${pr}/members`, { name: 'Ana Ribeiro', email: `toque-a${st}@x.com`, password: 'provisoria-123' })).person.id, pes = `${P}/pessoas/${ana}`;
const sq = (await api(m, 'POST', `/api/projects/${pr}/squads`, { name: 'Onboarding', color: '#F5A9D6', members: [{ personId: ana, crown: false }] })).squad.id;
await api(m, 'POST', `/api/projects/${pr}/positions`, { name: 'Designer de serviços', levels: [{ name: 'Júnior', responsibilities: 'Resolve com apoio.' }, { name: 'Pleno', responsibilities: 'Resolve sozinho.' }] });
const prod = (await api(m, 'POST', `/api/projects/${pr}/products`, { name: 'Conta Aurora', tagline: 'A conta de quem começa.', stage: 'Crescimento', color: 'lilas', decks: ['indicadores', 'dims', 'visao', 'desafios', 'apostas', 'features', 'experimentos', 'insights'] })).product.id;
await api(m, 'POST', `/api/products/${prod}/cards`, { deck: 'indicadores', kind: 'Mensal', title: 'Contas canceladas', description: LONGO, value: '8%', target: '5%', direction: 'cai' });
await api(m, 'POST', `/api/products/${prod}/cards`, { deck: 'dims', title: 'Confiança', description: LONGO, scoreNow: 3, scoreTarget: 5 });
const ini = (await api(m, 'POST', `/api/projects/${pr}/initiatives`, { product: 'Conta Aurora', problem: 'A pessoa para na foto do documento.', need: 'Concluir o cadastro na primeira tentativa.' })).initiative.id;
for (const d of await db.agentDoubt.findMany({ where: { initiativeId: ini } })) { await api(m, 'POST', `/api/initiatives/${ini}/doubts/${d.id}/messages`, { text: 'Pessoas abrindo a primeira conta.' }); await api(m, 'POST', `/api/initiatives/${ini}/doubts/${d.id}/resolve`); }
await api(m, 'POST', `/api/initiatives/${ini}/table`);
// um parecer pronto, com um ponto à espera da reanálise
const frente = { titulo: 'Catorze campos obrigatórios em uma tela só', severidade: 'CRITICO', descricao: LONGO, recomendacao: LONGO, tela: '' };
await db.agentRun.create({ data: { initiativeId: ini, createdById: (await db.user.findUniqueOrThrow({ where: { email: `toque-m${st}@x.com` } })).id, source: 'MCP', status: 'DONE', input: { initiative: {}, project: { indicators: [], competitors: [] }, cards: [], doubts: [], attachments: [] }, state: { steps: [], files: {}, results: {
  rotear: { suposicoes: ['Uma tela só'] }, heuristica: { score: 54, resumo: LONGO, achados: [frente, { ...frente, severidade: 'BAIXO' }], funciona: ['O título é claro.'], perguntas: [] }, metricas: { coreAction: 'Concluir o cadastro', confirmada: false, lacunas: [], pontos: [{ tela: '', camada: 'PRODUTO', evento: 'cadastro_enviado', porque: LONGO }] },
  estrategia: { score: 61, problema: { veredito: 'PARCIAL', justificativa: LONGO }, gaps: [frente], cenarios: [], horizontes: {}, dicas: { quick: ['Salvar rascunho'], estruturantes: [] }, provocacoes: [], funciona: [] },
  consolidar: { resumo: LONGO, prioridades: [{ item: 'Dividir o formulário', tipo: 'CORRECAO', frentes: ['heuristica'], impacto: 'ALTO', esforco: 'MEDIO', tela: '' }], proximosPassos: [], momento: 2, recomendacao: LONGO, maiorRisco: '', ferramentas: [] } } } } });
await api(m, 'POST', `/api/initiatives/${ini}/reanalysis`, { runId: (await db.agentRun.findFirstOrThrow({ where: { initiativeId: ini } })).id, point: 'h0', text: LONGO.slice(0, 900) });
await api(m, 'POST', `/api/people/${ana}/events`, { type: 'CHECKIN', title: 'Check-in de janeiro', body: 'Conversa sobre o ciclo.' });

// ---------- a própria pessoa, para ver os decks que só ela edita
const a = await aba(); await a.goto(BASE + '/entrar'); await a.fill('#ent-email', `toque-a${st}@x.com`); await a.fill('#ent-senha', 'provisoria-123'); await a.click('button[type=submit]'); await a.waitForURL('**/nova-senha*'); await a.waitForLoadState('networkidle'); await mede(a, 'nova senha');
await a.fill('#ns-senha', 'so-da-pessoa-123'); await a.click('button[type=submit]'); await a.waitForURL('**/hub');
for (const total of [5, 10, 20]) await api(a, 'POST', `/api/people/${ana}/study`, { type: 'LIVRO', title: `Livro de ${total} blocos`, url: 'https://exemplo.com/livro', total });
await api(a, 'POST', `/api/people/${ana}/journey`, { kind: 'OBJETIVO', title: 'Conduzir uma pesquisa sozinha', signal: 'Duas rodadas sem apoio' });
await api(a, 'POST', `/api/people/${ana}/deliveries`, { title: 'Captura guiada', status: 'ENTREGUE', impact: 'Menos gente desiste na foto.', links: ['https://exemplo.com/painel'] });
await api(a, 'POST', `/api/people/${ana}/powerups`, { type: 'CURSO', name: 'Curso de pesquisa', progress: 0 });

const TELAS = {
  manager: [m, ['/hub', '/admin', '/admin/uso', '/admin/integracoes', `/admin/${pr}`, `/admin/${pr}/usuarios`, `${P}/time`, `${P}/iniciativas`, `${P}/iniciativas/${ini}`, `${P}/iniciativas/${ini}/mesa`, `${P}/iniciativas/${ini}/analise`, ...['prioridades', 'usabilidade', 'metricas', 'estrategia'].map((k) => `${P}/iniciativas/${ini}/analise/${k}`), `${P}/ecossistema`, `${P}/ecossistema/${prod}`, `${P}/ecossistema/${prod}/indicadores`, `${P}/ecossistema/${prod}/dims`,
    `${P}/squads/${sq}`, ...['desafios', 'frentes', 'estrategia', 'indicadores', 'alavancas', 'saude'].map((d) => `${P}/squads/${sq}/${d}`), `${P}/squads/${sq}/ciclos`, pes, ...['skills', 'brain-gym', 'jornada', 'entregas', 'eventos', 'ciclos'].map((d) => `${pes}/${d}`)]],
  pessoa: [a, ['/hub', pes, ...['skills', 'brain-gym', 'jornada', 'entregas', 'eventos', 'saude'].map((d) => `${pes}/${d}`), `${P}/iniciativas`, `${P}/ecossistema/${prod}/indicadores`]],
};
const curto = (u) => u.replace(pes, 'pessoa').replace(P, 'projeto').replace(pr, 'projeto').replace(prod, 'produto').replace(sq, 'squad').replace(ini, 'iniciativa');
await Promise.all(Object.entries(TELAS).map(async ([quem, [p, urls]]) => { for (const u of urls) { await p.goto(BASE + u); confere(`${quem}: ${curto(u)} abriu`, new URL(p.url()).pathname, u); await mede(p, `${quem}: ${curto(u)}`); } }));

// ---------- a carta aberta de indicador e a de dimensão mostram o valor sem rolar, mesmo com descrição longa
for (const [deck, nome] of [['indicadores', 'Contas canceladas'], ['dims', 'Confiança']]) {
  await m.goto(`${BASE}${P}/ecossistema/${prod}/${deck}`); await m.click(`[data-card-id][aria-label$="${nome}"]`); await m.waitForSelector(FOCO); await mede(m, `carta aberta: ${nome}`);
  confere(`${nome}: valor, meta e barra à vista sem rolar`, await m.evaluate(() => { const c = document.querySelector('.eco-fx-v').getBoundingClientRect(), pe = document.querySelector('.coops-fx-foot').getBoundingClientRect(); return document.querySelector('div[role=dialog]').scrollTop === 0 && c.top > 0 && c.bottom <= pe.top; }));
}

// ---------- o parecer: a carta aberta, a folha do contexto e a do pedido
await m.goto(`${BASE}${P}/iniciativas/${ini}/analise/usabilidade`);
for (const [id, botao, nome] of [['h0', 'Pedir a reanálise', 'pedido da reanálise'], ['h0', 'Editar', 'contexto salvo'], ['h1', 'Adicionar contexto', 'contexto novo']]) {
  await m.click(`[data-card-id=${id}]`); await m.waitForSelector(FOCO); await mede(m, `ponto do parecer, antes de ${nome}`);
  await m.click(`.coops-fx-foot button:text-is("${botao}")`); await m.waitForSelector(SHEET); await mede(m, `folha do ${nome}`); await m.keyboard.press('Escape'); await m.waitForSelector(FOCO); await m.keyboard.press('Escape'); await m.waitForSelector(FOCO, { state: 'detached' });
}

// ---------- passar de carta com a descrição longa rolada: a seguinte abre do topo, e o foco fica na carta
await api(m, 'POST', `/api/products/${prod}/cards`, { deck: 'indicadores', kind: 'Mensal', title: 'Contas abertas', description: LONGO, value: '4%', target: '9%', direction: 'sobe' });
await m.goto(`${BASE}${P}/ecossistema/${prod}/indicadores`); await m.locator('[data-card-id]').first().click(); await m.waitForSelector(FOCO); await m.waitForTimeout(500);
for (const [como, passa] of [['Próxima', () => m.click('[aria-label="Próxima carta"]')], ['seta, com o foco em Fechar', async () => { await m.focus(`${FOCO} [aria-label=Fechar]`); await m.keyboard.press('ArrowLeft'); }]]) {
  const antes = await m.locator(`${FOCO} h2`).innerText(), rolou = await m.locator(FOCO).evaluate((e) => { e.scrollTop = 9999; return e.scrollTop > 0; }); await passa(); await m.waitForTimeout(300);
  confere(`${como}: a carta rolava e a seguinte abre do topo, com o foco nela`, await m.evaluate(([f, h, r]) => { const e = document.querySelector(f); return r && e.scrollTop === 0 && e.querySelector('h2').innerText !== h && e.contains(document.activeElement); }, [FOCO, antes, rolou]));
}

// ---------- o que só aparece depois de um toque: entrega aberta, balão de informação e carta que se abre sob o dedo
await a.goto(`${BASE}${pes}/entregas`); await a.click('[aria-label*="Captura guiada"]'); await a.waitForSelector(FOCO); await mede(a, 'entrega aberta');
await a.goto(BASE + pes); const infos = a.locator('.coops-info'); for (let i = 0; i < await infos.count(); i++) { await infos.nth(i).click(); await mede(a, `perfil com o balão ${i + 1} aberto`); await a.keyboard.press('Escape'); }
const pilhas = a.locator('.coops-pile'), np = await pilhas.count(); confere('o perfil tem pilhas', np > 0); for (let i = 0; i < np; i++) { await pilhas.nth(i).hover(); await a.waitForTimeout(500); await mede(a, `perfil com a pilha ${i + 1} sob o dedo`); }

// ---------- decks de perguntas, carta por carta, até o resumo; os botões ficam dentro da tela também em 360 px
const DECKS = [
  [m, `${P}/time`, 'button:has-text("+ Membro")', 'membro'], [m, `${P}/squads/${sq}/alavancas`, 'button:text-is("+ Alavanca")', 'alavanca'], [m, `${P}/squads/${sq}/desafios`, 'button:text-is("+ Desafio")', 'desafio'],
  [m, `${P}/ecossistema`, 'button:text-is("+ Produto")', 'produto'], [m, `${P}/ecossistema/${prod}/indicadores`, 'button:text-is("+ Indicador")', 'indicador'], [m, `/admin/${pr}`, 'button:has-text("+ Posição")', 'posição'], [m, pes, '.pn-tag', 'nível'], [a, `${pes}/entregas`, 'button:text-is("+ Nova entrega")', 'entrega'],
];
await Promise.all([m, a].map(async (quem) => { for (const [p, url, botao, nome] of DECKS) { if (p !== quem) continue;
  await p.goto(BASE + url); if (nome === 'posição') await p.click('[role=tab]:has-text("Posições e níveis")'); await p.locator(botao).first().click(); if (nome === 'nível') await p.click(`${FOCO} button:text-is("Definir posição")`); await p.waitForSelector(SHEET);
  const n = await p.locator('.wz-dots button').count(); let i = 0;
  for (; i < n; i++) {
    await mede(p, `deck de ${nome}, carta ${i + 1} de ${n}`); if (i === n - 1) break;
    // responde o que houver na carta e segue; a carta que não deixa seguir ainda quer uma opção
    for (const campo of await p.locator(`${CARTA} :is(input[type=text], input[type=email], input[type=password], textarea)`).all()) if (!(await campo.inputValue())) await campo.fill((await campo.getAttribute('type')) === 'email' ? `toque-n${st}@x.com` : 'Resposta de teste 123');
    for (const grupo of await p.locator(`${CARTA} [role=radiogroup]`).all()) if (!(await grupo.locator('[aria-checked=true]').count())) await grupo.locator('[role=radio]').first().click();
    for (let t = 0; t < 2 && (await naCarta(p)) === i; t++) { const opcao = p.locator(`${CARTA} [aria-pressed=false]`).first(); if (t && (await opcao.count())) await opcao.click(); await p.click('.wz-nav .coops-btn--primary'); await p.waitForTimeout(250); }
    if ((await naCarta(p)) !== i + 1) break;
  }
  confere(`deck de ${nome}: passou por todas as cartas`, i + 1, n);
  await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(200);
  confere(`deck de ${nome}: botões e traços dentro da tela em 360 px`, await p.evaluate(() => [...document.querySelectorAll('.wz-nav button')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })));
  await p.setViewportSize({ width: 390, height: 844 });
} }));

// ---------- no banner do perfil, a tag de nível e a etiqueta da conversa juntas, e a carta que o nível abre
const nivel = (await db.jobLevel.findFirstOrThrow({ where: { name: 'Júnior', position: { projectId: pr } } })).id; confere('define o nível', (await api(m, 'PUT', `/api/projects/${pr}/people/${ana}/position`, { levelId: nivel })).ok);
for (const [quem, p] of [['manager', m], ['pessoa', a]]) {
  await p.goto(BASE + pes); await mede(p, `${quem}: banner com o nível e a conversa`);
  confere(`${quem}: as duas etiquetas aparecem no banner e não se encostam`, await p.evaluate(() => { const [x, y] = ['.pn-tag', '.hp-tags .yt'].map((s) => document.querySelector(s)?.getBoundingClientRect()); return !!x && !!y && (x.bottom <= y.top || y.bottom <= x.top); }));
  await p.locator('.pn-tag').click(); await p.waitForSelector(FOCO); await mede(p, `${quem}: carta do nível`); await p.keyboard.press('Escape'); await p.waitForSelector(FOCO, { state: 'detached' });
}
await fim(b, errors);
