// Posição e nível no perfil: definir, mudar e tirar, o que cada um lê, as confirmações da Administração e a novidade.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
import { placar } from './apoio/placar.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-pessoa-posicao-';
const b = await chromium.launch(), erros = [], { confere, fim } = placar();
const mk = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opts }); const p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20000); p.on('pageerror', (e) => erros.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]|503|ERR_INTERNET/.test(m.text())) erros.push('console ' + m.text()); }); return p; };
const api = (p, metodo, url, corpo) => p.evaluate(async ([m, u, c]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, ...(c ? { body: JSON.stringify(c) } : {}) }); return { status: r.status, data: await r.json().catch(() => null) }; }, [metodo, url, corpo]);
const stamp = Date.now(), email = (n) => `${n}${stamp}@x.com`;
const entra = async (p, n, senha) => { await p.goto(BASE + '/entrar'); await api(p, 'POST', '/api/auth/login', { email: email(n), password: senha }); };
const CEL = { viewport: { width: 390, height: 844 } };
const linha = (p) => p.locator('.h06 .hp-papel'), tag = (p) => p.locator('.h06 button.pn-tag'), foco = (p) => p.locator('.coops-focus[role=dialog]'), dito = (p) => p.locator('.h06 [role=status]').textContent();
const texto = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();
const carta = (p) => p.locator('.coops-wz-card:not([inert])');
const pausa = (p) => p.waitForTimeout(650);
const clica = async (p, nome) => { await p.locator('[role=dialog]').getByRole('button', { name: nome, exact: true }).click(); await pausa(p); };
const fechou = (p) => p.waitForSelector('[role=dialog]', { state: 'detached' });
const foto = (p, nome) => p.screenshot({ path: `${S}${nome}.png` });
const abre = async (p) => { await tag(p).click(); await foco(p).waitFor(); await pausa(p); };
const fecha = async (p) => { await p.keyboard.press('Escape'); await fechou(p); };
/** Abre a carta em foco, lê tudo (e fotografa) e fecha. */
const detalhe = async (p, nome) => { await abre(p); const t = await texto(foco(p)); if (nome) await foto(p, nome); await fecha(p); return t; };
const ativo = (p) => p.evaluate(() => { const e = document.activeElement; return e?.getAttribute('aria-label') ?? e?.textContent; });
/** Onde cada parte do perfil está na tela: aberta a carta, nada pode mudar. */
const perfilAtras = (p) => p.evaluate(() => JSON.stringify([scrollY, ...[...document.querySelectorAll('.h06, .h06 .pn-tag, .h06 h1, section[aria-label="Power ups"], #mb-decks')].flatMap((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return [x, y, width, height].map(Math.round); })]));
const cabe = (p, raiz) => p.evaluate((r) => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(r)].every((d) => (d.getAttribute('role') !== 'dialog' || d.scrollWidth <= d.clientWidth) && [...d.querySelectorAll('*')].every((e) => e.closest('.pos-said') || (e.getBoundingClientRect().right <= innerWidth + 1 && e.getBoundingClientRect().left >= -1))), raiz);
/** A tag tem 36 px à vista e responde em 48: toca 4,5 px acima e abaixo dela. */
const toque = (p) => tag(p).evaluate((e) => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2; return r.height >= 35.5 && [r.top - 4.5, r.bottom + 4.5].every((y) => document.elementFromPoint(x, y) === e); });
/** Está à vista na carta, entre o título e o pé fixos, sem rolar. */
const aVista = (p, t) => foco(p).evaluate((d, alvo) => { const e = [...d.querySelectorAll('h3')].find((h) => h.textContent === alvo)?.getBoundingClientRect(); return !!e && d.scrollTop === 0 && e.top >= d.querySelector('.pn-head').getBoundingClientRect().bottom && e.bottom <= d.querySelector('.pn-foot').getBoundingClientRect().top; }, t);
/** Botões com menos de 44 px e textos com menos de 11 px dentro do alvo. */
const pequenos = (p, alvo) => p.locator(alvo).evaluate((raiz) => [...raiz.querySelectorAll('button,a')].filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent).concat([...raiz.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent)).join('|'));
const pergunta = async (p, acao, aceita) => { let t = ''; const ouve = (d) => { t = d.message(); void (aceita ? d.accept() : d.dismiss()); }; p.on('dialog', ouve); await acao(); await p.waitForTimeout(300); p.off('dialog', ouve); return t; };

// ---- Projeto, gente e posições
const g = await mk(); await g.goto(BASE + '/cadastro');
await api(g, 'POST', '/api/auth/signup', { name: 'Ana Gestora', email: email('ppa'), password: 'senha-forte-123', role: 'MANAGER' });
const pr = (await api(g, 'POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'] })).data.project.id;
const membro = async (name, n) => (await api(g, 'POST', `/api/projects/${pr}/members`, { name, title: 'Product Designer', email: email(n), password: 'senha-forte-123' })).data.person.id;
const marina = await membro('Marina Duarte', 'ppm'), caio = await membro('Caio Reis', 'ppc');
const perfil = (id) => `${BASE}/p/${pr}/pessoas/${id}`;
const q = await mk(); await entra(q, 'ppm', 'senha-forte-123'); await api(q, 'POST', '/api/me/password', { newPassword: 'so-da-marina-123' });

// ---- Projeto sem posições
await g.goto(perfil(marina));
confere('sem posições: o manager vê o caminho', await texto(linha(g)), 'Product Designer'); confere('… na carta', await detalhe(g), /^PERFIL › PAPEL E NÍVEL Product Designer .* Este projeto ainda não tem posições .* Criar a primeira posição$/);
await foto(g, '0-projeto-sem-posicoes');
await q.goto(perfil(marina)); confere('sem posições: o IC só vê o cargo', await texto(linha(q)), 'Product Designer'); confere('… sem carta nem texto de espera', `${await tag(q).count()} ${/liderança ainda/.test(await q.locator('.h06').innerText())}`, '0 false');
await abre(g); await g.click('a:text-is("Criar a primeira posição")'); await g.waitForURL('**/admin/**aba=posicoes');
confere('"Criar a primeira posição" abre a aba certa', await aparece(g, 'h1:text-is("Posições e níveis")'));
confere('banner conta que a pessoa vê', (await g.content()).includes('As pessoas veem o seu nível e o próximo.'));
await g.goto(`${BASE}/admin/${pr}`); confere('sem o parâmetro, abre em Liderança', await g.locator('[role=tab][aria-selected=true]').innerText(), /^Liderança/);

const LONGO = 'Conduz problemas que atravessam mais de um squad, do entendimento à medição do resultado.\n'.repeat(30).slice(0, 2000).trim();
const nomeMax = 'Product Designer de Plataformas, Pagamentos Internacionais e Ecossistema Abertos'.slice(0, 80);
const RESP = 'Desenha fluxos e telas.\nTesta soluções com usuários.';
const cria = async (name, levels, responsibilities = '') => (await api(g, 'POST', `/api/projects/${pr}/positions`, { name, responsibilities, levels: levels.map(([n, t = '']) => ({ name: n, responsibilities: t })) })).data.position.id;
const pd = await cria('Product Designer', [['Júnior', 'Executa telas e fluxos de uma frente com apoio.'], ['Pleno', 'Conduz uma frente sem acompanhamento próximo, do problema ao handoff.'], ['Sênior', 'Lidera problemas ambíguos de ponta a ponta.']], RESP);
await cria('Design Ops', [['Pleno', 'Organiza ferramentas e rituais.']]); await cria('UX Researcher', [['Júnior'], ['Pleno']]);
await cria(nomeMax, [['Júnior', 'Começa.'], ['Especialista em Sistemas de Design III B'.slice(0, 40), LONGO], ['W'.repeat(40), LONGO]], LONGO);
const doze = await cria('Doze níveis', Array.from({ length: 12 }, (_, k) => [`Degrau ${k + 1}`, `Texto do degrau ${k + 1}.`]));

// ---- Sem posição
await q.goto(perfil(marina)); confere('IC sem posição', await texto(linha(q)), 'Product Designer'); confere('… a carta diz que falta definir, sem ações', await detalhe(q), 'PERFIL › PAPEL E NÍVEL Product Designer A liderança ainda não definiu o seu nível Quando definir, você vê aqui o que falta para o próximo.');
await foto(q, '1-sem-posicao-ic');
confere('a lista de posições não chega ao IC', (await q.content()).includes('UX Researcher'), false);
await g.goto(perfil(marina)); confere('manager sem posição definida', await texto(linha(g)), 'Product Designer Sem nível'); confere('toque de 44 px em "Sem nível"', await toque(g));
await foto(g, '1-sem-posicao-manager');

// ---- Deck: definir
const definir = async (p) => { await abre(p); await foco(p).getByRole('button', { name: 'Definir posição' }).click(); await pausa(p); };
await definir(g);
confere('sem posição atual, não há "Sem posição"', await carta(g).getByRole('radio', { name: 'Sem posição' }).count(), 0);
await clica(g, 'Próxima'); confere('posição obrigatória', await carta(g).locator('[role=alert]').innerText(), 'Escolha a posição para seguir.');
await carta(g).getByRole('radio', { name: 'Product Designer', exact: true }).click(); await foto(g, '2-deck-1'); await clica(g, 'Próxima'); await clica(g, 'Próxima');
confere('nível obrigatório', await carta(g).locator('[role=alert]').innerText(), 'Escolha o nível para seguir.');
await carta(g).getByRole('radio').first().focus(); await g.keyboard.press('ArrowRight');
confere('setas escolhem o nível e o texto aparece', await texto(carta(g)), /O QUE ESTE NÍVEL ENTREGA Conduz uma frente/); await foto(g, '2-deck-2');
await clica(g, 'Próxima'); confere('resumo avisa da novidade', await texto(carta(g)), /Marina recebe uma novidade que não diz qual é o nível\. Vale conversar antes de salvar\. PESSOA Marina Duarte POSIÇÃO Product Designer NÍVEL Pleno/); await foto(g, '2-deck-3');
// falhas: sem rede e recusa do servidor
await g.route('**/position', (r) => r.abort('internetdisconnected')); await clica(g, 'Salvar'); confere('sem rede', await aparece(g, '[role=dialog] >> text=Sem conexão. Tente de novo.')); await g.unroute('**/position');
await g.route('**/position', (r) => r.fulfill({ status: 503, body: 'x' })); await clica(g, 'Salvar'); confere('falha sem texto', await aparece(g, '[role=dialog] >> text=Não deu para salvar. Tente de novo.')); await foto(g, '2-deck-falha'); await g.unroute('**/position');
await gravando(g, '/position', () => g.locator('[role=dialog]').getByRole('button', { name: 'Salvar', exact: true }).click()); await fechou(g);
const PLENO = 'Product Designer, Pleno. Ver detalhes';
confere('salvar leva o foco à tag', await ativo(g), PLENO); confere('anuncia que salvou', await dito(g), 'Posição e nível salvos.');
const ABRE = 'PERFIL › PAPEL E NÍVEL Product Designer, Pleno Nível 2 de 3', FATOS = ' Squad Sem squad Escolher Empresa Sem data de entrada Informar';
const LIDO = ' PRÓXIMO NÍVEL O que falta para Sênior Lidera problemas ambíguos de ponta a ponta. NÍVEL ATUAL O que Pleno entrega Conduz uma frente sem acompanhamento próximo, do problema ao handoff. RESPONSABILIDADES, EM TODOS OS NÍVEIS Desenha fluxos e telas. Testa soluções com usuários. OUTRO NÍVEL 1 Júnior Executa telas e fluxos de uma frente com apoio.';
const COMPLETA = `${ABRE}${FATOS}${LIDO} Mudar nível Só Marina e os managers do projeto veem`;
confere('mostra sem recarregar: a tag', await texto(linha(g)), 'Product Designer Pleno'); confere('… e a carta', await detalhe(g), COMPLETA);
await g.goto(perfil(marina)); confere('continua depois de recarregar: a tag', await texto(linha(g)), 'Product Designer Pleno'); confere('… e a carta', await detalhe(g, '3-carta-manager'), COMPLETA); await foto(g, '3-tag-manager');
confere('a escada tem 3 degraus, 2 cheios', await g.locator('.pn-mini').evaluate((e) => `${e.children.length}/${e.querySelectorAll('[data-on]').length}`), '3/2'); confere('toque de 44 px na tag', await toque(g));
confere('a seção antiga saiu', await g.locator('section[aria-label="Posição e nível"]').count(), 0);
await q.goto(perfil(marina)); confere('a pessoa lê o mesmo, sem ações', await detalhe(q, '3-carta-ic'), `${ABRE}${LIDO} Só você e os managers do projeto veem`); await foto(q, '3-tag-ic');

// ---- A carta em foco: abre pelo teclado, não mexe no perfil atrás, mostra tudo e devolve o foco
const pequena = await mk({ ...CEL, reducedMotion: 'reduce' }); await entra(pequena, 'ppa', 'senha-forte-123'); await pequena.goto(perfil(marina));
for (const [p, t] of [[g, '1280'], [pequena, '390']]) {
  await p.evaluate(() => scrollTo(0, 120)); await p.locator('.h06 h1').evaluate((e) => { e.tabIndex = -1; e.focus({ preventScroll: true }); }); await p.keyboard.press('Tab'); await p.waitForTimeout(600);
  confere(`${t}: Tab chega à tag`, await ativo(p), PLENO); confere(`${t}: foco visível na tag`, await tag(p).evaluate((e) => { const c = getComputedStyle(e); return `${c.outlineStyle} ${parseFloat(c.outlineWidth) >= 2}`; }), 'solid true');
  confere(`${t}: é um gatilho de janela, e não de expandir`, await tag(p).evaluate((e) => `${e.getAttribute('aria-haspopup')} ${e.hasAttribute('aria-expanded')}`), 'dialog false');
  const antes = await perfilAtras(p); confere(`${t}: o perfil está rolado`, JSON.parse(antes)[0] > 0);
  for (const tecla of ['Enter', 'Space']) {
    await p.keyboard.press(tecla); await foco(p).waitFor(); await pausa(p);
    confere(`${t}, ${tecla}: o perfil atrás não muda de lugar`, await perfilAtras(p), antes);
    confere(`${t}, ${tecla}: o foco entra na carta`, await p.evaluate(() => !!document.activeElement?.closest('.coops-focus')));
    confere(`${t}, ${tecla}: próximo e atual à vista sem outro toque`, `${await aVista(p, 'O que falta para Sênior')} ${await aVista(p, 'O que Pleno entrega')}`, 'true true');
    confere(`${t}, ${tecla}: a carta está no body, com nome`, await foco(p).evaluate((e) => `${!e.closest('.h06')} ${e.getAttribute('aria-modal')} ${e.getAttribute('aria-label')}`), 'true true Papel e nível de Marina Duarte');
    confere(`${t}, ${tecla}: nada abre dentro da carta`, await foco(p).locator('[aria-expanded], details').count(), 0);
    await fecha(p); confere(`${t}, ${tecla}: Esc devolve o foco`, await ativo(p), PLENO); confere(`${t}, ${tecla}: e o perfil fica onde estava`, await perfilAtras(p), antes);
  }
  await abre(p); for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => !!document.activeElement?.closest('.coops-focus')))) { confere(`${t}: Tab não sai da carta`, false); break; } }
  await foco(p).getByRole('button', { name: 'Fechar' }).click(); await fechou(p); confere(`${t}: o X devolve o foco`, await ativo(p), PLENO);
  await abre(p); await p.mouse.click(4, 4); await fechou(p); confere(`${t}: tocar fora devolve o foco`, await ativo(p), PLENO); confere(`${t}: a página volta a rolar`, await p.evaluate(() => document.body.style.overflow), '');
  await abre(p); confere(`${t}: alvos e textos na carta`, await pequenos(p, '.coops-focus'), ''); confere(`${t}: cabe`, await cabe(p, '.coops-focus, .h06 .hp-tags')); await foto(p, `3-carta-${t}`); await fecha(p);
}
// Objetivos do ciclo: a conta, no singular e no plural, e o caminho
const objetivo = (title) => api(g, 'POST', `/api/people/${marina}/journey`, { kind: 'OBJETIVO', title, activities: [{ title: 'Conduzir um teste', signal: 'Relatório publicado' }] });
const ob = await objetivo('Conduzir pesquisas'); if (ob.status !== 201) throw new Error(`objetivo: ${JSON.stringify(ob)}`);
await api(g, 'POST', `/api/people/${marina}/journey`, { kind: 'FOCO', title: 'Pesquisa', levelFrom: 2, levelTo: 3 });
await g.goto(perfil(marina)); confere('um objetivo, e o foco não conta', await detalhe(g), / 1 objetivo na Jornada → Mudar nível Só Marina/);
await objetivo('Medir resultados'); await g.goto(perfil(marina)); await q.goto(perfil(marina)); confere('dois objetivos', await detalhe(g), / 2 objetivos na Jornada → Mudar nível Só Marina/); confere('a pessoa vê o mesmo link', await detalhe(q), / 2 objetivos na Jornada → Só você/);
await abre(q); await foco(q).getByRole('link', { name: '2 objetivos na Jornada' }).click(); await q.waitForURL('**/jornada'); confere('o link leva à Jornada', new URL(q.url()).pathname, `/p/${pr}/pessoas/${marina}/jornada`);
await g.goto(perfil(caio)); confere('pessoa sem posição: a carta não mostra nível nem "quem vê"', /NÍVEL ATUAL|managers do projeto veem/.test(await detalhe(g)), false); await g.goto(perfil(marina));

const nov = (await api(q, 'GET', '/api/notifications')).data; confere('novidade sem o nome do nível', JSON.stringify(nov), /atualizou a sua posição e o seu nível/); confere('… nem da posição', /Product Designer|Pleno/.test(JSON.stringify(nov)), false);
await q.locator('button[aria-label^="Novidades"]').first().click(); await q.waitForTimeout(900); await foto(q, '4-novidade');
await q.locator('a:has-text("atualizou a sua posição")').click(); await q.waitForURL((u) => u.pathname.endsWith(marina), { timeout: 15000 }).catch(() => {}); await q.waitForLoadState('networkidle'); confere('novidade leva ao perfil', new URL(q.url()).pathname, `/p/${pr}/pessoas/${marina}`);

/** Da carta para o deck: uma janela por vez. */
const mudar = async (p) => { await abre(p); await foco(p).getByRole('button', { name: 'Mudar nível e posição' }).click(); await pausa(p); };
// ---- Mudar: marcado, trocar desmarca, "Sem posição" pula o nível
await mudar(g); confere('a carta sai e o deck entra', `${await foco(g).count()} ${await g.locator('[role=dialog]').count()}`, '0 1');
confere('abre com a posição marcada', await carta(g).locator('[aria-checked=true]').innerText(), /Product Designer/); await clica(g, 'Próxima'); confere('e com o nível', await carta(g).locator('[aria-checked=true]').innerText(), /2\. Pleno/);
await clica(g, 'Próxima'); confere('mesmo nível: não avisa', await texto(carta(g)), /Marina já está neste nível\. Salvar não envia aviso\./); await clica(g, 'Ir para a pergunta 1');
await carta(g).getByRole('radio', { name: 'Design Ops' }).click(); await carta(g).getByRole('radio', { name: 'Product Designer', exact: true }).click(); await clica(g, 'Próxima');
confere('trocar e voltar desmarca o nível', await carta(g).locator('[aria-checked=true]').count(), 0); await clica(g, 'Voltar');
await carta(g).getByRole('radio', { name: 'Sem posição' }).click(); await clica(g, 'Próxima');
confere('"Sem posição" vai ao resumo', await texto(carta(g)), /Marina fica sem posição e sem nível\. Não enviamos aviso\..*Sem posição.*Sem nível/);
await clica(g, 'Ir para a pergunta 2'); confere('marcador 2 desvia para a 1', await texto(carta(g)), /Qual é a posição de Marina/); await clica(g, 'Ir para a pergunta 2'); await clica(g, 'Voltar'); confere('"Voltar" vai à 1', await texto(carta(g)), /Qual é a posição de Marina/);
await g.keyboard.press('Escape'); await fechou(g); confere('cancelar leva o foco à tag', await ativo(g), PLENO); confere('… sem reabrir a carta', await foco(g).count(), 0);
await mudar(g); await carta(g).getByRole('radio', { name: 'Sem posição' }).click(); await clica(g, 'Próxima');
await g.locator('[role=dialog]').getByRole('button', { name: 'Tirar posição' }).click(); await fechou(g);
confere('tirar: linha e anúncio', `${await texto(linha(g))} · ${await dito(g)}`, 'Product Designer Sem nível · Posição tirada.'); confere('foco na tag', await ativo(g), 'Product Designer, sem nível. Ver detalhes');

// ---- Outros estados
/** Define pelo deck e mostra o perfil. */
const define = async (pessoa, pos, nivel) => {
  await g.goto(perfil(pessoa)); { await abre(g); await foco(g).getByRole('button', { name: /^(Mudar nível e posição|Escolher nível|Definir posição)$/ }).click(); await pausa(g); if (/Em que nível/.test(await texto(carta(g)))) await clica(g, 'Voltar'); } await pausa(g);
  await carta(g).getByRole('radio', { name: pos, exact: true }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio', { name: nivel, ...(typeof nivel === 'string' && { exact: true }) }).click(); await clica(g, 'Próxima');
  await gravando(g, '/position', () => g.locator('[role=dialog]').getByRole('button', { name: 'Salvar', exact: true }).click()); await fechou(g); await g.goto(perfil(pessoa)); await q.goto(perfil(marina));
};
await define(marina, 'Product Designer', /Sênior/); const alto = await detalhe(g, '5-nivel-mais-alto'); confere('nível mais alto', alto, /^PERFIL › PAPEL E NÍVEL Product Designer, Sênior Nível 3 de 3 .* NÍVEL ATUAL O que Sênior entrega Lidera .* É o nível mais alto desta posição\. RESPONSABILIDADES.* OUTROS NÍVEIS 1 Júnior .* 2 Pleno /); confere('… sem próximo', /PRÓXIMO|O que falta/.test(alto), false);
await define(marina, 'Design Ops', /Pleno/); confere('nível único, sem rótulos soltos', await detalhe(g, '5-nivel-unico'), `PERFIL › PAPEL E NÍVEL Product Designer, Pleno Posição: Design Ops${FATOS} NÍVEL ATUAL O que Pleno entrega Organiza ferramentas e rituais. É o único nível desta posição. 2 objetivos na Jornada → Mudar nível Só Marina e os managers do projeto veem`); confere('… sem a escada na tag', await g.locator('.pn-mini').count(), 0);
await define(marina, 'UX Researcher', /Júnior/); confere('sem descrição, com um caminho só', await detalhe(g, '5-sem-descricao'), /O que falta para Pleno Sem descrição ainda\. Descrever na Administração → NÍVEL ATUAL O que Júnior entrega Sem descrição ainda\. 2 objetivos/);
confere('IC sem descrição não vê o caminho', /Administração/.test(await detalhe(q)), false);
await define(marina, 'Doze níveis', '5. Degrau 5'); const dozes = await detalhe(g, '5-doze-niveis'); confere('doze níveis: sem escada, com o próximo no topo', `${await g.locator('.pn-mini').count()} ${dozes}`, /^0 PERFIL › PAPEL E NÍVEL Product Designer, Degrau 5 Posição: Doze níveis · nível 5 de 12 .* PRÓXIMO NÍVEL O que falta para Degrau 6 .* NÍVEL ATUAL O que Degrau 5 entrega .* OUTROS NÍVEIS 1 Degrau 1 .* 12 Degrau 12 Texto do degrau 12\./);
await api(g, 'DELETE', `/api/projects/${pr}/positions/${doze}`); await define(marina, 'UX Researcher', /Júnior/); await abre(g);
await g.click('a:has-text("Descrever na Administração")'); await g.waitForURL('**aba=posicoes'); confere('… que leva à aba', await aparece(g, 'h1:text-is("Posições e níveis")'));

// ---- No limite, em 1280 e 390
await define(marina, nomeMax, /Especialista/); const c = await mk({ ...CEL, reducedMotion: 'reduce' }); await entra(c, 'ppa', 'senha-forte-123'); await c.goto(perfil(marina));
for (const [p, t] of [[g, '1280'], [c, '390']]) {
  confere(`limite: a tag cabe em ${t}`, await cabe(p, '.h06 .hp-tags') && await tag(p).evaluate((e) => [...e.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= e.getBoundingClientRect().right))); confere(`limite: o nível inteiro no título da carta em ${t}`, await detalhe(p), /^PERFIL › PAPEL E NÍVEL Product Designer, Especialista em Sistemas de Design III B Posição: /); await foto(p, `6-limite-tag-${t}`);
  await abre(p); confere(`limite: a carta cabe em ${t}`, await cabe(p, '.coops-focus')); confere(`limite: alvos e textos em ${t}`, await pequenos(p, '.coops-focus'), ''); confere(`limite: o que falta à vista em ${t}`, await aVista(p, `O que falta para ${'W'.repeat(40)}`));
  const t2 = await texto(foco(p)); confere(`limite: os três textos inteiros em ${t}`, t2.split(LONGO.replace(/\s+/g, ' ')).length - 1, 3); confere(`limite: a carta rola em ${t}`, await foco(p).evaluate((e) => { const antes = e.scrollHeight > e.clientHeight + 300; e.scrollTop = e.scrollHeight; return antes && e.scrollTop > 300; }));
  confere(`limite: título e pé ficam à vista no fim, em ${t}`, await foco(p).evaluate((d) => { const c = d.getBoundingClientRect(), h = d.querySelector('.pn-head').getBoundingClientRect(), f = d.querySelector('.pn-foot').getBoundingClientRect(), u = [...d.querySelectorAll('.pn-list li')].at(-1).getBoundingClientRect(); return h.top >= c.top && f.bottom <= c.bottom && u.bottom <= f.top + 1 && u.top >= h.bottom - 1; })); await foto(p, `6-limite-fim-${t}`); await fecha(p);
}
await mudar(c); confere('390: deck sem rolagem lateral', await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('[role=dialog]').scrollLeft === 0)); confere('390: alvos do deck', await c.locator('.coops-wz-card:not([inert]) button, .wz-nav button').evaluateAll((l) => l.filter((e) => e.getBoundingClientRect().height < 43.5).length), 0); await foto(c, '6-limite-deck-1-390'); await clica(c, 'Próxima'); await foto(c, '6-limite-deck-2-390'); await clica(c, 'Próxima'); await foto(c, '6-limite-deck-3-390'); await c.keyboard.press('Escape'); await fechou(c);

// ---- Administração: confirmações com contagem
await define(marina, 'Product Designer', /Pleno/); await define(caio, 'Product Designer', /Pleno/);
await c.goto(perfil(marina)); await foto(c, '3-tag-manager-390');
const abreCarta = async (nome) => { await g.goto(`${BASE}/admin/${pr}?aba=posicoes`); await g.click(`button[data-card-id][aria-label="Ver e editar a posição ${nome}"]`); await pausa(g); };
await abreCarta('Product Designer'); confere('resumo com tudo descrito', await texto(carta(g)), /As pessoas veem a descrição do seu nível e do próximo\./);
const removeLinha = async (n) => { await clica(g, 'Ir para a pergunta 3'); await carta(g).getByRole('button', { name: `Remover ${n}` }).click(); };
const salvar = () => g.locator('[role=dialog]').getByRole('button', { name: 'Salvar posição' }).click();
await removeLinha('Pleno'); await clica(g, 'Ir para a pergunta 5');
confere('salvar sem um nível com gente pergunta', await pergunta(g, salvar, false), 'Salvar sem o nível "Pleno"? 2 pessoas ficam só com a posição, até um manager escolher outro nível.');
confere('cancelar fica no resumo, sem perder nada', !/Pleno/i.test(await texto(carta(g))) && /Confere a posição/.test(await texto(carta(g))));
await clica(g, 'Ir para a pergunta 3'); await carta(g).getByRole('button', { name: 'Pleno', exact: true }).click(); await clica(g, 'Ir para a pergunta 5');
confere('tirar e recolocar o nível não pergunta', await pergunta(g, salvar, true), ''); await fechou(g); await g.goto(perfil(marina)); confere('… e mantém o vínculo', await detalhe(g), /Product Designer, Pleno Nível 2 de 3/);
await abreCarta('Product Designer'); await removeLinha('Pleno'); await clica(g, 'Ir para a pergunta 5'); await pergunta(g, salvar, true); await fechou(g);
await g.goto(perfil(marina)); confere('falta o nível: a tag', `${await texto(linha(g))} · ${await tag(g).getAttribute('aria-label')} · ${await g.locator('.pn-mini').count()}`, 'Product Designer Falta o nível · Product Designer, falta o nível. Ver detalhes · 0');
confere('falta o nível (manager)', await detalhe(g, '7-falta-nivel-manager'), /^PERFIL › PAPEL E NÍVEL Product Designer Falta o nível .* O nível anterior saiu desta posição Escolha outro para mostrar o que falta para o próximo\. RESPONSABILIDADES.* NÍVEIS DA POSIÇÃO 1 Júnior .* 2 Sênior .* Escolher nível Só Marina/);
await q.goto(perfil(marina)); confere('falta o nível (pessoa)', await detalhe(q, '7-falta-nivel-ic'), /Seu nível ainda não foi escolhido A liderança do projeto define\. Enquanto isso, veja o que cada nível entrega\. .* NÍVEIS DA POSIÇÃO 1 Júnior .* 2 Sênior .* Só você/); confere('… sem ação', /Escolher nível|Mudar/.test(await detalhe(q)), false);
await abre(g); await g.click('button:text-is("Escolher nível")'); await pausa(g); confere('"Escolher nível" abre na carta 2', await texto(carta(g)), /Em que nível Marina está\? Product Designer, do primeiro/); await g.keyboard.press('Escape'); await fechou(g); confere('… e cancelar leva o foco à tag', await ativo(g), 'Product Designer, falta o nível. Ver detalhes');
await abreCarta('Product Designer'); const remover = () => g.click('button:text-is("Remover esta posição")');
confere('remover posição com gente', await pergunta(g, remover, true), 'Remover a posição "Product Designer"? 2 pessoas ficam sem posição e sem nível. Os níveis e as descrições da posição também saem.'); await fechou(g);
await abreCarta('Design Ops'); confere('remover posição vazia segue como hoje', await pergunta(g, remover, false), 'Remover a posição "Design Ops"? Os níveis e as descrições dela também saem.');
await g.goto(perfil(marina)); confere('remover a posição limpa o perfil', await texto(linha(g)), 'Product Designer Sem nível');
// O cargo não repete o nível; sem cargo, entra a posição. O dado não muda
const cargos = new PrismaClient(), comCargo = async (title) => { await cargos.person.update({ where: { id: marina }, data: { title } }); await g.goto(perfil(marina)); return texto(linha(g)); };
await define(marina, 'Design Ops', /Pleno/); confere('cargo que termina com o nível', await comCargo('Product Designer Pleno'), 'Product Designer Pleno'); confere('… sem repetir', await linha(g).locator('> span').first().innerText(), 'Product Designer'); confere('a barra fixa também', (await g.locator('#mb-bar').textContent()).includes('Product Designer · Pleno')); confere('cargo diferente da posição', await comCargo('Designer de Pagamentos'), 'Designer de Pagamentos Pleno'); confere('sem cargo, entra a posição', await comCargo(''), 'Design Ops Pleno'); await comCargo('Product Designer'); await cargos.$disconnect();
await mudar(g); await carta(g).getByRole('radio', { name: 'Sem posição' }).click(); await clica(g, 'Próxima'); await gravando(g, '/position', () => g.locator('[role=dialog]').getByRole('button', { name: 'Tirar posição' }).click()); await fechou(g);

// ---- Nível que some no meio, manager no próprio perfil e acesso de outro IC
await definir(g); await carta(g).getByRole('radio', { name: 'Design Ops' }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio').click(); await clica(g, 'Próxima');
await c.goto(`${BASE}/admin/${pr}?aba=posicoes`); await c.click('button[data-card-id][aria-label="Ver e editar a posição Design Ops"]'); await pausa(c); await pergunta(c, () => c.click('button:text-is("Remover esta posição")'), true); await fechou(c);
await clica(g, 'Salvar'); confere('o texto do servidor aparece no deck', await aparece(g, '[role=dialog] >> text=Esse nível não existe mais. Recarregue a página e tente de novo.')); await g.keyboard.press('Escape');
const db = new PrismaClient(), ana = await db.user.findUnique({ where: { email: email('ppa') } });
const minha = (await db.person.findFirst({ where: { projectId: pr, userId: ana.id } })) ?? (await db.person.create({ data: { projectId: pr, name: 'Ana Gestora', userId: ana.id } })), teo = await db.person.create({ data: { projectId: pr, name: 'Téo Antigo' } }); await db.$disconnect();
await g.goto(perfil(minha.id)); confere('manager no próprio perfil, sem posição: só o cargo, sem carta', `${await tag(g).count()} ${await texto(linha(g))}`, '0 Sem cargo ainda'); confere('… e não define a própria pela API', (await api(g, 'PUT', `/api/projects/${pr}/people/${minha.id}/position`, { levelId: null })).status, 403);
await g.goto(perfil(teo.id)); await definir(g); await carta(g).getByRole('radio', { name: 'UX Researcher' }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio').first().click(); await clica(g, 'Próxima');
confere('pessoa sem conta: o resumo diz que não há aviso', await texto(carta(g)), /Téo ainda não tem conta e não recebe aviso\. Vê a posição e o nível ao entrar\./);
await q.goto(perfil(caio)); confere('outro IC não abre o perfil', new URL(q.url()).pathname, '/hub');
await fim(b, erros);
