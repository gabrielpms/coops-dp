// Iniciativas para ICs: o IC cria, conduz e analisa com o próprio Claude; o manager conduz a dele; quem é de fora não lê nem altera nada.
// Precisa do app no ar com um banco de TESTE e com S3_ENDPOINT=http://127.0.0.1:3199 (S3_BUCKET, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY com qualquer valor):
// este script sobe um armazenamento falso nessa porta. Capturas opcionais: SHOTS=/pasta.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(BASE)) { console.error('Este teste cria contas e dados: rode só contra um app local.'); process.exit(1); }
const SHOTS = process.env.SHOTS;
const errors = [];
const ok = (label, v, got) => { console.log(`${v ? 'ok' : 'FALHOU'} · ${label}${v || got === undefined ? '' : ` (obtido: ${JSON.stringify(got)})`}`); if (!v) errors.push(label); };

// ---------- armazenamento falso ----------
const objects = new Map();
const s3 = createServer(async (req, res) => {
  const key = new URL(req.url, 'http://x').pathname;
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', '*'); res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (req.method === 'PUT') { const parts = []; for await (const c of req) parts.push(c); objects.set(key, { body: Buffer.concat(parts), type: req.headers['content-type'] }); return res.writeHead(200).end(); }
  if (req.method === 'DELETE') { objects.delete(key); return res.writeHead(204).end(); }
  const o = objects.get(key);
  if (!o) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': o.type, 'Content-Length': o.body.length }); res.end(req.method === 'HEAD' ? undefined : o.body);
});
await new Promise((r) => s3.listen(Number(process.env.S3_PORT ?? 3199), '127.0.0.1', r));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// ---------- MCP ----------
let rpcId = 0;
const rpc = (body, token) => fetch(`${BASE}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
const ping = async (token) => (await rpc({ jsonrpc: '2.0', id: ++rpcId, method: 'ping' }, token)).status;
const tool = async (token, name, args = {}) => {
  const d = await (await rpc({ jsonrpc: '2.0', id: ++rpcId, method: 'tools/call', params: { name, arguments: args } }, token)).json();
  return { isError: !!(d.error || d.result?.isError), content: d.result?.content ?? [], text: d.result?.content?.[0]?.text ?? d.error?.message ?? '' };
};
const RESULTS = {
  rotear: { tipoMaterial: 'telas', frentes: ['heuristica', 'metricas', 'estrategia'], coreAction: 'Concluir o cadastro', suposicoes: ['Uma tela só'], justificativa: 'Há tela anexada' },
  heuristica: { score: 58, resumo: 'Formulário longo.', achados: [{ tela: 'Tela 1', titulo: 'Campos demais de uma vez', severidade: 'ALTO', principio: 'Carga cognitiva', descricao: 'Tudo numa tela só.', recomendacao: 'Dividir em etapas.' }] },
  metricas: { coreAction: 'Concluir o cadastro', confirmada: false, pontos: [{ tela: 'Tela 1', camada: 'PRODUTO', evento: 'cadastro_enviado', porque: 'Mede a core action' }], lacunas: ['Tela de sucesso'] },
  estrategia: { score: 64, problema: { veredito: 'PARCIAL', justificativa: 'Falta a causa.' }, gaps: [], cenarios: [], horizontes: { h1: 'Dividir', h2: 'Testar', h3: 'Repensar' }, dicas: { quick: ['Salvar rascunho'], estruturantes: [] }, provocacoes: ['E se não houvesse cadastro?'] },
  consolidar: { resumo: 'O cadastro pede demais de uma vez.', scoreUsabilidade: 58, scoreEstrategico: 64, coreAction: 'Concluir o cadastro', maiorRisco: 'Medir tarde', recomendacao: 'Dividir em etapas', prioridades: [{ item: 'Dividir o formulário', frentes: ['heuristica'], impacto: 'ALTO', esforco: 'MEDIO', tela: 'Tela 1' }], proximosPassos: [{ acao: 'Taguear o funil', dono: 'DADOS' }], momento: 2, motivoMomento: 'Falta evidência da causa', ferramentas: [] },
};

// ---------- pessoas ----------
const b = await chromium.launch();
const stamp = Date.now(), PASS = 'senha-forte-123';
async function person(name, viewport = { width: 1280, height: 900 }) {
  const ctx = await b.newContext({ viewport }); const p = await ctx.newPage(); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${name}) em ${p.url()}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/status of (40[0-9]|422|503)/.test(m.text())) errors.push(`console (${name}) em ${p.url()}: ${m.text().slice(0, 300)}`); });
  const api = async (url, method = 'GET', body) => { const r = await ctx.request.fetch(BASE + url, { method, headers: { 'content-type': 'application/json' }, data: body === undefined ? undefined : JSON.stringify(body), maxRedirects: 0 }); return { status: r.status(), data: await r.json().catch(() => ({})) }; };
  return { ctx, p, api };
}
const signup = async (u, name, email) => { await u.p.goto(`${BASE}/cadastro`); await u.p.waitForLoadState('networkidle'); await u.p.fill('#cad-nome', name); await u.p.fill('#cad-email', email); await u.p.fill('#cad-senha', PASS); await u.p.click('button[type=submit]'); await u.p.waitForURL('**/primeiro-acesso'); };
const login = async (u, email) => { await u.p.goto(`${BASE}/entrar`); await u.p.waitForLoadState('networkidle'); await u.p.fill('#ent-email', email); await u.p.fill('#ent-senha', PASS); await u.p.click('button[type=submit]'); await u.p.waitForURL('**/nova-senha*'); await u.p.fill('#ns-senha', PASS + '-minha'); await u.p.click('button[type=submit]'); await u.p.waitForURL('**/hub'); };
const shot = (p, name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }) : null);
const sheetGone = (p) => p.waitForSelector('.coops-sheet', { state: 'detached' });
const next = async (p) => { await p.click('.coops-sheet button:text-is("Próxima")'); await p.waitForTimeout(600); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const mgr = await person('manager'), ic = await person('ic'), ic2 = await person('ic de outro projeto'), out = await person('manager de fora'), anon = await person('sem sessão');
const p = ic.p;
try {
  await signup(mgr, 'Marina Gestora', `ic-mgr${stamp}@x.com`); await signup(out, 'Olavo de Fora', `ic-out${stamp}@x.com`);
  const pid = (await mgr.api('/api/projects', 'POST', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'] })).data.project.id;
  const pid2 = (await out.api('/api/projects', 'POST', { name: 'Outra Casa', segment: 'Saúde', skills: ['Pesquisa'] })).data.project.id;
  await mgr.api(`/api/projects/${pid}/members`, 'POST', { name: 'Joana Reis', email: `ic-joana${stamp}@x.com`, password: PASS });
  await out.api(`/api/projects/${pid2}/members`, 'POST', { name: 'Caio Lima', email: `ic-caio${stamp}@x.com`, password: PASS });
  await login(ic, `ic-joana${stamp}@x.com`); await login(ic2, `ic-caio${stamp}@x.com`);

  // ---------- 7 · aviso do Claude e os caminhos até o deck de conexão ----------
  await p.goto(`${BASE}/p/${pid}/iniciativas`); await p.waitForSelector('text=A mesa está limpa');
  await p.click('.coops-apill'); await p.waitForSelector('.coops-asheet.is-on');
  ok('7 · o IC vê o aviso "Conecte o seu Claude"', await p.locator('.coops-acard:has-text("Conecte o seu Claude para analisar")').isVisible());
  await p.click('.coops-asheet button:text-is("Conectar o meu Claude")'); await p.waitForSelector('.coops-sheet[aria-label="Conectar o seu Claude"]');
  ok('7 · o botão do aviso abre o deck de conexão em Meus dados', new URL(p.url()).pathname === '/admin'); await shot(p, 'ic-conexao');
  await p.keyboard.press('Escape'); await sheetGone(p); await p.waitForURL(`${BASE}/admin`); await p.reload(); await p.waitForSelector('button[aria-label="Conectar o seu Claude"]');
  ok('7 · recarregar não reabre o deck', (await p.locator('.coops-sheet').count()) === 0); await shot(p, 'ic-meus-dados');
  await p.waitForLoadState('networkidle'); await p.click('button[aria-label="Conectar o seu Claude"]'); await p.waitForSelector('.coops-sheet[aria-label="Conectar o seu Claude"]'); ok('7 · a carta "Seu Claude" abre o deck', true);
  ok('9 · Meus dados do IC não mostra a carta de Integrações', (await p.locator('text=Chave da Anthropic').count()) === 0);

  // ---------- 1 · estado vazio e criação pelo deck ----------
  await p.goto(`${BASE}/p/${pid}/iniciativas`); await p.waitForLoadState('networkidle'); await shot(p, 'ic-vazio');
  await p.click('button:text-is("Nova iniciativa")'); await p.waitForSelector('.coops-sheet');
  await p.click('.coops-sheet button:text-is("Próxima")'); ok('1 · produto é obrigatório', await p.locator('text=Escreva o produto para seguir.').isVisible());
  await p.fill('input[aria-label="Produto da iniciativa"]', 'Abertura de conta'); await next(p); await p.fill('textarea[aria-label="Problema"]', 'Muita gente abandona o cadastro.'); await next(p); await next(p); await next(p);
  await p.dblclick('.coops-sheet button:text-is("Criar iniciativa")'); await p.waitForURL(/iniciativas\/[0-9a-f-]{36}$/); await p.waitForSelector('h1:text-is("Confere se entendi?")');
  const iid = p.url().split('/').pop();
  ok('1 · o IC cria a primeira iniciativa pelo botão final do deck', true);

  // ---------- 2 · carta tracejada e rascunho ----------
  await p.goto(`${BASE}/p/${pid}/iniciativas`); await p.waitForLoadState('networkidle');
  ok('1 · clique duplo não cria duas iniciativas', (await p.locator('text=1 iniciativa no projeto.').count()) === 1);
  await p.click('button[aria-label="Nova iniciativa"]'); await p.fill('input[aria-label="Produto da iniciativa"]', 'Pix agendado'); await next(p); await p.fill('textarea[aria-label="Problema"]', 'Ninguém acha o agendamento.');
  await p.keyboard.press('Escape'); await sheetGone(p); ok('2 · a carta avisa que há rascunho', await p.locator('text=Rascunho salvo: continue de onde parou').isVisible()); await p.waitForTimeout(500);
  await p.click('button[aria-label="Nova iniciativa"]'); await p.waitForSelector('.coops-sheet'); ok('2 · reabrir traz o rascunho', (await p.inputValue('textarea[aria-label="Problema"]')) === 'Ninguém acha o agendamento.');
  await p.keyboard.press('Escape'); await p.reload(); await p.waitForLoadState('networkidle'); await p.click('button[aria-label="Nova iniciativa"]'); await p.waitForSelector('.coops-sheet');
  ok('2 · o rascunho volta depois de recarregar', (await p.inputValue('input[aria-label="Produto da iniciativa"]')) === 'Pix agendado' && (await p.inputValue('textarea[aria-label="Problema"]')) === 'Ninguém acha o agendamento.');
  await p.keyboard.press('Escape'); await sheetGone(p);

  // ---------- 3 · dúvidas ----------
  await p.goto(`${BASE}/p/${pid}/iniciativas/${iid}`); await p.waitForLoadState('networkidle'); await shot(p, 'ic-confere');
  ok('3 · nenhum texto diz que é tarefa do manager', !/manager/i.test(await p.locator('section[aria-label="O que o agente entendeu"]').innerText()) && !/para o manager/i.test(await p.locator('body').innerText()));
  ok('3 · mesa bloqueada com dúvidas abertas', await p.locator('button:text-is("Isso mesmo, abrir a mesa")').isDisabled() && (await ic.api(`/api/initiatives/${iid}/table`, 'POST')).status === 409);
  const answer = async (u) => {
    const left = await u.p.locator('button:text-is("Responder")').count();
    await u.p.locator('button:text-is("Responder")').first().click(); await u.p.fill('textarea[aria-label="Sua resposta"]', 'Pessoas abrindo a primeira conta.'); await u.p.click('button:text-is("Enviar")');
    await u.p.click('button:text-is("Sim, resolver dúvida")'); await u.p.waitForFunction((n) => [...document.querySelectorAll('button')].filter((x) => x.textContent === 'Responder').length < n, left);
  };
  while (await p.locator('button:text-is("Responder")').count()) await answer(ic);
  await p.locator('button:text-is("Reabrir dúvida")').first().click(); await p.waitForSelector('button:text-is("Responder")'); ok('3 · o IC reabre a dúvida', true);
  await answer(ic); await p.reload(); await p.waitForLoadState('networkidle'); ok('3 · dúvidas resolvidas persistem', (await p.locator('button:text-is("Responder")').count()) === 0);
  await p.click('button:text-is("Isso mesmo, abrir a mesa")'); await p.waitForURL('**/mesa'); ok('3 · o IC abre a mesa', true);

  // ---------- 4 · cartas e anexos ----------
  const mesa = `${BASE}/p/${pid}/iniciativas/${iid}/mesa`; const reload = async () => { await p.goto(mesa); await p.waitForLoadState('networkidle'); };
  const metric = p.locator('[data-card-id="METRICAS"]');
  await p.click('button[aria-label="Adicionar Métricas"]'); await p.fill('textarea[aria-label="Texto da carta"]', 'Taxa de conclusão'); await p.fill('input[aria-label="Novo link"]', 'exemplo.com/painel'); await p.click('.coops-sheet button:text-is("Adicionar")');
  await p.click('button:text-is("Colocar na mesa")'); await sheetGone(p); await reload(); ok('4 · carta adicionada persiste, com link', await metric.locator('text=Taxa de conclusão').isVisible() && await metric.locator('a:has-text("exemplo.com/painel")').isVisible());
  await metric.locator('button:text-is("Editar")').click(); await p.fill('textarea[aria-label="Texto da carta"]', 'Taxa de conclusão por etapa'); await p.click('button:text-is("Colocar na mesa")'); await sheetGone(p); await reload();
  ok('4 · carta editada persiste', await metric.locator('text=Taxa de conclusão por etapa').isVisible());
  await metric.locator('button:text-is("Editar")').click(); await p.click('button:text-is("Tirar da mesa")'); await sheetGone(p); await reload(); ok('4 · carta tirada não volta', (await metric.count()) === 0);
  await p.click('button[aria-label="Adicionar Fluxo ou protótipo"]');
  for (const name of ['cadastro.png', 'sobra.png']) { await p.setInputFiles('.coops-sheet input[type=file]', { name, mimeType: 'image/png', buffer: PNG }); await p.waitForSelector(`button[aria-label="Remover ${name}"]`); }
  await p.setInputFiles('.coops-sheet input[type=file]', { name: 'virus.exe', mimeType: 'application/x-msdownload', buffer: PNG }); await p.waitForSelector('.coops-sheet span[role=alert]'); ok('4 · tipo de arquivo não aceito é recusado com mensagem', true);
  await p.click('button[aria-label="Remover sobra.png"]'); await p.waitForSelector('button[aria-label="Remover sobra.png"]', { state: 'detached' }); await p.keyboard.press('Escape'); await reload();
  const file = p.locator('[data-card-id="FLUXO"] a:has-text("cadastro.png")'); ok('4 · anexo persiste e o removido some (também do armazenamento)', await file.isVisible() && (await p.locator('text=sobra.png').count()) === 0 && objects.size === 1);
  const attId = (await file.getAttribute('href')).split('/').pop(); ok('4 · o IC abre o anexo', (await ic.api(`/api/attachments/${attId}`)).status === 302);
  ok('4 · importar do Figma dá a mesma resposta ao IC e ao manager', (await ic.api(`/api/initiatives/${iid}/figma`, 'POST', { kind: 'FLUXO', url: 'https://www.figma.com/design/abc/x' })).status === (await mgr.api(`/api/initiatives/${iid}/figma`, 'POST', { kind: 'FLUXO', url: 'https://www.figma.com/design/abc/x' })).status);

  // ---------- 7 e 8 · conectar pela mesa e analisar pelo MCP ----------
  await p.click('button:text-is("Analisar com o meu Claude")'); await p.click('.coops-sheet button:text-is("Conectar o meu Claude")'); await p.fill('input[aria-label="Nome do token"]', 'Token da Joana'); await p.click('button:text-is("Gerar token")');
  const token = (await p.locator('pre:has-text("claude mcp add")').innerText()).match(/Bearer (coops_mcp_[\w-]+)/)?.[1]; ok('7 e 8 · a mesa leva à conexão e o IC gera o token', !!token);
  await p.locator('.coops-sheet button:text-is("Fechar")').click(); await p.waitForSelector('text=Esperando o seu Claude começar');
  ok('8 · com o Claude conectado, o aviso some', !(await ic.api(`/api/projects/${pid}/alerts?page=iniciativas`)).data.alerts.some((a) => a.id === 'integration:claude'));
  ok('8 · listar_iniciativas acha a do projeto', (await tool(token, 'listar_iniciativas')).text.includes(iid));
  let r = await tool(token, 'obter_briefing', { iniciativaId: iid });
  for (const passo of ['rotear', 'heuristica', 'metricas', 'estrategia', 'consolidar']) {
    if (!r.text.includes(`PASSO ATUAL: ${passo}`)) ok(`8 · briefing do passo ${passo}`, false, r.text.slice(0, 200));
    if (passo === 'heuristica') { const f = await tool(token, 'obter_anexo', { anexoId: attId }); ok('8 · o Claude do IC lê o anexo', f.content[1]?.type === 'image' && Buffer.from(f.content[1].data, 'base64').equals(PNG)); }
    r = await tool(token, 'enviar_resultado', { iniciativaId: iid, passo, resultado: RESULTS[passo] });
  }
  await p.click('button:text-is("Ver o parecer")'); await p.waitForURL('**/analise'); ok('8 · o parecer aparece para o IC', await p.locator('text=O cadastro pede demais de uma vez.').first().isVisible()); await shot(p, 'ic-parecer');
  await reload(); ok('8 · a mesa mostra a análise e o momento', await p.locator('text=Ver a análise do agente →').isVisible() && await p.locator('text=/^Momento 2 ·/').isVisible()); await shot(p, 'ic-mesa');

  // ---------- 5 · ferramentas ----------
  const momento = mesa.replace(/mesa$/, 'momento'); await p.goto(momento); await p.waitForLoadState('networkidle');
  await p.locator('button[aria-label^="Jogar"]').first().click(); await p.waitForSelector('text=0 DE 3 REVISADAS');
  await p.click('button[role=tab]:text-is("Suas notas")'); await p.fill('textarea[aria-label="Nota sobre este caminho"]', 'Levar ao squad na terça');
  const saved = p.waitForResponse((x) => x.url().includes('/api/response-cards/') && (x.request().postData() ?? '').includes('note')); await p.click('button[role=tab]:text-is("Como seguir")'); ok('5 · a nota é salva', (await saved).ok());
  await p.click('.s11-side-k'); await p.waitForSelector('text=1 DE 3 REVISADAS'); await p.keyboard.press('ArrowLeft'); await p.waitForSelector('text=2 DE 3 REVISADAS'); await shot(p, 'ic-ferramenta');
  await p.click('button:text-is("Fechar e continuar depois")'); await p.waitForTimeout(500); await p.reload(); await p.waitForLoadState('networkidle'); ok('5 · decisões persistem', await p.locator('text=2 de 3 revisadas').isVisible());
  await p.click('button:text-is("Reabrir deck")'); await p.locator('.s11-mini').first().click(); await p.click('button[role=tab]:text-is("Suas notas")'); ok('5 · a nota persiste', (await p.inputValue('textarea[aria-label="Nota sobre este caminho"]')) === 'Levar ao squad na terça');
  await p.locator('.s11-mini').nth(2).click(); await p.click('.s11-side-k'); await p.click('button:text-is("Revisar de novo")'); await p.waitForSelector('text=0 DE 3 REVISADAS'); ok('5 · revisar de novo zera as decisões', true);
  await p.click('.s11-side-k'); await p.waitForSelector('text=1 DE 3 REVISADAS'); await p.waitForLoadState('networkidle');

  const icRun = await ic.p.evaluate(async (u) => (await fetch(u)).json(), `/api/initiatives/${iid}/analysis`);
  // os ids do deck saem do HTML da página, para testar o acesso direto na API
  const html = await (await ic.ctx.request.get(momento)).text(); const plays = html.slice(html.indexOf('plays\\":[{')); const [playId, cardId] = [...plays.matchAll(/\\"id\\":\\"([0-9a-f-]{36})\\"/g)].map((m) => m[1]);

  // ---------- 9 · o que o IC continua sem poder ----------
  for (const [label, url, method, body] of [
    ['chave da Anthropic', '/api/me/integrations/anthropic', 'PUT', { key: 'sk-ant-xxxxxxxxxxxxxxxxxxxxxxxx' }], ['remover a chave', '/api/me/integrations/anthropic', 'DELETE'], ['ver a integração', '/api/me/integrations/anthropic', 'GET'], ['testar a chave', '/api/me/integrations/anthropic/test', 'POST'],
    ['skills do motor', '/api/me/integrations/anthropic/skills', 'POST', {}], ['token do Figma', '/api/me/integrations/figma', 'PUT', { token: 'figd_xxxxxxxxxxxxxxxxxxxx' }], ['remover o token do Figma', '/api/me/integrations/figma', 'DELETE'],
    ['criar projeto', '/api/projects', 'POST', { name: 'X', segment: 'Y', skills: ['Z'] }], ['criar squad', `/api/projects/${pid}/squads`, 'POST', { name: 'X' }], ['criar pessoa', `/api/projects/${pid}/members`, 'POST', { name: 'X', email: `x${stamp}@x.com`, password: PASS }],
    ['criar liderança', `/api/projects/${pid}/leaderships`, 'POST', { name: 'X' }], ['criar categoria', `/api/projects/${pid}/categories`, 'POST', { name: 'X', skills: ['Y'] }], ['mudar o projeto', `/api/projects/${pid}/data`, 'PATCH', { name: 'X', segment: 'Y', indicators: [], competitors: [] }],
  ]) { const x = await ic.api(url, method, body); ok(`9 · IC recebe 403 em: ${label}`, x.status === 403 || (method === 'GET' && x.status === 405), x.status); }

  // ---------- 10 · quem é de fora ----------
  const before = JSON.stringify([(await ic.api(`/api/initiatives/${iid}/analysis`)).data, objects.size]);
  const doubtId = (await (await ic.ctx.request.get(`${BASE}/p/${pid}/iniciativas/${iid}`)).text()).match(/doubts\\":\[\{\\"id\\":\\"([0-9a-f-]{36})/)?.[1];
  ok('(ids de dúvida, deck e carta encontrados)', !!doubtId && !!playId && !!cardId, { doubtId, playId, cardId });
  const routes = [
    [`/api/projects/${pid}/initiatives`, 'POST', { product: 'Invasão' }], [`/api/initiatives/${iid}/doubts/${doubtId}/messages`, 'POST', { text: 'x' }], [`/api/initiatives/${iid}/doubts/${doubtId}/resolve`, 'POST'], [`/api/initiatives/${iid}/doubts/${doubtId}/resolve`, 'DELETE'],
    [`/api/initiatives/${iid}/table`, 'POST'], [`/api/initiatives/${iid}/context/METRICAS`, 'PUT', { text: 'x', links: [] }], [`/api/initiatives/${iid}/context/FLUXO`, 'DELETE'], [`/api/initiatives/${iid}/moment`, 'POST'], [`/api/initiatives/${iid}/plays`, 'POST', { toolId: 'x' }],
    [`/api/initiatives/${iid}/close`, 'POST', { outcome: 'ENTREGUE', note: '' }], [`/api/initiatives/${iid}/close`, 'DELETE'], [`/api/initiatives/${iid}/attachments`, 'POST', { kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 10 }], [`/api/initiatives/${iid}/figma`, 'POST', { kind: 'FLUXO', url: 'https://www.figma.com/design/abc/x' }],
    [`/api/initiatives/${iid}/analysis`, 'GET'], [`/api/initiatives/${iid}/analysis`, 'POST'], [`/api/initiatives/${iid}/analysis/${icRun.run.id}`, 'GET'], [`/api/initiatives/${iid}/analysis/${icRun.run.id}/advance`, 'POST'],
    [`/api/attachments/${attId}`, 'GET'], [`/api/attachments/${attId}`, 'PATCH'], [`/api/attachments/${attId}`, 'DELETE'], [`/api/plays/${playId}`, 'DELETE'], [`/api/response-cards/${cardId}`, 'PATCH', { decision: 'DISCARDED' }],
  ];
  for (const [who, u, want] of [['IC de outro projeto', ic2, 404], ['manager de outro projeto', out, 404], ['sem sessão', anon, 401]]) {
    const wrong = []; for (const [url, method, body] of routes) { const x = await u.api(url, method, body); if (x.status !== want) wrong.push(`${method} ${url} → ${x.status}`); }
    ok(`10 · ${who}: ${want} em ${routes.length} rotas`, !wrong.length, wrong);
  }
  ok('10 · nada mudou depois das tentativas', JSON.stringify([(await ic.api(`/api/initiatives/${iid}/analysis`)).data, objects.size]) === before);
  for (const path of ['', `/${iid}`, `/${iid}/mesa`, `/${iid}/momento`, `/${iid}/analise`, `/${iid}/analise/estrategia`]) for (const u of [ic2, out]) { 
    // o status pode vir 200 porque o Next já começou a enviar a tela de carregamento: vale o conteúdo, na resposta e na tela
    const url = `${BASE}/p/${pid}/iniciativas${path}`; const html = await (await u.ctx.request.get(url)).text(); await u.p.goto(url); await u.p.waitForLoadState('networkidle'); const seen = html + await u.p.locator('body').innerText();
    const leak = ['Abertura de conta', 'Nimbo Pay', 'abandona o cadastro', 'cadastro.png', 'cadastro pede demais'].filter((x) => seen.includes(x)); const blocked = /could not be found|não encontrad/i.test(await u.p.locator('body').innerText());
    ok(`10 · tela ${path.replace(iid, 'id') || '/'} fechada para ${u === out ? 'manager' : 'IC'} de fora`, !leak.length && blocked, { leak, texto: (await u.p.locator('body').innerText()).slice(0, 120) }); }
  await anon.p.goto(mesa); await anon.p.waitForURL(/\/(cadastro|entrar)/, { timeout: 10_000 }).catch(() => {}); ok('10 · sem sessão, a tela leva ao acesso', /\/(cadastro|entrar)/.test(anon.p.url()), anon.p.url()); ok('10 · sem sessão, tokens: 401', (await anon.api('/api/me/integrations/mcp')).status === 401);
  const t2 = (await ic2.api('/api/me/integrations/mcp', 'POST', { name: 'de fora' })).data.token;
  ok('10 · MCP de fora: lista vazia, sem falar em manager', await tool(t2, 'listar_iniciativas').then((x) => /Nenhuma iniciativa/.test(x.text) && !/manager/i.test(x.text)));
  ok('10 · MCP de fora: iniciativa e anexo não encontrados', await Promise.all([tool(t2, 'obter_briefing', { iniciativaId: iid }), tool(t2, 'enviar_resultado', { iniciativaId: iid, passo: 'rotear', resultado: RESULTS.rotear }), tool(t2, 'obter_anexo', { anexoId: attId })]).then((x) => x.every((y) => y.isError && /não encontrad/i.test(y.text))));
  const mine = (await ic.api('/api/me/integrations/mcp')).data.tokens; await ic2.api('/api/me/integrations/mcp', 'DELETE', { id: mine[0].id }); ok('8 · ninguém revoga nem vê o token de outra pessoa', (await ping(token)) === 200 && !(await ic2.api('/api/me/integrations/mcp')).data.tokens.some((t) => t.id === mine[0].id));

  // ---------- 6 · o manager conduz a do IC, e o IC a do manager ----------
  const m = mgr.p; await m.goto(mesa); await m.waitForLoadState('networkidle');
  await m.click('button[aria-label="Adicionar Usuários"]'); await m.fill('textarea[aria-label="Texto da carta"]', 'Visto pela Marina'); await m.click('button:text-is("Colocar na mesa")'); await sheetGone(m); await reload();
  ok('6 · o IC vê a carta que o manager pôs na iniciativa dele', await p.locator('text=Visto pela Marina').isVisible());
  await m.goto(momento); await m.waitForLoadState('networkidle'); await m.click('button:text-is("Reabrir deck")'); await m.click('.s11-side-k'); await m.waitForSelector('text=2 DE 3 REVISADAS'); ok('6 · o manager decide cartas de resposta na do IC', true);
  await m.goto(mesa); await m.waitForLoadState('networkidle'); await m.click('button:text-is("Finalizar iniciativa")'); await next(m); await next(m); await m.click('.coops-sheet [role=radio]:text-is("Ainda é cedo")'); await next(m); await m.click('button:text-is("Finalizar e registrar no perfil")'); await m.waitForSelector('text=/ENCERRADA · ENTREGUE/');
  await reload(); ok('5 · encerrada fica sem edição para o IC', (await p.locator('button:text-is("Editar"), button[aria-label^="Adicionar"], button:has-text("com o meu Claude")').count()) === 0);
  await p.goto(momento); await p.waitForLoadState('networkidle'); await p.click('button:text-is("Reabrir deck")'); await p.locator('.s11-mini').first().click(); ok('5 · encerrada: cartas de resposta só para leitura', await p.locator('.s11-side-k').isDisabled());
  await reload(); await p.click('button:text-is("Reabrir")'); await p.waitForSelector('button:text-is("Finalizar iniciativa")'); ok('5 · o IC reabre', true);
  await p.click('button:text-is("Finalizar iniciativa")'); await p.click('button[role=radio]:text-is("Entregue em parte")'); await next(p); await next(p); await next(p); await p.click('button:text-is("Finalizar e registrar no perfil")'); await p.waitForSelector('text=/ENCERRADA · ENTREGUE EM PARTE/'); await p.goto(`${BASE}/p/${pid}/iniciativas`); await p.waitForLoadState('networkidle'); await p.click('[role=tab]:has-text("Encerradas")'); ok('5 · o IC finaliza', await p.locator('text=Abertura de conta').isVisible());

  await m.goto(`${BASE}/p/${pid}/iniciativas`); await m.waitForLoadState('networkidle'); await m.click('button[aria-label="Nova iniciativa"]'); await m.fill('input[aria-label="Produto da iniciativa"]', 'Cartão virtual'); await next(m); await next(m); await next(m); await next(m); await m.click('button:text-is("Criar iniciativa")'); await m.waitForURL(/iniciativas\/[0-9a-f-]{36}$/);
  const iid2 = m.url().split('/').pop(); ok('11 · o manager continua criando pelo deck', true);
  await p.goto(`${BASE}/p/${pid}/iniciativas/${iid2}`); await p.waitForLoadState('networkidle'); while (await p.locator('button:text-is("Responder")').count()) await answer(ic);
  await p.click('button:text-is("Isso mesmo, abrir a mesa")'); await p.waitForURL('**/mesa'); await p.waitForLoadState('networkidle'); await p.click('button[aria-label="Adicionar Métricas"]'); await p.fill('textarea[aria-label="Texto da carta"]', 'Ativação do cartão'); await p.click('button:text-is("Colocar na mesa")'); await sheetGone(p);
  await m.goto(`${BASE}/p/${pid}/iniciativas/${iid2}/mesa`); ok('6 · o IC conduz a iniciativa aberta pelo manager', await m.locator('text=Ativação do cartão').waitFor().then(() => true, () => false));

  // ---------- 11 · 390 px ----------
  for (const [u, who] of [[ic, 'ic'], [mgr, 'manager']]) {
    await u.p.setViewportSize({ width: 390, height: 844 });
    for (const [name, url] of [['iniciativas', `/p/${pid}/iniciativas`], ['confere', `/p/${pid}/iniciativas/${iid2}`], ['mesa', `/p/${pid}/iniciativas/${iid2}/mesa`], ['momento', `/p/${pid}/iniciativas/${iid}/momento`], ['meus-dados', '/admin']]) {
      await u.p.goto(BASE + url); await u.p.waitForLoadState('networkidle'); await shot(u.p, `390-${who}-${name}`); ok(`11 · 390 px sem rolagem lateral: ${name} (${who})`, await noScroll(u.p));
    }
  }
  await p.goto(`${BASE}/admin?claude=1`); await p.waitForSelector('.coops-sheet'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(700); if (SHOTS) await p.screenshot({ path: `${SHOTS}/390-ic-conexao.png` });
  // ---------- 8 · revogação pela tela e OAuth ----------
  await p.click('button[aria-label="Revogar o token Token da Joana"]'); await p.waitForSelector('text=Nenhum token ativo.'); ok('8 · token revogado pela tela não vale mais', (await ping(token)) === 401);
  await p.setViewportSize({ width: 1280, height: 900 });
  const redirect = `http://127.0.0.1:${process.env.S3_PORT ?? 3199}/callback`, verifier = randomBytes(32).toString('base64url');
  const client = await (await fetch(`${BASE}/api/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [redirect] }) })).json();
  await p.goto(`${BASE}/oauth/authorize?${new URLSearchParams({ response_type: 'code', client_id: client.client_id, redirect_uri: redirect, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state: 'abc' })}`); await p.waitForLoadState('networkidle');
  ok('8 · a autorização diz ao IC onde revogar', await p.locator('text=Meus dados › Seu Claude').isVisible()); await shot(p, 'ic-oauth');
  await p.click('button:text-is("Permitir")'); await p.waitForURL('**/callback?**');
  const form = async (f) => (await fetch(`${BASE}/api/oauth/token`, { method: 'POST', body: new URLSearchParams({ client_id: client.client_id, ...f }) })).json();
  const a1 = await form({ grant_type: 'authorization_code', code: new URL(p.url()).searchParams.get('code'), code_verifier: verifier, redirect_uri: redirect });
  ok('8 · OAuth do IC: o token funciona', (await tool(a1.access_token, 'listar_iniciativas')).text.includes(iid2));
  const a2 = await form({ grant_type: 'refresh_token', refresh_token: a1.refresh_token }); ok('8 · OAuth do IC: renova', (await ping(a2.access_token)) === 200 && (await ping(a1.access_token)) === 401);

  // ---------- 10 · conta bloqueada e pessoa removida ----------
  const uid = (await (await mgr.ctx.request.get(`${BASE}/admin/${pid}`)).text()).match(new RegExp(`\\\\"id\\\\":\\\\"([0-9a-f-]{36})\\\\",\\\\"name\\\\":\\\\"Joana Reis\\\\",\\\\"email`))?.[1];
  ok('(id da conta do IC encontrado)', !!uid); await mgr.api(`/api/projects/${pid}/users/${uid}`, 'PATCH', { blocked: true });
  ok('10 · conta bloqueada não usa o MCP nem renova', (await ping(a2.access_token)) === 401 && !!(await form({ grant_type: 'refresh_token', refresh_token: a2.refresh_token })).error); ok('10 · conta bloqueada perde a sessão', (await ic.api(`/api/initiatives/${iid2}/analysis`)).status === 401);
} catch (e) { errors.push(e.stack.split('\n').slice(0, 12).join('\n')); if (SHOTS) for (const [n, u] of [['ic', ic], ['manager', mgr]]) await u.p.screenshot({ path: `${SHOTS}/falha-${n}.png` }).catch(() => {}); }
console.log('ERROS:', errors.length ? errors.join('\n') : 'nenhum');
await b.close(); s3.closeAllConnections(); s3.close(); process.exit(errors.length ? 1 : 0);
