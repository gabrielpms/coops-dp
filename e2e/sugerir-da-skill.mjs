// O manager dá nota baixa em Skills e sugere conteúdo dali mesmo (docs/iniciativas/sugerir-da-skill/especificacao.md). O número no começo de cada checagem é o critério de aceite.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/sugerir-da-skill.mjs [convite|sugerir|rascunhos|pessoa|permissoes|acesso]   (sem nome, roda tudo)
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
const nota = (p, s, n) => p.locator(`[aria-label="Manager em ${s.name}: nota ${n}"]`), carta = (p, s) => p.locator(`[data-skill="${s.id}"]`), pilula = (p, s) => carta(p, s).locator('.sk-pill');
const textoPilula = async (p, s) => (await pilula(p, s).innerText()).replace(/\s+/g, ' '), nomePilula = async (p, s) => ((await pilula(p, s).count()) ? pilula(p, s).getAttribute('aria-label') : ''), CONVITE = (s) => `Sugerir conteúdo para ${s.name}`, ESPERA = (n, s) => `${n} ${n === 1 ? 'sugestão' : 'sugestões'} à espera em ${s.name}. Abrir a skill`;
const foco = (p) => p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '');
const segue = (p) => p.click(`${D} .coops-btn--primary`), fechou = (p) => p.waitForSelector(D, { state: 'detached' }).then(() => true, () => false), esc = async (p) => { await p.keyboard.press('Escape'); return fechou(p); };
const abreSkill = async (p, s) => { await carta(p, s).locator('.ds-card-open').click(); await p.waitForSelector('.coops-focus'); await p.waitForTimeout(500); return p.locator(D).innerText(); };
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

// ---------------------------------------------------------------- 1 e 2: o convite e a nota
async function convite() {
  const { marina, ana, skills: S } = await cena(), m = await abre(marina);
  for (const [i, n] of [1, 2, 3, 4, 5].entries()) await avalia(marina, ana, S[i], 'managerScore', n);
  await avalia(ana, ana, S[0], 'selfScore', 5); await avalia(ana, ana, S[5], 'selfScore', 1); await sugere(marina, ana, 'Na nota 4', { skillId: S[3].id }); await sugere(marina, ana, 'Sem skill');
  await m.goto(ana.skills); const nomes = []; for (const s of S) nomes.push(await nomePilula(m, s));
  confere('1 notas 1 a 5 do manager, nota 1 só da pessoa e duas sem nota', J(nomes), J([CONVITE(S[0]), CONVITE(S[1]), '', ESPERA(1, S[3]), '', '', '', '']));
  confere('6 (escopo) a régua do manager na carta escura distingue a nota marcada', await nota(m, S[1], 2).evaluate((e) => getComputedStyle(e).backgroundColor) !== await nota(m, S[1], 3).evaluate((e) => getComputedStyle(e).backgroundColor));
  await foto(m, 'lista-1280');

  for (const w of [1280, 390]) {
    await m.setViewportSize({ width: w, height: 844 }); const s = S[6]; await nota(m, s, 2).scrollIntoViewIfNeeded(); const antes = await lugares(m);
    await nota(m, s, 2).click(); confere(`2 ${w} px: aparece na hora, sem abrir nada e com o foco na nota`, `${await aparece(m, `[aria-label="${CONVITE(s)}"]`, 1000)} ${await m.locator(D).count()} ${await foco(m)}`, `true 0 Manager em ${s.name}: nota 2`); confere(`2 ${w} px: nenhuma carta muda de lugar`, await lugares(m), antes);
    await nota(m, s, 3).click(); confere(`2 ${w} px: some com a nota 3, sem mexer nas cartas`, `${await pilula(m, s).count()} ${await lugares(m) === antes} ${await foco(m)}`, `0 true Manager em ${s.name}: nota 3`);
    await nota(m, s, 1).click(); await nota(m, s, 1).click(); confere(`2 ${w} px: nota dada e retirada rápido: sem convite`, await pilula(m, s).count(), 0);
    await m.waitForLoadState('networkidle'); await m.reload(); confere(`2 ${w} px: e continua sem nota depois de recarregar`, `${await pilula(m, s).count()} ${(await db.skillRating.findFirst({ where: { personId: ana.pid, skillId: s.id } }))?.managerScore ?? null}`, '0 null');
  }
  // a nota que não salva volta, e o convite com ela
  await m.setViewportSize({ width: 1280, height: 900 }); const s = S[7]; let solta; await m.route('**/ratings', async (r) => { await new Promise((f) => { solta = f; }); await r.fulfill({ status: 500, body: '{}' }); });
  await nota(m, s, 2).click(); confere('2 convite enquanto a nota vai', await nomePilula(m, s), CONVITE(s)); await ate(async () => solta); solta(); solta = null; confere('2 a nota falhou: o convite some', await aparece(m, 'text=Não deu para salvar a nota.') && await pilula(m, s).count(), 0);
  await nota(m, S[0], 4).click(); confere('2 de 1 para 4: o convite some', await pilula(m, S[0]).count(), 0); await ate(async () => solta); solta(); solta = null; confere('2 a nota 4 falhou: o convite volta', await ate(async () => (await nomePilula(m, S[0])) === CONVITE(S[0])));
  await nota(m, s, 1).click(); await pilula(m, s).click(); await m.waitForSelector(D); await ate(async () => solta); solta(); await m.waitForTimeout(500); confere('2 a nota falha com a folha aberta: a folha fica', await m.locator(D).count(), 1); await esc(m);
  confere('5 e, sem a pílula, o foco volta ao nome da skill', await foco(m), s.name); await m.unroute('**/ratings');
}

// ---------------------------------------------------------------- 3, 4, 5, 9 e 11: sugerir, pelo convite e pela skill aberta
async function sugerir() {
  const { marina, ana, caio, skills: S } = await cena(), m = await abre(marina), s = S[0]; await avalia(marina, ana, s, 'managerScore', 2); await avalia(marina, ana, S[1], 'managerScore', 5);
  await m.goto(ana.skills); const antes = await lugares(m);
  await pilula(m, s).click(); const t = await texto(m); confere('4 a folha do tipo diz a skill', t.includes('O que você quer sugerir?') && t.includes(`Para a skill ${s.name}.`) || t); confere('11 é uma folha, e a página não se mexe', await m.locator('.coops-sheet[aria-modal=true]').count() === 1 && await lugares(m) === antes);
  await esc(m); confere('5 fechar sem enviar: o foco volta à pílula', await foco(m), CONVITE(s));
  await m.keyboard.press('Enter'); await tipo(m, 'Livro'); confere('4 o deck diz a skill', (await texto(m)).includes(`Para a skill ${s.name}. Uma pergunta por carta.`)); const alerta = () => m.locator(`${D} [role=alert]`).innerText();
  await segue(m); confere('9 título vazio', await alerta(), 'Dê um título ao conteúdo para seguir.'); await m.fill(TITULO, 'Livro'.padEnd(80, 'o')); await segue(m);
  const q2 = await texto(m); confere('4 a pergunta 2 pede só o link', q2.includes('Tem um link?') && q2.includes('É opcional. Dá para pular.') && !/LIGADA A UMA SKILL/.test(q2) && await m.locator(`${D} [role=radiogroup][aria-label=Skill]`).count() === 0 || q2);
  await m.fill('#sw-link', 'javascript:alert(1)'); await segue(m); confere('9 link inválido', await alerta(), 'Confira o link: ele não parece um endereço. Ou deixe em branco.'); await m.fill('#sw-link', 'exemplo.com'); await segue(m); await m.fill('[aria-label="Motivo da sugestão"]', 'Comece pelo capítulo 2.'); await segue(m);
  const re = await ate(async () => { const x = await m.locator('[data-deck-summary]').innerText(); return x.includes('SKILL') && x; }); confere('4 o resumo traz a skill', re.includes(s.name) || re);
  await m.route('**/suggestions', (r) => r.fulfill({ status: 500, body: '{}' })); await segue(m); confere('9 falha do servidor', await aparece(m, `${D} >> text=Não deu para enviar. O que você escreveu continua aqui. Tente de novo.`)); await m.unroute('**/suggestions');
  await m.context().setOffline(true); await segue(m); confere('9 sem conexão', await aparece(m, `${D} >> text=Sem conexão. Tente de novo.`) && await pilula(m, s).getAttribute('data-espera'), null); await m.context().setOffline(false);
  await m.route('**/skills?_rsc*', async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue().catch(() => {}); }); // a atualização da página demora
  await m.evaluate((d) => { const x = document.querySelector(`${d} .coops-btn--primary`); x.click(); x.click(); }, D); await fechou(m);
  confere('5 a pílula entra na hora, com o foco', `${await foco(m)} | ${new URL(m.url()).pathname === ana.caminho}`, `${ESPERA(1, s)} | true`);
  const AVISO = `Sugestão enviada. “${'Livro'.padEnd(60, 'o')}…” espera a resposta de Ana.`; confere('5 confirmação, com o título em 60 caracteres', await aparece(m, '.coops-atoast.is-on') && await m.locator('.coops-atoast.is-on').innerText(), AVISO); await foto(m, 'enviada');
  const criadas = await db.studySuggestion.findMany({ where: { personId: ana.pid } }); confere('4/9 clique duplo: uma sugestão, ligada à skill', J(criadas.map((x) => [x.skillId === s.id, x.url, x.reason, x.type])), J([[true, 'exemplo.com', 'Comece pelo capítulo 2.', 'LIVRO']]));
  await m.waitForTimeout(3000); confere('5 a confirmação fica mais que 4 s', await m.locator('.coops-atoast.is-on').count(), 1); confere('5 e sai depois de 6 s', await ate(async () => (await m.locator('.coops-atoast.is-on').count()) === 0)); await m.unroute('**/skills?_rsc*');
  confere('5 a página atualizada não duplica', await nomePilula(m, s), ESPERA(1, s)); await nota(m, s, 5).click(); confere('1 com nota 5, a contagem fica', await nomePilula(m, s), ESPERA(1, s)); await m.reload(); confere('5 e depois de recarregar', await nomePilula(m, s), ESPERA(1, s));

  await sugere(caio, ana, 'Do Caio', { skillId: s.id }); await m.reload(); await pilula(m, s).click(); const a = await texto(m);
  confere('5 a skill aberta lista, da mais nova para a mais antiga', /2 SUGESTÕES À ESPERA\s+Do Caio\s+Sugerido por Caio Nunes\s+Livroo+\s+Sugerido por você\s+Sugerir outro conteúdo\s+EVIDÊNCIAS/.test(a) || a); confere('11 é a carta em foco', await m.locator('.coops-focus[aria-modal=true]').count(), 1); await foto(m, 'aberta-1280');
  await esc(m); confere('5 fechar a skill: o foco volta à pílula', await foco(m), ESPERA(2, s));
  // 3: qualquer nota
  for (const [x, qual] of [[S[1], 'nota 5'], [S[2], 'sem nota']]) { confere(`3 ${qual}: sugere pela skill aberta`, /SIGNIFICA[\s\S]+Sugerir conteúdo\s+EVIDÊNCIAS/.test(await abreSkill(m, x))); await esc(m); confere(`5 ${qual}: fechar devolve o foco ao nome`, await foco(m), x.name); }
  await abreSkill(m, S[2]); await m.click(`${D} button:text-is("Sugerir conteúdo")`); await m.waitForSelector('.coops-sheet'); confere('11 uma camada por vez', await m.locator(D).count(), 1); await esc(m); confere('5 desistir na folha devolve o foco ao nome', await foco(m), S[2].name);
  await abreSkill(m, S[2]); await m.click(`${D} button:text-is("Sugerir conteúdo")`); await tipo(m, 'Vídeo'); await envia(m, 'Pelo nome'); confere('5 enviada pela skill aberta: foco na pílula que entrou', await foco(m), ESPERA(1, S[2]));
  await carta(m, S[2]).locator('.ds-card-open').click(); confere('5 a confirmação some quando outra camada abre', await ate(async () => (await m.locator('.coops-atoast.is-on').count()) === 0, 1500)); await m.click(`${D} button:text-is("Sugerir outro conteúdo")`); await tipo(m, 'Curso'); await envia(m, 'Mais uma'); confere('5 sugerir outra', `${await nomePilula(m, S[2])} ${await db.studySuggestion.count({ where: { personId: ana.pid, skillId: S[2].id } })}`, `${ESPERA(2, S[2])} 2`);
  // muitas à espera, em tela baixa
  for (let i = 0; i < 10; i++) await sugere(marina, ana, `Título ${i} ${'comprido que continua '.repeat(5)}`, { skillId: s.id }); await m.setViewportSize({ width: 390, height: 600 }); await m.reload(); confere('12 "12 sugestões" cabe', await pilula(m, s).innerText(), /^12 sugestões/); await pilula(m, s).click(); await m.waitForTimeout(700);
  confere('5 aberta pela pílula: a primeira sugestão já está à vista', await m.evaluate(() => { const r = document.querySelector('.sk-espera li').getBoundingClientRect(), c = document.querySelector('.coops-focus').getBoundingClientRect(); return r.top >= c.top && r.bottom <= c.bottom; })); confere('12 390 px: sem rolagem lateral', await semRolagem(m)); await foto(m, 'aberta-390'); await esc(m);
  await abreSkill(m, s); confere('5 aberta pelo nome: no topo', await m.locator('.coops-focus').evaluate((e) => e.scrollTop), 0);
}

// ---------------------------------------------------------------- 8 e 13: rascunhos
async function rascunhos() {
  const { marina, ana, teo, skills: [s1, s2] } = await cena(), m = await abre(marina); for (const w of [ana, teo]) for (const s of [s1, s2]) await avalia(marina, w, s, 'managerScore', 1);
  const escopos = async () => (await db.draft.findMany({ where: { userId: marina.uid, scope: { startsWith: 'study-suggestion' } } })).map((d) => `${d.entityId === ana.pid ? 'ana' : 'teo'} ${d.scope.replace(s1.id, 's1').replace(s2.id, 's2')} ${d.payload.form.title}`).sort().join(' | ');
  const rascunha = async (s, t) => { await pilula(m, s).click(); await tipo(m, 'Livro'); const tinha = await m.inputValue(TITULO); if (t) { await m.fill(TITULO, t); await m.waitForTimeout(100); } await esc(m); return tinha; };
  await m.goto(ana.gym); await m.click('button:text-is("+ Sugerir conteúdo")'); await tipo(m, 'Livro'); await m.fill(TITULO, 'Do Brain gym'); await esc(m);
  await m.goto(ana.skills); confere('8 não traz o rascunho do Brain gym', await rascunha(s1, 'Da skill 1'), ''); confere('8 nem o de outra skill', await rascunha(s2, 'Da skill 2'), ''); confere('8 reabrir recupera, na mesma visita', await rascunha(s1), 'Da skill 1');
  await m.waitForLoadState('networkidle'); await m.goto(teo.skills); confere('8 nem o de outra pessoa', await rascunha(s1, 'Do Téo'), ''); await m.waitForLoadState('networkidle');
  await m.goto(ana.skills); confere('8 recupera depois de recarregar', `${await rascunha(s1)} | ${await rascunha(s2)}`, 'Da skill 1 | Da skill 2'); confere('8 quatro rascunhos separados', await escopos(), 'ana study-suggestion Do Brain gym | ana study-suggestion:s1 Da skill 1 | ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  const j = (await marina.api('GET', '/api/me/export?formato=json')), decks = (function acha(o) { return Array.isArray(o) ? o.flatMap(acha) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => (k === 'rascunhos' ? v : acha(v))) : []; })(JSON.parse(j.t));
  confere('13 "Baixar meus dados" traz os quatro com o mesmo nome e sem o texto sobre outra pessoa', `${decks.filter((d) => d.deck === 'study-suggestion' && d.conteudo === null).length} ${/Da skill 1|Do Téo/.test(j.t)}`, '4 false'); confere('13 e no arquivo para ler, sem o código da skill', !(await marina.api('GET', '/api/me/export?formato=html')).t.includes(`study-suggestion:${s1.id}`));
  await pilula(m, s1).click(); await tipo(m, 'Livro'); await envia(m, 'Enviada'); await m.waitForTimeout(900); confere('8 enviar apaga só o rascunho enviado', await escopos(), 'ana study-suggestion Do Brain gym | ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  await abreSkill(m, s1); await m.click(`${D} button:text-is("Sugerir outro conteúdo")`); await tipo(m, 'Livro'); confere('8 a próxima da mesma skill começa vazia', await m.inputValue(TITULO), ''); await esc(m);
  await m.goto(ana.gym); await m.click('button:text-is("+ Sugerir conteúdo")'); await tipo(m, 'Livro'); confere('8 o do Brain gym continua lá', await m.inputValue(TITULO), 'Do Brain gym'); await envia(m, 'Pelo Brain gym'); await m.waitForTimeout(900); confere('8 enviar pelo Brain gym não apaga os das skills', await escopos(), 'ana study-suggestion:s2 Da skill 2 | teo study-suggestion:s1 Do Téo');
  const r = await ana.api('POST', '/api/me/deletion', { currentPassword: SENHA }), x = await marina.api('POST', `/api/deletions/${r.d.deletion.id}`, { approve: true, projectId: (await db.person.findUniqueOrThrow({ where: { id: ana.pid } })).projectId, keepRecords: true }); confere('13 a exclusão da conta da pessoa leva o rascunho sobre ela', `${x.s} ${await escopos()}`, '200 teo study-suggestion:s1 Do Téo');
}

// ---------------------------------------------------------------- 5, 6 e 7: a pessoa vê, responde, e a skill acompanha
async function pessoa() {
  const { marina, ana, caio, skills: S } = await cena(), m = await abre(marina), a = await abre(ana), [s, outra] = S; for (const x of [s, outra]) await avalia(marina, ana, x, 'managerScore', 1);
  await m.goto(ana.skills); await pilula(m, s).click(); await tipo(m, 'Livro'); await envia(m, 'Entrevistas'); confere('6 chega como Novidade', (await ana.api('GET', '/api/notifications')).d.items.filter((x) => x.type === 'SUGESTAO').length, 1);
  await a.goto(ana.skills); confere('10 a própria pessoa não tem pílula', await a.locator('.sk-pill').count(), 0); const t = await abreSkill(a, s); confere('5 a pessoa vê a sugestão e o caminho para responder', /1 SUGESTÃO À ESPERA\s+Entrevistas\s+Sugerido por Marina Duarte\s+Responder no Brain gym/.test(t) && !t.includes('Sugerir') || t); confere('7 sem resposta não conta como estudo', t.includes('Nenhum estudo ligado')); await foto(a, 'pessoa-aberta');
  await esc(a); const v = await abreSkill(a, outra); confere('5 sem sugestão, nada novo', !/À ESPERA|Responder no Brain gym/.test(v) || v); await esc(a);
  await abreSkill(a, s); await a.click(`${D} a:text-is("Responder no Brain gym")`); await a.waitForURL('**/brain-gym'); const c = a.locator('[data-pending][aria-label="Sugestão: Entrevistas"]'); const tc = await c.innerText().then((x) => x.replaceAll('\u00a0', ' ')); confere('6 no Brain gym, com a tag e a skill', tc.includes('SUGESTÃO') && tc.includes(s.name) || tc);
  await a.waitForLoadState('networkidle'); await a.click('[aria-label="Pôr na fila: Entrevistas"]'); await c.waitFor({ state: 'detached' }); confere('6 o conteúdo nasce ligado à skill', (await db.studyItem.findFirst({ where: { personId: ana.pid } }))?.skillId, s.id);
  await a.goto(ana.skills); const d = await abreSkill(a, s); confere('6/7 aceita: conta como estudo e sai da espera', d.includes('1 estudo ligado') && !/À ESPERA/.test(d) || d); await m.reload(); confere('7 e o convite volta para o manager', await nomePilula(m, s), CONVITE(s));
  const nao = await sugere(caio, ana, 'Deixada', { skillId: s.id }), fora = await sugere(caio, ana, 'Retirada', { skillId: s.id }); await m.reload(); confere('5 a de outro manager também aparece', await nomePilula(m, s), ESPERA(2, s));
  await ana.api('PATCH', `${ana.sug}/${nao}`, { answer: 'RECUSAR' }); await caio.api('DELETE', `${ana.sug}/${fora}`); const k = await abre(caio); for (const p of [m, k]) { await (p === m ? p.reload() : p.goto(ana.skills)); confere(`7 recusada e retirada saem (${p === m ? 'outro manager' : 'quem sugeriu'})`, `${await nomePilula(p, s)} ${/Deixada|Retirada/.test(await p.content())}`, `${CONVITE(s)} false`); }
}

// ---------------------------------------------------------------- 10: quem pode, na tela, nos dados e na API
async function permissoes() {
  const { marina, ana, teo, caio, olavo, skills: [s] } = await cena(); await avalia(marina, ana, s, 'managerScore', 1); await avalia(marina, caio, s, 'managerScore', 1); await avalia(caio, marina, s, 'managerScore', 1); await sugere(marina, ana, 'Título reservado', { skillId: s.id, reason: 'Motivo reservado' });
  await marina.api('PUT', '/api/drafts', { scope: `study-suggestion:${s.id}`, entityId: ana.pid, payload: { form: { title: 'Rascunho reservado' }, step: 0 } });
  for (const [nome, w, ve] of [['outro IC', teo, false], ['de outro projeto', olavo, false], ['outro manager', caio, true], ['a própria pessoa', ana, true]]) { const x = [await w.api('GET', ana.caminho), await w.api('GET', ana.caminho, undefined, { RSC: '1' })]; confere(`10 dados da página, ${nome}: título ${ve ? 'vai' : 'não vai'}`, x.map((r) => r.t.includes('Título reservado')).join(), `${ve},${ve}`); confere(`10 dados da página, ${nome}: sem o motivo nem o rascunho de Marina`, x.some((r) => /Motivo reservado|Rascunho reservado/.test(r.t)), false); }
  for (const [nome, w, alvo] of [['IC na página de outra pessoa', teo, ana], ['IC na página do manager', ana, caio]]) { const p = await abre(w); await p.goto(alvo.skills); confere(`10 ${nome}: volta ao hub`, new URL(p.url()).pathname, '/hub'); await p.context().close(); }
  for (const [nome, w, alvo] of [['IC na própria página', ana, ana], ['manager na própria página', marina, marina]]) { const p = await abre(w); await p.goto(alvo.skills); const t = await abreSkill(p, s); confere(`10 ${nome}: sem convite nem ação`, `${await p.locator('.sk-pill').count()} ${/Sugerir/.test(t)} ${/À ESPERA/.test(t)}`, `0 false ${w === ana}`); await p.context().close(); }
  const corpo = { type: 'LIVRO', title: 'x', skillId: s.id, fromSkill: true }; for (const [nome, api, alvo, st] of [['sem sessão', chama(), ana, 401], ['IC para outra pessoa', teo.api, ana, 403], ['IC para si', ana.api, ana, 403], ['manager para si', marina.api, marina, 403], ['de outro projeto', olavo.api, ana, 404]]) confere(`10 API: ${nome}`, (await api('POST', alvo.sug, corpo)).s, st);
  const ls = await db.skill.findFirstOrThrow({ where: { projectId: { not: s.projectId }, project: { owner: { email: olavo.email } } } }).catch(() => null);
  for (const [nome, x] of [['sem skill', { skillId: null }], ['skill vazia', { skillId: undefined }], ['skill que não existe', { skillId: '00000000-0000-4000-8000-000000000000' }], ...(ls ? [['skill de outro projeto', { skillId: ls.id }]] : []), ['fromSkill inválido', { fromSkill: 'sim' }]]) confere(`API, ${nome}`, (await marina.api('POST', ana.sug, { ...corpo, ...x })).s, 400); confere('API: recusas não criam nada nem apagam o rascunho', `${await db.studySuggestion.count({ where: { personId: ana.pid } })} ${await db.draft.count({ where: { userId: marina.uid, scope: `study-suggestion:${s.id}` } })}`, '1 1');
}

// ---------------------------------------------------------------- 12: larguras, toque, teclado, leitor de tela e movimento reduzido
async function acesso() {
  const { marina, ana, skills: S } = await cena(); for (const s of S) await avalia(marina, ana, s, 'managerScore', 2); await avalia(ana, ana, S[0], 'selfScore', 4); await avalia(ana, ana, S[1], 'selfScore', 1); for (let i = 0; i < 12; i++) await sugere(marina, ana, `T${i}`, { skillId: S[1].id });
  const m = await abre(marina, { viewport: { width: 390, height: 844 }, hasTouch: true }); await m.goto(ana.skills); const ruins = [], larguras = [];
  for (let w = 314; w <= 454; w += 20) { await m.setViewportSize({ width: w, height: 844 }); const x = await m.evaluate(() => { const l = []; for (const p of document.querySelectorAll('.sk-pill')) { const c = p.closest('[data-skill]'); c.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = p.getBoundingClientRect(), q = p.firstChild.getBoundingClientRect(), [n, , d] = [...p.parentElement.children].map((e) => e.getBoundingClientRect()), reguas = [...c.querySelectorAll('[role=group]')].map((e) => e.getBoundingClientRect()), nome = c.querySelector('.ds-card-open').getBoundingClientRect();
    if (Math.round(r.height) < 44 || r.width < 44 || q.left < n.right || q.right > d.left || d.right > c.getBoundingClientRect().right || p.scrollWidth > p.clientWidth + 1 || p.firstChild.getClientRects().length > 1) l.push(`medida ${p.ariaLabel} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (reguas.some((g) => g.bottom > r.top && g.top < r.bottom) || nome.bottom > r.top) l.push(`sobreposição ${p.ariaLabel}`); for (const y of [r.top + 1, r.bottom - 1]) if (document.elementFromPoint(r.left + r.width / 2, y)?.closest('button') !== p) l.push(`toque ${p.ariaLabel}`); } return [Math.round(document.querySelector('[data-skill]').getBoundingClientRect().width), l]; }); larguras.push(x[0]); if (x[1].length || !await semRolagem(m)) ruins.push([w, ...x[1]]); }
  confere(`12 cartas de ${larguras[0]} a ${larguras.at(-1)} px: 8 pílulas com 44 px de toque, sem tocar nos vizinhos nem na tela`, J(ruins), '[]'); confere('12 a carta mais estreita tem 250 px', larguras[0], 250);
  await m.setViewportSize({ width: 314, height: 844 }); await pilula(m, S[1]).scrollIntoViewIfNeeded(); confere('12 texto curto na carta estreita', `${await textoPilula(m, S[0])} | ${await textoPilula(m, S[1])}`, '+ Sugerir | 12 sugestões'); await foto(m, 'carta-250'); await m.setViewportSize({ width: 390, height: 844 }); confere('12 texto inteiro em 390 px', `${await textoPilula(m, S[0])} | ${await textoPilula(m, S[1])}`, '+ Sugerir conteúdo | 12 sugestões à espera'); await foto(m, 'lista-390');
  const comp = await m.evaluate(() => { const a = [...document.querySelectorAll('[data-skill]')].map((c) => c.offsetHeight); document.querySelectorAll('.sk-pill').forEach((p) => { p.style.display = 'none'; }); const d = [...document.querySelectorAll('[data-skill]')].map((c) => c.offsetHeight); document.querySelectorAll('.sk-pill').forEach((p) => { p.style.display = ''; }); return String(a) === String(d); }); confere('2 a pílula não aumenta a carta', comp);
  confere('12 texto de 11 px no mínimo', await m.evaluate(() => [...document.querySelectorAll('[data-skill] *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).length), 0);
  const LONGO = 'w'.repeat(120); await m.locator(`[aria-label="${CONVITE(S[2])}"]`).tap(); confere('12 390 px: escolha do tipo sem rolagem lateral', await semRolagem(m)); await tipo(m, 'Livro'); await foto(m, 'deck-390'); await envia(m, LONGO); await aparece(m, '.coops-atoast.is-on'); await m.waitForTimeout(500); confere('12 390 px: a confirmação cabe na tela', await m.locator('.coops-atoast.is-on').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 16 && r.right <= innerWidth - 16 && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth; }) && await semRolagem(m)); await foto(m, 'aviso-390');

  // só teclado, movimento reduzido, e o que o leitor de tela recebe
  const k = await abre(marina, { reducedMotion: 'reduce' }), cdp = await k.context().newCDPSession(k), arvore = async () => (await cdp.send('Accessibility.getFullAXTree')).nodes.filter((n) => !n.ignored), parado = () => k.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect.getKeyframes().some((q) => ['transform', 'translate', 'rotate', 'scale', 'left', 'top'].some((y) => y in q))).length);
  const tab = async (alvo) => { for (let i = 0; i < 90; i++) { if (new RegExp(alvo).test(await foco(k))) return true; await k.keyboard.press('Tab'); } return `não chegou em ${alvo}`; };
  await k.goto(ana.skills); confere('12 leitor de tela: a região de aviso já está na página, vazia', await k.locator('.coops-asr[role=status]').evaluateAll((l) => l.filter((e) => e.textContent === '' && getComputedStyle(e).visibility === 'visible').length >= 1));
  confere('12 teclado: da nota ao convite seguinte', await tab(`^${CONVITE(S[3])}`)); await k.keyboard.press('Enter'); await k.waitForSelector(D); confere('12 movimento reduzido: a folha aparece parada', await parado(), 0); confere('12 teclado: escolhe o tipo', await tab('Podcast')); await k.keyboard.press('Enter'); await tab('Título do conteúdo'); await k.keyboard.type('Pelo teclado'); for (let i = 0; i < 3; i++) { await tab('^Próxima'); await k.keyboard.press('Enter'); await k.waitForTimeout(150); } await tab('^Enviar'); await k.keyboard.press('Enter'); await fechou(k);
  confere('12 movimento reduzido: o aviso aparece parado', await parado(), 0); confere('12 teclado: o foco vai para a pílula', await foco(k), ESPERA(1, S[3])); const TX = 'Sugestão enviada. “Pelo teclado” espera a resposta de Ana.'; await ate(async () => (await k.locator('.coops-asr[role=status]').allInnerTexts()).includes(TX));
  const nos = await arvore(), lidos = nos.filter((n) => n.role?.value === 'StaticText' && n.name?.value === TX), pai = (n) => nos.find((x) => x.nodeId === n.parentId) ?? null; confere('12 leitor de tela: o aviso é lido uma vez, em uma região "status"', `${lidos.length} ${lidos.map((n) => pai(n)?.role?.value).join()}`, '1 status');
  confere('12 leitor de tela: pílula com nome e "abre diálogo"', J(nos.filter((n) => n.role?.value === 'button' && n.name?.value === ESPERA(1, S[3])).map((n) => n.properties.find((p) => p.name === 'hasPopup')?.value.value)), '["dialog"]');
  await k.keyboard.press('Enter'); await k.waitForSelector('.coops-focus'); confere('12 movimento reduzido: a skill aparece parada', await parado(), 0); confere('12 leitor de tela: lista com nome', await k.getByRole('list', { name: '1 SUGESTÃO À ESPERA' }).getByRole('listitem').count(), 1); confere('12 teclado: "Sugerir outro conteúdo"', await tab('^Sugerir outro conteúdo')); await k.keyboard.press('Escape'); confere('12 teclado: Esc devolve o foco', await fechou(k) && await foco(k), ESPERA(1, S[3]));
}

for (const [nome, parte] of Object.entries({ convite, sugerir, rascunhos, pessoa, permissoes, acesso })) if (!so || so === nome) try { const t = Date.now(); console.log(`--- ${nome}`); await parte(); console.log(`--- ${nome}: ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { confere(`${nome} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => /sugerir-da-skill\.mjs/.test(l)) ?? ''}`, false); }
await db.$disconnect(); await fim(b, errors);
