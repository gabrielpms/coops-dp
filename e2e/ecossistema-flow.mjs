// Ecossistema: produto, os 8 decks, carta em foco, filtros, edição, remoção, ligar e desligar deck, rascunho, permissões, "N novas" e 390 px.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? process.env.APP_URL ?? 'http://localhost:3000';
const S = process.env.SHOTS ?? '/tmp/coops-ecossistema-';
const b = await chromium.launch(); const errors = []; let falhas = 0;
const ok = (nome, passou, extra = '') => { if (!passou) falhas++; console.log(`${nome}: ${passou}${passou ? '' : ` ← FALHOU ${extra}`}`); };
const mk = async (viewport = { width: 1280, height: 900 }) => { const p = await (await b.newContext({ viewport })).newPage(); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push('console ' + m.text()); }); return p; };
const call = (p, method, url, body) => p.evaluate(async ([m, u, bd]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: bd ? JSON.stringify(bd) : undefined }); return { status: r.status, data: await r.json().catch(() => null) }; }, [method, url, body]);
const stamp = Date.now(), senha = 'senha-forte-123', icEmail = `eco-ic${stamp}@x.com`;
const card = '.coops-wz-card:not([inert])', sheet = 'section[role=dialog]', modal = 'div[role=dialog]', txt = async (l) => { await l.waitFor(); return (await l.innerText()).replace(/\s+/g, ' '); };

// ---- preparo
const p = await mk(); const dialogs = []; let aceitar = true; p.on('dialog', (d) => { dialogs.push(d.message()); return aceitar ? d.accept() : d.dismiss(); });
await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', 'Marina Gestora'); await p.fill('#cad-email', `eco-m${stamp}@x.com`); await p.fill('#cad-senha', senha); await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso');
const pr = (await call(p, 'POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'] })).data.project.id;
await call(p, 'POST', `/api/projects/${pr}/members`, { name: 'Joana Reis', email: icEmail, password: senha });
const eco = `${BASE}/p/${pr}/ecossistema`, next = async (n = 1) => { for (let i = 0; i < n; i++) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(600); } };

// ---- estado vazio e primeiro produto
await p.goto(`${BASE}/p/${pr}/iniciativas`); await p.click('nav[aria-label="Áreas do projeto"] a:text-is("Ecossistema")'); await p.waitForURL('**/ecossistema'); await p.waitForSelector('text=O ecossistema ainda está vazio');
ok('aba ativa', await p.locator('nav a[aria-current=page]:text-is("Ecossistema")').isVisible());
await p.click('button:text-is("Cadastrar o primeiro produto")'); await p.waitForSelector(sheet); await p.click('button:text-is("Próxima")');
ok('nome obrigatório', await p.locator('text=Escreva o nome do produto para seguir.').isVisible());
await p.fill('[aria-label="Nome do produto"]', 'Nimbo Conta'); const rascunho = p.waitForResponse((r) => r.url().includes('/api/drafts') && (r.request().postData() ?? '').includes('primeira conta')); await p.fill('#eco-frase', 'A conta digital para quem abre a primeira conta.'); await rascunho;
await p.keyboard.press('Escape'); await p.waitForSelector(sheet, { state: 'detached' }); await p.waitForLoadState('networkidle'); await p.reload(); await p.waitForLoadState('networkidle'); await p.click('button:text-is("Cadastrar o primeiro produto")');
ok('rascunho do produto retomado', await p.inputValue('[aria-label="Nome do produto"]') === 'Nimbo Conta');
await next(); await p.click('[role=radio]:text-is("Crescimento")'); await p.click('[role=radio]:text-is("Lilás")'); await next();
const deckBtns = p.locator(`${card} [aria-label="Decks do produto"] button`);
for (let i = 0; i < 8; i++) await deckBtns.nth(i).click();
await p.click('button:text-is("Próxima")'); ok('pelo menos um deck', await p.locator('text=Ligue pelo menos um deck para seguir.').isVisible());
for (let i = 0; i < 8; i++) await deckBtns.nth(i).click();
await next(); ok('resumo do produto', /PRODUTO · CRESCIMENTO Nimbo Conta .* 8 DECKS/.test(await txt(p.locator(card))));
await p.click('button:text-is("Criar produto")'); await p.waitForSelector('a[aria-label="Abrir o produto Nimbo Conta, 0 cartas"]');
ok('produto novo com selo', await p.locator('.coops-nbadge:has-text("NOVO PRODUTO")').count() === 1); await p.waitForTimeout(1100);
await p.click('a[aria-label^="Abrir o produto Nimbo Conta"]'); await p.waitForURL(/ecossistema\/[0-9a-f-]{36}$/); const pid = p.url().split('/').pop();

// ---- os 8 decks: campos próprios e o que a carta mostra
const DECKS = [
  ['visao', 'Carta de visão', { tipo: 'Estratégia', titulo: 'Ganhar no primeiro mês' }, /VISÃO · ESTRATÉGIA Ganhar no primeiro mês .*Ciclo /, 'EM DETALHE'],
  ['desafios', 'Desafio', { tipo: 'Gap', titulo: 'Não sabemos por que a pessoa some', nivel: 'Alto' }, /IMPACTO ALTO DESAFIO · GAP .* Gap · falta cobrir/, 'O QUE ESTÁ ACONTECENDO'],
  ['apostas', 'Aposta', { tipo: 'Validando', titulo: 'Tutorial em 3 cartas', nivel: 'Alta' }, /CONFIANÇA ALTA APOSTA · VALIDANDO/, 'HIPÓTESE'],
  ['features', 'Recurso', { tipo: 'Em uso', titulo: 'Cartão virtual', valor: '64% usam' }, /64% USAM RECURSO · EM USO/, 'O QUE RESOLVE'],
  ['dims', 'Dimensão', { sugestao: 'Confiança', titulo: 'Confiança', notas: ['3', '5'] }, /DIMENSÃO Confiança .*Hoje 3 de 5 · alvo 5 de 5/, 'POR QUE IMPORTA'],
  ['indicadores', 'Indicador', { tipo: 'Semanal', titulo: 'Ativação em 7 dias', valor: '42%', meta: '55%', direcao: 'Subindo' }, /42% META 55% INDICADOR Ativação em 7 dias .*Semanal · meta 55%/, 'COMO É CALCULADO'],
  ['experimentos', 'Experimento', { tipo: 'Rodando', titulo: 'Selfie com guia de luz', valor: 'Conclusão do cadastro' }, /EXPERIMENTO · RODANDO .*Métrica: Conclusão do cadastro/, 'HIPÓTESE E RESULTADO'],
  ['insights', 'Insight', { tipo: 'Dados', titulo: 'Quem usa o cartão fica 2x mais' }, /INSIGHT · DADOS/, 'EVIDÊNCIA'],
];
for (const [id, add, f, face, rotulo] of DECKS) {
  await p.goto(`${eco}/${pid}/${id}`); await p.click(`button:text-is("+ ${add}")`); await p.waitForSelector(sheet);
  if (f.tipo) await p.click(`${card} [role=radio]:text-is("${f.tipo}")`);
  if (f.sugestao) await p.click(`${card} [role=radio]:text-is("${f.sugestao}")`); else await p.fill('#eco-titulo', f.titulo);
  await next(); await p.fill(`${card} textarea`, `Detalhe de ${id}.`);
  if (f.nivel) await p.click(`${card} [role=radio]:text-is("${f.nivel}")`);
  if (f.valor) await p.fill('#eco-value', f.valor);
  if (f.meta) await p.fill('#eco-target', f.meta);
  const grupo = p.locator(`${card} [role=radiogroup][aria-label="ELE MELHORA"]`), opcoes = grupo.locator('[role=radio]');
  if (!f.direcao) ok(`${id}: não pergunta a direção`, await opcoes.count() === 0);
  else {
    const aviso = p.locator(`${card} >> text=Diga se ele melhora subindo ou caindo para seguir.`);
    ok('direção: nada vem marcado', (await opcoes.allInnerTexts()).join() === 'Subindo,Caindo' && await opcoes.and(p.locator('[aria-checked=true]')).count() === 0 && await aviso.count() === 0 && await grupo.getAttribute('aria-invalid') !== 'true');
    await next(); ok('direção obrigatória pelo botão', await aviso.isVisible() && await grupo.getAttribute('aria-invalid') === 'true' && await p.locator('text=Escreva nome do indicador para seguir.').count() === 0);
    await p.click(`button[aria-label="Ir para a pergunta 1"]`); await p.waitForTimeout(600); await p.click(`button[aria-label="Ir para a pergunta 3"]`); await p.waitForTimeout(600);
    ok('direção obrigatória pelos traços', await aviso.isVisible() && await p.inputValue('#eco-value') === f.valor); await p.screenshot({ path: S + '4-direcao.png' });
    await opcoes.filter({ hasText: f.direcao }).focus(); await p.keyboard.press('Space'); ok('direção escolhida pelo teclado', await aviso.count() === 0 && await grupo.getAttribute('aria-invalid') !== 'true' && await opcoes.and(p.locator('[aria-checked=true]')).innerText() === f.direcao);
  }
  if (f.notas) for (const i of [0, 1]) await p.locator(`${card} [role=radiogroup]`).nth(i).locator(`button:text-is("${f.notas[i]}")`).click();
  await next(); await p.click('button:text-is("Colocar no deck")');
  const c = p.locator(`[data-card-id][aria-label$="${f.titulo}"]`); await c.waitFor(); await p.waitForTimeout(1400); await p.reload(); await c.waitFor();
  const t = await txt(c); ok(`${id}: carta salva e mantida`, face.test(t), t);
  await c.click(); await p.waitForSelector(modal); const m = await txt(p.locator(modal));
  ok(`${id}: carta em foco`, m.includes(rotulo) && m.includes(`Detalhe de ${id}.`) && m.includes('Produto Nimbo Conta') && (id !== 'indicadores' || m.includes('Falta subir de 42% para 55% 76% da meta do ciclo') && m.includes('Melhora Subindo')) && (id !== 'dims' || m.includes('Hoje 3 · alvo 5 · faltam 2 pontos')), m);
}

// ---- direção do indicador: o que cai, com rascunho retomado, e o que já existia sem direção
const convite = 'Diga se ele melhora subindo ou caindo em Editar carta.', barra = (pg) => pg.locator(`${modal} .eco-prog`).evaluateAll((l) => l.map((e) => e.style.width).join());
const abrir = async (pg, titulo) => { await pg.goto(`${eco}/${pid}/indicadores`); await pg.locator(`[data-card-id][aria-label$="${titulo}"]`).click(); await pg.waitForSelector(modal); await pg.waitForTimeout(600); return txt(pg.locator(modal)); };
await p.goto(`${eco}/${pid}/indicadores`); await p.click('button:text-is("+ Indicador")'); await p.fill('#eco-titulo', 'Contas canceladas'); await next(); await p.fill('#eco-value', '8%'); await p.fill('#eco-target', '5%');
const guardado = p.waitForResponse((r) => r.url().includes('/api/drafts') && (r.request().postData() ?? '').includes('"cai"')); await p.click(`${card} [role=radio]:text-is("Caindo")`); await guardado;
await p.keyboard.press('Escape'); await p.waitForSelector(sheet, { state: 'detached' }); await p.waitForLoadState('networkidle'); await p.reload(); await p.waitForLoadState('networkidle'); await p.click('button:text-is("+ Indicador")');
ok('direção volta no rascunho', await p.locator(`${card} [role=radio]:text-is("Caindo")`).getAttribute('aria-checked') === 'true');
await next(); ok('resumo diz que melhora caindo', (await txt(p.locator(card))).includes('Diário · melhora caindo · meta 5%')); await p.click('button:text-is("Colocar no deck")'); await p.waitForSelector('[data-card-id][aria-label$="Contas canceladas"]'); await p.waitForTimeout(1400);
let ind = await abrir(p, 'Contas canceladas'); ok('caindo: 8% com meta 5%', ind.includes('Falta cair de 8% para 5%') && !ind.includes('da meta do ciclo') && ind.includes('Melhora Caindo') && !ind.includes(convite) && await barra(p) === '63%', ind); await p.screenshot({ path: S + '5-caindo.png' });
await p.click('button:text-is("Editar carta")'); await next(); await p.fill('#eco-value', '3%'); await next(); await p.click('button:text-is("Salvar carta")'); await p.waitForSelector(sheet, { state: 'detached' });
ind = await abrir(p, 'Contas canceladas'); ok('caindo: 3% bate a meta, e a edição mantém a direção', ind.includes('Meta atingida') && ind.includes('Melhora Caindo') && await barra(p) === '100%', ind);
await call(p, 'POST', `/api/products/${pid}/cards`, { deck: 'indicadores', kind: 'Mensal', title: 'Indicador antigo', value: '3%', target: '5%' });
ind = await abrir(p, 'Indicador antigo'); ok('sem direção: leitura de antes e convite ao manager', ind.includes('60% da meta do ciclo') && !ind.includes('Falta') && !ind.includes('Melhora ') && ind.includes(convite) && await barra(p) === '60%', ind);
await p.click('button:text-is("Editar carta")'); await next(2); await p.click('button:text-is("Salvar carta")'); await p.waitForSelector(sheet, { state: 'detached' });
ind = await abrir(p, 'Indicador antigo'); ok('sem direção: editar sem escolher não perde nada', ind.includes('60% da meta do ciclo') && ind.includes(convite), ind);

// ---- resumo das pilhas e totais nas três telas
for (const x of [{ kind: 'Validando', title: 'Pix agendado' }, { kind: 'Em aberto', title: 'Cashback' }, { kind: 'Perdemos', title: 'Convite de amigos' }]) await call(p, 'POST', `/api/products/${pid}/cards`, { deck: 'apostas', level: 'Média', ...x });
await p.goto(`${eco}/${pid}`); const pile = p.locator('[data-pile=apostas]');
ok('pilha: total e tipos', /04 CARTAS .* 2 validando · 1 perdemos/.test(await txt(pile)), await txt(pile));
ok('total no produto', (await txt(p.locator('section.coops-mban'))).includes('13 cartas 08 decks'));
await p.goto(eco); ok('totais na lista', (await txt(p.locator('section.coops-mban'))).includes('01 produto 13 cartas 03 apostas em jogo')); await p.screenshot({ path: S + '1-produtos.png' });

// ---- filtro e passagem pelas cartas
await p.goto(`${eco}/${pid}/apostas`); const filtros = p.locator('[aria-label="Filtrar cartas"] button');
ok('filtros só com tipos usados', (await filtros.allInnerTexts()).join(' | ') === 'Todas · 4 | Em aberto · 1 | Validando · 2 | Perdemos · 1', (await filtros.allInnerTexts()).join(' | '));
await p.click('[aria-label="Filtrar cartas"] button:has-text("Validando")'); await p.locator('[data-card-id]').first().click(); await p.waitForSelector(modal); await p.waitForTimeout(500);
const topo = () => txt(p.locator('.eco-fx-top')), setas = () => p.locator('.eco-fx-top .tw-calnav:enabled').count(), proxima = '[aria-label="Próxima carta"]';
await p.click(proxima); ok('próxima respeita o filtro', /APOSTA 2 DE 2/.test(await topo()) && await setas() === 2, await topo());
await p.click(proxima); ok('da última, a próxima é a primeira, e as setas continuam à vista', /1 DE 2/.test(await topo()) && await setas() === 2); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(100); ok('a seta do teclado também dá a volta', /2 DE 2/.test(await topo()));
await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(100); ok('seta do teclado volta', /1 DE 2/.test(await topo())); ok('a barra tem só Editar carta', (await p.locator('.coops-fx-foot button').allInnerTexts()).join() === 'Editar carta'); await p.screenshot({ path: S + '2-foco.png' });
await p.click(proxima); await p.waitForTimeout(100); await p.keyboard.press('Escape'); await p.waitForSelector(modal, { state: 'detached' }); ok('fechar devolve o foco à carta que estava à vista', await p.locator('[data-card-id]').nth(1).evaluate((e) => e === document.activeElement || e.contains(document.activeElement)).catch(() => false));
await p.locator('[data-card-id]').first().click(); await p.waitForSelector(modal); await p.waitForTimeout(500); await p.mouse.click(10, 10); await p.waitForSelector(modal, { state: 'detached' });
await p.locator('[data-card-id]').first().click(); await p.click(`${modal} [aria-label=Fechar]`); await p.waitForSelector(modal, { state: 'detached' }); ok('Esc, clique fora e Fechar fecham', true);

// ---- editar e remover carta
await p.locator('[data-card-id][aria-label$="Pix agendado"]').click(); await p.click('button:text-is("Editar carta")'); await p.waitForSelector(sheet);
ok('editar: só a sheet, na 1ª pergunta e preenchida', await p.locator('[role=dialog]').count() === 1 && await p.inputValue('#eco-titulo') === 'Pix agendado' && await p.locator(`${card}:has-text("PERGUNTA 1 DE 2")`).count() === 1);
await p.fill('#eco-titulo', 'Pix agendado na conversa'); await next(2); await p.click('button:text-is("Salvar carta")'); await p.waitForSelector('[data-card-id][aria-label$="Pix agendado na conversa"]'); await p.reload(); ok('edição mantida', await p.locator('[data-card-id][aria-label$="Pix agendado na conversa"]').waitFor().then(() => true, () => false));
const remover = async () => { await p.locator('[data-card-id][aria-label$="Cashback"]').click(); await p.click('button:text-is("Editar carta")'); await next(2); await p.click('button:text-is("Remover esta carta")'); };
aceitar = false; await remover(); await p.waitForTimeout(300); ok('remover pede confirmação e dá para desistir', dialogs.at(-1) === 'Remover a carta "Cashback"?' && await p.locator(sheet).count() === 1); await p.keyboard.press('Escape');
aceitar = true; await remover(); await p.waitForSelector('[data-card-id][aria-label$="Cashback"]', { state: 'detached' }); await p.reload(); await p.waitForSelector('[data-card-id]'); ok('carta removida', await p.locator('[data-card-id]').count() === 3);

// ---- desligar e religar um deck
await p.goto(`${eco}/${pid}`); await p.click('button:text-is("Editar produto")'); await next(2); await p.click(`${card} button:has-text("Apostas")`); await next(); await p.click('button:text-is("Salvar produto")'); await p.waitForSelector('[data-pile=apostas]', { state: 'detached' });
ok('deck desligado sai e avisa', await p.locator('text=Desligados: Apostas').isVisible() && (await txt(p.locator('section.coops-mban'))).includes('09 cartas 07 decks'));
ok('API recusa carta em deck desligado', (await call(p, 'POST', `/api/products/${pid}/cards`, { deck: 'apostas', kind: 'Validando', level: 'Alta', title: 'x' })).status === 400);
await p.click('button:has-text("Ligar deck")'); await p.click(`${card} button:has-text("Apostas")`); await next(); await p.click('button:text-is("Salvar produto")'); await p.waitForSelector('[data-pile=apostas]'); ok('religar traz as cartas', (await txt(p.locator('[data-pile=apostas]'))).includes('03 CARTAS'));

// ---- IC: vê tudo, não edita; "N novas"
const q = await mk(); await q.goto(BASE + '/entrar'); await q.fill('#ent-email', icEmail); await q.fill('#ent-senha', senha); await q.click('button[type=submit]'); await q.waitForURL('**/nova-senha*'); await q.fill('#ns-senha', senha + '-so-minha'); await q.click('button[type=submit]'); await q.waitForURL('**/hub');
await q.goto(eco); await q.waitForSelector('a[aria-label^="Abrir o produto"]'); const acoes = 'button:text-matches("^\\\\+ |Editar|Novo produto|Ligar deck|Remover")'; let semAcao = await q.locator(acoes).count() === 0;
await q.goto(`${eco}/${pid}`); await q.waitForSelector('[data-pile]'); semAcao &&= await q.locator(acoes).count() === 0;
for (const [id] of DECKS) { await q.goto(`${eco}/${pid}/${id}`); const vista = q.waitForResponse((r) => r.url().endsWith(`/${id}/seen`)).catch(() => null); await q.locator('[data-card-id]').first().click(); await q.waitForSelector(modal); semAcao &&= await q.locator(acoes).count() === 0 && await q.locator('text=Só o manager edita').isVisible() && await q.locator('.coops-fx-foot').count() === 0; await vista; }
ok('IC vê as três telas e os 8 decks sem ações', semAcao);
ind = await abrir(q, 'Indicador antigo'); ok('IC não vê o convite', ind.includes('60% da meta do ciclo') && !ind.includes(convite), ind);
await abrir(p, 'Indicador antigo'); await p.click('button:text-is("Editar carta")'); await next(); await p.click(`${card} [role=radio]:text-is("Caindo")`); await next(); await p.click('button:text-is("Salvar carta")'); await p.waitForSelector(sheet, { state: 'detached' });
await p.locator('[data-card-id][aria-label$="Indicador antigo"]').click(); await p.waitForSelector(modal); ind = await txt(p.locator(modal)); ok('escolher a direção troca o progresso na hora', ind.includes('Meta atingida') && !ind.includes(convite), ind);
const insights = { deck: 'insights', kind: 'Pesquisa' }; const cid = (await call(p, 'POST', `/api/products/${pid}/cards`, { ...insights, title: 'Nova 1' })).data.card.id; await call(p, 'POST', `/api/products/${pid}/cards`, { ...insights, title: 'Nova 2' });
const produto = { name: 'X', tagline: '', stage: 'Descoberta', color: 'azul', decks: ['visao'] }, carta = { ...insights, title: 'x' };
const rotas = [['POST', `/api/projects/${pr}/products`, produto], ['PATCH', `/api/products/${pid}`, produto], ['DELETE', `/api/products/${pid}`], ['POST', `/api/products/${pid}/cards`, carta], ['PATCH', `/api/products/${pid}/cards/${cid}`, carta], ['DELETE', `/api/products/${pid}/cards/${cid}`]];
const fora = await mk(); await fora.goto(BASE + '/cadastro'); await fora.fill('#cad-nome', 'Outra Gestora'); await fora.fill('#cad-email', `eco-f${stamp}@x.com`); await fora.fill('#cad-senha', senha); await fora.click('button[type=submit]'); await fora.waitForURL('**/primeiro-acesso');
const semSessao = await mk(); await semSessao.goto(BASE + '/entrar');
for (const [pagina, quem, esperado] of [[q, 'IC', 403], [fora, 'outro projeto', 404], [semSessao, 'sem sessão', 401]]) { const st = []; for (const r of rotas) st.push((await call(pagina, ...r)).status); ok(`API ${quem} recebe ${esperado}`, st.every((s) => s === esperado), st.join()); }
await q.goto(`${eco}/${pid}`); await q.waitForSelector('[data-pile=insights] .coops-nbadge'); ok('IC vê "2 NOVAS"', (await q.innerText('[data-pile=insights] .coops-nbadge')).trim() === '2 NOVAS');
await q.click('[data-pile=insights] a'); await q.waitForSelector('.coops-newtag'); await q.waitForTimeout(700); await q.goto(`${eco}/${pid}`); await q.waitForSelector('[data-pile=insights]'); await q.waitForTimeout(600); ok('selo zera depois de abrir', await q.locator('.coops-nbadge').count() === 0);

// ---- 390 px e remoção do produto
await p.setViewportSize({ width: 390, height: 844 }); const larg = [];
for (const u of ['', `/${pid}`, `/${pid}/indicadores`]) { await p.goto(eco + u); await p.waitForSelector('h1'); larg.push(await p.evaluate(() => document.documentElement.scrollWidth)); }
const medir = async (alvo) => larg.push(await p.evaluate(() => document.documentElement.scrollWidth), await p.locator(alvo).first().evaluate((e) => (e.scrollWidth > e.clientWidth ? 999 : 0)));
await call(p, 'POST', `/api/products/${pid}/cards`, { deck: 'indicadores', kind: 'Mensal', title: 'Tempo de resposta', value: '8 dias', target: '5 dias', direction: 'cai' });
await abrir(p, 'Tempo de resposta'); await medir(modal); await p.screenshot({ path: S + '6-caindo-390.png' }); await p.locator(`${modal} .eco-prog`).scrollIntoViewIfNeeded(); await p.screenshot({ path: S + '7-caindo-390-barra.png' });
await p.goto(`${eco}/${pid}/indicadores`); await p.click('button:text-is("+ Indicador")'); await p.fill('#eco-titulo', 'Teste'); await next(2); await medir(card); await p.locator(`${card} [role=alert]`).scrollIntoViewIfNeeded(); await p.screenshot({ path: S + '8-direcao-390.png' }); await p.keyboard.press('Escape');
ok('390 px sem rolagem horizontal', larg.every((w) => w <= 390), larg.join()); await p.screenshot({ path: S + '3-390.png' });
await p.goto(`${eco}/${pid}`); await p.click('button:text-is("Editar produto")'); await next(3); await p.click('button:text-is("Remover este produto")'); await p.waitForURL('**/ecossistema'); await p.waitForSelector('text=O ecossistema ainda está vazio');
ok('produto removido com confirmação', dialogs.at(-1) === 'Remover o produto Nimbo Conta? As cartas dele saem junto.');
console.log('ERROS:', errors.length ? errors : 'nenhum'); console.log(falhas ? `${falhas} FALHA(S)` : 'TUDO PASSOU'); await b.close(); process.exit(falhas || errors.length ? 1 : 0);
