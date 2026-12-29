// Renomear e tirar skills em "Ajustar o projeto" e em "Editar categoria", em 1280 e 390 px, com mouse e teclado.
import { createRequire } from 'node:module';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
const { confere, fim } = placar();
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-renomear-';
const b = await chromium.launch(); const errors = [];

for (const largura of [1280, 390]) {
  const n = (t) => `${largura} · ${t}`;
  const p = esperaPronta(await (await b.newContext({ viewport: { width: largura, height: 900 }, hasTouch: largura === 390 })).newPage());
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push('console ' + m.text()); });
  const avisos = []; let aceitar = true; p.on('dialog', (d) => { avisos.push(d.message()); return aceitar ? d.accept() : d.dismiss(); });
  const next = async (k = 1) => { for (let i = 0; i < k; i++) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); } };
  const foco = () => p.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
  const chip = (nome) => p.locator(`[role=dialog] button[aria-label="Renomear ${nome}"]`), tirar = (nome) => p.locator(`[role=dialog] button[aria-label="Remover ${nome}"]`);
  const campo = p.locator('[role=dialog] input[aria-label^="Novo nome de"]'), sheet = p.locator('[role=dialog]');
  const foto = (nome) => p.screenshot({ path: `${S}${largura}-${nome}.png` });
  const cabe = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wz-skill, .wz-skill button, [role=dialog] form *')].filter((e) => !e.closest('[inert]')).every((e) => e.getBoundingClientRect().right <= innerWidth));

  await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', 'Marina Skill'); await p.fill('#cad-email', `ren${largura}${Date.now()}@x.com`); await p.fill('#cad-senha', 'senha-forte-123');
  await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle');
  const { pr, m1, api } = await p.evaluate(async () => {
    const j = async (u, body, method = 'POST') => (await fetch(u, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
    const proj = (await j('/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa com usuários', 'Visual', 'Escrita', 'Facilitação'] })).project;
    const pr = proj.id, id = (x) => proj.skillItems.find((s) => s.name === x).id, gente = [];
    for (const nome of ['Rafael Lima', 'Bia Costa']) gente.push((await j(`/api/projects/${pr}/members`, { name: nome, title: 'Designer', email: `${nome[0]}${Date.now()}@x.com`, password: 'provisoria-123' })).person.id);
    for (const g of gente) await j(`/api/people/${g}/ratings`, { skillId: id('Pesquisa com usuários'), managerScore: 4 }, 'PUT');
    await j(`/api/people/${gente[0]}/ratings`, { skillId: id('Escrita'), managerScore: 3 }, 'PUT');
    await j(`/api/projects/${pr}/categories`, { name: 'Descoberta', skills: ['Pesquisa com usuários', 'Visual'] });
    return { pr, m1: gente[0], api: Object.fromEntries(proj.skillItems.map((s) => [s.name, s.id])) };
  });
  const skills = () => p.evaluate(async (pr) => (await (await fetch(`/api/projects/${pr}`)).json()).project.skillItems, pr);
  const abre = async () => { await p.click('button:text-is("Ajustar o projeto")'); await sheet.waitFor(); await p.waitForTimeout(700); };
  await p.goto(BASE + '/primeiro-acesso');

  // ---- Ajustar o projeto: renomear pelo teclado
  await abre(); await next(4); await foto('1-chips');
  const alvos = await p.locator('.wz-skill button:visible').evaluateAll((els) => els.filter((e) => !e.closest('[inert]')).map((e) => [e.offsetWidth, e.offsetHeight]));
  confere(n('alvos de 44 px'), alvos.length >= 8 && alvos.every(([w, h]) => w >= 44 && h >= 44));
  confere(n('chips cabem na largura'), await cabe());
  await chip('Pesquisa com usuários').focus(); await p.keyboard.press('Enter'); await campo.waitFor();
  confere(n('campo abre com foco'), await foco(), 'Novo nome de Pesquisa com usuários');
  await foto('2-edicao'); confere(n('edição cabe na largura'), await cabe());
  await p.keyboard.type('visual'); confere(n('foco não se perde ao digitar'), await campo.inputValue(), 'visual');
  await p.keyboard.press('Enter'); confere(n('nome repetido recusado'), await sheet.locator('[role=alert]').innerText(), 'Já existe uma skill chamada Visual.'); await foto('3-erro');
  await campo.fill(' '); await p.keyboard.press('Enter'); confere(n('nome vazio recusado'), await sheet.locator('[role=alert]').innerText(), /Escreva o nome/);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  confere(n('Esc cancela só a edição'), await sheet.count() === 1 && await campo.count() === 0); confere(n('foco volta ao chip'), await foco(), 'Renomear Pesquisa com usuários');
  await p.keyboard.press('Enter'); await p.keyboard.type('Descoberta com pessoas'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  confere(n('foco vai ao chip com o nome novo'), await foco(), 'Renomear Descoberta com pessoas');
  await chip('Visual').click(); await campo.fill('Descoberta com pessoas'); await p.click('button:text-is("Próxima")'); await p.waitForTimeout(300);
  confere(n('nome que não serve segura a carta'), await campo.isVisible()); await p.click('[role=dialog] button:text-is("Cancelar")');

  // ---- fechar e voltar mantém o rascunho, com o nome em edição
  await chip('Visual').click(); await campo.fill('Visual e marca'); await p.click('section[role=dialog] button[aria-label="Fechar"]'); await sheet.waitFor({ state: 'detached' }); await p.waitForTimeout(400);
  await p.reload(); await abre(); confere(n('rascunho guarda as renomeações'), await chip('Visual e marca').count() === 1 && await chip('Descoberta com pessoas').count() === 1);

  // ---- tirar: com nota pede confirmação, sem nota sai direto, escrever de volta desfaz
  aceitar = false; await tirar('Escrita').click(); confere(n('confirmação diz de quantas pessoas'), avisos.at(-1), /as notas de 1 pessoa/); confere(n('cancelar mantém'), await chip('Escrita').count() === 1);
  aceitar = true; const antes = avisos.length; await tirar('Facilitação').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  confere(n('sem nota sai direto'), avisos.length === antes && await chip('Facilitação').count() === 0); confere(n('foco vai ao vizinho'), await foco(), 'Remover Escrita');
  await tirar('Descoberta com pessoas').click(); confere(n('plural na confirmação'), avisos.at(-1), /as notas de 2 pessoas/);
  await p.fill('input[aria-label="Nova skill"]', 'Descoberta com pessoas'); await p.keyboard.press('Enter'); confere(n('escrever de volta traz a mesma skill'), await chip('Descoberta com pessoas').count() === 1);
  await p.fill('input[aria-label="Nova skill"]', 'Dados'); await p.keyboard.press('Enter'); confere(n('skill nova só tem o ×'), await chip('Dados').count() === 0 && await tirar('Dados').count() === 1);
  await tirar('Escrita').click(); await foto('4-mudancas'); await next(2);
  const resumo = await sheet.locator('[data-deck-summary]').innerText(); confere(n('resumo diz o que muda e o que sai'), /Pesquisa com usuários → Descoberta com pessoas/.test(resumo) && /Escrita, com as notas de 1 pessoa/.test(resumo) && /Facilitação/.test(resumo)); await foto('5-resumo');

  // ---- outra aba cria uma skill e dá nota à que sairia sem aviso: o servidor recusa e a tela pede para recarregar
  await p.evaluate(async ([pr, m1, fac]) => {
    await fetch(`/api/projects/${pr}/categories`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Outra', skills: ['Criada depois'] }) });
    await fetch(`/api/people/${m1}/ratings`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ skillId: fac, managerScore: 2 }) });
  }, [pr, m1, api['Facilitação']]);
  await gravando(p, `/api/projects/${pr}`, () => p.click('button:text-is("Salvar alterações")'), 'recusa');
  confere(n('recusa aparece'), await aparece(p, '[role=dialog] [role=alert]:has-text("recebeu notas depois")')); confere(n('nada salvo pela metade'), (await skills()).some((s) => s.name === 'Pesquisa com usuários'));
  await foto('6-recusa');
  await p.reload(); await abre(); await p.click('button[aria-label="Ir para a pergunta 5"]'); await p.waitForTimeout(700);
  confere(n('skill que ganhou nota volta, e a criada depois aparece'), await chip('Facilitação').count() === 1 && await chip('Criada depois').count() === 1);
  await next(2); await gravando(p, `/api/projects/${pr}`, () => p.click('button:text-is("Salvar alterações")')); await sheet.waitFor({ state: 'detached' });
  const depois = await skills(), acha = (x) => depois.find((s) => s.name === x);
  confere(n('mesma skill, mesmas notas'), acha('Descoberta com pessoas')?.id === api['Pesquisa com usuários'] && acha('Descoberta com pessoas')?.ratedPeople === 2);
  confere(n('lista final'), depois.map((s) => s.name).sort().join(), ['Criada depois', 'Dados', 'Descoberta com pessoas', 'Facilitação', 'Visual e marca'].sort().join());
  await abre(); confere(n('reabrir parte do que foi salvo'), await p.inputValue('input[aria-label="Nome da empresa"]'), 'Nimbo Pay'); await p.keyboard.press('Escape'); await sheet.waitFor({ state: 'detached' });

  // ---- Editar categoria
  await p.goto(`${BASE}/admin/${pr}`); await p.click('[role=tab]:has-text("Categorias de skill")'); await p.click('button[aria-label="Editar a categoria Descoberta"]'); await sheet.waitFor(); await p.waitForTimeout(700); await next();
  await foto('7-categoria');
  await chip('Descoberta com pessoas').click(); await campo.fill('dados'); await p.keyboard.press('Enter'); confere(n('nome de skill sem categoria recusado'), await sheet.locator('[role=alert]').innerText(), /chamada Dados/);
  await campo.fill('criada depois'); await p.keyboard.press('Enter'); confere(n('nome de outra categoria recusado'), await sheet.locator('[role=alert]').innerText(), /chamada Criada depois/);
  await p.keyboard.press('Escape'); confere(n('Esc não fecha a categoria'), await sheet.count() === 1);
  await chip('Descoberta com pessoas').click(); await campo.fill('Pesquisa'); await p.click('button:text-is("Salvar nome")');
  await p.click('[role=dialog] button:text-is("+ Facilitação")'); confere(n('skill do projeto que entra também se renomeia'), await chip('Facilitação').count() === 1);
  await tirar('Visual e marca').click(); await next(); await foto('8-categoria-resumo');
  await gravando(p, '/categories/', () => p.click('button:text-is("Salvar categoria")')); await sheet.waitFor({ state: 'detached' });
  confere(n('carta da categoria com o nome novo'), await aparece(p, 'button[aria-label="Editar a categoria Descoberta"]:has-text("Pesquisa, Facilitação")'));
  const fimSkills = await skills(); confere(n('categoria manteve id e notas'), fimSkills.some((s) => s.name === 'Pesquisa' && s.id === api['Pesquisa com usuários'] && s.ratedPeople === 2));
  confere(n('skill tirada da categoria segue no projeto'), fimSkills.some((s) => s.name === 'Visual e marca'));
  await p.goto(`${BASE}/p/${pr}/pessoas/${m1}/skills`); const deck = await p.locator('body').innerText(); await foto('9-deck-skills');
  confere(n('deck de Skills mostra só o nome novo'), /Pesquisa/.test(deck) && !/Pesquisa com usuários|Descoberta com pessoas/.test(deck));
  await p.context().close();
}
await fim(b, errors);
