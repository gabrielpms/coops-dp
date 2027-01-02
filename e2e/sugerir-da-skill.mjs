// O manager sugere conteúdo de dentro da skill aberta, e a lista só avisa o que já espera resposta (docs/iniciativas/sugerir-da-skill/especificacao.md). O número no começo de cada checagem é o critério de aceite.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/sugerir-da-skill.mjs [cartas|acao|sugerir|rascunhos|pessoa|permissoes|acesso]   (sem nome, roda tudo)
// SHOTS=/tmp/pasta grava as telas.
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), { confere, fim } = placar();
const BASE = process.env.BASE ?? 'http://localhost:3000', so = process.argv[2], SENHA = 'senha-forte-123', db = new PrismaClient(), b = await chromium.launch(), errors = [], J = JSON.stringify;
let serial = 0;
const D = ':is(.coops-sheet, .coops-focus)', TITULO = '[aria-label="Título do conteúdo"]', LONGA = 'Pesquisa quantitativa e leitura de dados de comportamento em produto';
const NOMES = ['Pesquisa com usuários', 'Facilitação', LONGA, 'Escrita', 'Prototipação', 'Narrativa', 'Métricas', 'Visual'];

// ---------- na tela
const foto = async (p, nome) => { if (process.env.SHOTS) { await p.waitForTimeout(700); await p.screenshot({ path: `${process.env.SHOTS}/${nome}.png` }); } };
const ate = async (f, ms = 10_000) => { const t = Date.now(); let v; do { v = await f().catch(() => null); if (v) return v; await new Promise((r) => setTimeout(r, 80)); } while (Date.now() - t < ms); return v; };
const nota = (p, s, n) => p.locator(`[aria-label="Manager em ${s.name}: nota ${n}"]`), carta = (p, s) => p.locator(`[data-skill="${s.id}"]`), nomeDa = (p, s) => carta(p, s).locator('.ds-card-open');
/** O que a carta da lista diz: o nome acessível do botão da skill e a etiqueta. */
const diz = async (p, s) => `${(await nomeDa(p, s).getAttribute('aria-label')) ?? s.name} | ${(await carta(p, s).locator('.sk-tag').allInnerTexts()).join()}`, NADA = (s) => `${s.name} | `, quantas = (n) => `${n} ${n === 1 ? 'sugestão' : 'sugestões'}`, FOCO = (n, s) => `${s.name}. ${quantas(n)} à espera`, ESPERA = (n, s) => `${FOCO(n, s)} | ${quantas(n).toUpperCase()}`;
const foco = (p) => p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '');
const segue = (p) => p.click(`${D} .coops-btn--primary`), fechou = (p) => p.waitForSelector(D, { state: 'detached' }).then(() => true, () => false), esc = async (p) => { await p.keyboard.press('Escape'); return fechou(p); };
const abreSkill = async (p, s) => { await nomeDa(p, s).click(); await p.waitForSelector('.coops-focus'); await p.waitForTimeout(500); return p.locator(D).innerText(); };
const ACAO = `${D} button:has-text("Sugerir")`, abreSugerir = async (p, s) => { await abreSkill(p, s); await p.click(ACAO); await p.waitForSelector('.coops-sheet'); };
/** Onde está a ação na skill aberta: "nível 2", "solta" (o botão depois dos níveis) ou "". */
const onde = (p) => p.locator(ACAO).evaluateAll((l) => l.map((e) => (e.matches('.sk-acao') ? `nível ${e.previousElementSibling.textContent[0]}` : 'solta')).join());
const tipo = (p, t) => p.click(`${D} button.coops-card:has-text("${t}")`), texto = async (p) => (await p.locator(D).innerText()).replaceAll('\u00a0', ' ');
const envia = async (p, titulo) => { await p.fill(TITULO, titulo); for (let i = 0; i < 4; i++) { await segue(p); await p.waitForTimeout(120); } return fechou(p); };
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.coops-sheet, .coops-focus')].every((s) => s.scrollWidth <= s.clientWidth));
/** Posição de cada carta no documento, sem o efeito do cursor por cima. */
const lugares = (p) => p.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-skill]')].map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]).concat(document.documentElement.scrollHeight)));

// ---------- pessoas
const chama = (cookie) => async (method, url, body, mais = {}) => { const r = await fetch(BASE + url, { method, redirect: 'manual', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...mais }, body: body && J(body) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = {}; } return { s: r.status, d, t }; };
async function cadastra(name, email) {
  const c = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); // o código do convite é o de lib/invites.ts
  const invite = c ? `${c.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${c.id}`).digest('base64url')}` : undefined;
  const r = await fetch(BASE + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: J({ name, email, password: SENHA, role: 'MANAGER', invite }) });
  if (r.status !== 201) throw new Error(`cadastro de ${name}: ${await r.text()}`);
  const cookie = r.headers.get('set-cookie').split(';')[0]; return { name, email, cookie, api: chama(cookie) };
}
/** Marina é a dona e Caio é outro manager; Ana e Téo são designers; Olavo é dono de outro projeto. */
async function cena() {
  const st = `${Date.now()}${serial++}`, em = (n) => `sk-${n}${st}@x.com`, marina = await cadastra('Marina Duarte', em('marina'));
  const pr = (await marina.api('POST', '/api/projects', { name: 'Banco Aurora', segment: 'Fintech', skills: NOMES, invites: [['Ana Ribeiro', 'IC', 'ana'], ['Téo Martins', 'IC', 'teo'], ['Caio Nunes', 'MANAGER', 'caio']].map(([name, position, k]) => ({ name, email: em(k), position })) })).d.project.id;
  const ana = await cadastra('Ana Ribeiro', em('ana')), teo = await cadastra('Téo Martins', em('teo')), caio = await cadastra('Caio Nunes', em('caio')), olavo = await cadastra('Olavo Fora', em('olavo'));
  await olavo.api('POST', '/api/projects', { name: 'Outro', segment: 'Saúde', skills: ['Escrita'] });
  for (const w of [marina, ana, teo, caio]) { const p = await db.person.findFirstOrThrow({ where: { projectId: pr, user: { email: w.email } } }); Object.assign(w, { pid: p.id, uid: p.userId, sug: `/api/people/${p.id}/suggestions`, notas: `/api/people/${p.id}/ratings`, caminho: `/p/${pr}/pessoas/${p.id}/skills`, skills: `${BASE}/p/${pr}/pessoas/${p.id}/skills`, gym: `${BASE}/p/${pr}/pessoas/${p.id}/brain-gym` }); }
  return { pr, marina, ana, teo, caio, olavo, skills: await db.skill.findMany({ where: { projectId: pr }, orderBy: { position: 'asc' } }) };
}
const abre = async (w, opcoes = {}) => {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes }), [name, ...v] = w.cookie.split('='); await c.addCookies([{ name, value: v.join('='), url: BASE }]);
  const p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${w.name}) ${e.message.slice(0, 300)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|50[0-9])|ERR_FAILED|ERR_INTERNET/.test(m.text())) errors.push(`console (${w.name}) ${m.text().slice(0, 300)}`); });
  return p;
};
const avalia = async (quem, alvo, skill, campo, n) => { const r = await quem.api('PUT', alvo.notas, { skillId: skill.id, [campo]: n }); if (r.s >= 300) throw new Error(`nota: ${r.s} ${r.t}`); };
const sugere = async (quem, para, title, mais = {}) => { const r = await quem.api('POST', para.sug, { type: 'LIVRO', title, ...mais }); if (r.s !== 201) throw new Error(`sugerir ${title}: ${r.s} ${r.t}`); return r.d.suggestion.id; };

// ---------------------------------------------------------------- 1 e 2: as cartas da lista
async function cartas() {
  const { pr, marina, ana, skills: S } = await cena(), m = await abre(marina);
  for (const [i, n] of [1, 2, 3, 4, 5].entries()) await avalia(marina, ana, S[i], 'managerScore', n);
  await avalia(ana, ana, S[0], 'selfScore', 5); await avalia(ana, ana, S[5], 'selfScore', 1); const id = await sugere(marina, ana, 'Na nota 4', { skillId: S[3].id }); await sugere(marina, ana, 'Sem skill');
  await m.goto(ana.skills); const todas = []; for (const s of S) todas.push(await diz(m, s)); confere('1 só a skill com sugestão à espera traz a etiqueta', J(todas), J(S.map((s, i) => (i === 3 ? ESPERA(1, s) : NADA(s)))));
  confere('1 nenhuma carta fala em sugerir, e os botões são o nome e as cinco notas', await m.locator('[data-skill]').evaluateAll((l) => l.every((c) => !/Sugerir/.test(c.innerHTML) && c.querySelectorAll('button, a').length === 6)));
  confere('1 a etiqueta não é um botão, e o leitor de tela não a lê em dobro', await carta(m, S[3]).locator('.sk-tag').evaluate((e) => e.ariaHidden === 'true' && !e.closest('button, a') && getComputedStyle(e).cursor !== 'pointer')); await carta(m, S[3]).locator('.sk-tag').click(); confere('1 tocar nela não abre nada', await m.locator(D).count(), 0);
  const cor = (s, n) => nota(m, s, n).evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color].join()); confere('a régua do manager distingue a nota marcada, na carta escura e na clara', await cor(S[1], 2) !== await cor(S[1], 3) && await cor(S[0], 1) !== await cor(S[0], 2)); await foto(m, 'lista-1280');

  for (const w of [1280, 390]) {
    await m.setViewportSize({ width: w, height: 844 }); const s = S[6]; await nota(m, s, 2).scrollIntoViewIfNeeded(); const antes = await lugares(m), ruins = [];
    for (const n of [2, 4, 1, 1]) { await nota(m, s, n).click(); if (await lugares(m) !== antes || await m.locator(D).count() || await foco(m) !== `Manager em ${s.name}: nota ${n}` || await diz(m, s) !== NADA(s)) ruins.push(n); } confere(`2 ${w} px: dar, trocar e tirar a nota não move carta, não abre nada e mantém o foco`, J(ruins), '[]');
    await m.waitForLoadState('networkidle'); await m.reload(); confere(`2 ${w} px: nota dada e retirada rápido continua sem nota`, (await db.skillRating.findFirst({ where: { personId: ana.pid, skillId: s.id } }))?.managerScore ?? null, null);
  }

  // a etiqueta entrando: categoria e nome curtos e longos, notas claras e escuras, primeiro nome longo, cartas de 250 a 390 px
  const LONGO = 'Liderança de pessoas e desenvolvimento de time', cats = await Promise.all(['Design', LONGO].map((name) => db.skillCategory.create({ data: { projectId: pr, name } })));
  for (const [i, c] of [[0, cats[0]], [1, cats[1]], [2, cats[1]], [3, null], [4, cats[0]], [5, cats[1]]]) await db.skill.update({ where: { id: S[i].id }, data: { categoryId: c?.id ?? null } }); await db.skill.update({ where: { id: S[4].id }, data: { name: `${LONGA} digital` } });
  for (const i of [0, 1, 2, 4, 5]) await sugere(marina, ana, 'Mais uma', { skillId: S[i].id }); for (let i = 0; i < 11; i++) await sugere(marina, ana, `M${i}`, { skillId: S[0].id }); // 12 sugestões
  for (const primeiro of ['Ana', 'Maximiliana']) {
    await db.person.update({ where: { id: ana.pid }, data: { name: `${primeiro} Ribeiro` } }); await m.setViewportSize({ width: 390, height: 844 }); await m.goto(ana.skills); const ruins = []; let cresceu = 0;
    for (const w of [314, 334, 354, 390, 454, 1280]) { await m.setViewportSize({ width: w, height: 844 }); const x = await m.evaluate(() => { const c = [...document.querySelectorAll('[data-skill]')], t = [...document.querySelectorAll('.sk-tag')], alturas = () => { const g = c[0].parentElement; g.style.alignItems = 'start'; const h = c.map((e) => e.offsetHeight); g.style.alignItems = ''; return h; }, com = alturas(), l = [];
      for (const e of t) { const k = e.closest('[data-skill]'), r = e.firstChild.getBoundingClientRect(), n = k.querySelector('.ds-card-open').firstChild.getBoundingClientRect(), d = k.querySelector('.sk-nota').getBoundingClientRect(), cat = e.previousElementSibling?.getBoundingClientRect(); if (n.top - r.bottom < 3 || r.right > d.left || (cat && cat.bottom > r.top) || e.firstChild.scrollWidth > e.firstChild.clientWidth + 1 || Math.round(r.height) !== 22 || parseFloat(getComputedStyle(e.firstChild).fontSize) < 11) l.push(`${k.querySelector('.ds-card-open').textContent.slice(0, 20)} nome ${Math.round(n.top - r.bottom)} nota ${Math.round(d.left - r.right)} ${Math.round(r.height)}px`); }
      t.forEach((e) => { e.style.display = 'none'; }); const sem = alturas(); t.forEach((e) => { e.style.display = ''; }); return { l, dif: com.map((h, i) => h - sem[i]), nomes: c.map((e) => `${e.querySelector('.ds-card-open').textContent.length > 40 && /Liderança/i.test(e.querySelector('.sk-topo').textContent)}`) }; });
      cresceu = Math.max(cresceu, ...x.dif); x.dif.forEach((d, i) => { if (d < 0 || d > 8 || (d > 0 && x.nomes[i] !== 'true')) ruins.push([w, i, `cresce ${d}`]); }); if (x.l.length || !await semRolagem(m)) ruins.push([w, ...x.l]); if (w === 314) await carta(m, S[1]).scrollIntoViewIfNeeded(), await foto(m, `etiqueta-250-${primeiro}`); }
    confere(`2/12 etiqueta com "${primeiro}", de 250 px a 1280 px: cabe, não toca no nome nem na nota, e só cresce (até 8 px) com categoria e nome longos`, J(ruins), '[]'); console.log(`      maior crescimento: ${cresceu} px`);
  }
  await ana.api('PATCH', `${ana.sug}/${id}`, { answer: 'RECUSAR' }); await m.reload(); confere('1/7 respondida, a etiqueta sai', await diz(m, S[3]), NADA(S[3]));
}

// ---------------------------------------------------------------- 3: onde a ação fica na skill aberta
async function acao() {
  const { marina, ana, skills: S } = await cena(), m = await abre(marina), s = S[0]; await avalia(ana, ana, s, 'selfScore', 3); await m.goto(ana.skills); const lugar = [], naTela = [];
  for (const n of [1, 2, 3, 4, 5]) { await nota(m, s, n).click(); await abreSkill(m, s); lugar.push(await onde(m)); await esc(m); } confere('3 a ação acompanha o nível marcado, de 1 a 5, também igual ao da pessoa', lugar.join(), 'nível 1,nível 2,nível 3,nível 4,nível 5');
  await nota(m, s, 5).click(); const t = await abreSkill(m, s); confere('3 sem nota do manager: um botão depois dos níveis', `${await onde(m)} ${/ensina[\s\S]*Sugerir conteúdo\s+EVIDÊNCIAS/.test(t)}`, 'solta true'); await foto(m, 'aberta-sem-nota'); await esc(m);
  await m.setViewportSize({ width: 390, height: 844 }); await avalia(marina, ana, S[2], 'managerScore', 2); await db.skill.update({ where: { id: S[2].id }, data: { name: `${LONGA} digital para times de pagamentos e crédito` } }); await m.reload(); await nomeDa(m, S[2]).click(); await m.waitForTimeout(700); const r = await m.locator(ACAO).evaluate((e) => { const x = e.getBoundingClientRect(); return [Math.round(x.bottom), Math.round(x.height), Math.round(x.width)]; }); confere(`3/12 390 px, nome em várias linhas e nota 2: a ação aparece sem rolar (termina em ${r[0]} px) e tem 44 px`, r[0] <= 844 - 16 && r[1] >= 44 && await semRolagem(m)); await foto(m, 'aberta-390-nome-longo'); await esc(m);

  // a nota que não salva: a ação acompanha
  let solta; await m.route('**/ratings', async (x) => { await new Promise((f) => { solta = f; }); await x.fulfill({ status: 500, body: '{}' }); }); const falha = async () => { await ate(async () => solta); solta(); solta = null; await aparece(m, 'text=Não deu para salvar a nota.'); };
  await nota(m, S[3], 2).click(); await abreSkill(m, S[3]); const antes = await onde(m); await falha(); confere('2/3 a nota falha com a skill aberta: a ação sai do nível e vira o botão', `${antes} → ${await onde(m)}`, 'nível 2 → solta'); await esc(m);
  await nota(m, S[3], 1).click(); await abreSugerir(m, S[3]); await falha(); confere('9 a nota falha com a folha aberta: a folha fica', await m.locator('.coops-sheet').count(), 1); await esc(m); confere('5 e o foco volta ao nome da skill', await foco(m), S[3].name);
}

// ---------------------------------------------------------------- 3, 4, 5, 9 e 11: sugerir pela skill aberta
async function sugerir() {
  const { marina, ana, caio, skills: S } = await cena(), m = await abre(marina), s = S[0]; await avalia(marina, ana, s, 'managerScore', 2); await avalia(marina, ana, S[1], 'managerScore', 5);
  await m.goto(ana.skills); const antes = await lugares(m);
  await abreSugerir(m, s); const t = await texto(m); confere('4 a folha do tipo diz a skill', t.includes('O que você quer sugerir?') && t.includes(`Para a skill ${s.name}.`) || t); confere('11 é uma folha, e a página não se mexe', await m.locator('.coops-sheet[aria-modal=true]').count() === 1 && await lugares(m) === antes);
  await esc(m); confere('5 fechar sem enviar: o foco volta ao nome da skill', await foco(m), s.name);
  await abreSugerir(m, s); await tipo(m, 'Livro'); confere('4 o deck diz a skill', (await texto(m)).includes(`Para a skill ${s.name}. Uma pergunta por carta.`)); const alerta = () => m.locator(`${D} [role=alert]`).innerText();
  await segue(m); confere('9 título vazio', await alerta(), 'Dê um título ao conteúdo para seguir.'); await m.fill(TITULO, 'Livro'.padEnd(80, 'o')); await segue(m);
  const q2 = await texto(m); confere('4 a pergunta 2 pede só o link', q2.includes('Tem um link?') && q2.includes('É opcional. Dá para pular.') && !/LIGADA A UMA SKILL/.test(q2) && await m.locator(`${D} [role=radiogroup][aria-label=Skill]`).count() === 0 || q2);
  await m.fill('#sw-link', 'javascript:alert(1)'); await segue(m); confere('9 link inválido', await alerta(), 'Confira o link: ele não parece um endereço. Ou deixe em branco.'); await m.fill('#sw-link', 'exemplo.com'); await segue(m); await m.fill('[aria-label="Motivo da sugestão"]', 'Comece pelo capítulo 2.'); await segue(m);
  const re = await ate(async () => { const x = await m.locator('[data-deck-summary]').innerText(); return x.includes('SKILL') && x; }); confere('4 o resumo traz a skill', re.includes(s.name) || re);
  await m.route('**/suggestions', (r) => r.fulfill({ status: 500, body: '{}' })); await segue(m); confere('9 falha do servidor', await aparece(m, `${D} >> text=Não deu para enviar. O que você escreveu continua aqui. Tente de novo.`)); await m.unroute('**/suggestions');
  await m.context().setOffline(true); await segue(m); confere('9 sem conexão', `${await aparece(m, `${D} >> text=Sem conexão. Tente de novo.`)} ${await diz(m, s)}`, `true ${NADA(s)}`); await m.context().setOffline(false);
  await m.route('**/skills?_rsc*', async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue().catch(() => {}); }); // a atualização da página demora
  await m.evaluate((d) => { const x = document.querySelector(`${d} .coops-btn--primary`); x.click(); x.click(); }, D); await fechou(m);
  confere('5 volta para a lista: a etiqueta entra na hora, com o foco no nome e as cartas no lugar', `${await foco(m)} # ${await diz(m, s)} # ${new URL(m.url()).pathname === ana.caminho} ${await lugares(m) === antes}`, `${FOCO(1, s)} # ${ESPERA(1, s)} # true true`);
  const AVISO = `Sugestão enviada. “${'Livro'.padEnd(60, 'o')}…” espera a resposta de Ana.`; confere('5 confirmação, com o título em 60 caracteres', await aparece(m, '.coops-atoast.is-on') && await m.locator('.coops-atoast.is-on').innerText(), AVISO); await foto(m, 'enviada');
  const criadas = await db.studySuggestion.findMany({ where: { personId: ana.pid } }); confere('4/9 clique duplo: uma sugestão, ligada à skill', J(criadas.map((x) => [x.skillId === s.id, x.url, x.reason, x.type])), J([[true, 'exemplo.com', 'Comece pelo capítulo 2.', 'LIVRO']]));
  await m.waitForTimeout(3000); confere('5 a confirmação fica mais que 4 s', await m.locator('.coops-atoast.is-on').count(), 1); confere('5 e sai depois de 6 s', await ate(async () => (await m.locator('.coops-atoast.is-on').count()) === 0)); await m.unroute('**/skills?_rsc*');
  confere('5 a página atualizada não duplica', await diz(m, s), ESPERA(1, s)); await nota(m, s, 5).click(); confere('1 com nota 5, a contagem fica', await diz(m, s), ESPERA(1, s)); await m.reload(); confere('5 e depois de recarregar', await diz(m, s), ESPERA(1, s));

  await sugere(caio, ana, 'Do Caio', { skillId: s.id }); await m.reload(); const a = await abreSkill(m, s);
  confere('5 a skill aberta lista, da mais nova para a mais antiga', /ensina\s+MANAGER\s+Sugerir outro conteúdo\s+Já há 2 sugestões à espera\s+2 SUGESTÕES À ESPERA\s+Do Caio\s+Sugerido por Caio Nunes\s+Livroo+\s+Sugerido por você\s+EVIDÊNCIAS/.test(a) || a); confere('11 é a carta em foco', await m.locator('.coops-focus[aria-modal=true]').count(), 1); await foto(m, 'aberta-1280');
  await esc(m); confere('5 fechar a skill: o foco volta ao nome', await foco(m), FOCO(2, s));
  await abreSkill(m, S[2]); await m.click(`${D} button:text-is("Sugerir conteúdo")`); await m.waitForSelector('.coops-sheet'); confere('11 uma camada por vez', await m.locator(D).count(), 1); await esc(m); confere('5 desistir na folha devolve o foco ao nome', await foco(m), S[2].name);
  await abreSkill(m, S[2]); await m.click(`${D} button:text-is("Sugerir conteúdo")`); await tipo(m, 'Vídeo'); await envia(m, 'Pelo nome'); confere('5 enviada sem nota do manager: foco no nome', await foco(m), FOCO(1, S[2]));
  await carta(m, S[2]).locator('.ds-card-open').click(); confere('5 a confirmação some quando outra camada abre', await ate(async () => (await m.locator('.coops-atoast.is-on').count()) === 0, 1500)); await m.click(`${D} button:text-is("Sugerir outro conteúdo")`); await tipo(m, 'Curso'); await envia(m, 'Mais uma'); confere('5 sugerir outra', `${await diz(m, S[2])} ${await db.studySuggestion.count({ where: { personId: ana.pid, skillId: S[2].id } })}`, `${ESPERA(2, S[2])} 2`); confere('3 com sugestão e sem nota: a lista e, depois, o botão', /SUGESTÕES À ESPERA[\s\S]*Pelo nome[\s\S]*Sugerir outro conteúdo\s+EVIDÊNCIAS/.test(await abreSkill(m, S[2])) && await onde(m), 'solta'); await esc(m);
  // muitas à espera, em tela baixa
  const LONGOS = Array.from({ length: 10 }, (_, i) => `Título ${i} ${'comprido que continua '.repeat(5)}`.trim()); for (const t of LONGOS) await sugere(marina, ana, t, { skillId: s.id }); await m.setViewportSize({ width: 390, height: 600 }); await m.reload(); const c = await abreSkill(m, s);
  confere('5/11 doze à espera: todas inteiras, sem "ver mais", e a carta em foco rola', LONGOS.every((t) => c.replaceAll('\u00a0', ' ').includes(t)) && await m.locator('.coops-focus').evaluate((e) => [e, ...e.querySelectorAll('*')].some((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight)) && await m.locator('.sk-espera :is(button, summary)').count() === 0); confere('12 390 px: sem rolagem lateral', await semRolagem(m));
}

// ---------------------------------------------------------------- 8 e 13: rascunhos
async function rascunhos() {
  const { marina, ana, teo, skills: [s1, s2] } = await cena(), m = await abre(marina); for (const w of [ana, teo]) for (const s of [s1, s2]) await avalia(marina, w, s, 'managerScore', 1);
  const escopos = async () => (await db.draft.findMany({ where: { userId: marina.uid, scope: { startsWith: 'study-suggestion' } } })).map((d) => `${d.entityId === ana.pid ? 'ana' : 'teo'} ${d.scope.replace(s1.id, 's1').replace(s2.id, 's2')} ${d.payload.form.title}`).sort().join(' | ');
  const rascunha = async (s, t) => { await abreSugerir(m, s); await tipo(m, 'Livro'); const tinha = await m.inputValue(TITULO); if (t) { await m.fill(TITULO, t); await m.waitForTimeout(100); } await esc(m); return tinha; };
  await m.goto(ana.gym); await m.click('button:text-is("+ Sugerir conteúdo")'); await tipo(m, 'Livro'); await m.fill(TITULO, 'Do Brain gym'); await esc(m);
  await m.goto(ana.skills); confere('8 não traz o rascunho do Brain gym', await rascunha(s1, 'Da skill 1'), ''); confere('8 nem o de outra skill', await rascunha(s2, 'Da skill 2'), ''); confere('8 reabrir recupera, na mesma visita', await rascunha(s1), 'Da skill 1');
  await m.waitForLoadState('networkidle'); await m.goto(teo.skills); confere('8 nem o de outra pessoa', await rascunha(s1, 'Do Téo'), ''); await m.waitForLoadState('networkidle');
  await m.goto(ana.skills); confere('8 recupera depois de recarregar', `${await rascunha(s1)} | ${await rascunha(s2)}`, 'Da skill 1 | Da skill 2'); confere('8 quatro rascunhos separados', await escopos(), 'ana study-suggestion Do Brain gym | ana study-suggestion:s1 Da skill 1 | ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  const j = (await marina.api('GET', '/api/me/export?formato=json')), decks = (function acha(o) { return Array.isArray(o) ? o.flatMap(acha) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => (k === 'rascunhos' ? v : acha(v))) : []; })(JSON.parse(j.t));
  confere('13 "Baixar meus dados" traz os quatro com o mesmo nome e sem o texto sobre outra pessoa', `${decks.filter((d) => d.deck === 'study-suggestion' && d.conteudo === null).length} ${/Da skill 1|Do Téo/.test(j.t)}`, '4 false'); confere('13 e no arquivo para ler, sem o código da skill', !(await marina.api('GET', '/api/me/export?formato=html')).t.includes(`study-suggestion:${s1.id}`));
  await abreSugerir(m, s1); await tipo(m, 'Livro'); await envia(m, 'Enviada'); await m.waitForTimeout(900); confere('8 enviar apaga só o rascunho enviado', await escopos(), 'ana study-suggestion Do Brain gym | ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  await abreSkill(m, s1); await m.click(ACAO); await tipo(m, 'Livro'); confere('8 a próxima da mesma skill começa vazia', await m.inputValue(TITULO), ''); await esc(m);
  await m.goto(ana.gym); await m.click('button:text-is("+ Sugerir conteúdo")'); await tipo(m, 'Livro'); confere('8 o do Brain gym continua lá', await m.inputValue(TITULO), 'Do Brain gym'); await envia(m, 'Pelo Brain gym'); await m.waitForTimeout(900); confere('8 enviar pelo Brain gym não apaga os das skills', await escopos(), 'ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  const r = await ana.api('POST', '/api/me/deletion', { currentPassword: SENHA }), x = await marina.api('POST', `/api/deletions/${r.d.deletion.id}`, { approve: true, projectId: (await db.person.findUniqueOrThrow({ where: { id: ana.pid } })).projectId, keepRecords: true }); confere('13 a exclusão da conta da pessoa leva o rascunho sobre ela', `${x.s} ${await escopos()}`, '200 teo study-suggestion:s1 Do Téo');
}

// ---------------------------------------------------------------- 5, 6 e 7: a pessoa vê, responde, e a skill acompanha
async function pessoa() {
  const { marina, ana, caio, skills: S } = await cena(), m = await abre(marina), a = await abre(ana), [s, outra] = S; for (const x of [s, outra]) await avalia(marina, ana, x, 'managerScore', 1);
  await m.goto(ana.skills); await abreSugerir(m, s); await tipo(m, 'Livro'); await envia(m, 'Entrevistas'); confere('6 chega como Novidade', (await ana.api('GET', '/api/notifications')).d.items.filter((x) => x.type === 'SUGESTAO').length, 1);
  await a.goto(ana.skills); confere('10 a lista da própria pessoa não traz etiqueta nem ação', `${await diz(a, s)} ${await a.locator('.sk-tag, .sk-nota').count()}`, `${NADA(s)} 0`); const t = await abreSkill(a, s); confere('5 a pessoa vê a sugestão e o caminho para responder', /1 SUGESTÃO À ESPERA\s+Entrevistas\s+Sugerido por Marina Duarte\s+Responder no Brain gym/.test(t) && !t.includes('Sugerir') || t); confere('7 sem resposta não conta como estudo', t.includes('Nenhum estudo ligado')); await foto(a, 'pessoa-aberta');
  await esc(a); const v = await abreSkill(a, outra); confere('5 sem sugestão, nada novo', !/À ESPERA|Responder no Brain gym/.test(v) || v); await esc(a);
  await abreSkill(a, s); await a.click(`${D} a:text-is("Responder no Brain gym")`); await a.waitForURL('**/brain-gym'); const c = a.locator('[data-pending][aria-label="Sugestão: Entrevistas"]'); const tc = await c.innerText().then((x) => x.replaceAll('\u00a0', ' ')); confere('6 no Brain gym, com a tag e a skill', tc.includes('SUGESTÃO') && tc.includes(s.name) || tc);
  await a.waitForLoadState('networkidle'); await a.click('[aria-label="Pôr na fila: Entrevistas"]'); await c.waitFor({ state: 'detached' }); confere('6 o conteúdo nasce ligado à skill', (await db.studyItem.findFirst({ where: { personId: ana.pid } }))?.skillId, s.id);
  await a.goto(ana.skills); const d = await abreSkill(a, s); confere('6/7 aceita: conta como estudo e sai da espera', d.includes('1 estudo ligado') && !/À ESPERA/.test(d) || d); await m.reload(); confere('7 e a etiqueta sai da lista do manager', await diz(m, s), NADA(s));
  const nao = await sugere(caio, ana, 'Deixada', { skillId: s.id }), fora = await sugere(caio, ana, 'Retirada', { skillId: s.id }); await m.reload(); confere('5 a de outro manager também aparece', await diz(m, s), ESPERA(2, s));
  await ana.api('PATCH', `${ana.sug}/${nao}`, { answer: 'RECUSAR' }); await caio.api('DELETE', `${ana.sug}/${fora}`); const k = await abre(caio); for (const p of [m, k]) { await (p === m ? p.reload() : p.goto(ana.skills)); confere(`7 recusada e retirada saem (${p === m ? 'outro manager' : 'quem sugeriu'})`, `${await diz(p, s)} ${/Deixada|Retirada/.test(await p.content())}`, `${NADA(s)} false`); }
}

// ---------------------------------------------------------------- 10: quem pode, na tela, nos dados e na API
async function permissoes() {
  const { marina, ana, teo, caio, olavo, skills: [s] } = await cena(); await avalia(marina, ana, s, 'managerScore', 1); await avalia(marina, caio, s, 'managerScore', 1); await avalia(caio, marina, s, 'managerScore', 1); await sugere(marina, ana, 'Título reservado', { skillId: s.id, reason: 'Motivo reservado' });
  await marina.api('PUT', '/api/drafts', { scope: `study-suggestion:${s.id}`, entityId: ana.pid, payload: { form: { title: 'Rascunho reservado' }, step: 0 } });
  for (const [nome, w, ve] of [['outro IC', teo, false], ['de outro projeto', olavo, false], ['outro manager', caio, true], ['a própria pessoa', ana, true]]) { const x = [await w.api('GET', ana.caminho), await w.api('GET', ana.caminho, undefined, { RSC: '1' })]; confere(`10 dados da página, ${nome}: título ${ve ? 'vai' : 'não vai'}`, x.map((r) => r.t.includes('Título reservado')).join(), `${ve},${ve}`); confere(`10 dados da página, ${nome}: sem o motivo nem o rascunho de Marina`, x.some((r) => /Motivo reservado|Rascunho reservado/.test(r.t)), false); }
  for (const [nome, w, alvo] of [['IC na página de outra pessoa', teo, ana], ['IC na página do manager', ana, caio]]) { const p = await abre(w); await p.goto(alvo.skills); confere(`10 ${nome}: volta ao hub`, new URL(p.url()).pathname, '/hub'); await p.context().close(); }
  for (const [nome, w, alvo] of [['IC na própria página', ana, ana], ['manager na própria página', marina, marina]]) { const p = await abre(w); await p.goto(alvo.skills); const t = await abreSkill(p, s); confere(`10 ${nome}: sem etiqueta nem ação`, `${await p.locator('.sk-tag, .sk-acao').count()} ${/Sugerir/.test(t)} ${/À ESPERA/.test(t)}`, `0 false ${w === ana}`); await p.context().close(); }
  const corpo = { type: 'LIVRO', title: 'x', skillId: s.id, fromSkill: true }; for (const [nome, api, alvo, st] of [['sem sessão', chama(), ana, 401], ['IC para outra pessoa', teo.api, ana, 403], ['IC para si', ana.api, ana, 403], ['manager para si', marina.api, marina, 403], ['de outro projeto', olavo.api, ana, 404]]) confere(`10 API: ${nome}`, (await api('POST', alvo.sug, corpo)).s, st);
  const ls = await db.skill.findFirstOrThrow({ where: { projectId: { not: s.projectId }, project: { owner: { email: olavo.email } } } }).catch(() => null);
  for (const [nome, x] of [['sem skill', { skillId: null }], ['skill vazia', { skillId: undefined }], ['skill que não existe', { skillId: '00000000-0000-4000-8000-000000000000' }], ...(ls ? [['skill de outro projeto', { skillId: ls.id }]] : []), ['fromSkill inválido', { fromSkill: 'sim' }]]) confere(`API, ${nome}`, (await marina.api('POST', ana.sug, { ...corpo, ...x })).s, 400); confere('API: recusas não criam nada nem apagam o rascunho', `${await db.studySuggestion.count({ where: { personId: ana.pid } })} ${await db.draft.count({ where: { userId: marina.uid, scope: `study-suggestion:${s.id}` } })}`, '1 1');
}

// ---------------------------------------------------------------- 12: toque, teclado, leitor de tela e movimento reduzido
async function acesso() {
  const { marina, ana, skills: S } = await cena(); for (const s of S) await avalia(marina, ana, s, 'managerScore', 2); await sugere(marina, ana, 'Já enviada', { skillId: S[1].id });
  const m = await abre(marina, { viewport: { width: 390, height: 844 }, hasTouch: true }); await m.goto(ana.skills);
  const miudos = (raiz) => m.locator(raiz).evaluate((d) => { const t = [...d.querySelectorAll('button, a')].filter((e) => e.offsetParent && Math.round(e.offsetHeight) < 44).map((e) => `toque ${e.textContent}`), l = [...d.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => `letra ${e.textContent}`); return [...t, ...l].join(); });
  confere('12 390 px, carta da lista: toque de 44 px e texto de 11 px', await miudos(`[data-skill="${S[1].id}"]`), ''); await nomeDa(m, S[1]).tap(); await m.waitForSelector(D); await m.waitForTimeout(600); confere('12 390 px, skill aberta: toque de 44 px e texto de 11 px', await miudos('.coops-focus'), ''); confere('12 390 px: skill aberta sem rolagem lateral', await semRolagem(m)); await esc(m);
  const LONGO = 'w'.repeat(120); await nomeDa(m, S[2]).tap(); await m.waitForSelector(D); await m.waitForTimeout(600); await m.locator(ACAO).tap(); await m.waitForSelector('.coops-sheet'); confere('12 390 px: escolha do tipo sem rolagem lateral', await semRolagem(m)); await tipo(m, 'Livro'); await envia(m, LONGO); await aparece(m, '.coops-atoast.is-on'); await m.waitForTimeout(500); confere('12 390 px: a confirmação cabe na tela', await m.locator('.coops-atoast.is-on').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 16 && r.right <= innerWidth - 16 && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth; }) && await semRolagem(m)); await foto(m, 'aviso-390');

  // só teclado, movimento reduzido, e o que o leitor de tela recebe
  const k = await abre(marina, { reducedMotion: 'reduce' }), cdp = await k.context().newCDPSession(k), arvore = async () => (await cdp.send('Accessibility.getFullAXTree')).nodes.filter((n) => !n.ignored), parado = () => k.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect.getKeyframes().some((q) => ['transform', 'translate', 'rotate', 'scale', 'left', 'top'].some((y) => y in q))).length);
  const tab = async (alvo) => { for (let i = 0; i < 90; i++) { if (new RegExp(alvo).test(await foco(k))) return true; await k.keyboard.press('Tab'); } return `não chegou em ${alvo}`; };
  await k.goto(ana.skills); confere('12 leitor de tela: a região de aviso já está na página, vazia', await k.locator('.coops-asr[role=status]').evaluateAll((l) => l.filter((e) => e.textContent === '' && getComputedStyle(e).visibility === 'visible').length >= 1));
  confere('12 teclado: chega ao nome da skill', await tab(`^${S[3].name}`)); await k.keyboard.press('Enter'); await k.waitForSelector(D); confere('12 movimento reduzido: a skill aparece parada', await parado(), 0); confere('12 teclado: chega à ação', await tab('^Sugerir conteúdo')); await k.keyboard.press('Enter'); await k.waitForSelector('.coops-sheet'); confere('12 movimento reduzido: a folha aparece parada', await parado(), 0); confere('12 teclado: escolhe o tipo', await tab('Podcast')); await k.keyboard.press('Enter'); await tab('Título do conteúdo'); await k.keyboard.type('Pelo teclado'); for (let i = 0; i < 3; i++) { await tab('^Próxima'); await k.keyboard.press('Enter'); await k.waitForTimeout(150); } await tab('^Enviar'); await k.keyboard.press('Enter'); await fechou(k);
  confere('12 movimento reduzido: o aviso aparece parado', await parado(), 0); confere('12 teclado: o foco vai para o nome da skill', await foco(k), FOCO(1, S[3])); const TX = 'Sugestão enviada. “Pelo teclado” espera a resposta de Ana.'; await ate(async () => (await k.locator('.coops-asr[role=status]').allInnerTexts()).includes(TX));
  const nos = await arvore(), lidos = nos.filter((n) => n.role?.value === 'StaticText' && n.name?.value === TX), pai = (n) => nos.find((x) => x.nodeId === n.parentId) ?? null; confere('12 leitor de tela: o aviso é lido uma vez, em uma região "status"', `${lidos.length} ${lidos.map((n) => pai(n)?.role?.value).join()}`, '1 status');
  confere('12 leitor de tela: nome da skill com a contagem e "abre diálogo"', J(nos.filter((n) => n.role?.value === 'button' && n.name?.value === FOCO(1, S[3])).map((n) => n.properties.find((p) => p.name === 'hasPopup')?.value.value)), '["dialog"]');
  await k.keyboard.press('Enter'); await k.waitForSelector('.coops-focus'); confere('12 leitor de tela: a ação diz o que já há', await k.getByRole('button', { name: 'Sugerir outro conteúdo Já há 1 sugestão à espera', exact: true }).count(), 1); confere('12 leitor de tela: lista com nome', await k.getByRole('list', { name: '1 SUGESTÃO À ESPERA' }).getByRole('listitem').count(), 1); confere('12 teclado: "Sugerir outro conteúdo"', await tab('^Sugerir outro conteúdo')); await k.keyboard.press('Escape'); confere('12 teclado: Esc devolve o foco', await fechou(k) && await foco(k), FOCO(1, S[3]));
}

for (const [nome, parte] of Object.entries({ cartas, acao, sugerir, rascunhos, pessoa, permissoes, acesso })) if (!so || so === nome) try { const t = Date.now(); console.log(`--- ${nome}`); await parte(); console.log(`--- ${nome}: ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { confere(`${nome} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => /sugerir-da-skill\.mjs/.test(l)) ?? ''}`, false); }
await db.$disconnect(); await fim(b, errors);
