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
const area = (p) => p.locator('section[aria-label="Posição e nível"]');
const texto = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();
const carta = (p) => p.locator('.coops-wz-card:not([inert])');
const pausa = (p) => p.waitForTimeout(650);
const clica = async (p, nome) => { await p.locator('[role=dialog]').getByRole('button', { name: nome, exact: true }).click(); await pausa(p); };
const fechou = (p) => p.waitForSelector('[role=dialog]', { state: 'detached' });
const foto = (p, nome) => p.screenshot({ path: `${S}${nome}.png` });
const fotoArea = async (p, nome) => { await p.waitForTimeout(700); await area(p).screenshot({ path: `${S}${nome}.png` }); };
const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('section[aria-label="Posição e nível"] *')].every((e) => e.closest('.pos-said') || e.getBoundingClientRect().right <= innerWidth + 1));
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
confere('sem posições: o manager vê o caminho', await texto(area(g)), /Este projeto ainda não tem posições\. Crie a primeira para definir a de Marina\. Criar posição/);
await fotoArea(g, '0-projeto-sem-posicoes');
await q.goto(perfil(marina)); confere('sem posições: o IC não vê a área', await area(q).count(), 0);
await g.click('a:text-is("Criar posição")'); await g.waitForURL('**/admin/**aba=posicoes');
confere('"Criar posição" abre a aba certa', await aparece(g, 'h1:text-is("Posições e níveis")'));
confere('banner conta que a pessoa vê', (await g.content()).includes('As pessoas veem o seu nível e o próximo.'));
await g.goto(`${BASE}/admin/${pr}`); confere('sem o parâmetro, abre em Liderança', await g.locator('[role=tab][aria-selected=true]').innerText(), /^Liderança/);

const LONGO = 'Conduz problemas que atravessam mais de um squad, do entendimento à medição do resultado.\n'.repeat(30).slice(0, 2000).trim();
const nomeMax = 'Product Designer de Plataformas, Pagamentos Internacionais e Ecossistema Abertos'.slice(0, 80);
const cria = async (name, levels) => (await api(g, 'POST', `/api/projects/${pr}/positions`, { name, responsibilities: '', levels: levels.map(([n, t = '']) => ({ name: n, responsibilities: t })) })).data.position.id;
const pd = await cria('Product Designer', [['Júnior', 'Executa telas e fluxos de uma frente com apoio.'], ['Pleno', 'Conduz uma frente sem acompanhamento próximo, do problema ao handoff.'], ['Sênior', 'Lidera problemas ambíguos de ponta a ponta.']]);
await cria('Design Ops', [['Pleno', 'Organiza ferramentas e rituais.']]); await cria('UX Researcher', [['Júnior'], ['Pleno']]);
await cria(nomeMax, [['Júnior', 'Começa.'], ['Especialista em Sistemas de Design III B'.slice(0, 40), LONGO], ['W'.repeat(40), LONGO]]);

// ---- Sem posição
await q.goto(perfil(marina)); confere('IC sem posição', await texto(area(q)), 'Posição e nível A liderança do projeto ainda não definiu a sua posição e o seu nível.');
await fotoArea(q, '1-sem-posicao-ic');
confere('a lista de posições não chega ao IC', (await q.content()).includes('UX Researcher'), false);
await g.goto(perfil(marina)); confere('manager sem posição definida', await texto(area(g)), 'Posição e nível Marina ainda não tem posição neste projeto. Definir posição');
await foto(g, '1-sem-posicao-manager-tela'); await fotoArea(g, '1-sem-posicao-manager');

// ---- Deck: definir
await g.click('button:text-is("Definir posição")'); await pausa(g);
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
confere('foco volta para "Mudar"', await g.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Mudar posição e nível');
confere('anuncia que salvou', await area(g).locator('[role=status]').innerText(), 'Posição e nível salvos.');
const COMPLETA = /^POSIÇÃO Product Designer Mudar NÍVEL ATUAL · 2 DE 3 Pleno Conduz uma frente .* PRÓXIMO NÍVEL · O QUE SE ESPERA Sênior Lidera .* Só Marina e os managers do projeto veem/;
confere('mostra sem recarregar', await texto(area(g)), COMPLETA); await g.goto(perfil(marina)); confere('continua depois de recarregar', await texto(area(g)), COMPLETA);
await foto(g, '3-area-manager-tela'); await fotoArea(g, '3-area-manager');
confere('alvos e textos na área', await pequenos(g, 'section[aria-label="Posição e nível"]'), '');
await q.goto(perfil(marina)); confere('a pessoa lê o mesmo, sem ações', await texto(area(q)), /^POSIÇÃO Product Designer NÍVEL ATUAL · 2 DE 3 Pleno .* Sênior .* Só você e os managers do projeto veem$/); await fotoArea(q, '3-area-ic');
const nov = (await api(q, 'GET', '/api/notifications')).data; confere('novidade sem o nome do nível', JSON.stringify(nov), /atualizou a sua posição e o seu nível/); confere('… nem da posição', /Product Designer|Pleno/.test(JSON.stringify(nov)), false);
await q.locator('button[aria-label^="Novidades"]').first().click(); await q.waitForTimeout(900); await foto(q, '4-novidade');
await q.locator('a:has-text("atualizou a sua posição")').click(); await q.waitForTimeout(800); confere('novidade leva ao perfil', new URL(q.url()).pathname, `/p/${pr}/pessoas/${marina}`);

// ---- Mudar: marcado, trocar desmarca, "Sem posição" pula o nível
await g.click('button[aria-label="Mudar posição e nível"]'); await pausa(g);
confere('abre com a posição marcada', await carta(g).locator('[aria-checked=true]').innerText(), /Product Designer/); await clica(g, 'Próxima'); confere('e com o nível', await carta(g).locator('[aria-checked=true]').innerText(), /2\. Pleno/);
await clica(g, 'Próxima'); confere('mesmo nível: não avisa', await texto(carta(g)), /Marina já está neste nível\. Salvar não envia aviso\./); await clica(g, 'Ir para a pergunta 1');
await carta(g).getByRole('radio', { name: 'Design Ops' }).click(); await carta(g).getByRole('radio', { name: 'Product Designer', exact: true }).click(); await clica(g, 'Próxima');
confere('trocar e voltar desmarca o nível', await carta(g).locator('[aria-checked=true]').count(), 0); await clica(g, 'Voltar');
await carta(g).getByRole('radio', { name: 'Sem posição' }).click(); await clica(g, 'Próxima');
confere('"Sem posição" vai ao resumo', await texto(carta(g)), /Marina fica sem posição e sem nível\. Não enviamos aviso\..*Sem posição.*Sem nível/);
await clica(g, 'Ir para a pergunta 2'); confere('marcador 2 desvia para a 1', await texto(carta(g)), /Qual é a posição de Marina/); await clica(g, 'Ir para a pergunta 2'); await clica(g, 'Voltar'); confere('"Voltar" vai à 1', await texto(carta(g)), /Qual é a posição de Marina/);
await g.keyboard.press('Escape'); await fechou(g); confere('Esc devolve o foco', await g.evaluate(() => document.activeElement?.textContent), 'Mudar');
await g.click('button[aria-label="Mudar posição e nível"]'); await pausa(g); await carta(g).getByRole('radio', { name: 'Sem posição' }).click(); await clica(g, 'Próxima');
await g.locator('[role=dialog]').getByRole('button', { name: 'Tirar posição' }).click(); await fechou(g);
confere('tirar: área e anúncio', await texto(area(g)), /Marina ainda não tem posição neste projeto\. Definir posição Posição tirada\.$/); confere('foco em "Definir posição"', await g.evaluate(() => document.activeElement?.textContent), 'Definir posição');

// ---- Outros estados
/** Define pelo deck e mostra o perfil. */
const define = async (pessoa, pos, nivel) => {
  await g.goto(perfil(pessoa)); await g.locator('button:text-is("Definir posição"), button[aria-label="Mudar posição e nível"]').click(); await pausa(g);
  await carta(g).getByRole('radio', { name: pos, exact: true }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio', { name: nivel }).click(); await clica(g, 'Próxima');
  await gravando(g, '/position', () => g.locator('[role=dialog]').getByRole('button', { name: 'Salvar', exact: true }).click()); await fechou(g); await g.goto(perfil(pessoa)); await q.goto(perfil(marina));
};
await define(marina, 'Product Designer', /Sênior/); confere('nível mais alto', await texto(area(g)), /3 DE 3 Sênior .* É o nível mais alto desta posição\. Só Marina/); confere('… sem próximo', /PRÓXIMO/.test(await texto(area(g))), false); await fotoArea(g, '5-nivel-mais-alto');
await define(marina, 'Design Ops', /Pleno/); confere('nível único', await texto(area(g)), /1 DE 1 Pleno .* É o único nível desta posição\./);
await define(marina, 'UX Researcher', /Júnior/); confere('sem descrição, com um caminho só', await texto(area(g)), /Júnior Sem descrição ainda\. .* Pleno Sem descrição ainda\. .*Descrever na Administração →$/); await fotoArea(g, '5-sem-descricao');
confere('IC sem descrição não vê o caminho', /Administração/.test(await texto(area(q))), false);
await g.click('a:has-text("Descrever na Administração")'); await g.waitForURL('**aba=posicoes'); confere('… que leva à aba', await aparece(g, 'h1:text-is("Posições e níveis")'));

// ---- No limite, em 1280 e 390
await define(marina, nomeMax, /Especialista/); const c = await mk({ ...CEL, reducedMotion: 'reduce' }); await entra(c, 'ppa', 'senha-forte-123'); await c.goto(perfil(marina));
for (const [p, t] of [[g, '1280'], [c, '390']]) {
  confere(`limite cabe em ${t}`, await cabe(p)); confere(`alvos e textos no limite em ${t}`, await pequenos(p, 'section[aria-label="Posição e nível"]'), ''); await fotoArea(p, `6-limite-${t}`);
  console.log(`     altura no limite em ${t}: ${Math.round((await area(p).boundingBox()).height)} px`);
  await area(p).locator('button[aria-label^="Ver tudo"]').first().click(); await p.waitForTimeout(200);
  const [x, y] = await area(p).locator('article').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height)); confere(`texto aberto em ${t}: a vizinha não estica`, x > y + 300); await area(p).locator('button[aria-label^="Ver menos"]').click();
}
await c.click('button[aria-label="Mudar posição e nível"]'); await pausa(c); confere('390: deck sem rolagem lateral', await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('[role=dialog]').scrollLeft === 0)); confere('390: alvos do deck', await c.locator('.coops-wz-card:not([inert]) button, .wz-nav button').evaluateAll((l) => l.filter((e) => e.getBoundingClientRect().height < 43.5).length), 0); await foto(c, '6-limite-deck-1-390'); await clica(c, 'Próxima'); await foto(c, '6-limite-deck-2-390'); await clica(c, 'Próxima'); await foto(c, '6-limite-deck-3-390'); await c.keyboard.press('Escape'); await fechou(c);

// ---- Administração: confirmações com contagem
await define(marina, 'Product Designer', /Pleno/); await define(caio, 'Product Designer', /Pleno/);
await c.goto(perfil(marina)); await fotoArea(c, '3-area-manager-390'); await foto(c, '3-area-manager-390-tela');
const abreCarta = async (nome) => { await g.goto(`${BASE}/admin/${pr}?aba=posicoes`); await g.click(`button[data-card-id][aria-label="Ver e editar a posição ${nome}"]`); await pausa(g); };
await abreCarta('Product Designer'); confere('resumo com tudo descrito', await texto(carta(g)), /As pessoas veem a descrição do seu nível e do próximo\./);
const removeLinha = async (n) => { await clica(g, 'Ir para a pergunta 3'); await carta(g).getByRole('button', { name: `Remover ${n}` }).click(); };
const salvar = () => g.locator('[role=dialog]').getByRole('button', { name: 'Salvar posição' }).click();
await removeLinha('Pleno'); await clica(g, 'Ir para a pergunta 5');
confere('salvar sem um nível com gente pergunta', await pergunta(g, salvar, false), 'Salvar sem o nível "Pleno"? 2 pessoas ficam só com a posição, até um manager escolher outro nível.');
confere('cancelar fica no resumo, sem perder nada', !/Pleno/i.test(await texto(carta(g))) && /Confere a posição/.test(await texto(carta(g))));
await clica(g, 'Ir para a pergunta 3'); await carta(g).getByRole('button', { name: 'Pleno', exact: true }).click(); await clica(g, 'Ir para a pergunta 5');
confere('tirar e recolocar o nível não pergunta', await pergunta(g, salvar, true), ''); await fechou(g); await g.goto(perfil(marina)); confere('… e mantém o vínculo', await texto(area(g)), /2 DE 3 Pleno/);
await abreCarta('Product Designer'); await removeLinha('Pleno'); await clica(g, 'Ir para a pergunta 5'); await pergunta(g, salvar, true); await fechou(g);
await g.goto(perfil(marina)); confere('falta o nível (manager)', await texto(area(g)), /POSIÇÃO Product Designer NÍVEL Falta escolher o nível O nível anterior saiu desta posição\. Escolher nível Só Marina/); await fotoArea(g, '7-falta-nivel-manager');
await q.goto(perfil(marina)); confere('falta o nível (pessoa)', await texto(area(q)), /Falta escolher o nível A liderança do projeto ainda não escolheu o seu nível\. Só você/); await fotoArea(q, '7-falta-nivel-ic');
await g.click('button:text-is("Escolher nível")'); await pausa(g); confere('"Escolher nível" abre na carta 2', await texto(carta(g)), /Em que nível Marina está\? Product Designer, do primeiro/); await g.keyboard.press('Escape'); await fechou(g);
await abreCarta('Product Designer'); const remover = () => g.click('button:text-is("Remover esta posição")');
confere('remover posição com gente', await pergunta(g, remover, true), 'Remover a posição "Product Designer"? 2 pessoas ficam sem posição e sem nível. Os níveis e as descrições da posição também saem.'); await fechou(g);
await abreCarta('Design Ops'); confere('remover posição vazia segue como hoje', await pergunta(g, remover, false), 'Remover a posição "Design Ops"? Os níveis e as descrições dela também saem.');
await g.goto(perfil(marina)); confere('remover a posição limpa o perfil', await texto(area(g)), /Marina ainda não tem posição/);

// ---- Nível que some no meio, manager no próprio perfil e acesso de outro IC
await g.click('button:text-is("Definir posição")'); await pausa(g); await carta(g).getByRole('radio', { name: 'Design Ops' }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio').click(); await clica(g, 'Próxima');
await c.goto(`${BASE}/admin/${pr}?aba=posicoes`); await c.click('button[data-card-id][aria-label="Ver e editar a posição Design Ops"]'); await pausa(c); await pergunta(c, () => c.click('button:text-is("Remover esta posição")'), true); await fechou(c);
await clica(g, 'Salvar'); confere('o texto do servidor aparece no deck', await aparece(g, '[role=dialog] >> text=Esse nível não existe mais. Recarregue a página e tente de novo.')); await g.keyboard.press('Escape');
const db = new PrismaClient(), ana = await db.user.findUnique({ where: { email: email('ppa') } });
const minha = (await db.person.findFirst({ where: { projectId: pr, userId: ana.id } })) ?? (await db.person.create({ data: { projectId: pr, name: 'Ana Gestora', userId: ana.id } })), teo = await db.person.create({ data: { projectId: pr, name: 'Téo Antigo' } }); await db.$disconnect();
await g.goto(perfil(minha.id)); confere('manager no próprio perfil, sem posição: sem área', await area(g).count(), 0); confere('… e não define a própria pela API', (await api(g, 'PUT', `/api/projects/${pr}/people/${minha.id}/position`, { levelId: null })).status, 403);
await g.goto(perfil(teo.id)); await g.click('button:text-is("Definir posição")'); await pausa(g); await carta(g).getByRole('radio', { name: 'UX Researcher' }).click(); await clica(g, 'Próxima'); await carta(g).getByRole('radio').first().click(); await clica(g, 'Próxima');
confere('pessoa sem conta: o resumo diz que não há aviso', await texto(carta(g)), /Téo ainda não tem conta e não recebe aviso\. Vê a posição e o nível ao entrar\./);
await q.goto(perfil(caio)); confere('outro IC não abre o perfil', new URL(q.url()).pathname, '/hub');
await fim(b, erros);
