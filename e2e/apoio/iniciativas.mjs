// O que os roteiros de iniciativas têm em comum: pessoas, iniciativa com a mesa aberta, armazenamento falso, Figma falso e um Claude simulado no conector.
import { createCipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './placar.mjs';
import { buscaSemRede, esperaPronta } from './pagina.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) { console.error('Rode só no banco descartável: source scripts/ambiente-teste.sh'); process.exit(1); }

export const BASE = process.env.BASE ?? 'http://localhost:3000', st = Date.now(), MB = 1024 * 1024;
export const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
export const { confere, fim } = placar(), db = new PrismaClient(), b = await chromium.launch(), errors = [];

// ---------- armazenamento falso ----------
export const objetos = new Map(), s3falha = { em: 0, apagar: false }; // em: quantos envios ainda passam antes de um falhar; apagar: recusa apagar
const s3 = createServer(async (req, res) => {
  const k = new URL(req.url, 'http://x').pathname; for (const n of ['Origin', 'Methods', 'Headers']) res.setHeader(`Access-Control-Allow-${n}`, '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (req.method === 'PUT') { const p = []; for await (const c of req) p.push(c); if (s3falha.em && --s3falha.em === 0) return res.writeHead(500).end(); objetos.set(k, { body: Buffer.concat(p), type: req.headers['content-type'] }); return res.writeHead(200).end(); }
  if (req.method === 'DELETE') { if (s3falha.apagar) return res.writeHead(500).end(); objetos.delete(k); return res.writeHead(204).end(); }
  const o = objetos.get(k); if (!o) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': o.type, 'Content-Length': o.body.length }); res.end(req.method === 'HEAD' ? undefined : o.body);
});
await new Promise((r) => s3.listen(Number(process.env.S3_PORT ?? 3199), '127.0.0.1', r));

// ---------- pessoas ----------
export const em = (n) => `ini-${n}${st}@x.com`;
export async function pessoa(nome, email, opcoes = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opcoes });
  const api = async (method, url, body) => { const r = await ctx.request.fetch(BASE + url, { method, headers: { 'content-type': 'application/json' }, data: body && JSON.stringify(body), maxRedirects: 0 }); return { status: r.status(), d: await r.json().catch(() => ({})) }; };
  const c = await db.invite.findFirst({ where: { email, status: 'PENDING' } }); // o código do convite é o de lib/invites.ts
  const invite = c ? `${c.id}.${createHmac('sha256', process.env.SESSION_SECRET).update(`coops-invite:${c.id}`).digest('base64url')}` : undefined;
  const r = await api('POST', '/api/auth/signup', { name: nome, email, password: 'senha-forte-123', role: 'MANAGER', invite });
  if (r.status !== 201) throw new Error(`cadastro de ${nome}: ${r.status} ${JSON.stringify(r.d)}`);
  const aba = async () => {
    const p = esperaPronta(await ctx.newPage()); p.setDefaultTimeout(20_000);
    p.on('pageerror', (e) => errors.push(`pageerror (${nome}) em ${new URL(p.url()).pathname}: ${e.message.slice(0, 200)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|50[0-9])|ERR_FAILED|ERR_INTERNET/.test(m.text()) && !buscaSemRede(p, m)) errors.push(`console (${nome}) ${m.text().slice(0, 300)}`); });
    return p;
  };
  return { nome, email, ctx, api, aba };
}
export const dona = await pessoa('Marina Alves', em('marina'));
export const pr = (await dona.api('POST', '/api/projects', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'], invites: [{ name: 'Joana Reis', email: em('joana'), position: 'IC' }, { name: 'Téo Martins', email: em('teo'), position: 'IC' }] })).d.project.id;
export const joana = await pessoa('Joana Reis', em('joana')), teo = await pessoa('Téo Martins', em('teo'));

// ---------- iniciativas e conector ----------
export const url = (id, tela = '') => `${BASE}/p/${pr}/iniciativas/${id}${tela && `/${tela}`}`;
export async function comMesa(product, problem = 'Muita gente abandona o cadastro.') {
  const id = (await dona.api('POST', `/api/projects/${pr}/initiatives`, { product, problem })).d.initiative.id, i = `/api/initiatives/${id}`;
  for (const d of await db.agentDoubt.findMany({ where: { initiativeId: id } })) { await dona.api('POST', `${i}/doubts/${d.id}/messages`, { text: 'Pessoas abrindo a primeira conta.' }); await dona.api('POST', `${i}/doubts/${d.id}/resolve`); }
  if ((await dona.api('POST', `${i}/table`)).status > 201) throw new Error('a mesa não abriu'); return { id, i };
}
export const conector = async (quem) => { const token = (await quem.api('POST', '/api/me/integrations/mcp', { name: 'Teste' })).d.token; return async (name, args = {}) => { const r = await fetch(`${BASE}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }); const d = await r.json(); const content = d.result?.content ?? []; return { erro: !!(d.error || d.result?.isError), content, texto: content.map((c) => c.text ?? '').join('\n') || d.error?.message }; }; };
export const mcp = await conector(joana);
export const anexos = (id) => db.attachment.findMany({ where: { initiativeId: id, uploaded: true }, orderBy: { createdAt: 'asc' } });
export const poe = async (x, name, mime, body, mais = {}) => { const k = `t/${st}-${randomBytes(4).toString('hex')}`; objetos.set(`/coops-teste/${k}`, { body, type: mime }); return db.attachment.create({ data: { initiativeId: x.id, kind: 'FLUXO', name, mime, size: body.length, key: k, uploaded: true, uploadedById: 'x', ...mais } }); };
export const R = {
  rotear: { tipoMaterial: 'telas', frentes: ['heuristica', 'metricas', 'estrategia'], coreAction: 'Concluir o cadastro', suposicoes: ['Uma tela só'], justificativa: 'Há tela anexada' },
  heuristica: { score: 58, resumo: 'Formulário longo.', achados: [{ tela: 'Tela 1', titulo: 'Campos demais', severidade: 'ALTO', principio: 'Carga cognitiva', descricao: 'Tudo numa tela só.', recomendacao: 'Dividir em etapas.' }] },
  metricas: { coreAction: 'Concluir o cadastro', confirmada: false, pontos: [{ tela: 'Tela 1', camada: 'PRODUTO', evento: 'cadastro_enviado', porque: 'Mede a core action' }], lacunas: [] },
  estrategia: { score: 64, problema: { veredito: 'PARCIAL', justificativa: 'Falta a causa.' }, gaps: [], cenarios: [], horizontes: { h1: 'Dividir', h2: 'Testar', h3: 'Repensar' }, dicas: { quick: ['Salvar rascunho'], estruturantes: [] }, provocacoes: ['E se não houvesse cadastro?'] },
  consolidar: { resumo: 'O cadastro pede demais de uma vez.', scoreUsabilidade: null, scoreEstrategico: 64, coreAction: 'Concluir o cadastro', maiorRisco: 'Medir tarde', recomendacao: 'Dividir em etapas', prioridades: [{ item: 'Dividir o formulário', frentes: ['estrategia'], impacto: 'ALTO', esforco: 'MEDIO', tela: '' }], proximosPassos: [{ acao: 'Taguear o funil', dono: 'DADOS' }], momento: 2, motivoMomento: 'Falta evidência', ferramentas: [] },
};
/** Faz a análise até o fim, como o Claude faria, e devolve os passos pedidos. */
export async function analisa(id, { fala = mcp, resultados = R } = {}) { const passos = []; let r = await fala('obter_briefing', { iniciativaId: id }); for (let p; (p = r.texto.match(/PASSO ATUAL: (\w+)/)?.[1]) && passos.length < 6;) { passos.push(p); r = await fala('enviar_resultado', { iniciativaId: id, passo: p, resultado: resultados[p] }); if (r.erro) throw new Error(`${p}: ${r.texto.slice(0, 300)}`); } return passos.join(' '); }

// ---------- Figma falso ----------
export const cifra = (t) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', createHash('sha256').update(`coops-access-password:${process.env.SESSION_SECRET}`).digest(), iv), e = Buffer.concat([c.update(t, 'utf8'), c.final()]); return [iv, c.getAuthTag(), e].map((x) => x.toString('base64')).join('.'); }; // lib/secret.ts
export const LINK_FIGMA = 'https://www.figma.com/design/aBcDeFgHiJkLmNoP/Fluxo';
/** Sobe o Figma falso com as telas dadas ({ id, name, w, h, png, jpg }) e conecta a conta da dona. Null se o servidor não foi subido com ele. */
export async function figmaFalso(telas) {
  if (!process.env.FIGMA_PORT) { console.log('(Figma simulado fora: defina FIGMA_PORT aqui e no servidor; veja e2e/apoio/figma-simulado.mjs)'); return null; }
  const estado = { telas, pedidos: [], antes: async () => {} };
  const servidor = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), j = (o) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (u.pathname.startsWith('/img/')) { const [id, f] = u.pathname.slice(5).split('.'); await estado.antes(); const t = estado.telas.find((x) => x.id === decodeURIComponent(id)); res.writeHead(200); return res.end(t[f] ?? t.png); }
    if (u.pathname.startsWith('/v1/images/')) { const f = u.searchParams.get('format'), e = u.searchParams.get('scale'), ids = u.searchParams.get('ids').split(','); estado.pedidos.push(`${ids} ${f} ${e}`); return j({ images: Object.fromEntries(ids.map((id) => [id, `http://127.0.0.1:${process.env.FIGMA_PORT}/img/${encodeURIComponent(id)}.${f}`])) }); }
    j({ document: { id: '0:0', name: 'd', type: 'DOCUMENT', children: [{ id: '0:1', name: 'Página', type: 'CANVAS', children: estado.telas.map((t) => ({ id: t.id, name: t.name, type: 'FRAME', absoluteBoundingBox: { width: t.w, height: t.h } })) }] } });
  });
  await new Promise((r) => servidor.listen(Number(process.env.FIGMA_PORT), '127.0.0.1', r));
  await db.user.update({ where: { email: dona.email }, data: { figmaToken: cifra('figd_simulado') } });
  return Object.assign(estado, { para: () => servidor.close() });
}

// ---------- telas ----------
export const ate = async (f, ms = 10_000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 80)); } while (Date.now() - t < ms); return v; };
export const foto = (p, nome, inteira = true) => (process.env.SHOTS ? p.waitForTimeout(700).then(() => p.screenshot({ path: `${process.env.SHOTS}/${nome}.png`, fullPage: inteira })) : null);
export const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** Roda as partes pedidas na linha de comando, ou todas, e fecha tudo. */
export async function roda(partes) {
  const so = process.argv[2];
  for (const [nome, parte] of Object.entries(partes)) if (!so || so === nome) try { const t = Date.now(); await parte(); console.log(`--- ${nome}: ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { confere(`${nome} parou no meio: ${e.message.slice(0, 500)} ${e.stack.split('\n').find((l) => l.match(/\/e2e\/[\w-]+\.mjs/)) ?? ''}`, false); }
  await db.$disconnect(); s3.close(); await fim(b, errors);
}
