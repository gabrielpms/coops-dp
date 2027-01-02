// Renomear e tirar skills em "Ajustar o projeto" e em "Editar categoria", em 1280 e 390 px, com mouse e teclado.
// Precisa de DATABASE_URL do banco descartável: as notas e as cartas nascem pela API e o teste copia ou recua o ciclo delas.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
const { confere, fim } = placar();
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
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
// ---- Dois ciclos, textos que citam a skill, troca de nomes, aba e rascunho antigos, permissões
{
  const db = new PrismaClient(), t = Date.now(), PW = 'senha-forte-123';
  const pagina = async () => { const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage()); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push('console ' + m.text()); }); return p; };
  const api = (p, u, body, method = 'POST') => p.evaluate(async ([u, d, m]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d === null ? undefined : JSON.stringify(d) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; }, [u, body ?? null, method]);
  const conta = async (nome, email) => { const p = await pagina(); await p.goto(BASE + '/entrar'); await api(p, '/api/auth/signup', { name: nome, email, role: 'MANAGER', password: PW }); return p; };
  const entra = async (email) => { const p = await pagina(); await p.goto(BASE + '/entrar'); await api(p, '/api/auth/login', { email, password: PW }); await api(p, '/api/me/password', { newPassword: PW + '-minha' }); return p; };
  const NOMES = ['Pesquisa', 'Visual', 'Escrita', 'Dados'];
  const monta = async (p, nome, k) => {
    const proj = (await api(p, '/api/projects', { name: nome, segment: 'Fintech', skills: NOMES })).project, pr = proj.id, id = Object.fromEntries(proj.skillItems.map((s) => [s.name, s.id])), gente = [], ics = [];
    for (const [i, main] of ['pesquisa', 'Visual'].entries()) { const email = `d${k}${i}${t}@x.com`; gente.push((await api(p, `/api/projects/${pr}/members`, { name: ['Joana Reis', 'Caio Melo'][i], mainSkill: main, email, password: PW })).person.id); ics.push(await entra(email)); }
    for (const [i, g] of gente.entries()) {
      await api(p, `/api/people/${g}/ratings`, { skillId: id.Pesquisa, managerScore: 4 - i }, 'PUT'); await api(ics[i], `/api/people/${g}/ratings`, { skillId: id.Pesquisa, selfScore: 2 }, 'PUT');
      await api(p, `/api/people/${g}/powerups`, { type: 'MENTORIA', name: 'Mentoria quinzenal', skill: i ? 'Visual' : 'Pesquisa', frequency: 'Quinzenal' });
      await api(ics[i], `/api/people/${g}/journey`, { kind: 'FOCO', title: 'Pesquisa', levelFrom: 2, levelTo: 4, practice: 'Conduzir entrevistas' });
    }
    return { pr, id, gente, ics };
  };
  const m = await conta('Marina Dois', `d${t}@x.com`), fora = await conta('Gestor de Fora', `df${t}@x.com`);
  const A = await monta(m, 'Nimbo Pay', 'a'), F = await monta(fora, 'Outro Projeto', 'f'), [jo, caio] = A.gente;
  // o ciclo anterior: copia as notas e o foco de cada pessoa, com notas diferentes
  const atual = (await db.skillRating.findFirstOrThrow({ where: { personId: jo } })).cycle, [ano, q] = [Number(atual.slice(0, 4)), Number(atual.slice(6))], anterior = q > 1 ? `${ano}-Q${q - 1}` : `${ano - 1}-Q4`;
  for (const g of A.gente) {
    await db.skillRating.create({ data: { personId: g, skillId: A.id.Pesquisa, cycle: anterior, selfScore: 1, managerScore: 5 } });
    await db.journeyGoal.create({ data: { personId: g, cycle: anterior, kind: 'FOCO', title: 'Pesquisa', levelFrom: 1, levelTo: 2, practice: 'Observar entrevistas', outcome: 'ENCERRADA' } });
  }
  await db.journeyGoal.create({ data: { personId: jo, cycle: atual, kind: 'OBJETIVO', title: 'Pesquisa', signal: 'Feita' } });
  const notas = async (g) => JSON.stringify(await db.skillRating.findMany({ where: { personId: g }, orderBy: [{ skillId: 'asc' }, { cycle: 'asc' }], select: { skillId: true, cycle: true, selfScore: true, managerScore: true } }));
  const textos = async (g) => { const x = await db.person.findUniqueOrThrow({ where: { id: g }, include: { powerUps: true, journey: { orderBy: [{ cycle: 'asc' }, { kind: 'asc' }] } } }); return [x.mainSkill, x.powerUps[0].skill, ...x.journey.map((j) => `${j.kind[0]}:${j.title}`)].join('|'); };
  const lista = async (p = m, pr = A.pr) => (await api(p, `/api/projects/${pr}`, null, 'GET')).project;
  const antes = [await notas(jo), await notas(caio)], textosFora = [await textos(F.gente[0]), await textos(F.gente[1])], sheet = (p) => p.locator('[role=dialog]');
  const naCarta = async (p) => { await p.goto(BASE + '/primeiro-acesso'); await p.click('button:text-is("Ajustar o projeto")'); await sheet(p).waitFor(); await p.waitForTimeout(700); await p.click('button[aria-label="Ir para a pergunta 5"]'); await p.waitForTimeout(700); };
  const renomeia = async (p, de, para) => { await p.click(`[role=dialog] button[aria-label="Renomear ${de}"]`); await p.fill('[role=dialog] input[aria-label^="Novo nome de"]', para); await p.keyboard.press('Enter'); await p.waitForTimeout(150); };
  const salva = async (p, pr = A.pr) => { for (const _ of [1, 2]) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); } await gravando(p, `/api/projects/${pr}`, () => p.click('button:text-is("Salvar alterações")')); await sheet(p).waitFor({ state: 'detached' }); };

  // a aba antiga abre antes de tudo e só salva no fim
  const velha = await m.context().newPage(); esperaPronta(velha); await naCarta(velha);
  await naCarta(m); await renomeia(m, 'Pesquisa', 'Entrevistas'); await salva(m);
  confere('dois ciclos · notas idênticas nas duas pessoas', await notas(jo) === antes[0] && await notas(caio) === antes[1]);
  const base = (g) => `${BASE}/p/${A.pr}/pessoas/${g}`, corpo = async (p, u) => { await p.goto(u); await p.waitForTimeout(500); return p.locator('body').innerText(); };
  for (const [i, g] of A.gente.entries()) for (const [c, self, mgr, foco] of [[atual, 2, 4 - i, '2→4'], [anterior, 1, 5, '1→2']]) {
    const x = await corpo(m, `${base(g)}/ciclos?c=${c}`);
    confere(`Ciclos · pessoa ${i + 1}, ${c}: nota e foco com o nome novo`, new RegExp(`Entrevistas[\\s\\S]*Manager: ${mgr}`).test(x) && x.includes(foco) && x.split('Entrevistas').length === 3 && new RegExp(`(^|\\n)${self}\\n`).test(x));
    // "Pesquisa" só pode restar no objetivo da Joana, que é texto livre
    confere(`Ciclos · pessoa ${i + 1}, ${c}: nome antigo não aparece`, (x.match(/^Pesquisa$/gm) ?? []).length === (i === 0 && c === atual ? 1 : 0));
    if (i === 0) await m.screenshot({ path: `${S}ciclos-${c}.png`, fullPage: true });
  }
  const perfil = await corpo(m, base(jo)); await m.screenshot({ path: `${S}perfil.png`, fullPage: true });
  confere('perfil · skill principal e power up', /Skill principal:\s+Entrevistas/.test(perfil) && /MENTORIA · ENTREVISTAS/i.test(perfil) && !/· PESQUISA/i.test(perfil));
  confere('Time · skill principal na carta', /Entrevistas/.test(await corpo(m, `${BASE}/p/${A.pr}/time`)));
  confere('Jornada · foco com o nome novo e o mesmo nível', await textos(jo), 'Entrevistas|Entrevistas|F:Entrevistas|O:Pesquisa|F:Entrevistas');
  confere('quem usa outra skill não muda', await textos(caio), 'Visual|Visual|F:Entrevistas|F:Entrevistas');
  await corpo(A.ics[0], `${base(jo)}/jornada`); await A.ics[0].screenshot({ path: `${S}jornada.png`, fullPage: true });
  confere('Jornada · carta do foco na tela', /Entrevistas/.test(await A.ics[0].locator('body').innerText()));
  await api(A.ics[0], `/api/people/${jo}/journey`, { kind: 'FOCO', title: 'Entrevistas', levelFrom: 3, levelTo: 5 });
  confere('Jornada · novo foco grava a nota na mesma skill', (await db.skillRating.findUniqueOrThrow({ where: { personId_skillId_cycle: { personId: jo, skillId: A.id.Pesquisa, cycle: atual } } })).selfScore, 3);
  confere('outro projeto com skill de mesmo nome não muda', await textos(F.gente[0]) === textosFora[0] && await textos(F.gente[1]) === textosFora[1] && (await lista(fora, F.pr)).skills.includes('Pesquisa'));

  // troca de nomes entre duas skills: pela tela, passando por um nome provisório
  const n0 = [await notas(jo), await notas(caio)];
  await naCarta(m); await renomeia(m, 'Entrevistas', 'provisório'); await renomeia(m, 'Visual', 'Entrevistas'); await renomeia(m, 'provisório', 'Visual'); await salva(m);
  let itens = (await lista()).skillItems; const de = (nome) => itens.find((s) => s.name === nome)?.id;
  confere('troca · cada id com o nome da outra', de('Visual') === A.id.Pesquisa && de('Entrevistas') === A.id.Visual); confere('troca · notas intactas', await notas(jo) === n0[0] && await notas(caio) === n0[1]);
  confere('troca · cada texto muda uma vez só', `${(await textos(jo)).split('|').slice(0, 2)} ${(await textos(caio)).split('|').slice(0, 3)}`, 'Visual,Visual Entrevistas,Entrevistas,F:Visual');

  // aba antiga (aberta antes de tudo) e rascunho no formato antigo não apagam a skill criada depois
  await api(m, `/api/projects/${A.pr}/categories`, { name: 'Nova', skills: ['Criada depois'] }); const criada = (await lista()).skillItems.find((s) => s.name === 'Criada depois').id;
  await api(m, `/api/people/${jo}/ratings`, { skillId: criada, managerScore: 3 }, 'PUT');
  await salva(velha); itens = (await lista()).skillItems; confere('aba antiga não apaga skill criada depois', itens.find((s) => s.id === criada)?.ratedPeople, 1);
  confere('aba antiga não apaga nota de skill renomeada', itens.find((s) => s.id === A.id.Pesquisa)?.ratedPeople, 2);
  const pj = await lista();
  await api(m, '/api/drafts', { scope: 'project', entityId: A.pr, payload: { form: { name: pj.name, segment: pj.segment, tagline: 'Do rascunho', strategy: '', indicators: [], competitors: [], links: [], skills: ['Dados'], invites: [] }, step: 0 } }, 'PUT');
  await naCarta(m); await salva(m); const comRascunho = await lista();
  confere('rascunho antigo não tira skill', comRascunho.tagline === 'Do rascunho' && pj.skillItems.every((s) => comRascunho.skillItems.some((x) => x.id === s.id)));

  // rotas: quem pode, o que é recusado, e nada pela metade
  const cat = (await db.skillCategory.findFirstOrThrow({ where: { projectId: A.pr } })).id, U = `/api/projects/${A.pr}`, UC = `${U}/categories/${cat}`;
  const corpoP = (x = {}) => ({ name: 'NÃO GRAVA', segment: 'Fintech', skills: comRascunho.skills, ...x }), corpoC = (x = {}) => ({ name: 'NÃO GRAVA', skills: ['Criada depois'], ...x });
  const anon = await pagina(); await anon.goto(BASE + '/entrar');
  for (const [quem, p, s] of [['IC', A.ics[0], 403], ['manager de fora', fora, 404], ['IC de fora', F.ics[0], 404], ['sem sessão', anon, 401]]) for (const [rota, u, c] of [['projeto', U, corpoP], ['categoria', UC, corpoC]])
    confere(`${quem} · ${rota} recebe ${s}`, (await api(p, u, c({ skillRenames: [{ id: A.id.Dados, name: 'Invadida' }] }), 'PATCH')).s, s);
  const X = A.id, r = (id, name) => ({ skillRenames: [{ id, name }] }), tira = (id, withRatings) => ({ skillRemovals: [{ id, withRatings }] });
  for (const [nome, u, c, s, msg] of [
    ['id de outro projeto', U, corpoP(r(F.id.Dados, 'X')), 409, /mudaram/], ['id de outro projeto na categoria', UC, corpoC(r(F.id.Dados, 'X')), 409, /mudaram/], ['remover id de outro projeto', U, corpoP(tira(F.id.Dados, true)), 409, /mudaram/],
    ['id repetido', U, corpoP({ skillRenames: [{ id: X.Dados, name: 'X' }, { id: X.Dados, name: 'Y' }] }), 409, /mudaram/], ['id nas duas listas', U, corpoP({ ...r(X.Dados, 'X'), ...tira(X.Dados, true) }), 409, /mudaram/],
    ['nome vazio', U, corpoP(r(X.Dados, '  ')), 400, /./], ['nome vazio na categoria', UC, corpoC(r(X.Dados, '')), 400, /./], ['nome longo', U, corpoP(r(X.Dados, 'x'.repeat(201))), 400, /200/], ['nome longo na categoria', UC, corpoC(r(X.Dados, 'x'.repeat(81))), 400, /80/],
    ['nome repetido', U, corpoP(r(X.Dados, 'ESCRITA')), 409, /Já existe uma skill/], ['nome repetido na categoria', UC, corpoC(r(X.Dados, 'escrita')), 409, /Já existe uma skill/], ['tirar com nota sem confirmar', U, corpoP({ ...r(X.Dados, 'Novo'), ...tira(X.Pesquisa, false) }), 409, /recebeu notas depois/],
  ]) { const x = await api(m, u, c, 'PATCH'); confere(`rota · ${nome}`, `${x.s} ${msg.test(x.error)}`, `${s} true`); }
  const agora = await lista(); confere('recusas não gravam nada', JSON.stringify([agora.name, agora.skillItems]) === JSON.stringify([comRascunho.name, comRascunho.skillItems]) && (await db.skillCategory.findUniqueOrThrow({ where: { id: cat } })).name === 'Nova' && (await lista(fora, F.pr)).skills.join() === NOMES.join());
  await api(m, U, corpoP({ name: 'Nimbo Pay', skills: agora.skills.map((s) => (s === 'Dados' ? 'DÁDOS' : s)), ...r(X.Dados, 'DÁDOS') }), 'PATCH'); await api(m, U, corpoP({ name: 'Nimbo Pay', skills: agora.skills.map((s) => (s === 'Dados' ? 'dádos' : s)), ...r(X.Dados, 'dádos') }), 'PATCH');
  confere('mudar só maiúsculas ou acento é aceito', (await lista()).skillItems.find((s) => s.id === X.Dados)?.name, 'dádos');
  await db.$disconnect();
}
await fim(b, errors);
