// A novidade abre o registro certo (docs/iniciativas/novidade-abre-registro/especificacao.md). O número no começo de cada checagem é o critério de aceite.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/novidade-abre-registro.mjs
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { PrismaClient } = require('@prisma/client');
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-nar-';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) throw new Error('Só no banco descartável: carregue scripts/ambiente-teste.sh antes.');
const db = new PrismaClient(), errors = [];
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok   ' : 'FALHA', n, c || x === undefined ? '' : JSON.stringify(x).slice(0, 700)); };
const until = async (f, ms = 15000) => { const t = Date.now(); let v; do { v = await f().catch(() => null); if (v) return v; await new Promise((r) => setTimeout(r, 60)); } while (Date.now() - t < ms); return v; };
const call = (cookie) => async (m, u, b) => { const r = await fetch(BASE + u, { method: m, redirect: 'manual', headers: { 'content-type': 'application/json', cookie }, body: b && JSON.stringify(b) }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, t }; };
// o convite entra pelo link: o código é o mesmo de lib/invites.ts, com o segredo do banco descartável
const codeOf = async (email) => { const i = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); return i ? `${i.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${i.id}`).digest('base64url')}` : undefined; };
const signup = async (name, email) => { const r = await fetch(BASE + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password: 'senha-forte-123', role: 'MANAGER', invite: await codeOf(email) }) }); if (r.status !== 201) throw new Error(await r.text()); const cookie = r.headers.get('set-cookie').split(';')[0]; return { name, email, cookie, api: call(cookie) }; };

// ---------------------------------------------------------------- a cena
const st = Date.now(), em = (n) => `${n}${st}@x.com`;
const dona = await signup('Marina Alves', em('marina'));
const pr = (await dona.api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'], invites: [['Joana Reis', 'IC', 'joa'], ['Téo Martins', 'IC', 'teo'], ['Lia Prado', 'MANAGER', 'lia'], ['Caio Nunes', 'MANAGER', 'cai']].map(([name, position, e]) => ({ name, email: em(e), position })) })).d.project.id;
const [joana, teo, lia, caio] = await Promise.all([['Joana Reis', 'joa'], ['Téo Martins', 'teo'], ['Lia Prado', 'lia'], ['Caio Nunes', 'cai']].map(([n, e]) => signup(n, em(e))));
for (const w of [joana, teo, lia, caio]) { const p = await db.person.findFirst({ where: { projectId: pr, email: w.email } }); Object.assign(w, { pid: p.id, uid: p.userId, p: `/api/people/${p.id}`, page: `/p/${pr}/pessoas/${p.id}` }); }
const registra = async (to, type, title, data = {}, x = {}) => { const id = (await lia.api('POST', to.p + '/events', { type, title, ...(type === 'PROMOCAO' ? { msg: 'Você conduziu a descoberta inteira.' } : {}) })).d.event.id; await db.personEvent.update({ where: { id }, data: { ...(Object.keys(data).length ? { data } : {}), ...x } }); return id; };
const comenta = async (w, to, id, text) => { const r = await w.api('POST', `${to.p}/events/${id}/comments`, { text }); if (r.s >= 300) throw new Error(r.t); };
const nota = async (w, type, targetId) => until(() => db.notification.findFirst({ where: { userId: w.uid, type, targetId }, orderBy: { lastAt: 'desc' } }));
const lido = (w) => w.api('POST', '/api/notifications/read', { all: true });
const P = 'A conversa passou pela abertura de conta, que segue como prioridade até o fim do trimestre. As entrevistas com quem desistiu no envio do documento mudaram a hipótese: o problema é não saber quanto falta. ';
const LONGO = { body: P.repeat(5), pedidos: ['Acesso à base de quem desistiu', 'Uma hora por semana com a pessoa de pesquisa'], radar: ['Mudança no prazo do time de risco'], combinados: ['Testar a barra de etapas com cinco pessoas', 'Levar o resultado à reunião de produto', 'Escrever o que aprendemos'], proximo: ['Plano de desenvolvimento do próximo ciclo'] };
// dias antigos: os registros comentados ficam no fim da lista, fora da vista
const dia = (d) => ({ date: new Date(Date.UTC(2026, 9, d, 12)) });
await db.personEvent.createMany({ data: Array.from({ length: 14 }, (_, i) => ({ personId: joana.pid, type: i % 2 ? 'FEEDBACK' : 'PROMOCAO', title: `Outro registro ${i + 1}`, createdById: lia.uid, date: new Date(Date.UTC(2026, 11, i + 1, 12)) })) });
const longo = await registra(joana, 'CHECKIN', 'Prioridades do trimestre', LONGO, dia(20)), curto = await registra(joana, 'CHECKIN', 'Ritmo da semana', { body: 'Semana tranquila.' }, dia(19));
const arq = await registra(joana, 'FEEDBACK', 'Apresentação para o time de risco', { body: 'A história estava clara.', autor: 'Time de risco' }, { ...dia(18), archivedAt: new Date() });
const promo = await registra(joana, 'PROMOCAO', 'De Pleno para Sênior', {}, dia(17)), deTeo = await registra(teo, 'CHECKIN', 'Conversa do Téo');
await comenta(lia, joana, longo, 'Deixei aqui o resumo da nossa conversa.'); await comenta(joana, joana, longo, 'Obrigada! Já marquei as entrevistas.');
await Promise.all([joana, lia].map(lido));
await comenta(lia, joana, longo, 'Vi as três primeiras entrevistas. Leve o trecho do documento para a reunião.');
await comenta(lia, joana, curto, 'Combinado, seguimos assim.'); await comenta(lia, joana, arq, 'Achei de novo este feedback.'); await comenta(lia, joana, promo, 'Muito merecido.');
const N = { longo: await nota(joana, 'COMENTARIO', longo), curto: await nota(joana, 'COMENTARIO', curto), arq: await nota(joana, 'COMENTARIO', arq), promo: await nota(joana, 'COMENTARIO', promo), novo: await nota(joana, 'EVENTO', longo), teo: await nota(teo, 'EVENTO', deTeo) };

// ---------------------------------------------------------------- apoio das telas
const br = await chromium.launch();
const abre = async (w, o = {}, filtro) => {
  const c = await br.newContext({ viewport: { width: 1280, height: 860 }, ...o }); const [k, ...v] = w.cookie.split('='); await c.addCookies([{ name: k, value: v.join('='), url: BASE }]);
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(`${w.name}: ${e}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${w.name}: ${m.text().slice(0, 300)}`); });
  if (filtro) await p.addInitScript((f) => { if (!localStorage.getItem('coops.filter.eventos')) localStorage.setItem('coops.filter.eventos', f); }, filtro);
  return p;
};
const vai = async (p, u) => { await p.goto(BASE + u); await p.waitForLoadState('networkidle'); };
const assentada = (p) => until(() => p.evaluate(() => !document.documentElement.classList.contains('coops-leaving') && !document.querySelector('.coops-sheet')));
const parada = (p) => until(() => p.evaluate(() => document.querySelector('.coops-focus').getAnimations().every((a) => a.playState === 'finished')));
/** Toca na novidade `n` pela caixa, como a pessoa faz. */
const toca = async (p, n, titulo) => {
  await p.locator('.coops-nvb').click(); await p.locator(`.coops-nvc[href$="novidade=${n.id}"]`).click();
  const abriu = await p.getByRole('dialog', { name: titulo }).waitFor({ timeout: 20000 }).then(() => true, () => false);
  await assentada(p); if (abriu) await parada(p); await p.waitForTimeout(250); return abriu;
};
/** O que a pessoa tem na tela com a carta aberta. */
const carta = (p) => p.evaluate(() => {
  const f = document.querySelector('.coops-focus'), novo = f.querySelector('.ev-co[tabindex]'), q = f.getBoundingClientRect(), n = novo?.getBoundingClientRect(), bar = f.querySelector('.ev-hd').parentElement.getBoundingClientRect(), pe = f.querySelector('.coops-fx-foot')?.getBoundingClientRect();
  return { selos: [...f.querySelectorAll('.ev-new')].map((s) => s.parentElement.innerText), selo1: novo?.firstElementChild.textContent, foco: document.activeElement === novo ? 'novo' : document.activeElement === f ? 'carta' : document.activeElement?.className,
    topo: n && Math.round(n.top - q.top), fim: Math.round(f.scrollHeight - f.clientHeight - f.scrollTop) <= 1, rolou: f.scrollTop, mini: f.querySelector('.ev-hd').hasAttribute('data-mini'), campo: !!f.querySelector('textarea'),
    avista: !!n && n.top >= bar.bottom - 1 && n.bottom <= Math.min(innerHeight, q.bottom, pe ? pe.top : Infinity) + 1, url: location.search, lado: f.scrollWidth <= f.clientWidth };
});
const naLista = (p, id) => until(() => p.evaluate((i) => { const c = document.querySelector(`[data-card-id="${i}"] .coops-front`), r = c?.getBoundingClientRect(); return !document.querySelector('.coops-focus') && !!c && document.activeElement === c && r.top >= 0 && r.bottom <= innerHeight; }, id), 4000);
const aba = (p) => p.locator('[role=tab][aria-selected=true], [role=tab][aria-pressed=true]').first().innerText();
/** O filtro salvo só entra quando a tela acorda no navegador, no mesmo passo em que um registro abriria: esperar por ele é o que prova que nada abriu. */
const noFiltro = (p, re) => until(async () => re.test(await aba(p)));
const salvo = (p) => p.evaluate(() => localStorage.getItem('coops.filter.eventos'));

// ---------------------------------------------------------------- do perfil ao comentário, e de volta
async function ic(nome, o) {
  const p = await abre(joana, o, 'PROMOCAO'); await vai(p, joana.page);
  let a = await toca(p, N.longo, 'Prioridades do trimestre'), c = await carta(p);
  ok(`1 ${nome}: registro longo abre no comentário novo, à vista`, a && c.avista && c.rolou > 0 && (Math.abs(c.topo - 120) < 4 || c.fim) && c.lado, c); await p.screenshot({ path: S + `longo-${nome}.png` });
  ok(`2 ${nome}: só o novo tem selo`, c.selos.length === 1 && /três primeiras/.test(c.selos[0]), c.selos);
  ok(`11 ${nome}: foco no comentário, e "NOVO" é texto antes do nome`, c.foco === 'novo' && c.selo1 === 'NOVO' && !c.campo, c);
  ok(`1 ${nome}: topo fixo com o título`, c.mini && await p.locator('.ev-mini').getAttribute('aria-hidden') === 'true');
  ok(`6 ${nome}: o endereço não guarda a novidade`, c.url === '', c.url);
  ok(`4 ${nome}: o filtro salvo escondia; a tela mostra todos, sem gravar`, /Todos/.test(await aba(p)) && await salvo(p) === 'PROMOCAO', await aba(p));
  for (const k of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) await p.keyboard.press(k); ok(`11 ${nome}: o Tab não sai da carta`, await p.evaluate(() => !!document.activeElement.closest('.coops-focus')));
  await p.keyboard.press('Escape'); ok(`4/6 ${nome}: Esc volta à carta na lista, à vista e com foco`, await naLista(p, longo), await p.evaluate(() => document.activeElement.outerHTML.slice(0, 200))); await p.screenshot({ path: S + `lista-${nome}.png` });
  a = await toca(p, N.longo, 'Prioridades do trimestre'); c = await carta(p); ok(`6 ${nome}: a mesma novidade abre de novo, já em Registros`, a && c.selos.length === 1 && c.avista && c.foco === 'novo' && c.url === '', c);
  await p.evaluate(() => window.next.router.refresh()); await p.waitForTimeout(1500); c = await carta(p); ok(`6 ${nome}: a atualização da tela não tira os selos nem o foco`, c.selos.length === 1 && c.foco === 'novo', c);
  await p.locator('.coops-focus .coops-x').click(); ok(`6 ${nome}: X volta à carta na lista`, await naLista(p, longo));
  await p.evaluate(() => window.next.router.refresh()); await p.waitForTimeout(1500); ok(`6 ${nome}: a atualização da tela não abre de novo nem troca o filtro`, await p.locator('.coops-focus').count() === 0 && /Todos/.test(await aba(p)));
  a = await toca(p, N.curto, 'Ritmo da semana'); c = await carta(p); ok(`7 ${nome}: outra novidade abre o outro registro`, a && c.avista && c.foco === 'novo' && /seguimos assim/.test(c.selos.join()), c); ok(`1 ${nome}: registro curto, sem rolagem e sem trocar o topo`, c.rolou === 0 && !c.mini, c); await p.screenshot({ path: S + `curto-${nome}.png` });
  await p.mouse.click(4, 4); ok(`6 ${nome}: toque fora volta à carta na lista`, await naLista(p, curto));
  await p.locator(`[data-card-id="${curto}"] .coops-front`).click(); await parada(p); c = await carta(p); ok(`2 ${nome}: aberto pela lista, sem selo`, c.selos.length === 0 && c.foco === 'carta', c); await p.keyboard.press('Escape'); await naLista(p, curto);
  await p.reload(); await p.waitForLoadState('networkidle'); ok(`4/6 ${nome}: recarregar não abre, e o filtro salvo voltou`, await noFiltro(p, /Promoção/) && await p.locator('.coops-focus').count() === 0, await aba(p));
  await p.context().close();
}

// ---------------------------------------------------------------- registro novo, arquivado, promoção e endereços estranhos
async function outros() {
  const p = await abre(joana, {}, 'CHECKIN'); await vai(p, joana.page);
  let a = await toca(p, N.novo, 'Prioridades do trimestre'), c = await carta(p); ok('3 registro novo abre do começo, sem selo, com o foco na carta', a && c.rolou === 0 && !c.mini && c.selos.length === 0 && c.foco === 'carta', c);
  ok('4 filtro salvo que já mostra o registro fica como está', /Check-in/.test(await aba(p)), await aba(p));
  await p.locator('.coops-focus').evaluate((f) => f.scrollTo(0, 9999)); ok('topo fixo: troca ao rolar', await until(() => p.locator('.ev-hd').evaluate((h) => h.hasAttribute('data-mini')))); await p.locator('.coops-focus').evaluate((f) => f.scrollTo(0, 0)); ok('topo fixo: destroca no começo', await until(() => p.locator('.ev-hd').evaluate((h) => !h.hasAttribute('data-mini'))));
  await p.keyboard.press('Escape'); await naLista(p, longo);
  a = await toca(p, N.arq, 'Apresentação para o time de risco'); c = await carta(p); ok('5 arquivado abre no comentário novo, com ARQUIVADO no topo', a && c.avista && c.selos.length === 1 && /ARQUIVADO/.test(await p.locator('.ev-hd').innerText()), c); await p.screenshot({ path: S + 'arquivado.png' });
  await p.keyboard.press('Escape'); ok('5 ao fechar, está na lista de arquivados', await naLista(p, arq) && /Arquivados/.test(await aba(p)) && await salvo(p) === 'CHECKIN', await aba(p));
  a = await toca(p, N.promo, 'De Pleno para Sênior'); c = await carta(p); ok('8 promoção abre em foco, no comentário novo', a && c.avista && c.selos.length === 1, c); await p.screenshot({ path: S + 'promocao.png' });
  const r = (await joana.api('GET', '/api/notifications')).t; ok('8 a caixa não diz o tipo, o título nem o registro', !r.includes(promo) && !/Sênior|PROMOCAO|promoção/i.test(r));
  for (const [n, q] of [['de outra pessoa', N.teo.id], ['que não existe', 'nao-existe'], ['repetida', `${N.longo.id}&novidade=${N.curto.id}`], ['vazia', ''], ['com caractere nulo', '%00']]) { await vai(p, `${joana.page}/eventos?novidade=${q}`); ok(`9 novidade ${n}: lista normal`, await noFiltro(p, /Check-in/) && await p.getByRole('heading', { name: 'Registros' }).isVisible() && await p.locator('.coops-focus').count() === 0, await aba(p)); }
  await vai(p, joana.page); await p.locator(`a[href="${joana.page}/eventos"]`).first().click(); await p.waitForURL('**/eventos'); await assentada(p); ok('10 pelo perfil, abre a lista no filtro salvo', await noFiltro(p, /Check-in/) && await p.locator('.coops-focus').count() === 0);
  await vai(p, `${joana.page}/eventos?novidade=${N.curto.id}`); await parada(p); c = await carta(p); ok('1 endereço aberto em outra aba: abre no comentário novo', c.avista && c.foco === 'novo' && await until(async () => (await carta(p)).url === ''), c); await p.keyboard.press('Escape'); await naLista(p, curto);
  await p.evaluate(() => window.next.router.refresh()); await p.waitForTimeout(1200); ok('6 outra aba: a atualização da tela não abre de novo', await p.locator('.coops-focus').count() === 0 && new URL(p.url()).search === '');
  const m = await abre(lia); await vai(m, `${teo.page}/eventos?novidade=${N.longo.id}`); ok('9 novidade de outro perfil: lista normal', await until(() => m.getByRole('heading', { name: 'Registros' }).isVisible()) && await m.locator('.coops-focus').count() === 0 && !(await m.content()).includes(longo));
  await Promise.all([p, m].map((x) => x.context().close()));
}

// ---------------------------------------------------------------- Voltar do navegador e novo registro começado enquanto a novidade chega
async function encontros() {
  const p = await abre(joana, {}, 'PROMOCAO'), rola = () => p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); scrollTo({ top: 300, behavior: 'instant' }); return document.body.style.overflow !== 'hidden' && scrollY > 0; });
  const fechada = async () => { await p.waitForTimeout(1200); return await p.locator('.coops-focus').count() === 0 && await p.getByRole('heading', { name: 'Registros' }).isVisible(); };
  await vai(p, joana.page); await toca(p, N.longo, 'Prioridades do trimestre'); await p.keyboard.press('Escape'); await naLista(p, longo);
  await p.locator(`a[href="${joana.page}"]`).first().click(); await p.waitForURL((u) => u.pathname === joana.page); await assentada(p); await p.goBack(); await p.waitForURL((u) => u.pathname === `${joana.page}/eventos`);
  ok('6 Voltar do navegador, vindo do perfil: não abre de novo', await fechada()); ok('4 Voltar: o filtro salvo é o de antes', /Promoção/.test(await aba(p)), await aba(p));
  ok('6 depois do Voltar, tocar na mesma novidade abre', await toca(p, N.longo, 'Prioridades do trimestre')); await p.keyboard.press('Escape'); await naLista(p, longo);
  await toca(p, N.curto, 'Ritmo da semana'); await p.keyboard.press('Escape'); await naLista(p, curto); await p.goBack(); ok('6 Voltar depois de duas novidades em Registros: não abre de novo', await fechada());
  // a resposta da novidade demora, e a pessoa começa um registro nesse meio-tempo
  await p.route((u) => u.searchParams.has('novidade'), async (r) => { const q = await r.fetch(); await new Promise((f) => setTimeout(f, 3000)); await r.fulfill({ response: q }).catch(() => {}); });
  await p.locator('.coops-nvb').click(); await p.locator(`.coops-nvc[href$="novidade=${N.longo.id}"]`).click(); await until(async () => await p.locator('.coops-sheet').count() === 0);
  await p.getByRole('button', { name: '+ Registro' }).click(); const campo = p.getByLabel('Título do registro'); await campo.fill('Escrito antes'); const aberto = await p.locator('.coops-focus').count() === 0;
  // continua a escrever até a chegada: a última letra é de menos de 600 ms antes, sem tempo para o salvamento automático
  let texto = 'Escrito antes'; while (await p.locator('.coops-focus').count() === 0 && texto.length < 200) { await campo.press('a', { timeout: 300 }).then(() => { texto += 'a'; }, () => {}); await p.waitForTimeout(80); }
  await parada(p); const c = await carta(p); ok('7 a novidade chega com um novo registro aberto: o registro toma o lugar dele', aberto && await p.locator('.coops-sheet').count() === 0 && c.foco === 'novo' && c.avista, c);
  await p.keyboard.press('Escape'); ok('6 ao fechar, a carta está na lista e a página rola', await naLista(p, longo) && await rola());
  const guardado = await until(async () => { const d = await db.draft.findFirst({ where: { userId: joana.uid, scope: 'event:FEEDBACK', entityId: joana.pid } }); return d?.payload?.form?.title?.length >= texto.length - 1 && d.payload.form.title; }, 5000);
  await p.getByRole('button', { name: '+ Registro' }).click(); const volta = await campo.inputValue(); ok('o rascunho guarda o que foi escrito até a chegada, na tela e no banco', volta.length >= texto.length - 1 && volta === guardado, { texto, volta, guardado });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok('a página rola depois de fechar o novo registro', await rola()); await p.context().close();
}

// ---------------------------------------------------------------- manager: só o que a pessoa escreveu é novo
async function manager() {
  await comenta(joana, joana, longo, 'Levo o vídeo na terça.'); await comenta(caio, joana, longo, 'Abro dez minutos na pauta.'); const n = await nota(lia, 'COMENTARIO', longo);
  for (const [nome, o] of [['1280', {}], ['390', { viewport: { width: 390, height: 844 }, hasTouch: true }]]) {
    const p = await abre(lia, o); await vai(p, '/hub'); const a = await toca(p, n, 'Prioridades do trimestre'), c = await carta(p);
    ok(`1/2 manager ${nome}: abre no comentário da pessoa; o de outro manager não tem selo`, a && c.avista && c.foco === 'novo' && c.selos.length === 1 && /vídeo na terça/.test(c.selos[0]), c); await p.screenshot({ path: S + `manager-${nome}.png` }); await p.context().close();
  }
}

// ---------------------------------------------------------------- vários novos e movimento reduzido
async function varios() {
  await lido(joana); await comenta(lia, joana, longo, 'Concordo com o Caio.'); await comenta(caio, joana, longo, 'Se der, traga um trecho de uma pessoa travando no documento: convence mais do que o número. '.repeat(10)); await comenta(lia, joana, longo, 'E me chame se quiser ensaiar antes.');
  const n = await nota(joana, 'COMENTARIO', longo);
  await Promise.all([['1280', {}], ['390', { viewport: { width: 390, height: 844 }, hasTouch: true }], ['390-reduzido', { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' }]].map(async ([nome, o]) => {
    const p = await abre(joana, o); await vai(p, joana.page); const a = await toca(p, n, 'Prioridades do trimestre'); let c = await carta(p);
    ok(`2 ${nome}: três novos com selo, parada no primeiro`, a && c.selos.length === 3 && /Concordo/.test(c.selos[0]) && c.avista && c.foco === 'novo' && c.lado && (nome === '1280' || Math.abs(c.topo - 120) < 4), c); await p.screenshot({ path: S + `varios-${nome}.png` });
    if (o.reducedMotion) {
      ok('11 reduzido: nada desliza', await p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running').length === 0 && getComputedStyle(document.querySelector('.ev-mini')).transitionDuration === '0s' && getComputedStyle(document.querySelector('.coops-focus')).animationName === 'none'));
      await p.keyboard.press('Escape'); ok('6 reduzido: fecha e volta à carta na lista', await naLista(p, longo));
    } else if (nome === '1280') {
      await p.getByRole('button', { name: 'Comentar' }).click(); await p.getByLabel('Adicionar comentário').fill('Combinado!'); await p.getByRole('button', { name: 'Publicar' }).click(); await p.getByText('Combinado!', { exact: true }).waitFor();
      c = await carta(p); ok('2 publicar uma resposta não tira os selos dos outros', c.selos.length === 3, c);
    }
    await p.context().close();
  }));
}

await Promise.all([ic('1280', {}), ic('390', { viewport: { width: 390, height: 844 }, hasTouch: true }), outros(), encontros()]);
await manager(); await varios();
console.log('ERROS NO CONSOLE:', errors.length ? [...new Set(errors)] : 'nenhum'); console.log(bad ? `${bad} FALHAS` : 'TUDO CERTO');
await br.close(); await db.$disconnect(); process.exitCode = bad || errors.length ? 1 : 0;
