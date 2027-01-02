// Jornada vazia no perfil (docs/iniciativas/jornada-vazia). Precisa de DATABASE_URL do banco descartável: o teste recua o ciclo de cartas para criar pendências.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando, primeiraEntrada } from './apoio/pagina.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-jv-';
const { confere, fim } = placar(); const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const mk = async (w = 1280, h = 900) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = esperaPronta(await c.newPage()); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]|500/.test(m.text())) errors.push('console ' + m.text().slice(0, 300)); }); return p; };
const api = (p, u, d, m = 'POST') => p.evaluate(async ([u, d, m]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; }, [u, d, m]);
const stamp = Date.now(), PW = 'provisoria-123', OBJ = { kind: 'OBJETIVO', title: 'Objetivo pela API', activities: [{ title: 'Entrevistas', signal: '5 feitas' }] };
const VAZIA = 'article[aria-label="Deck de jornada vazio"]', PILHA = 'a[aria-label="Abrir o deck de Jornada"]', BOTAO = `${VAZIA} a.coops-btn`;
const PROPRIO = 'Escreva aonde você quer chegar no ciclo. O check-in é um bom momento para alinhar.', DO_MANAGER = 'Defina com a pessoa o objetivo, os sinais e o foco do ciclo.';
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const cadastro = async (nome, email) => { const p = await mk(); await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', nome); await p.fill('#cad-email', email); await p.fill('#cad-senha', PW); await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle'); return p; };
const entra = async (email, ...v) => { const p = await mk(...v); await primeiraEntrada(p, BASE, email, PW); return p; };

// ---- preparo: duas pessoas, uma segunda gestora e alguém de fora
const [m, fora] = await Promise.all([cadastro('Marina Gestora', `jvm${stamp}@x.com`), cadastro('Gestor de Fora', `jvf${stamp}@x.com`)]);
const pr = (await api(m, '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'] })).project.id;
await api(fora, '/api/projects', { name: 'Outro Projeto', segment: 'Fintech', skills: ['Pesquisa'] });
const membro = async (name, e) => (await api(m, `/api/projects/${pr}/members`, { name, email: e, password: PW })).person.id;
const jo = await membro('Joana Reis', `jvj${stamp}@x.com`), ana = await membro('Ana Outra', `jva${stamp}@x.com`);
const eu = (await db.person.findFirstOrThrow({ where: { projectId: pr, user: { email: `jvm${stamp}@x.com` } } })).id;
const [j, a, anon] = await Promise.all([entra(`jvj${stamp}@x.com`, 390, 844), entra(`jva${stamp}@x.com`), mk().then(async (p) => { await p.goto(BASE + '/entrar'); return p; })]);
const perfil = (id) => `${BASE}/p/${pr}/pessoas/${id}`;
const conta = (id) => db.journeyGoal.count({ where: { personId: id } });

const vazia = async (quem, p, id, texto) => {
  await p.goto(perfil(id)); await p.waitForSelector(VAZIA); const t = await p.locator(VAZIA).innerText();
  confere(`${quem}: título, texto e botão`, t.includes('Sem objetivo no ciclo') && t.includes(texto) && t.includes('Definir objetivo') || t);
  confere(`${quem}: sem a trava`, !/Vem do seu manager|junto com seu manager/.test(t));
  confere(`${quem}: o botão leva à Jornada da pessoa`, await p.locator(BOTAO).getAttribute('href'), `/p/${pr}/pessoas/${id}/jornada`);
};
/** Cria o primeiro objetivo pela tela e confere a volta ao perfil. */
const cria = async (quem, p, id, titulo) => {
  await p.waitForURL(`**/pessoas/${id}/jornada`); await p.waitForSelector('h1:text-is("Jornada")'); await p.waitForLoadState('networkidle');
  const proxima = async () => { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); };
  await p.click('button:text-is("+ Carta")'); await p.click('[role=dialog] button.coops-card:has-text("Objetivo")'); await p.fill('textarea[aria-label="Objetivo"]', '   '); await proxima();
  confere(`${quem}: objetivo em branco não passa`, await p.locator('span[role=alert]').first().innerText(), /objetivo para seguir/);
  await p.fill('textarea[aria-label="Objetivo"]', titulo); await proxima(); await proxima();
  await p.fill('input[aria-label="Nova atividade"]', 'Conduzir entrevistas'); await p.keyboard.press('Enter'); await proxima(); await p.fill('textarea[aria-label="Sinal da atividade Conduzir entrevistas"]', 'Síntese apresentada'); await proxima();
  // a API falha uma vez: nada se perde, e tentar de novo grava
  await p.route('**/journey', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), { times: 1 });
  await gravando(p, '/journey', () => p.click('button:text-is("Criar carta")'), 'recusa'); confere(`${quem}: erro da API avisa e mantém o deck`, await aparece(p, '[role=alert]') && await p.locator('button:text-is("Criar carta")').isVisible() && await conta(id) === 0);
  await gravando(p, '/journey', () => p.dblclick('button:text-is("Criar carta")')); await p.waitForSelector(`button[aria-label="Abrir ${titulo}"]`); await p.waitForTimeout(500);
  const no = await db.journeyGoal.findMany({ where: { personId: id } });
  confere(`${quem}: clique duplo cria uma carta só`, no.length, 1); confere(`${quem}: o banco guarda quem criou`, no[0]?.createdById, (await db.person.findUniqueOrThrow({ where: { id } })).userId);
  await p.goBack(); confere(`${quem}: ao voltar, a pilha tem o objetivo`, await aparece(p, PILHA) && (await p.locator(PILHA).innerText()).includes(titulo.slice(0, 30)) && await p.locator(VAZIA).count() === 0);
  await p.reload(); confere(`${quem}: e continua depois de recarregar`, await aparece(p, PILHA) && (await p.locator(PILHA).innerText()).includes(titulo.slice(0, 30)) && await p.locator(VAZIA).count() === 0);
};

// ---- critérios 1, 2 e 7: IC em 390 px, só pelo teclado até a Jornada · critério 3: manager no próprio perfil, 1280 px
await Promise.all([
  (async () => {
    await vazia('IC', j, jo, PROPRIO); confere('390 px: perfil sem rolagem lateral', await semRolagem(j));
    const c = await j.locator(VAZIA).boundingBox(), h = await j.locator(BOTAO).boundingBox(); console.log('     botão', h, 'carta', c);
    confere('390 px: carta e botão dentro da tela', c.x >= 0 && c.x + c.width <= 390 && h.x >= c.x && h.x + h.width <= c.x + c.width); confere('390 px: botão com 44 px ou mais', h.height >= 44);
    await j.locator(VAZIA).scrollIntoViewIfNeeded(); await j.waitForTimeout(900); await j.screenshot({ path: S + 'ic-390.png' });
    await j.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.(); }); let n = 0; const focado = () => j.evaluate((s) => document.activeElement === document.querySelector(s), BOTAO);
    while (n++ < 60 && !(await focado())) { await j.keyboard.press('Tab'); await j.waitForTimeout(400); } // sem pausa, um Tab interrompe a rolagem suave do anterior
    confere('teclado: Tab chega ao botão', await focado()); const o = await j.locator(BOTAO).evaluate((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`; }); confere('teclado: foco visível', !/^none .* none$/.test(o) || o);
    await j.waitForTimeout(1500); await j.screenshot({ path: S + 'ic-390-foco.png' });
    const v = await j.locator(BOTAO).boundingBox(); confere('teclado: o botão com foco fica à vista', v.y > -1 && v.y + v.height < 845 || v); /* a rolagem para em pixel inteiro, e o botão pode ficar uma fração depois da borda */ await j.keyboard.press('Enter'); await j.waitForURL('**/jornada'); confere('teclado: Enter abre a Jornada', true);
    await cria('IC', j, jo, 'Liderar a pesquisa de onboarding'); await j.locator(PILHA).scrollIntoViewIfNeeded(); await j.waitForTimeout(900); confere('390 px: pilha sem rolagem lateral', await semRolagem(j)); await j.screenshot({ path: S + 'ic-390-pilha.png' });
  })(),
  (async () => {
    await vazia('manager no próprio perfil', m, eu, PROPRIO); await m.locator(VAZIA).scrollIntoViewIfNeeded(); await m.waitForTimeout(900); await m.screenshot({ path: S + 'manager-1280.png' });
    await m.dblclick(BOTAO); await cria('manager', m, eu, 'Formar duas lideranças');
  })(),
  // ---- critério 6: IC, gente de fora e sem sessão
  (async () => {
    await a.goto(perfil(jo)); confere('outro IC não abre o perfil', new URL(a.url()).pathname, '/hub'); await a.goto(perfil(jo) + '/jornada'); confere('outro IC não abre a Jornada', new URL(a.url()).pathname, '/hub');
    confere('outro IC não cria carta (403)', (await api(a, `/api/people/${eu}/journey`, OBJ)).s, 403); confere('IC não cria carta para quem ainda não tem (403)', (await api(j, `/api/people/${ana}/journey`, OBJ)).s, 403);
    confere('pessoa de outro projeto (404)', (await api(fora, `/api/people/${ana}/journey`, OBJ)).s, 404); confere('sem sessão (401)', (await api(anon, `/api/people/${ana}/journey`, OBJ)).s, 401);
    confere('ninguém sem acesso criou carta', await conta(ana), 0);
    await vazia('segundo IC', a, ana, PROPRIO);
  })(),
]);

// ---- critério 4: manager no perfil de outra pessoa
await vazia('manager no perfil de outra pessoa', m, ana, DO_MANAGER); await m.locator(VAZIA).scrollIntoViewIfNeeded(); await m.waitForTimeout(900); await m.screenshot({ path: S + 'manager-outra-1280.png' });
await m.click(BOTAO); await m.waitForURL(`**/pessoas/${ana}/jornada`); confere('manager abre a Jornada da pessoa', await aparece(m, 'h1:text-is("Jornada")') && await aparece(m, 'text=Montar a jornada do ciclo')); await m.waitForTimeout(700); await m.screenshot({ path: S + 'manager-outra-jornada.png' });

// ---- critério 5: pendências do ciclo anterior, para a própria pessoa e para o manager
const d = new Date(), q = Math.floor(d.getMonth() / 3) + 1, antes = q === 1 ? `${d.getFullYear() - 1}-Q4` : `${d.getFullYear()}-Q${q - 1}`;
for (const n of [1, 2]) await api(a, `/api/people/${ana}/journey`, { ...OBJ, title: `Pendente ${n}` });
await db.journeyGoal.updateMany({ where: { personId: ana }, data: { cycle: antes } });
await Promise.all([['IC', a], ['manager', m]].map(async ([quem, p]) => {
  await p.goto(perfil(ana)); const t = await p.locator(VAZIA).innerText();
  confere(`pendências, ${quem}: título e ação`, t.includes(`2 cartas ficaram do ${antes.slice(5)} ${antes.slice(0, 4)}`) && t.includes('Decidir o que continua') && !t.includes('Definir objetivo') || t);
  await p.locator(VAZIA).scrollIntoViewIfNeeded(); await p.waitForTimeout(900); await p.screenshot({ path: `${S}pendencias-${quem}.png` });
  await p.click(BOTAO); await p.waitForURL('**/jornada?virada=1'); confere(`pendências, ${quem}: a Jornada abre no aviso, e ele abre a escolha`, await aparece(p, '[data-carry]') && await p.click('[data-carry]').then(() => aparece(p, '.jr-carry')));
}));
await db.$disconnect(); await fim(b, errors);
