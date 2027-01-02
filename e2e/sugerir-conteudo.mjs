// O manager sugere conteúdo e a pessoa escolhe se põe no Brain gym (docs/iniciativas/sugerir-conteudo/especificacao.md). O número no começo de cada checagem é o critério de aceite.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/sugerir-conteudo.mjs [manager|pessoa|conteudos|permissoes|novidades|contagens|dados|acesso]   (sem nome, roda tudo)
// SHOTS=/tmp/pasta grava as telas.
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), { confere, fim } = placar();
const BASE = process.env.BASE ?? 'http://localhost:3000', so = process.argv[2], SENHA = 'senha-forte-123', db = new PrismaClient(), b = await chromium.launch(), errors = [];
let serial = 0;
const D = '[role=dialog]', NOVA = 'button:text-is("+ Sugerir conteúdo")', carta = (t) => `[data-pending][aria-label="Sugestão: ${t}"]`, conteudo = (t) => `article:not([data-pending]):has(button[aria-label="Abrir ${t}"])`;
const foto = async (p, nome, alvo) => { if (process.env.SHOTS) { await p.waitForTimeout(900); await (alvo ? p.locator(alvo).first() : p).screenshot({ path: `${process.env.SHOTS}/${nome}.png` }); } };
const larg = async (p, w) => { await p.setViewportSize({ width: w, height: w < 500 ? 844 : 900 }); await p.waitForTimeout(200); };
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.coops-sheet')].every((s) => s.scrollWidth <= s.clientWidth));
const foco = (p) => p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '');
const ate = async (f, ms = 10_000) => { const t = Date.now(); let v; do { v = await f().catch(() => null); if (v) return v; await new Promise((r) => setTimeout(r, 80)); } while (Date.now() - t < ms); return v; };
const aviso = (p) => p.locator('.coops-anotice').innerText(), segue = (p) => p.click(`${D} .coops-btn--primary`);
const J = JSON.stringify;
const abas = async (p) => (await p.locator('[role=tab]').allInnerTexts()).join(), ativa = (p) => p.locator('[role=tab][aria-selected=true]').innerText(), filtra = (p, f) => p.click(`[role=tab]:has-text("${f}")`), gravado = (p) => p.evaluate(() => localStorage.getItem('coops.filter.braingym'));
/** O que está na grade, na ordem: sugestões com "s:", conteúdos com "c:" e a carta de adicionar. */
const grade = (p) => p.evaluate(() => [...document.querySelector('[role=tablist]').nextElementSibling.children].map((e) => (e.matches('.ds-add') ? '+' : e.hasAttribute('data-pending') ? `s:${e.getAttribute('aria-label').slice(10)}` : `c:${e.querySelector('.bg-open').getAttribute('aria-label').slice(6)}`)).join());
const abreSug = async (p, t) => { await p.click(`[aria-label="Abrir a sugestão ${t}"]`); await p.waitForSelector(D); return (await p.locator(D).innerText()).replaceAll('\u00a0', ' '); }, fechou = (p) => p.waitForSelector(D, { state: 'detached' }).then(() => true, () => false);
/** Alturas inteiras: a mesma medida pode dar 43,99 em outra máquina. */
const miudos = (p, raiz) => p.evaluate((q) => [...document.querySelectorAll(`${q} :is(button, a):not(.bg-blk, .bg-open)`)].filter((e) => e.offsetParent && Math.round(e.getBoundingClientRect().height) < 44).map((e) => e.getAttribute('aria-label') || e.textContent).join(), raiz);

// ---------- pessoas
const chama = (cookie) => async (method, url, body) => { const r = await fetch(BASE + url, { method, redirect: 'manual', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body && J(body) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = {}; } return { s: r.status, d, t }; };
async function cadastra(name, email) {
  const c = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); // o código do convite é o de lib/invites.ts
  const invite = c ? `${c.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${c.id}`).digest('base64url')}` : undefined;
  const r = await fetch(BASE + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: J({ name, email, password: SENHA, role: 'MANAGER', invite }) });
  if (r.status !== 201) throw new Error(`cadastro de ${name}: ${await r.text()}`);
  const cookie = r.headers.get('set-cookie').split(';')[0]; return { name, email, cookie, api: chama(cookie) };
}
/** Marina é a dona e Caio é outro manager; Ana e Téo são designers; Lia foi convidada e ainda não tem conta; Olavo é dono de outro projeto. */
async function cena() {
  const st = `${Date.now()}${serial++}`, em = (n) => `sg-${n}${st}@x.com`, marina = await cadastra('Marina Duarte', em('marina'));
  const pr = (await marina.api('POST', '/api/projects', { name: 'Banco Aurora', segment: 'Fintech', skills: ['Pesquisa com usuários', 'Facilitação'], invites: [['Ana Ribeiro', 'IC', 'ana'], ['Téo Martins', 'IC', 'teo'], ['Caio Nunes', 'MANAGER', 'caio'], ['Lia Prado', 'IC', 'lia']].map(([name, position, k]) => ({ name, email: em(k), position })) })).d.project.id;
  const ana = await cadastra('Ana Ribeiro', em('ana')), teo = await cadastra('Téo Martins', em('teo')), caio = await cadastra('Caio Nunes', em('caio')), olavo = await cadastra('Olavo Fora', em('olavo')), lia = { name: 'Lia Prado', email: em('lia') };
  const fora = (await olavo.api('POST', '/api/projects', { name: 'Outro', segment: 'Saúde', skills: ['Escrita'] })).d.project.id;
  for (const w of [marina, ana, teo, caio, lia]) { const p = await db.person.findFirstOrThrow({ where: { projectId: pr, OR: [{ email: w.email }, { user: { email: w.email } }] } }); Object.assign(w, { pid: p.id, uid: p.userId, sug: `/api/people/${p.id}/suggestions`, perfil: `${BASE}/p/${pr}/pessoas/${p.id}`, gym: `${BASE}/p/${pr}/pessoas/${p.id}/brain-gym` }); }
  const skills = await db.skill.findMany({ where: { projectId: pr }, orderBy: { position: 'asc' } }), skillFora = await db.skill.findFirstOrThrow({ where: { projectId: fora } });
  return { pr, fora, marina, ana, teo, caio, lia, olavo, skills, skillFora };
}
const abre = async (w, opcoes = {}) => {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes }), [name, ...v] = w.cookie.split('='); await c.addCookies([{ name, value: v.join('='), url: BASE }]);
  const p = esperaPronta(await c.newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${w.name}) ${e.message.slice(0, 300)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|50[0-9])|ERR_FAILED/.test(m.text())) errors.push(`console (${w.name}) ${m.text().slice(0, 300)}`); });
  return p;
};
const sugere = async (quem, para, title, mais = {}) => { const r = await quem.api('POST', para.sug, { type: 'LIVRO', title, ...mais }); if (r.s !== 201) throw new Error(`sugerir ${title}: ${r.s} ${r.t}`); return r.d.suggestion.id; };
const responde = (quem, para, id, answer) => quem.api('PATCH', `${para.sug}/${id}`, { answer });
const novas = async (w) => (await w.api('GET', '/api/notifications')).d.items.filter((x) => x.type === 'SUGESTAO');
const naoLidas = async (w) => (await w.api('GET', '/api/notifications?count=1')).d.unread;
const leTudo = (...ws) => Promise.all(ws.map((w) => w.api('POST', '/api/notifications/read', { all: true })));
const MOTIVO = 'O capítulo de árvore de oportunidades responde à dúvida que você trouxe no último check-in. '.repeat(4).trim();

// ---------------------------------------------------------------- 1, 2 e 3: o manager sugere pela tela
async function manager() {
  const { marina, ana, teo } = await cena(), m = await abre(marina), VAZIA = 'article[aria-label="Deck de brain gym vazio"]';
  await m.goto(ana.perfil); const t = await m.locator(VAZIA).innerText();
  confere('1 carta vazia do perfil', t.includes('Nada em estudo') && t.includes('Indique um livro, curso ou vídeo. Ana escolhe se entra no deck.') || t); await foto(m, 'perfil-manager', VAZIA);
  await m.click(`${VAZIA} a:text-is("Sugerir conteúdo")`); await m.waitForURL('**/brain-gym'); await m.waitForLoadState('networkidle');
  confere('1 deck vazio: ação no banner e no fim do deck', await aparece(m, NOVA) && await m.locator('button.ds-add:has-text("Sugerir conteúdo")').count() === 1 && await aparece(m, 'text=Ana ainda não adicionou conteúdos ao Brain gym.'));
  confere('1 o manager não adiciona conteúdo direto', await m.locator('button:text-is("+ Conteúdo")').count(), 0);

  const abreDeck = async (tipo) => { await m.click(NOVA); await m.click(`${D} button.coops-card:has-text("${tipo}")`); }, titulo = '[aria-label="Título do conteúdo"]', alerta = () => m.locator(`${D} [role=alert]`).innerText();
  await m.click('button.ds-add'); await m.click(`${D} button.coops-card:has-text("Livro")`);
  await segue(m); confere('2 título vazio', await alerta(), 'Dê um título ao conteúdo para seguir.');
  await m.fill(titulo, '   '); await segue(m); confere('2 título só com espaços', await alerta(), 'Dê um título ao conteúdo para seguir.');
  await m.fill(titulo, 'Continuous Discovery Habits'); await segue(m);
  for (const ruim of ['sem ponto', 'javascript:alert(1)']) { await m.fill('#sw-link', ruim); await segue(m); confere(`2 link inválido: ${ruim}`, await alerta(), 'Confira o link: ele não parece um endereço. Ou deixe em branco.'); }
  await m.fill('#sw-link', 'producttalk.org'); await m.click(`${D} [role=radio]:has-text("Pesquisa")`); await segue(m);
  await m.fill('[aria-label="Motivo da sugestão"]', MOTIVO); confere('2 conta os caracteres do motivo', await m.locator('#sw-motivo-conta').innerText(), `${MOTIVO.length} de 500`); await foto(m, 'deck-motivo');
  await m.waitForTimeout(900); await m.keyboard.press('Escape'); await m.waitForSelector(D, { state: 'detached' });

  // 3: rascunho
  await m.goto(teo.gym); await abreDeck('Livro'); confere('3 o rascunho não aparece no deck de outra pessoa', await m.inputValue(titulo), ''); await m.keyboard.press('Escape');
  await m.goto(marina.gym); await m.click('button:text-is("+ Conteúdo")'); await m.click(`${D} button.coops-card:has-text("Livro")`); confere('3 nem no conteúdo próprio do manager', await m.inputValue(titulo), ''); await m.fill(titulo, 'Meu próprio livro'); await m.waitForTimeout(900); await m.keyboard.press('Escape');
  await m.goto(ana.gym); await abreDeck('Livro'); confere('3 fechar e reabrir traz o rascunho, na mesma carta', await m.inputValue('[aria-label="Motivo da sugestão"]'), MOTIVO);
  await segue(m); const resumo = await m.locator('[data-deck-summary]').innerText(); confere('3 o resumo traz tudo', ['Continuous Discovery Habits', 'Pesquisa com usuários', 'producttalk.org', MOTIVO.slice(0, 60)].every((x) => resumo.includes(x)) || resumo);

  // 2: falhas e clique duplo
  await m.route('**/suggestions', (r) => r.fulfill({ status: 500, body: '{}' })); await segue(m);
  confere('2 falha do servidor', await aparece(m, `${D} >> text=Não deu para enviar. O que você escreveu continua aqui. Tente de novo.`) && await m.locator('[data-deck-summary]').innerText().then((x) => x.includes('producttalk.org'))); await m.unroute('**/suggestions');
  await m.route('**/suggestions', (r) => r.abort()); await segue(m); confere('2 sem conexão', await aparece(m, `${D} >> text=Sem conexão. Tente de novo.`)); await m.unroute('**/suggestions');
  await m.evaluate((d) => { const x = document.querySelector(`${d} .coops-btn--primary`); x.click(); x.click(); }, D);
  confere('2 enviou', await aparece(m, '.coops-anotice[role=status]') && await aviso(m), 'Sugestão enviada. “Continuous Discovery Habits” espera a resposta de Ana.');
  await aparece(m, carta('Continuous Discovery Habits')); confere('2 clique duplo cria uma só', await db.studySuggestion.count({ where: { personId: ana.pid } }), 1);
  await m.waitForTimeout(1200); confere('3 enviar apaga o rascunho daquela pessoa e mantém o de conteúdo próprio', (await db.draft.findMany({ where: { userId: marina.uid, scope: { startsWith: 'study' } } })).map((x) => x.scope).join(), 'study');

  const c = m.locator(carta('Continuous Discovery Habits')); const texto = await c.innerText(); confere('7 a carta do manager', ['À espera', 'SUGESTÃO', 'Sugerido por você', 'Retirar', MOTIVO.slice(0, 60)].every((x) => texto.includes(x)) && await c.locator('a').count() === 0 || texto); await foto(m, 'manager-uma');
  await abreDeck('Vídeo'); await m.fill(titulo, 'Só o título'); for (let i = 0; i < 4; i++) await segue(m); confere('2 só com título', await aparece(m, carta('Só o título')));
  await ana.api('POST', `/api/people/${ana.pid}/study`, { type: 'ARTIGO', title: 'Artigo da Ana', total: 10 }); await m.reload(); confere('1 com conteúdos no deck, a ação continua', await aparece(m, NOVA) && await aparece(m, conteudo('Artigo da Ana')) && await m.locator('button.ds-add').count() === 1);

  await filtra(m, 'Na fila'); await abreDeck('Podcast'); await m.fill(titulo, 'Com outro filtro'); for (let i = 0; i < 4; i++) await segue(m);
  confere('2 enviar com outro filtro: vai para "Todos", sem gravar', `${await aparece(m, carta('Com outro filtro'))} ${await ativa(m)} ${await gravado(m)}`, 'true Todos · 4 fila'); confere('a sugestão nova entra no topo, e a ação fica no fim', await grade(m), 's:Com outro filtro,s:Só o título,s:Continuous Discovery Habits,c:Artigo da Ana,+');
  confere('carta aberta de quem sugeriu', await abreSug(m, 'Continuous Discovery Habits').then((x) => ['Sugerido por você', 'POR QUE VOCÊ SUGERIU', 'Retirar'].every((y) => x.includes(y)) || x)); await foto(m, 'manager-aberta');

  const a = await abre(ana); await a.goto(ana.gym); const ta = (await a.locator(carta('Continuous Discovery Habits')).innerText()).replaceAll('\u00a0', ' ');
  confere('4 a carta na lista', ['À espera', 'SUGESTÃO', 'Livro · Pesquisa com usuários', 'Sugerido por Marina Duarte', MOTIVO.slice(0, 60), 'Pôr na fila', 'Agora não'].every((x) => ta.includes(x)) || ta);
  const ab = await abreSug(a, 'Continuous Discovery Habits'); confere('2/4 tudo aparece para a pessoa, na carta aberta', ['BRAIN GYM › SUGESTÃO › LIVRO', 'Skill Pesquisa com usuários · 10 ', 'Sugerido por Marina Duarte · ', 'POR QUE MARINA SUGERIU', MOTIVO].every((x) => ab.includes(x)) && !/PROGRESSO|ANOTAÇÕES/.test(ab) || ab); await foto(a, 'sugestao-aberta');
  const link = a.locator(`${D} a`); confere('4 o link abre em outra aba', `${await link.getAttribute('href')} ${await link.getAttribute('target')} ${await link.getAttribute('rel')}`, 'https://producttalk.org _blank noopener noreferrer');
}

// ---------------------------------------------------------------- 4, 5, 6, 7 e 10: a pessoa responde
async function pessoa() {
  const { marina, ana, caio, skills } = await cena(), a = await abre(ana), m = await abre(marina), c = await abre(caio);
  const um = await sugere(marina, ana, 'Um', { reason: MOTIVO, url: 'exemplo.com/um', skillId: skills[0].id, total: 20 }); await a.goto(ana.perfil);
  confere('10 deck vazio, uma sugestão', await aparece(a, 'text=Uma sugestão espera você') && await a.locator('#mb-decks a:text-is("Ver sugestão")').count(), 1);
  const ids = { Um: um }; for (const [t, x] of [['Dois', {}], ['Três', { reason: 'Curto e direto.' }], ['Quatro', { type: 'CURSO', url: 'https://coursera.org' }], ['Cinco', { type: 'PODCAST' }]]) ids[t] = await sugere(marina, ana, t, x);
  ids.Caio = await sugere(caio, ana, 'Do Caio', { type: 'VIDEO' });
  await a.reload(); confere('10 deck vazio, várias', await aparece(a, 'text=6 sugestões esperam você')); await a.locator('#mb-decks').scrollIntoViewIfNeeded(); await foto(a, 'perfil-vazio-sugestoes', '#mb-decks');
  await a.click('#mb-decks a:text-is("Ver sugestões")'); await a.waitForURL('**/brain-gym'); await a.waitForLoadState('networkidle');
  confere('4 banner', await aparece(a, 'text=6 sugestões esperam a sua resposta. Só entra no deck o que você puser na fila, e “Agora não” aparece só para quem sugeriu.')); await foto(a, 'pessoa-1280');
  const SEIS = 's:Do Caio,s:Cinco,s:Quatro,s:Três,s:Dois,s:Um';
  confere('4 todas na lista, a mais nova primeiro, e a ação no fim', await grade(a), `${SEIS},+`); confere('4 filtros', await abas(a), 'Todos · 6,Sugestões · 6,Na fila · 0,Estudando · 0,Concluídos · 0');
  for (const f of ['Na fila', 'Estudando', 'Concluídos']) { await filtra(a, f); confere(`4 filtro ${f}: sem sugestão`, await grade(a), '+'); }
  await filtra(a, 'Sugestões'); confere('4 filtro Sugestões: só elas, sem adicionar e sem gravar', `${await grade(a)} ${await gravado(a)}`, `${SEIS} concluido`);
  await a.reload(); await a.waitForLoadState('networkidle'); confere('4 com sugestão à espera, abre em "Todos" e guarda a preferência', `${await ativa(a)} ${await gravado(a)}`, 'Todos · 6 concluido');

  // erro e sem conexão, na lista
  await a.route('**/suggestions/*', (r) => r.fulfill({ status: 500, body: '{}' })); await a.click('[aria-label="Pôr na fila: Cinco"]'); confere('erro ao responder: a carta fica, com a mensagem e o foco no botão', await aparece(a, `${carta('Cinco')} [role=alert]:has-text("Não deu para salvar. Tente de novo.")`) && await foco(a), 'Pôr na fila: Cinco');
  // e na carta aberta
  await abreSug(a, 'Três'); await a.click(`${D} [data-act=ACEITAR]`); confere('erro com a carta aberta: continua aberta, com a mensagem e o foco no botão', await aparece(a, `${D} [role=alert]:has-text("Não deu para salvar. Tente de novo.")`) && await a.evaluate((d) => document.activeElement?.matches(`${d} [data-act=ACEITAR]`), D)); await foto(a, 'aberta-erro'); await a.unroute('**/suggestions/*');
  await a.route('**/suggestions/*', (r) => r.abort()); await a.click(`${D} [data-act=RECUSAR]`); confere('sem conexão com a carta aberta', await aparece(a, `${D} [role=alert]:has-text("Sem conexão. Tente de novo.")`)); await a.keyboard.press('Escape'); confere('Esc fecha, e a mensagem fica na lista', await fechou(a) && await aparece(a, `${carta('Três')} [role=alert]`));
  await a.click('[aria-label="Agora não: Cinco"]'); confere('sem conexão ao responder', await aparece(a, `${carta('Cinco')} [role=alert]:has-text("Sem conexão. Tente de novo.")`)); await a.unroute('**/suggestions/*');

  // 5: pôr na fila
  let solta; await a.route('**/suggestions/*', async (r) => { await new Promise((f) => { solta = f; }); await r.continue(); });
  await a.evaluate(() => { const x = document.querySelector('[aria-label="Pôr na fila: Um"]'); x.click(); x.click(); }); confere('5 enquanto vai, os botões travam', await aparece(a, `${carta('Um')} [data-act=ACEITAR][aria-busy=true]:disabled:has-text("Pondo na fila…")`) && await a.locator(`${carta('Um')} [data-act=RECUSAR]`).isDisabled()); await ate(async () => solta); solta(); 
  confere('5 aviso', await aparece(a, '.coops-anotice[role=status]') && await aviso(a), '“Um” está na sua fila.'); await aparece(a, conteudo('Um')); await a.unroute('**/suggestions/*');
  confere('5 o filtro não muda, e a preferência também não', `${await abas(a)} ${await ativa(a)} ${await gravado(a)}`, 'Todos · 6,Sugestões · 5,Na fila · 1,Estudando · 0,Concluídos · 0 Todos · 6 concluido'); confere('5 o conteúdo entra depois das sugestões', await grade(a), 's:Do Caio,s:Cinco,s:Quatro,s:Três,s:Dois,c:Um,+');
  confere('5 a sugestão some', await a.locator(carta('Um')).count(), 0); confere('5 carta com selo NOVA', await aparece(a, `${conteudo('Um')} .coops-newtag`));
  const it = await db.studyItem.findMany({ where: { personId: ana.pid } }); confere('5 um conteúdo só, com 0%, mesma skill, link, tipo e tamanho', J(it.map((x) => [x.title, x.progress, x.total, x.skillId, x.url, x.type])), J([['Um', 0, 20, skills[0].id, 'exemplo.com/um', 'LIVRO']]));
  await a.reload(); const blocos = await a.locator(`${conteudo('Um')} .bg-blk`).evaluateAll((l) => [l.length, new Set(l.map((e) => Math.round(e.getBoundingClientRect().top))).size].join()); confere('20 blocos em duas linhas', blocos, '20,2'); confere('alvos da lista com 44 px', await miudos(a, '.bg-item'), '');
  const tx = await a.locator(conteudo('Um')).innerText(); confere('5 persiste, com "Sugerido por"', tx.includes('Sugerido por Marina Duarte') && tx.includes('0%') || tx); await foto(a, 'pessoa-aceito');
  await a.click('[aria-label="Abrir Um"]'); confere('5 a carta aberta traz o motivo inteiro', await aparece(a, `${D} >> text=POR QUE MARINA SUGERIU`) && await a.locator(D).innerText().then((x) => x.includes(MOTIVO))); await foto(a, 'aceito-aberto'); await a.keyboard.press('Escape');
  await a.goto(ana.perfil); confere('10 com conteúdos: selo e nome acessível', `${await a.locator('.coops-nbadge').innerText()} ${await a.locator('a[aria-label="Abrir o deck de Brain gym, 5 sugestões à espera"]').count()}`, '5 SUGESTÕES 1'); await foto(a, 'perfil-selo', '#mb-decks');

  // 6: agora não
  await a.goto(ana.gym); await filtra(a, 'Sugestões'); await abreSug(a, 'Quatro'); await a.click(`${D} [data-act=RECUSAR]`); confere('6 aviso', await aparece(a, '.coops-anotice >> text=Quatro') && await aviso(a), '“Quatro” saiu daqui. Só Marina vê que ficou para “Agora não”.');
  confere('6 a carta aberta fecha, e o foco vai para a próxima sugestão', `${await fechou(a)} ${await foco(a)}`, 'true Pôr na fila: Três'); confere('6 o filtro continua em Sugestões', await ativa(a), 'Sugestões · 4');
  await a.reload(); confere('6 some para a pessoa e nada é criado', `${await a.locator(carta('Quatro')).count()} ${await db.studyItem.count({ where: { personId: ana.pid } })}`, '0 1');
  await m.goto(ana.gym); confere('6 para quem sugeriu, fora de "Todos"', `${await grade(m)} ${await abas(m)}`, 's:Do Caio,s:Cinco,s:Três,s:Dois,c:Um,+ Todos · 5,Sugestões · 5,Na fila · 1,Estudando · 0,Concluídos · 0');
  await filtra(m, 'Sugestões'); confere('6 e no fim de "Sugestões"', await grade(m), 's:Do Caio,s:Cinco,s:Três,s:Dois,s:Quatro,+'); const q = await m.locator(carta('Quatro')).innerText(); confere('6 carta cinza, sem ação', q.includes('Agora não') && q.includes('SÓ VOCÊ VÊ') && await m.locator(`${carta('Quatro')} [data-act]`).count() === 0 || q); await foto(m, 'manager-agora-nao');
  const qa = await abreSug(m, 'Quatro'); confere('6 a carta aberta explica, sem ação', qa.includes('Ficou para “Agora não”, e só você vê.') && await m.locator(`${D} [data-act]`).count() === 0 || qa); await m.keyboard.press('Escape'); await fechou(m);
  await c.goto(ana.gym); const html = await c.content(); confere('6 outro manager vê o que espera resposta, com quem sugeriu', await aparece(c, carta('Cinco')) && await c.locator(carta('Cinco')).innerText().then((x) => x.includes('Marina Duarte') && x.includes('À espera')));
  confere('6 outro manager não vê a recusa, nem no que a página recebe', !html.includes('Quatro') && !html.includes('RECUSADA') && await abas(c).then((x) => x.includes('Sugestões · 4')) && await c.locator('button:has-text("Agora não")').count() === 0); confere('7 outro manager não tem "Retirar" na alheia, e tem na própria', `${await c.locator(`${carta('Cinco')} [data-act]`).count()} ${await c.locator(`${carta('Do Caio')} [data-act=RETIRAR]`).count()}`, '0 1'); await foto(c, 'outro-manager');

  // 7: retirar
  let pergunta = '', sim = false; m.on('dialog', (d) => { pergunta = d.message(); return sim ? d.accept() : d.dismiss(); });
  await m.click('[aria-label="Retirar a sugestão Cinco"]'); confere('7 pede confirmação, e cancelar mantém', `${pergunta} ${await m.locator(carta('Cinco')).count()}`, 'Retirar “Cinco”? A sugestão some daqui e do Brain gym de Ana. 1'); sim = true;
  await a.reload(); await m.click('[aria-label="Retirar a sugestão Cinco"]'); confere('7 retirada', await aparece(m, '.coops-anotice >> text=Sugestão retirada.')); await m.reload(); confere('7 some do lado de quem sugeriu', await m.locator(carta('Cinco')).count(), 0);
  await abreSug(a, 'Cinco'); await a.click(`${D} [data-act=ACEITAR]`); confere('7 a pessoa, com a tela antiga, recebe o aviso e a carta aberta fecha', await aparece(a, '.coops-anotice[data-sev=warn] >> text=Esta sugestão não está mais à espera: foi retirada ou já teve resposta.') && await fechou(a) && await a.locator(carta('Cinco')).count(), 0);
  await a.reload(); confere('7 some do lado da pessoa', await a.locator(carta('Cinco')).count(), 0);
  await responde(ana, ana, ids.Dois, 'RECUSAR'); await m.click('[aria-label="Retirar a sugestão Dois"]'); confere('7 retirar o que já teve resposta', await aparece(m, '.coops-anotice[data-sev=warn] >> text=Esta sugestão não está mais à espera: foi retirada ou já teve resposta.') && await filtra(m, 'Sugestões').then(() => aparece(m, `${carta('Dois')}:has-text("SÓ VOCÊ VÊ")`)));
  // conteúdo novo da pessoa com "Sugestões" ativo
  await a.reload(); await a.waitForLoadState('networkidle'); await filtra(a, 'Sugestões'); await a.click('button:text-is("+ Conteúdo")'); await a.click(`${D} button.coops-card:has-text("Livro")`); await a.fill('[aria-label="Título do conteúdo"]', 'Meu livro'); for (let i = 0; i < 4 && await a.locator(D).count(); i++) { await segue(a).catch(() => {}); await a.waitForTimeout(300); }
  confere('conteúdo novo com "Sugestões" ativo: vai para "Todos", sem gravar', `${await aparece(a, conteudo('Meu livro'))} ${await ativa(a)} ${await gravado(a)}`, 'true Todos · 4 concluido');
  // a última sai: o filtro some, e a tela volta ao gravado na próxima visita
  await filtra(a, 'Sugestões'); for (const t of ['Do Caio', 'Três']) { await a.click(`[aria-label="Agora não: ${t}"]`); await a.locator(carta(t)).waitFor({ state: 'detached' }); }
  confere('sem sugestão, o filtro some e a tela volta a "Todos"', `${await abas(a)} ${await ativa(a)}`, 'Todos · 2,Na fila · 2,Estudando · 0,Concluídos · 0 Todos · 2'); await a.reload(); confere('sem sugestão, vale o filtro gravado', await ate(async () => (await ativa(a)) === 'Concluídos · 0'));
  await a.evaluate(() => localStorage.setItem('coops.filter.braingym', 'sugestoes')); await a.reload(); await a.waitForLoadState('networkidle'); confere('valor gravado que não vale: "Todos"', await ativa(a), 'Todos · 2');
}

// ---------------------------------------------------------------- a carta de conteúdo, que divide o formato com a sugestão
async function conteudos() {
  const { marina, ana, caio, skills } = await cena(), a = await abre(ana), m = await abre(marina), LONGO = `Título ${'muito comprido que continua '.repeat(6)}até o fim`, PALAVRA = 'w'.repeat(120), study = `/api/people/${ana.pid}/study`;
  for (const [title, total] of [['Cinco blocos', 5], ['Dez blocos', 10], ['Vinte blocos', 20], ['Sessenta blocos', 60], [LONGO, 10], [PALAVRA, 20]]) if ((await ana.api('POST', study, { type: 'LIVRO', title, total, skillId: skills[0].id })).s !== 201) throw new Error(title);
  const pu = await marina.api('POST', `/api/people/${ana.pid}/powerups`, { type: 'CURSO', name: 'Curso do power up', skill: skills[1].name, progress: 0 }); if (pu.s > 201) throw new Error(pu.t);
  await sugere(marina, ana, 'Ao lado', { reason: MOTIVO, url: 'exemplo.com' });
  const medidas = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.bg-item')].map((c) => { const r = c.getBoundingClientRect(), t = c.querySelector('.ds-card-title').getBoundingClientRect(), g = [...(c.querySelector('[role=group]')?.children ?? [])].map((x) => (x.querySelector('span') ?? x).getBoundingClientRect()); return [c.querySelector('.bg-open').getAttribute('aria-label').replace(/^Abrir (a sugestão )?/, ''), { topo: Math.round(t.top - r.top), linhas: new Set(g.map((x) => Math.round(x.top))).size, blocos: g.length, alto: Math.round(g[0]?.height ?? 0), dentro: [...c.querySelectorAll('*')].every((e) => e.closest('svg') || Math.round(e.getBoundingClientRect().right) <= Math.ceil(r.right)) }]; })));
  for (const [quem, p] of [['pessoa', a], ['manager', m]]) for (const w of [1280, 390]) {
    await larg(p, w); await p.goto(ana.gym); const x = await medidas(p); confere(`${quem}, ${w} px: blocos, linhas e altura`, J(['Cinco blocos', 'Dez blocos', 'Vinte blocos', 'Sessenta blocos'].map((t) => [x[t].blocos, x[t].linhas, x[t].alto])), '[[5,1,30],[10,1,30],[20,2,14],[60,6,14]]');
    confere(`${quem}, ${w} px: título na mesma altura em toda carta, sugestão inclusive`, new Set(Object.values(x).map((y) => y.topo)).size === 1 && Object.keys(x).length === 8 || J(x)); confere(`${quem}, ${w} px: nada passa da carta nem da tela`, Object.values(x).every((y) => y.dentro) && await semRolagem(p) || J(x)); confere(`${quem}, ${w} px: alvos com 44 px`, await miudos(p, '.bg-item'), '');
    confere(`${quem}, ${w} px: título em até 4 linhas`, await p.locator('.bg-item .ds-card-title').evaluateAll((l) => l.every((e) => e.getBoundingClientRect().height <= 4 * parseFloat(getComputedStyle(e).lineHeight) + 2)));
    for (const [k, t] of [['longo', LONGO], ['palavra', PALAVRA], ['sessenta', 'Sessenta blocos'], ['power-up', 'Curso do power up']]) { await p.locator(conteudo(t)).scrollIntoViewIfNeeded(); await foto(p, `conteudos-${quem}-${w}-${k}`); }
  }
  confere('o manager não muda o progresso', await m.locator('.bg-blk, .bg-step').count(), 0);
  // progresso: −, + e blocos, com o foco e o dado no lugar
  await larg(a, 1280); await a.goto(ana.gym); const mais = (t) => `[aria-label="Aumentar progresso de ${t}"]`, menos = (t) => `[aria-label="Diminuir progresso de ${t}"]`, no = async (t) => (await db.studyItem.findFirstOrThrow({ where: { personId: ana.pid, title: t } })).progress;
  // rede lenta: a segunda gravação de "Vinte blocos" demora, e a que chega por último ainda tem de ser a do último toque
  const V = (await db.studyItem.findFirstOrThrow({ where: { personId: ana.pid, title: 'Vinte blocos' } })).id, idas = []; let juntas = 0, maximo = 0, regra = async () => {};
  const progresso = (r) => JSON.parse(r.request().postData()).progress, parou = () => ate(async () => { const n = idas.length; await a.waitForTimeout(300); return !juntas && n === idas.length; }), naTela = async (t) => (await a.locator(conteudo(t)).innerText()).match(/\d+ de \d+/)?.[0];
  await a.route('**/study/*', async (r) => { if (!r.request().url().endsWith(V)) return r.continue(); idas.push(progresso(r)); maximo = Math.max(maximo, ++juntas); const s = await regra(idas.length, r); await (s ? r.fulfill({ status: s, body: '{}' }) : r.fulfill({ response: await r.fetch() })); juntas--; });
  const toca = (t, n) => a.locator(mais(t)).evaluate((e, k) => { for (let i = 0; i < k; i++) e.click(); }, n); // os toques saem juntos, sem esperar a rede
  regra = (n) => (n === 2 ? new Promise((f) => setTimeout(f, 800)) : undefined); await toca('Vinte blocos', 3);
  confere('a segunda gravação atrasa: a tela não espera', await naTela('Vinte blocos'), '3 de 20'); await parou(); confere('e o banco fica com o último toque', `${await no('Vinte blocos')}, ${await naTela('Vinte blocos')}`, '3, 3 de 20'); confere('uma gravação por vez em cada conteúdo, e a última leva o valor mais recente', `${maximo} ${idas.at(-1)}`, '1 3');
  let abre1; const presa = new Promise((f) => { abre1 = f; }), antes = idas.length; regra = (n) => (n === antes + 1 ? presa : 500); await toca('Vinte blocos', 1); await ate(async () => juntas === 1); await toca('Vinte blocos', 1); await toca('Dez blocos', 1);
  confere('outro conteúdo não espera a gravação presa', `${!!(await ate(async () => (await no('Dez blocos')) === 1))} ${await no('Vinte blocos')}`, 'true 3'); abre1(); await parou();
  confere('a seguinte falha: avisa e volta ao último valor confirmado', `${await aparece(a, '.coops-anotice >> text=Não deu para salvar o progresso.')} ${await naTela('Vinte blocos')} ${await no('Vinte blocos')}`, 'true 4 de 20 4'); await a.unroute('**/study/*');
  await db.studyItem.updateMany({ where: { personId: ana.pid }, data: { progress: 0 } }); await a.goto(ana.gym);
  await a.focus(mais('Vinte blocos')); for (let i = 0; i < 3; i++) await a.keyboard.press('Enter'); confere('+ três vezes, seguidas: grava 3 e mantém o foco', `${!!(await ate(async () => (await no('Vinte blocos')) === 3))} ${await foco(a)}`, 'true Aumentar progresso de Vinte blocos');
  await a.click(menos('Vinte blocos')); confere('− volta um', await ate(async () => (await no('Vinte blocos')) === 2)); await a.click(`${conteudo('Vinte blocos')} [aria-label="Marcar 12 de 20"]`); confere('tocar no bloco 12, na segunda linha', await ate(async () => (await no('Vinte blocos')) === 12)); await a.click(`${conteudo('Vinte blocos')} [aria-label="Marcar 12 de 20"]`); confere('tocar de novo desmarca', await ate(async () => (await no('Vinte blocos')) === 11));
  await a.click(menos('Dez blocos')); confere('− em zero não desce', await no('Dez blocos'), 0); await a.click(`${conteudo('Sessenta blocos')} [aria-label="Marcar 60 de 60"]`); confere('60 de 60', await ate(async () => (await no('Sessenta blocos')) === 60)); await a.click(mais('Sessenta blocos')); confere('+ no fim não passa', await no('Sessenta blocos'), 60);
  confere('filtros contam o que mostram', await abas(a), 'Todos · 8,Sugestões · 1,Na fila · 5,Estudando · 1,Concluídos · 1'); for (const [f, n] of [['Todos', 8], ['Sugestões', 1], ['Na fila', 5], ['Estudando', 1], ['Concluídos', 1]]) { await filtra(a, f); confere(`filtro ${f}: ${n} cartas`, await a.locator('.bg-item').count(), n); } await foto(a, 'conteudos-concluido'); confere('o total do deck conta só conteúdos', await aparece(a, 'text=7 conteúdos no deck.'));
  await filtra(a, 'Todos'); await a.route('**/study/*', (r) => r.fulfill({ status: 500, body: '{}' })); await a.click(mais('Cinco blocos')); confere('falha ao salvar o progresso: avisa e volta', await aparece(a, '.coops-anotice >> text=Não deu para salvar o progresso.') && await a.locator(conteudo('Cinco blocos')).innerText().then((t) => t.includes('0 de 5'))); await a.unroute('**/study/*');
  // carta aberta do conteúdo
  await a.click(`[aria-label="Abrir Sessenta blocos"]`); await a.waitForSelector('#bg-notas'); await foto(a, 'aberto-sessenta'); await a.fill('#bg-notas', 'Nota da Ana'); await a.click(`${D} ${menos('Sessenta blocos')}`); confere('− na carta aberta grava e mantém a nota em edição', `${!!(await ate(async () => (await no('Sessenta blocos')) === 59))} ${await a.inputValue('#bg-notas')}`, 'true Nota da Ana');
  await a.click(`${D} button:text-is("Salvar")`); confere('salvar fecha, e o foco volta à carta', `${await fechou(a)} ${await ate(async () => /^Abrir Sessenta/.test(await foco(a)))}`, 'true true'); await a.reload(); await a.click('[aria-label="Abrir Sessenta blocos"]'); confere('a anotação fica', await a.inputValue('#bg-notas'), 'Nota da Ana'); await a.keyboard.press('Escape'); await fechou(a);
  await larg(a, 390); await a.click(`[aria-label="Abrir ${PALAVRA}"]`); await a.waitForSelector('#bg-notas'); await a.waitForTimeout(700); confere('390 px: carta aberta com palavra longa não passa da tela', await a.locator(D).evaluate((d) => [...d.querySelectorAll('.coops-fx-body, .coops-fx-body *')].every((e) => Math.round(e.getBoundingClientRect().right) <= innerWidth))); await foto(a, 'aberto-palavra-390'); await a.keyboard.press('Escape'); await fechou(a);
  // power up
  confere('tag do power up', await a.locator(conteudo('Curso do power up')).innerText().then((t) => t.includes('VEM DE UM POWER UP'))); await a.click(mais('Curso do power up')); confere('o progresso do curso anda com o power up', await ate(async () => (await db.powerUp.findFirst({ where: { personId: ana.pid } })).progress === 10));
  let pergunta = ''; a.on('dialog', (d) => { pergunta = d.message(); return d.accept(); }); await a.click('[aria-label="Abrir Curso do power up"]'); await a.click(`${D} button:text-is("Remover curso e power up")`); await a.locator(conteudo('Curso do power up')).waitFor({ state: 'detached' }); confere('remover avisa e leva o power up', `${/também remove o power up/.test(pergunta)} ${await db.powerUp.count({ where: { personId: ana.pid, deletedAt: null } })}`, 'true 0');
  // preferência
  await responde(ana, ana, (await db.studySuggestion.findFirstOrThrow({ where: { personId: ana.pid } })).id, 'RECUSAR'); await filtra(a, 'Estudando'); await a.reload(); confere('a preferência vale ao recarregar', await ate(async () => /^Estudando/.test(await ativa(a)))); await larg(m, 1280); await sugere(caio, ana, 'Para o filtro do manager'); await m.goto(ana.gym); await filtra(m, 'Concluídos'); await m.reload(); confere('o manager abre no filtro gravado, mesmo com sugestão à espera', await ate(async () => /^Concluídos/.test(await ativa(m))));
  // retirar pela carta aberta
  m.on('dialog', (d) => d.accept()); await sugere(marina, ana, 'Retirar aberta'); await m.reload(); await filtra(m, 'Todos'); await abreSug(m, 'Retirar aberta'); await m.click(`${D} [data-act=RETIRAR]`); confere('7 retirar pela carta aberta: fecha, avisa e sai', await aparece(m, '.coops-anotice >> text=Sugestão retirada.') && await fechou(m) && await m.locator(carta('Retirar aberta')).count(), 0);
}

// ---------------------------------------------------------------- 5, 6, 7 e 9: direto na API
async function permissoes() {
  const { pr, marina, ana, teo, caio, lia, olavo, skillFora } = await cena(), anon = chama(), corpo = { type: 'LIVRO', title: 'x' };
  const S = 'SEGREDO-DO-MOTIVO', id = await sugere(marina, ana, 'Título reservado', { reason: S }), um = `${ana.sug}/${id}`;
  for (const [nome, quem, alvo, s] of [['sem sessão', anon, ana, 401], ['IC para outra pessoa', teo.api, ana, 403], ['IC para si', ana.api, ana, 403], ['IC para o manager', ana.api, marina, 403], ['manager para si', marina.api, marina, 403], ['de outro projeto', olavo.api, ana, 404]]) confere(`9 sugerir: ${nome}`, (await quem('POST', alvo.sug, corpo)).s, s);
  for (const [nome, quem, s] of [['sem sessão', anon, 401], ['outro IC', teo.api, 403], ['quem sugeriu', marina.api, 403], ['outro manager', caio.api, 403], ['de outro projeto', olavo.api, 404]]) confere(`9 responder: ${nome}`, (await quem('PATCH', um, { answer: 'ACEITAR' })).s, s);
  for (const [nome, quem, s] of [['sem sessão', anon, 401], ['a própria pessoa', ana.api, 403], ['outro IC', teo.api, 403], ['outro manager', caio.api, 403], ['de outro projeto', olavo.api, 404]]) confere(`7/9 retirar: ${nome}`, (await quem('DELETE', um)).s, s);
  confere('9 nada mudou', (await db.studySuggestion.findUnique({ where: { id } })).status, 'PENDENTE');
  for (const [nome, x, s] of [['skill de outro projeto', { skillId: skillFora.id }, 400], ['título vazio', { title: '  ' }, 400], ['título de 201', { title: 'x'.repeat(201) }, 400], ['tipo que não existe', { type: 'FILME' }, 400], ['motivo de 501', { reason: 'x'.repeat(501) }, 400], ['link javascript:', { url: 'javascript:alert(1)' }, 400], ['tamanho 0', { total: 0 }, 400], ['motivo de 500', { reason: 'x'.repeat(500) }, 201]]) confere(`9 validação: ${nome}`, (await marina.api('POST', ana.sug, { ...corpo, ...x })).s, s);
  confere('9 resposta que não existe', (await ana.api('PATCH', um, { answer: 'TALVEZ' })).s, 400); confere('9 sugestão que não existe', (await ana.api('PATCH', `${ana.sug}/nada`, { answer: 'ACEITAR' })).s, 404);
  confere('9 pelo endereço de outra pessoa', (await teo.api('PATCH', `${teo.sug}/${id}`, { answer: 'ACEITAR' })).s, 404); confere('9 mandar quem sugeriu e a situação no corpo não vale', await (async () => { const n = await sugere(marina, ana, 'Forjada', { createdById: caio.uid, status: 'ACEITA', personId: teo.pid }); const r = await db.studySuggestion.findUnique({ where: { id: n } }); return r.createdById === marina.uid && r.status === 'PENDENTE' && r.personId === ana.pid; })());
  for (const url of [ana.gym, ana.perfil, `${ana.perfil}/skills`, `${BASE}/p/${pr}/time`, teo.perfil, teo.gym]) { const r = await teo.api('GET', url.slice(BASE.length)); confere(`9 outro IC não recebe a sugestão em ${url.split('/').slice(5).map((x) => (x.length > 30 ? '…' : x)).join('/')}`, !r.t.includes(S) && !r.t.includes('Título reservado')); }
  confere('9 o perfil não conta ao manager quantas esperam', !/"pendingSuggestions\\?":[1-9]/.test((await marina.api('GET', ana.perfil.slice(BASE.length))).t));

  // 5: respostas simultâneas
  const duas = await Promise.all(Array.from({ length: 6 }, () => responde(ana, ana, id, 'ACEITAR'))); confere('5 seis respostas juntas: uma vale, as outras dão 409', duas.map((r) => r.s).sort().join(), '200,409,409,409,409,409'); confere('5 um conteúdo só', await db.studyItem.count({ where: { suggestionId: id } }), 1); confere('5 o 409 traz uma mensagem', duas.find((r) => r.s === 409).d.error, /já respondeu/);
  const mista = await sugere(marina, ana, 'Aceitar e recusar'), r2 = await Promise.all([responde(ana, ana, mista, 'ACEITAR'), responde(ana, ana, mista, 'RECUSAR')]), st2 = (await db.studySuggestion.findUnique({ where: { id: mista } })).status; confere('5 aceitar e recusar juntos', `${r2.map((r) => r.s).sort()} ${await db.studyItem.count({ where: { suggestionId: mista } }) === (st2 === 'ACEITA' ? 1 : 0)}`, '200,409 true');
  let certas = 0; for (let i = 0; i < 8; i++) { const n = await sugere(marina, ana, `Corrida ${i}`), [x, y] = await Promise.all([responde(ana, ana, n, 'ACEITAR'), marina.api('DELETE', `${ana.sug}/${n}`)]), fica = (await db.studySuggestion.findUnique({ where: { id: n } })).status, itens = await db.studyItem.count({ where: { suggestionId: n } }); if ([x.s, y.s].sort().join() === '200,409' && (fica === 'ACEITA') === (x.s === 200) && itens === (x.s === 200 ? 1 : 0)) certas++; } confere('5/7 aceitar e retirar juntos: um vale, sem sobra, em 8 tentativas', certas, 8);
  const nao = await sugere(marina, ana, 'Recusada'); await responde(ana, ana, nao, 'RECUSAR'); confere('6 outro manager não descobre a recusa ao tentar retirar', (await caio.api('DELETE', `${ana.sug}/${nao}`)).s, 403); confere('7 quem sugeriu não retira a respondida', (await marina.api('DELETE', `${ana.sug}/${nao}`)).s, 409); confere('6 a recusa é definitiva', (await responde(ana, ana, nao, 'ACEITAR')).s, 409);
  // quem perde o papel de manager perde a visão
  await db.user.update({ where: { id: caio.uid }, data: { role: 'IC' } }); confere('9 ex-manager não sugere', (await caio.api('POST', ana.sug, corpo)).s, 403);

  // 13: sem conta
  confere('13 pessoa sem conta', lia.uid, null); const m = await abre(marina); await m.goto(lia.gym); await m.click(NOVA); await m.click(`${D} button.coops-card:has-text("Curso")`); await m.fill('[aria-label="Título do conteúdo"]', 'Espera pela Lia'); for (let i = 0; i < 4; i++) await segue(m);
  confere('13 o manager sugere pela tela', await aparece(m, carta('Espera pela Lia'))); await foto(m, 'sem-conta'); confere('13 sem Novidade para ninguém', await db.notification.count({ where: { personId: lia.pid } }), 0);
  const l = await cadastra(lia.name, lia.email), p = await abre(l); confere('13 a conta nova fica com o mesmo perfil', (await db.person.findUnique({ where: { id: lia.pid }, include: { user: true } })).user?.email, lia.email);
  await p.goto(lia.perfil); confere('13 ao entrar, o perfil avisa', await aparece(p, 'text=Uma sugestão espera você')); await p.goto(lia.gym); await p.click('[aria-label="Pôr na fila: Espera pela Lia"]'); confere('13 e ela põe na fila', await aparece(p, conteudo('Espera pela Lia')));
}

// ---------------------------------------------------------------- 8: Novidades dos dois lados
async function novidades() {
  const { marina, ana, teo, caio, skills } = await cena(); await leTudo(marina, ana, teo, caio); const gym = ana.gym.slice(BASE.length);
  const sino = async (w, nome, titulo) => { const p = await abre(w); await p.goto(w.perfil); await p.click('.coops-nvb'); const c = p.locator('.coops-nvc', { hasText: titulo }).first(); await c.waitFor(); const t = await c.innerText(); await foto(p, nome); await c.click(); const foi = await p.waitForURL('**' + gym).then(() => true, () => false); return { p, t, foi }; };
  const um = await sugere(marina, ana, 'Livro um', { reason: 'MOTIVO-RESERVADO', skillId: skills[0].id }); let [n] = await novas(ana);
  confere('8 a pessoa recebe', `${n?.title} | ${n?.detail} | ${n?.href === gym}`, 'Marina Duarte sugeriu um conteúdo para você | Livro um | true'); confere('8 o motivo não sai na Novidade', !J(await novas(ana)).includes('MOTIVO-RESERVADO')); confere('8 ninguém mais recebe', J(await Promise.all([marina, teo, caio].map(naoLidas))), '[0,0,0]');
  let r = await sino(ana, 'novidade-pessoa', 'sugeriu um conteúdo para você'); confere('8 na tela: rótulo, e abre o Brain gym', r.t.includes('BRAIN GYM') && r.t.includes('Livro um') && r.foi && await aparece(r.p, carta('Livro um')) || r.t); confere('8 abrir marca como lida', await ate(async () => (await naoLidas(ana)) === 0));

  const dois = await sugere(marina, ana, 'Livro dois'), tres = await sugere(caio, ana, 'Livro três'); [n] = await novas(ana);
  confere('8 várias não lidas viram uma', `${n.title} | ${n.detail} | ${await naoLidas(ana)}`, /^2 sugestões novas no seu Brain gym \| .*Livro três.* \| 1$/); await foto((await sino(ana, 'novidade-pessoa-varias', 'sugestões novas')).p, 'nada');
  const sozinha = await sugere(marina, ana, 'Será retirada'); confere('8 chegou', await naoLidas(ana), 1); await marina.api('DELETE', `${ana.sug}/${sozinha}`); confere('8 retirada: não fica Novidade não lida, nem para quem sugeriu', `${await naoLidas(ana)} ${await naoLidas(marina)}`, '0 0'); confere('8 o título da retirada sai da caixa', !J(await novas(ana)).includes('Será retirada'));
  const a1 = await sugere(marina, ana, 'Fica'), a2 = await sugere(caio, ana, 'Sai'); await caio.api('DELETE', `${ana.sug}/${a2}`); [n] = await novas(ana); confere('8 retirar uma de duas: a Novidade fala só da que ficou', `${n.title} | ${n.detail} | ${await naoLidas(ana)}`, 'Marina Duarte sugeriu um conteúdo para você | Fica | 1');

  // quem sugeriu
  await responde(ana, ana, tres, 'RECUSAR'); confere('8 "Agora não" não gera Novidade', J(await Promise.all([marina, caio].map(naoLidas))), '[0,0]');
  await responde(ana, ana, um, 'ACEITAR'); [n] = await novas(marina); confere('8 quem sugeriu recebe', `${n?.title} | ${n?.detail} | ${n?.href === gym}`, 'Ana Ribeiro pôs na fila a sua sugestão | Livro um | true'); confere('8 só quem sugeriu', await naoLidas(caio), 0);
  r = await sino(marina, 'novidade-manager', 'pôs na fila a sua sugestão'); confere('8 na tela do manager: abre o Brain gym da pessoa', r.t.includes('BRAIN GYM') && r.foi && await aparece(r.p, conteudo('Livro um')) || r.t); await ate(async () => (await naoLidas(marina)) === 0);
  await responde(ana, ana, dois, 'ACEITAR'); await responde(ana, ana, a1, 'ACEITAR'); [n] = await novas(marina); confere('8 dois aceites não lidos viram uma', `${n.title} | ${n.detail} | ${await naoLidas(marina)}`, 'Ana Ribeiro pôs na fila 2 sugestões suas | A mais recente: Fica | 1');
  await leTudo(caio); const sai = await sugere(caio, ana, 'De quem sai'); await db.user.update({ where: { id: caio.uid }, data: { role: 'IC' } }); await responde(ana, ana, sai, 'ACEITAR'); confere('8 quem deixou de ser manager não recebe', await naoLidas(caio), 0);
}

// ---------------------------------------------------------------- 4: perfil, Skills e histórico de ciclos
async function contagens() {
  const { pr, marina, ana, skills } = await cena(), a = await abre(ana), m = await abre(marina);
  const ve = async (p, quem) => {
    await p.goto(ana.perfil); const perfil = (await p.locator('#mb-decks').innerText()).includes('Da sugestão');
    await p.goto(`${ana.perfil}/skills`); await p.locator(`[data-card-id="${skills[0].id}"], article:has-text("${skills[0].name}") button, button:has-text("${skills[0].name}")`).first().click(); const sk = (await p.locator(`a[href$="/brain-gym"]:not(.coops-btn):has-text("BRAIN GYM")`).innerText()).split('\n').pop(); await foto(p, `skills-${quem}-${sk.slice(0, 3)}`);
    await p.goto(`${ana.perfil}/ciclos`); await p.click('[role=tab]:has-text("EM ANDAMENTO")'); await p.waitForURL('**c=*'); await p.waitForLoadState('networkidle'); const ci = p.locator('section[aria-label="Brain gym"]'), ciclo = await ci.locator('article').count(); await ci.scrollIntoViewIfNeeded(); await foto(p, `ciclos-${quem}-${ciclo}`);
    return `${perfil} | ${sk} | ${ciclo}`;
  };
  const id = await sugere(marina, ana, 'Da sugestão', { skillId: skills[0].id, reason: 'x' }); await sugere(marina, ana, 'Outra', { skillId: skills[0].id });
  confere('4 sem resposta, não conta: a pessoa', await ve(a, 'pessoa'), 'false | Nenhum estudo ligado | 0'); confere('4 sem resposta, não conta: o manager', await ve(m, 'manager'), 'false | Nenhum estudo ligado | 0');
  await a.goto(ana.gym); confere('4 os filtros de conteúdo seguem em zero', await abas(a), 'Todos · 2,Sugestões · 2,Na fila · 0,Estudando · 0,Concluídos · 0');
  await responde(ana, ana, id, 'ACEITAR'); confere('5 aceita, conta uma vez: a pessoa', await ve(a, 'pessoa'), 'true | 1 estudo ligado | 1'); confere('5 aceita, conta uma vez: o manager', await ve(m, 'manager'), 'true | 1 estudo ligado | 1');
  // conteúdo comum: progresso e remoção
  await a.goto(ana.gym); const item = await db.studyItem.findFirstOrThrow({ where: { suggestionId: id } }); await ana.api('PATCH', `/api/people/${ana.pid}/study/${item.id}`, { progress: 5 }); await a.reload(); confere('5 é um conteúdo comum: progresso', await a.locator(conteudo('Da sugestão')).innerText().then((t) => t.includes('50%')));
  confere('5 e remoção, sem trazer a sugestão de volta', (await ana.api('DELETE', `/api/people/${ana.pid}/study/${item.id}`)).s === 200 && (await a.reload(), await a.locator('text=Da sugestão').count()), 0);
  // skill removida do projeto
  const c = await sugere(marina, ana, 'Skill que sai', { skillId: skills[1].id }); await db.skill.delete({ where: { id: skills[1].id } }); confere('a skill removida não leva a sugestão', (await responde(ana, ana, c, 'ACEITAR')).s, 200); void pr;
}

// ---------------------------------------------------------------- 11: baixar e excluir
async function dados() {
  const { pr, marina, ana, teo, caio, skills } = await cena(), baixa = async (w) => [(await w.api('GET', '/api/me/export?formato=json')), (await w.api('GET', '/api/me/export?formato=html'))];
  const ok = await sugere(marina, ana, 'Aceita', { reason: 'Motivo da aceita', url: 'exemplo.com', skillId: skills[0].id }), nao = await sugere(caio, ana, 'Deixada', { reason: 'Motivo da deixada' }), fora = await sugere(caio, ana, 'Voltou atrás'); await sugere(caio, ana, 'Esperando', { reason: 'Motivo à espera' }); await sugere(caio, teo, 'Para o Téo', { reason: 'Motivo do Téo' });
  await responde(ana, ana, ok, 'ACEITAR'); await responde(ana, ana, nao, 'RECUSAR'); await caio.api('DELETE', `${ana.sug}/${fora}`);
  let [j, h] = await baixa(ana); const lista = JSON.parse(j.t); const acha = (o) => (Array.isArray(o) ? o.flatMap(acha) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => (k === 'sugestoesDeConteudo' ? v : acha(v))) : []);
  confere('11 JSON: as recebidas, com situação e quem sugeriu', J(acha(lista).map((s) => [s.titulo, s.situacao, s.sugeridoPor, s.motivo, s.skill, s.link])), J([['Aceita', 'ACEITA', 'Marina Duarte', 'Motivo da aceita', skills[0].name, 'exemplo.com'], ['Deixada', 'RECUSADA', 'Caio Nunes', 'Motivo da deixada', null, null], ['Esperando', 'PENDENTE', 'Caio Nunes', 'Motivo à espera', null, null]]));
  confere('11 o arquivo para ler traz as sugestões em português', ['Sugestões de conteúdo que recebeu', 'Motivo da aceita', 'À espera de resposta', 'Agora não', 'Na fila', 'Sugerido por'].filter((x) => !h.t.includes(x)).join() || 'tudo', 'tudo'); confere('11 nada da retirada nem de outra pessoa', !/Voltou atrás|Motivo do Téo/.test(j.t + h.t));
  if (process.env.SHOTS) { const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); await p.setContent(h.t); await p.getByText('Sugestões de conteúdo que recebeu').first().scrollIntoViewIfNeeded(); await foto(p, 'exportacao'); await p.close(); }
  // a exclusão passa pelo pedido e pela resposta da liderança
  const exclui = async (w, keepRecords) => { const r = await w.api('POST', '/api/me/deletion', { currentPassword: SENHA }); if (r.d.deleted) return true; const x = await marina.api('POST', `/api/deletions/${r.d.deletion.id}`, { approve: true, projectId: pr, keepRecords }); return x.s === 200 && !(await db.user.findUnique({ where: { id: w.uid } })); };
  confere('11 a conta de quem sugeriu sai', await exclui(caio, true)); const s = await db.studySuggestion.findMany({ where: { personId: ana.pid } }); confere('11 a sugestão fica, sem quem sugeriu', `${s.length} ${s.filter((x) => x.createdById === caio.uid).length}`, '4 0');
  const a = await abre(ana); await a.goto(ana.gym); const t = await a.locator(carta('Esperando')).innerText(); confere('11 a tela mostra "Conta excluída"', t.includes('Conta excluída') && !(await a.content()).includes('Caio') || t); await foto(a, 'conta-excluida');
  await a.click('[aria-label="Agora não: Esperando"]'); confere('6 o aviso sem nome', await aparece(a, '.coops-anotice') && await aviso(a), '“Esperando” saiu daqui. Só quem sugeriu vê que ficou para “Agora não”.');
  [j] = await baixa(ana); confere('11 o nome sai também do arquivo', !j.t.includes('Caio Nunes') && j.t.includes('Conta excluída'));
  const aceita = await sugere(marina, teo, 'Do Téo'); await responde(teo, teo, aceita, 'ACEITAR');
  for (const [w, manter] of [[ana, true], [teo, false]]) confere(`11 a exclusão da conta apaga as sugestões recebidas (${manter ? 'mantendo' : 'sem manter'} os registros)`, await exclui(w, manter) && await db.studySuggestion.count({ where: { personId: w.pid } }) + await db.studyItem.count({ where: { personId: w.pid } }), 0);
}

// ---------------------------------------------------------------- 12: 390 px, teclado, leitor de tela, movimento reduzido e textos longos
async function acesso() {
  const { marina, ana } = await cena(), LONGO = `Uma ${'x'.repeat(90)}`; for (let i = 1; i <= 3; i++) await sugere(marina, ana, `Carta ${i}`, { reason: 'Curto.', url: 'notion.so' }); await sugere(marina, ana, LONGO, { url: `https://exemplo.com/${'y'.repeat(200)}`, reason: 'z'.repeat(400) });
  const tela = { viewport: { width: 390, height: 844 }, hasTouch: true }, a = await abre(ana, tela), m = await abre(marina, tela);
  for (const [nome, p] of [['pessoa', a], ['manager', m]]) {
    await p.goto(ana.gym); confere(`12 390 px, ${nome}: todas na lista, sem rolagem lateral`, `${await p.locator('[data-pending]:visible').count()} ${await semRolagem(p)}`, '4 true'); await foto(p, `${nome}-390`);
    confere(`12 390 px, ${nome}: tocáveis com 44 px`, await miudos(p, '.bg-item'), '');
    await abreSug(p, LONGO); await p.waitForTimeout(700); confere(`12 390 px, ${nome}: carta aberta com texto longo, sem rolagem lateral`, await semRolagem(p) && await p.locator(D).evaluate((d) => [d, ...d.querySelectorAll('.coops-fx-body, .coops-fx-body *')].every((e) => Math.round(e.getBoundingClientRect().right) <= innerWidth))); confere(`12 390 px, ${nome}: ações da carta aberta com 44 px`, await miudos(p, `${D} .sg-acts`), ''); await foto(p, `${nome}-390-aberta`); await p.keyboard.press('Escape'); await fechou(p);
  }
  await m.click(NOVA); confere('12 390 px: escolha do tipo sem rolagem lateral', await semRolagem(m)); await foto(m, 'tipo-390'); await m.click(`${D} button.coops-card:has-text("Livro")`); await m.fill('[aria-label="Título do conteúdo"]', LONGO); await segue(m); await segue(m); await foto(m, 'motivo-390'); await segue(m); confere('12 390 px: resumo com texto longo', await ate(() => semRolagem(m))); await foto(m, 'resumo-390'); // a carta que chega passa da borda durante a troca
  await a.goto(ana.perfil); confere('12 390 px: perfil sem rolagem lateral', await semRolagem(a)); await a.locator('article[aria-label="Deck de brain gym vazio"]').scrollIntoViewIfNeeded(); await foto(a, 'perfil-390');
  await larg(a, 1280); await a.goto(ana.gym); confere('12 1280 px: sem rolagem lateral', await semRolagem(a)); await foto(a, 'longo-1280');
  confere('12 leitor de tela: cartas e botões com nome', await a.getByRole('button', { name: 'Abrir a sugestão Carta 1' }).count() === 1 && await a.getByRole('article', { name: 'Sugestão: Carta 1' }).count() === 1 && await a.getByRole('button', { name: 'Pôr na fila: Carta 1' }).count() === 1 && await a.getByRole('button', { name: 'Agora não: Carta 1' }).count() === 1); await abreSug(a, 'Carta 1'); confere('12 leitor de tela: carta aberta e link com nome', await a.getByRole('dialog', { name: 'Carta 1' }).getByRole('link', { name: 'Abrir conteúdo: Carta 1, em outra aba' }).count(), 1);

  // só teclado, com movimento reduzido: o manager envia, a pessoa responde
  const k = await abre(marina, { reducedMotion: 'reduce' }), parado = (p) => p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect.getKeyframes().some((q) => ['transform', 'translate', 'rotate', 'scale', 'left', 'top'].some((y) => y in q))).length); // a opacidade pode mudar; nada se desloca
  const tab = async (p, alvo) => { for (let i = 0; i < 60; i++) { if (new RegExp(alvo).test(await foco(p))) return true; await p.keyboard.press('Tab'); } return `não chegou em ${alvo}`; };
  await db.draft.deleteMany({ where: { userId: marina.uid } }); await k.goto(ana.gym); confere('12 teclado: chega em "+ Sugerir conteúdo"', await tab(k, '^\\+ Sugerir')); await k.keyboard.press('Enter'); confere('12 teclado: escolhe o tipo', await tab(k, 'Podcast')); await k.keyboard.press('Enter');
  confere('12 teclado: chega ao título', await tab(k, 'Título do conteúdo')); await k.keyboard.type('Pelo teclado'); for (let i = 0; i < 3; i++) { await tab(k, '^Próxima'); await k.keyboard.press('Enter'); await k.waitForTimeout(150); } confere('12 teclado: chega em "Enviar"', await tab(k, '^Enviar')); await k.keyboard.press('Enter');
  confere('12 teclado: enviou', await aparece(k, carta('Pelo teclado'))); confere('12 movimento reduzido: a carta entra parada', await parado(k), 0); await k.waitForSelector(D, { state: 'detached' }); confere('12 teclado: o foco não se perde ao enviar', await foco(k), /Sugerir/);
  const r = await abre(ana, { reducedMotion: 'reduce' }); await r.goto(ana.gym); confere('12 teclado: chega na resposta', await tab(r, '^Pôr na fila: Pelo teclado')); await r.keyboard.press('Enter'); confere('12 teclado: pôs na fila', await aparece(r, conteudo('Pelo teclado'))); confere('12 movimento reduzido: o conteúdo entra parado', await parado(r), 0); confere('12 o foco vai para a próxima sugestão', await foco(r), /^Pôr na fila: Uma x/);
  for (const t of [LONGO, 'Carta 3', 'Carta 2', 'Carta 1']) { await r.focus(`[aria-label="Agora não: ${t}"]`); await r.keyboard.press('Enter'); await r.locator(carta(t)).waitFor({ state: 'detached' }); } confere('12 depois da última, o foco vai para o filtro ativo', await ate(async () => /^Todos/.test(await foco(r)))); confere('sem sugestão, o filtro some', await r.getByRole('tab', { name: /Sugest/ }).count(), 0);
}

for (const [nome, parte] of Object.entries({ manager, pessoa, conteudos, permissoes, novidades, contagens, dados, acesso })) if (!so || so === nome) try { const t = Date.now(); console.log(`--- ${nome}`); await parte(); console.log(`--- ${nome}: ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { confere(`${nome} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => /sugerir-conteudo\.mjs/.test(l)) ?? ''}`, false); }
await db.$disconnect(); await fim(b, errors);
