// Toques rápidos na Jornada: vale o último toque em cada carta, e marcar duas atividades ao mesmo tempo não apaga uma delas.
// Uso, no shell que carregou scripts/ambiente-teste.sh:  node e2e/jornada-progresso.mjs
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta } from './apoio/pagina.mjs';
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), { confere, fim } = placar();
const BASE = process.env.BASE ?? 'http://localhost:3000', db = new PrismaClient(), b = await chromium.launch(), errors = [], email = `jp${Date.now()}@x.com`;
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = esperaPronta(await ctx.newPage()); p.setDefaultTimeout(20_000);
p.on('pageerror', (e) => errors.push(`pageerror ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 500/.test(m.text())) errors.push(`console ${m.text().slice(0, 300)}`); });
const api = async (method, url, data) => { const r = await ctx.request.fetch(BASE + url, { method, data, headers: { 'content-type': 'application/json' } }); return { s: r.status(), d: await r.json().catch(() => ({})) }; };
const ate = async (f, ms = 10_000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 80)); } while (Date.now() - t < ms); return v; };

if ((await api('POST', '/api/auth/signup', { name: 'Marina Gestora', email, password: 'senha-forte-123', role: 'MANAGER' })).s !== 201) throw new Error('o cadastro falhou');
const pr = (await api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação', 'Escrita'] })).d.project.id, eu = (await db.person.findFirstOrThrow({ where: { projectId: pr, user: { email } } })).id;
for (const c of [{ kind: 'OBJETIVO', title: 'Liderar a pesquisa', activities: ['Entrevistas', 'Síntese', 'Apresentação'].map((title) => ({ title, signal: 'Feito' })) }]) { const r = await api('POST', `/api/people/${eu}/journey`, c); if (r.s !== 201) throw new Error(`carta ${c.title}: ${JSON.stringify(r)}`); }
// objetivos antigos, sem atividades: são os que têm os pontos de 1 a 5
const { cycle } = await db.journeyGoal.findFirstOrThrow({ where: { personId: eu } }); for (const title of ['Facilitação', 'Escrita']) await db.journeyGoal.create({ data: { personId: eu, cycle, kind: 'OBJETIVO', title, signal: 'Time conduz sozinho' } });
const no = async (title) => db.journeyGoal.findFirstOrThrow({ where: { personId: eu, title } }), estados = async () => (await no('Liderar a pesquisa')).activities.map((a) => a.status ?? 'NAO').join();
const { id: F } = await no('Facilitação'), { id: O } = await no('Liderar a pesquisa');

// ---------- o servidor, sem a tela: pedidos ao mesmo tempo em atividades diferentes
let perdidas = 0;
for (let i = 0; i < 12; i++) { const s = i % 2 ? 'NAO' : 'ATINGIDA'; await Promise.all([0, 1, 2].map((index) => api('PATCH', `/api/people/${eu}/journey/${O}`, { activity: { index, status: s } }))); if (await estados() !== [s, s, s].join()) perdidas++; }
confere('três atividades marcadas ao mesmo tempo: nenhuma se perde, em 12 vezes', perdidas, 0);
await api('PATCH', `/api/people/${eu}/journey/${O}`, { activity: { index: 0, status: 'NAO' } });

// ---------- a tela, com a rede fora de ordem
const ponto = (t, n) => `button[aria-label="${t}: progresso ${n} de 5"]`, marcado = async (t) => p.locator(`button[aria-label^="${t}: progresso"][aria-pressed=true]`).last().getAttribute('aria-label').catch(() => null);
const toca = async (t, ...ns) => { for (const n of ns) await p.locator(ponto(t, n)).first().evaluate((e) => e.click()); };
await p.goto(`${BASE}/p/${pr}/pessoas/${eu}/jornada`);
let idas = [], juntas = 0, maximo = 0, regra = () => {};
await p.route('**/journey/*', async (r) => { if (!r.request().url().endsWith(F)) return r.continue(); idas.push(r.request().postDataJSON().progress); maximo = Math.max(maximo, ++juntas); const s = await regra(idas.length); await (s ? r.fulfill({ status: s, body: '{}' }) : r.fulfill({ response: await r.fetch() })); juntas--; });
const parou = () => ate(async () => { const n = idas.length; await p.waitForTimeout(300); return !juntas && n === idas.length; });
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
regra = (n) => (n === 1 ? espera(800) : undefined); await toca('Facilitação', 2, 3, 4); await parou();
confere('a primeira gravação atrasa: o banco fica com o último toque', (await no('Facilitação')).progress, 4); confere('uma gravação por vez em cada carta', maximo, 1);

let solta; const presa = new Promise((f) => { solta = f; }), antes = idas.length; regra = (n) => (n === antes + 1 ? presa : 500);
await toca('Facilitação', 2); await ate(() => juntas === 1); await toca('Facilitação', 5); await toca('Escrita', 3);
confere('outra carta não espera a gravação presa', !!(await ate(async () => (await no('Escrita')).progress === 3))); solta(); await parou();
confere('a seguinte falha: avisa', await aparece(p, 'text=Não deu para salvar o progresso.'));
confere('e só essa carta volta, ao último valor confirmado', `${(await no('Facilitação')).progress} | ${await marcado('Facilitação')} | ${await marcado('Escrita')}`, '2 | Facilitação: progresso 2 de 5 | Escrita: progresso 3 de 5');
await p.unroute('**/journey/*');

// recarregar com um toque ainda na fila: ele não se perde. Quem segura a gravação é o banco, porque pedido interceptado pelo roteiro não sobrevive à saída da página
const trava = db.$transaction(async (tx) => { await tx.$queryRaw`SELECT 1 FROM "JourneyGoal" WHERE "id" = ${F} FOR UPDATE`; await espera(1200); }, { timeout: 5000 }); await espera(200);
await toca('Facilitação', 3, 5); await p.reload(); await trava; confere('recarregar no meio: o último toque fica gravado', !!(await ate(async () => (await no('Facilitação')).progress === 5, 4000)));

// atividades pela carta aberta
await p.click('button[aria-label="Abrir Liderar a pesquisa"]'); const radio = (a, n) => p.locator(`[role=radiogroup][aria-label="Estado da atividade ${a}"] button`).nth(n).evaluate((e) => e.click());
await p.route('**/journey/*', async (r) => { if (r.request().postDataJSON().activity.status === 'PARCIAL') await espera(600); await r.continue(); });
await radio('Entrevistas', 1); await radio('Síntese', 2); await radio('Entrevistas', 2);
confere('atividades em sequência rápida: o último estado de cada uma vale', !!(await ate(async () => { const a = await estados(); await p.waitForTimeout(800); return a === 'ATINGIDA,ATINGIDA,NAO' && a === await estados(); })) || await estados());
await p.reload(); confere('e a tela mostra o mesmo depois de recarregar', (await p.locator('article:has-text("Liderar a pesquisa")').innerText()).includes('67%'));
await db.$disconnect(); await fim(b, errors);
