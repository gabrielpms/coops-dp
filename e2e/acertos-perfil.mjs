// Acertos em perfil e registros (docs/iniciativas/acertos-perfil). Precisa de DATABASE_URL do banco descartável: o teste cria registros sem autor e com autor de nome longo.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando, primeiraEntrada } from './apoio/pagina.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const BASE = process.env.BASE ?? 'http://localhost:3000', S = process.env.SHOTS ?? '/tmp/coops-ap-';
const { confere, fim } = placar(); const db = new PrismaClient(), b = await chromium.launch(), errors = [];
const mk = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }); const p = esperaPronta(await c.newPage()); p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/40[0-9]/.test(m.text())) errors.push('console ' + m.text().slice(0, 300)); }); return p; };
const api = (p, u, d, m = 'POST') => p.evaluate(async ([u, d, m]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; }, [u, d, m]);
const stamp = Date.now(), PW = 'provisoria-123', LONGO = 'Wolfeschlegelsteinhausenbergerdorffwelchevoralte' /* 48 letras, a medida da especificação */, em = (x) => `ap${x}${stamp}@x.com`;
const larg = async (p, w) => { await p.setViewportSize({ width: w, height: w === 390 ? 844 : 900 }); await p.waitForTimeout(150); };
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const cadastro = async (nome, email) => { const p = await mk(); await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', nome); await p.fill('#cad-email', email); await p.fill('#cad-senha', PW); await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle'); return p; };

// ---- preparo
const [m, fora] = await Promise.all([cadastro('Marina Gestora', em('m')), cadastro('Gestor de Fora', em('f'))]);
const pr = (await api(m, '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa'] })).project.id;
const membro = async (name, e) => (await api(m, `/api/projects/${pr}/members`, { name, email: e, password: PW })).person.id;
const jo = await membro('João Reis', em('j')), longo = await membro(`${LONGO} Lima`, em('l')), ana = await membro('Ana Outra', em('a'));
const eu = (await db.person.findFirstOrThrow({ where: { projectId: pr, user: { email: em('m') } } })).id;
const entra = async (x) => { const p = await mk(); await primeiraEntrada(p, BASE, em(x), PW); return p; };
const [j, a] = await Promise.all([entra('j'), entra('a')]), anon = await mk(); await anon.goto(BASE + '/entrar');
const perfil = (id) => `${BASE}/p/${pr}/pessoas/${id}`, GYM = 'article[aria-label="Deck de brain gym vazio"]', carta = (k) => `article[aria-label="Deck de ${k} vazio"]`;

// ---- critério 1 e 3: manager no perfil de outra pessoa. Desde docs/iniciativas/sugerir-conteudo, a carta do Brain gym promete e cumpre "Sugerir conteúdo".
const gymComSugestao = async (onde) => {
  const t = await m.locator(GYM).innerText();
  confere(`${onde}: texto do Brain gym vazio`, t.includes('Nada em estudo') && t.includes('Indique um livro, curso ou vídeo. João escolhe se entra no deck.') || t);
  confere(`${onde}: a única ação da carta é sugerir, e leva ao Brain gym da pessoa`, await m.locator(`${GYM} :is(a, button, [tabindex], [role=button])`).count() === 1 && await m.locator(`a:has(${GYM})`).count() === 0 && await botao(m, 'brain gym'), 'Sugerir conteúdo → brain-gym');
  confere(`${onde}: o botão encosta na base, sem espaço reservado`, await m.locator(GYM).evaluate((e) => Math.round(e.getBoundingClientRect().bottom - e.lastElementChild.getBoundingClientRect().bottom)), 22);
};
const botao = (p, k) => p.locator(`${carta(k)} a.coops-btn`).evaluate((e) => `${e.textContent} → ${e.getAttribute('href').split('/').pop()}`);
await m.goto(perfil(jo));
for (const w of [1280, 390]) {
  await larg(m, w); await gymComSugestao(`manager, ${w} px`); confere(`manager, ${w} px: perfil sem rolagem lateral`, await semRolagem(m));
  const alturas = await m.evaluate(() => [...document.querySelectorAll('#mb-decks article a.coops-btn, #mb-decks a[href$="/ciclos"]')].map((e) => e.getBoundingClientRect().height)); confere(`manager, ${w} px: tocáveis com 44 px`, alturas.length === 5 && alturas.every((h) => h >= 44) || alturas);
  const alvo = w === 390 ? m.locator(GYM) : m.locator('#mb-decks'); await alvo.scrollIntoViewIfNeeded(); await m.waitForTimeout(1200); await alvo.screenshot({ path: `${S}${w === 390 ? 'brain-gym-manager-390' : 'decks-manager-1280'}.png` });
}
confere('manager: as outras cartas vazias', [await botao(m, 'registros'), await botao(m, 'skills'), await botao(m, 'jornada')].join(' | '), '+ Primeiro check-in → eventos | Avaliar skills → skills | Definir objetivo → jornada');
await m.goto(perfil(jo) + '/brain-gym'); confere('no Brain gym de outra pessoa, o manager sugere e não adiciona', `${await m.locator('button:text-is("+ Sugerir conteúdo")').count()} ${await m.locator('button:text-is("+ Conteúdo")').count()}`, '1 0');
await m.click('button:text-is("+ Sugerir conteúdo")'); confere('sugerir abre a escolha do tipo', await aparece(m, '[role=dialog][aria-label="O que você quer sugerir?"] button.coops-card:has-text("Livro")'));

// ---- critério 6: título dos decks
const titulo = (p) => p.locator('#mb-decks h2').innerText();
await m.goto(perfil(jo)); confere('título: outra pessoa', await titulo(m), 'Decks de João');
await m.goto(perfil(longo));
for (const w of [1280, 390]) { await larg(m, w); confere(`nome longo, ${w} px: título inteiro e sem rolagem lateral`, await titulo(m) === `Decks de ${LONGO}` && await semRolagem(m) && await m.locator('#mb-decks h2').evaluate((e) => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth)); await m.locator('#mb-decks').scrollIntoViewIfNeeded(); await m.waitForTimeout(900); await m.screenshot({ path: `${S}nome-longo-${w}.png` }); }

// ---- critério 2, 3 e 6: no próprio perfil, IC e manager
for (const [quem, p, id] of [['IC', j, jo], ['manager', m, eu]]) {
  await larg(p, 390); await p.goto(perfil(id)); confere(`${quem}, próprio: título`, await titulo(p), 'Meus decks'); confere(`${quem}, próprio: sem rolagem lateral`, await semRolagem(p));
  confere(`${quem}, próprio: texto do Brain gym`, (await p.locator(GYM).innerText()).includes('Livros, vídeos, artigos e cursos, com o progresso de cada um.'));
  confere(`${quem}, próprio: botões`, [await botao(p, 'registros'), await botao(p, 'skills'), await botao(p, 'brain gym'), await botao(p, 'jornada')].join(' | '), '+ Feedback ou entrega → eventos | Fazer autoavaliação → skills | + Primeiro estudo → brain-gym | Definir objetivo → jornada');
  await p.click(`${GYM} a`); await p.waitForURL(`**/pessoas/${id}/brain-gym`); await p.waitForLoadState('networkidle'); await p.click('button:text-is("+ Conteúdo")'); confere(`${quem}, próprio: dá para adicionar conteúdo`, await aparece(p, '[role=dialog] button.coops-card:has-text("Livro")'));
}
// o que o texto novo promete: curso criado como power up entra no Brain gym
await api(m, `/api/people/${longo}/powerups`, { type: 'CURSO', name: 'Curso de pesquisa', progress: 0 }); await m.goto(perfil(longo)); confere('curso criado como power up entra no Brain gym', await m.locator(GYM).count() === 0 && await aparece(m, 'a[aria-label="Abrir o deck de Brain gym"]'));

// ---- registros: um de cada tipo pelo manager, um feedback da própria pessoa, um arquivado, três sem autor conhecido, um com autor de nome longo e uma entrega
const ev = `/api/people/${jo}/events`, cria = async (p, type, title, mais = {}) => (await api(p, ev, { type, title, body: 'Conversa sobre o ciclo.', ...mais })).event.id;
const ids = {};
ids['Check-in da Marina'] = await cria(m, 'CHECKIN', 'Check-in da Marina', { pedidos: ['Participar do planejamento'], combinados: ['Testar o roteiro'] });
ids['Feedback da Marina'] = await cria(m, 'FEEDBACK', 'Feedback da Marina', { autor: 'Squad Onboarding' });
ids['Promoção da Marina'] = await cria(m, 'PROMOCAO', 'Promoção da Marina', { de: 'Pleno', para: 'Sênior', msg: 'Parabéns!' });
ids['Mérito da Marina'] = await cria(m, 'MERITO', 'Mérito da Marina', { msg: 'Fez diferença.' });
ids['Mudança da Marina'] = await cria(m, 'MUDANCA_TIME', 'Mudança da Marina', { de: 'Cartões', para: 'Onboarding' });
ids['Feedback do João'] = await cria(j, 'FEEDBACK', 'Feedback do João', { autor: 'Squad Onboarding' });
ids['Registro arquivado'] = await cria(m, 'MERITO', 'Registro arquivado'); await api(m, `${ev}/${ids['Registro arquivado']}`, { archived: true }, 'PATCH');
for (const [t, type, createdById] of [['Check-in sem autor', 'CHECKIN', null], ['Feedback sem autor', 'FEEDBACK', null], ['Mérito de conta excluída', 'MERITO', '00000000-0000-4000-8000-000000000000']]) ids[t] = (await db.personEvent.create({ data: { personId: jo, type, title: t, createdById, data: { body: 'Conversa.' } } })).id;
const uFora = await db.user.update({ where: { email: em('f') }, data: { name: `${LONGO}${LONGO}` } }); ids['Autor de nome longo'] = (await db.personEvent.create({ data: { personId: jo, type: 'CHECKIN', title: 'Autor de nome longo', createdById: uFora.id, data: { body: 'Conversa.' } } })).id;
await api(j, `/api/people/${jo}/deliveries`, { title: 'Captura guiada', status: 'ENTREGUE' });

// ---- critérios 4, 5 e 7: cada registro aberto, para manager e IC, em 1280 e 390 px
const DIALOGO = '[role=dialog]', MARINA = 'Registrado por Marina Gestora · manager';
const abre = async (p, t) => { await p.click(`[role=tab]:has-text("${t === 'Registro arquivado' ? 'Arquivados' : 'Todos'}")`); await p.click(`button[aria-label="Abrir o registro ${t}"]`); await p.waitForSelector(DIALOGO); await p.waitForTimeout(600); };
const fecha = async (p) => { await p.keyboard.press('Escape'); await p.waitForSelector(DIALOGO, { state: 'detached' }); };
const rodape = (t) => (/sem autor|conta excluída|Captura|do João/.test(t) ? null : t === 'Autor de nome longo' ? `Registrado por ${LONGO}${LONGO} · manager` : MARINA);
await Promise.all([['manager', m], ['IC', j]].map(async ([quem, p]) => {
  await larg(p, 390); await p.goto(perfil(jo) + '/eventos'); confere(`${quem}, 390 px: registros sem rolagem lateral`, await semRolagem(p));
  for (const t of [...Object.keys(ids), 'Captura guiada']) {
    await abre(p, t); const d = p.locator(DIALOGO), texto = await d.innerText(), n = `${quem}, ${t}`;
    confere(`${n}: sem "Quem pode editar"`, !/pode editar/i.test(texto));
    confere(`${n}: quem registrou`, texto.split('\n').filter((l) => /registrado por/i.test(l)).join(' | '), t === 'Feedback do João' ? `AUTOR DO FEEDBACK Squad Onboarding · registrado por ${quem === 'IC' ? 'você' : 'João Reis'}` : rodape(t) ?? '');
    confere(`${n}: arquivar só para quem pode`, (await d.locator('button:text-matches("^(Arquivar|Desarquivar)$")').allInnerTexts()).join(), t === 'Captura guiada' || (quem === 'IC' && t !== 'Feedback do João') ? '' : t === 'Registro arquivado' ? 'Desarquivar' : 'Arquivar');
    for (const w of [390, 1280]) {
      await larg(p, w); // mede o corpo da carta: o brilho da promoção passa 4 px da borda de propósito
      const medidas = await d.evaluate((e) => { const c = e.querySelector('.coops-fx-body'), r = e.getBoundingClientRect(); return { vazios: [...c.children].filter((x) => !x.textContent.trim() && !x.querySelector('svg')).length, cabe: c.scrollWidth <= c.clientWidth && r.left >= 0 && r.right <= innerWidth, baixos: [...e.querySelectorAll('a, button')].filter((x) => x.getBoundingClientRect().height < 44).map((x) => x.textContent) }; });
      confere(`${n}, ${w} px: sem bloco vazio, nada cortado, tocáveis com 44 px`, JSON.stringify(medidas), '{"vazios":0,"cabe":true,"baixos":[]}');
      if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${S}registro-${t.normalize('NFD').replace(/[^\w -]/g, '').replace(/ /g, '-').toLowerCase()}-${quem}-${w}.png` }); }
    }
    await larg(p, 390); await fecha(p);
  }
}));

// ---- critério 5: comentar, arquivar e desarquivar pela tela, com o dado de volta depois de recarregar
const arquivado = async (t) => !!(await db.personEvent.findUniqueOrThrow({ where: { id: ids[t] } })).archivedAt;
for (const [quem, p, t] of [['IC', j, 'Feedback do João'], ['manager', m, 'Check-in sem autor']]) {
  await p.goto(perfil(jo) + '/eventos'); await abre(p, t); await p.click('.ev-com-tg'); await p.click('button:text-is("Publicar")'); confere(`${quem}: comentário vazio não passa`, await p.locator(`${DIALOGO} [role=alert]`).innerText(), /comentário/);
  await p.fill('textarea[aria-label="Adicionar comentário"]', `Nota de ${quem}`); await gravando(p, '/comments', () => p.dblclick('button:text-is("Publicar")')); await p.reload(); await abre(p, t); confere(`${quem}: o comentário continua, uma vez só`, await p.locator(DIALOGO).getByText(`Nota de ${quem}`).count(), 1);
  await gravando(p, '/events/', () => p.click('button:text-is("Arquivar")')); confere(`${quem}: arquivou`, await arquivado(t)); await p.reload(); await p.click('[role=tab]:has-text("Arquivados")'); await p.click(`button[aria-label="Abrir o registro ${t}"]`);
  await gravando(p, '/events/', () => p.click('button:text-is("Desarquivar")')); confere(`${quem}: desarquivou`, !(await arquivado(t))); await p.reload(); await p.click('[role=tab]:has-text("Todos")'); confere(`${quem}: o registro voltou`, await aparece(p, `button[aria-label="Abrir o registro ${t}"]`));
}
// ---- permissões direto na API: o que a tela esconde, a API recusa
const um = `${ev}/${ids['Check-in da Marina']}`, arq = { archived: true }, est = { type: 'LIVRO', title: 'Livro', total: 10 };
confere('API: IC não arquiva o registro do manager', (await api(j, um, arq, 'PATCH')).s, 403);
confere('API: outro IC não arquiva nem comenta', [(await api(a, um, arq, 'PATCH')).s, (await api(a, `${um}/comments`, { text: 'x' })).s].join(), /^40[34],40[34]$/);
confere('API: gestor de outro projeto não arquiva nem comenta', [(await api(fora, um, arq, 'PATCH')).s, (await api(fora, `${um}/comments`, { text: 'x' })).s].join(), '404,404');
confere('API: sem sessão', [(await api(anon, um, arq, 'PATCH')).s, (await api(anon, `${um}/comments`, { text: 'x' })).s].join(), '401,401');
confere('API: manager não adiciona ao Brain gym de outra pessoa', (await api(m, `/api/people/${jo}/study`, est)).s, 403);
confere('nada foi gravado sem permissão', !(await arquivado('Check-in da Marina')) && await db.eventComment.count({ where: { eventId: ids['Check-in da Marina'] } }) === 0 && await db.studyItem.count({ where: { personId: jo } }) === 0);
await a.goto(perfil(jo)); confere('outro IC não abre o perfil', new URL(a.url()).pathname, '/hub');
await db.$disconnect(); await fim(b, errors);
