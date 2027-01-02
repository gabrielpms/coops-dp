// Análise pelo MCP de ponta a ponta: conta → mesa → anexo → token → passos (com as referências das skills) → parecer → revogação, e a conexão por OAuth.
// Precisa do app no ar com um banco de TESTE e com S3_ENDPOINT=http://127.0.0.1:3199 (S3_BUCKET, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY com qualquer valor):
// este script sobe um armazenamento falso nessa porta.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(BASE)) { console.error('Este teste cria contas e dados: rode só contra um app local.'); process.exit(1); }
const SHOTS = process.env.SHOTS; // pasta para as capturas (opcional)
const errors = [];
const ok = (label, v) => { console.log(`${v ? 'ok' : 'FALHOU'} · ${label}`); if (!v) errors.push(label); };

// ---------- armazenamento falso (o mínimo do S3 que a plataforma usa) ----------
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

// ---------- cliente MCP ----------
let rpcId = 0;
const post = (body, token) => fetch(`${BASE}/api/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
const tool = async (token, name, args = {}) => {
  const d = await (await post({ jsonrpc: '2.0', id: ++rpcId, method: 'tools/call', params: { name, arguments: args } }, token)).json();
  return { isError: !!(d.error || d.result?.isError), content: d.result?.content ?? [], text: d.result?.content?.[0]?.text ?? d.error?.message ?? '' };
};
const RESULTS = {
  rotear: { tipoMaterial: 'telas', frentes: ['heuristica', 'metricas', 'estrategia'], coreAction: 'Concluir o cadastro', suposicoes: ['Uma tela só'], justificativa: 'Há tela anexada' },
  heuristica: { score: 58, resumo: 'Formulário longo.', achados: [{ tela: 'Tela 1', titulo: 'Campos demais de uma vez', severidade: 'ALTO', principio: 'Carga cognitiva', descricao: 'Tudo numa tela só.', recomendacao: 'Dividir em etapas.' }], funciona: ['O título diz o que a pessoa vai fazer.'], perguntas: ['Em que campo as pessoas param?'] },
  metricas: { coreAction: 'Concluir o cadastro', confirmada: false, pontos: [{ tela: 'Tela 1', camada: 'PRODUTO', evento: 'cadastro_enviado', porque: 'Mede a core action', pergunta: 'Quantas pessoas concluem?', gatilho: 'Envio aceito', atributos: 'screen_name, origem', metrica: 'Conversão do cadastro' }], lacunas: ['Tela de sucesso'] },
  estrategia: { score: 64, problema: { veredito: 'PARCIAL', justificativa: 'Falta a causa.' }, gaps: [{ tela: 'Tela 1', titulo: 'Causa do abandono não investigada', severidade: 'ALTO', descricao: 'Não há dado por campo.', recomendacao: 'Medir por campo antes de redesenhar.', fonte: 'UX Estratégico, cap. 8: “trecho copiado do livro”. Interpretação: supus que a causa vale para este cadastro.' }], cenarios: [], horizontes: { h1: 'Dividir', h2: 'Testar', h3: 'Repensar' }, dicas: { quick: ['Salvar rascunho'], estruturantes: [] }, provocacoes: ['E se não houvesse cadastro?'], funciona: ['O problema tem número.'], leituras: 'Guia 1 a 22, artigos 31, 36 e 30. O 31 pesou no gap 1.' },
  consolidar: { resumo: 'O cadastro pede demais de uma vez.', scoreUsabilidade: 58, scoreEstrategico: 64, coreAction: 'Concluir o cadastro', maiorRisco: 'Medir tarde', recomendacao: 'Dividir em etapas', prioridades: [{ item: 'Dividir o formulário', tipo: 'DECISAO', frentes: ['heuristica'], impacto: 'ALTO', esforco: 'MEDIO', tela: 'Tela 1' }], proximosPassos: [{ acao: 'Taguear o funil', dono: 'COMPLIANCE' }], momento: 2, motivoMomento: 'Falta evidência da causa', ferramentas: [] },
};

// Leitura base que a seção 2.1 da estrategia-jungle pede em toda análise, por número de capítulo
const LEITURA_BASE = { 'livro-ux-estrategico.md': [3, 4, 5, 6, 8, 9], 'livro-estrategia-jungle.md': [3, 6, 7, 9, 11, 12, 13, 14] };
const secoesDoIndice = (texto) => [...texto.matchAll(/^(\d+) · (.+) \(([\d.]+) caracteres\)$/gm)].map((m) => ({ n: Number(m[1]), titulo: m[2], tamanho: Number(m[3].replaceAll('.', '')) }));

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
const p = await ctx.newPage(); p.setDefaultTimeout(15_000);
p.on('pageerror', (e) => errors.push(`pageerror em ${p.url()}: ${e.message.slice(0, 200)}`));
const shot = (name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const api = (url, method = 'GET', body) => p.evaluate(async ([u, m, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d ? JSON.stringify(d) : undefined }); return { status: r.status, data: await r.json().catch(() => ({})) }; }, [url, method, body]);

try {
  // ---------- preparação: conta, projeto, iniciativa com a mesa aberta ----------
  await p.goto(`${BASE}/cadastro`);
  await p.fill('#cad-nome', 'Marina Gestora'); await p.fill('#cad-email', `mcp${Date.now()}@x.com`); await p.fill('#cad-senha', 'senha-forte-123');
  await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso');
  const pid = (await api('/api/projects', 'POST', { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'], indicators: ['Conversão do cadastro'] })).data.project.id;
  const iid = (await api(`/api/projects/${pid}/initiatives`, 'POST', { product: 'Abertura de conta', problem: 'Muita gente abandona o cadastro.', need: 'Reduzir o abandono.' })).data.initiative.id;
  await p.goto(`${BASE}/p/${pid}/iniciativas/${iid}`); await p.waitForSelector('h1:text-is("Confere se entendi?")');
  while (await p.locator('button:text-is("Responder")').count()) {
    const left = await p.locator('button:text-is("Responder")').count();
    await p.locator('button:text-is("Responder")').first().click(); await p.fill('textarea[aria-label="Sua resposta"]', 'Pessoas abrindo a primeira conta pelo celular.'); await p.click('button:text-is("Enviar")');
    await p.click('button:text-is("Sim, resolver dúvida")'); await p.waitForFunction((n) => [...document.querySelectorAll('button')].filter((x) => x.textContent === 'Responder').length < n, left);
  }
  await p.click('button:text-is("Isso mesmo, abrir a mesa")'); await p.waitForURL('**/mesa');

  // ---------- anexo ----------
  const draw = await ctx.newPage(); await draw.setViewportSize({ width: 390, height: 780 });
  await draw.setContent('<body style="font:16px sans-serif;padding:24px"><h2>Abra sua conta</h2>' + ['Nome completo', 'CPF', 'RG', 'Nome da mãe', 'Renda mensal', 'Endereço', 'Senha'].map((x) => `<p style="margin:10px 0;color:#999">${x}<br><input style="width:100%;height:34px"></p>`).join('') + '<button style="width:100%;height:44px;background:#ccc;color:#eee;border:0">Enviar</button></body>');
  const png = await draw.screenshot(); await draw.close();
  await p.click('button[aria-label="Adicionar Fluxo ou protótipo"]');
  await p.setInputFiles('input[type=file]', { name: 'cadastro.png', mimeType: 'image/png', buffer: png });
  await p.waitForSelector('button[aria-label="Remover cadastro.png"], [role=dialog] span[role=alert]'); await p.keyboard.press('Escape');
  ok('tela anexada à mesa', objects.size === 1);

  // ---------- aviso ----------
  const alerts = (await api(`/api/projects/${pid}/alerts?page=iniciativas`)).data.alerts;
  const wrong = alerts.filter((a) => a.category === 'Integrações' && a.id !== 'integration:figma');
  ok('com tudo ligado e sem chave da Anthropic, só falta conectar o Claude', wrong.length === 1 && wrong[0].id === 'integration:claude' && wrong[0].severity !== 'block');

  // ---------- token pela tela ----------
  await p.reload(); await p.click('button:text-is("Analisar com o meu Claude")');
  await p.getByRole('dialog', { name: 'Analisar com o seu Claude' }).getByText('Conectar o meu Claude', { exact: true }).click(); await p.fill('input[aria-label="Nome do token"]', 'Teste local'); await shot('1-conectar');
  await p.click('button:text-is("Gerar token")');
  const cmd = await p.locator('pre:has-text("claude mcp add")').innerText();
  const token = cmd.match(/Bearer (coops_mcp_[\w-]+)/)?.[1];
  ok('token gerado e comando de conexão na tela', !!token && cmd.includes(`${BASE}/api/mcp`));
  ok('com o Claude conectado, o aviso some', !(await api(`/api/projects/${pid}/alerts?page=iniciativas`)).data.alerts.some((a) => a.id === 'integration:claude'));
  await p.getByRole('dialog', { name: 'Conectar o seu Claude' }).getByText('Fechar', { exact: true }).click(); await p.waitForSelector('text=Esperando o seu Claude começar');

  // ---------- protocolo ----------
  ok('sem token: 401 que aponta para o OAuth', await post({ jsonrpc: '2.0', id: 1, method: 'ping' }).then((r) => r.status === 401 && (r.headers.get('www-authenticate') ?? '').includes(`${BASE}/.well-known/oauth-protected-resource`)));
  ok('listar_iniciativas acha a iniciativa', (await tool(token, 'listar_iniciativas')).text.includes(iid));

  // ---------- análise ----------
  let r = await tool(token, 'obter_briefing', { iniciativaId: iid });
  ok('o primeiro passo é o roteamento, com a skill', /PASSO ATUAL: rotear/.test(r.text) && /SKILL "analise-integrada-de-material"/.test(r.text));
  ok('formato inválido é recusado', (await tool(token, 'enviar_resultado', { iniciativaId: iid, passo: 'rotear', resultado: { frentes: [] } })).isError);
  // recomeçar no meio descarta a análise anterior
  r = await tool(token, 'enviar_resultado', { iniciativaId: iid, passo: 'rotear', resultado: RESULTS.rotear });
  r = await tool(token, 'obter_briefing', { iniciativaId: iid, recomecar: true });
  ok('recomeçar volta ao roteamento', /PASSO ATUAL: rotear/.test(r.text));
  ok('o roteamento lista as telas com id e obter_anexo já funciona', await tool(token, 'obter_anexo', { anexoId: r.text.match(/Tela 1 · id (\S+)/)?.[1] }).then((x) => x.content[1]?.type === 'image'));
  const capitulo = (arquivo, capitulos) => tool(token, 'obter_referencia', { iniciativaId: iid, arquivo, capitulos });
  const ler = (arquivo, secoes) => tool(token, 'obter_referencia', { iniciativaId: iid, arquivo, ...(secoes ? { secoes } : {}) });
  for (const passo of ['rotear', 'heuristica', 'metricas', 'estrategia', 'consolidar']) {
    ok(`briefing do passo ${passo}`, r.text.includes(`PASSO ATUAL: ${passo}`));
    const lista = [...(r.text.split('REFERÊNCIAS DA SKILL\n')[1] ?? '').matchAll(/^- (\S+\.md) \(/gm)].map((m) => m[1]);
    ok(`${passo}: o formato informa os limites e o briefing não traz a página modelo`, /\(até \d+ caracteres\)/.test(r.text) && !/<!DOCTYPE|publish_files|grade\.py/.test(r.text));
    if (passo === 'heuristica') {
      ok('heurística: briefing abaixo de 30 mil caracteres', r.text.length < 30_000);
      ok('heurística: o briefing lista as 2 referências e diz como ler', lista.length === 2 && r.text.includes('obter_referencia'));
      for (const f of lista) { const x = await ler(f); ok(`heurística: ${f} vem inteiro`, !x.isError && x.text.startsWith('#') && x.text.length > 10_000); }
      for (const f of ['../SKILL.md', 'references/../../estrategia-jungle/SKILL.md', '/etc/passwd', 'livro-ux-estrategico.md']) { const x = await ler(f); ok(`heurística: ${f} é recusado e a resposta lista os válidos`, x.isError && lista.every((v) => x.text.includes(v))); }
    } else if (passo === 'estrategia') {
      ok('estratégia: recebe o achado numerado e o ponto de métrica', r.text.includes('#1 · ALTO · Tela 1 · Campos demais de uma vez') && r.text.includes('- Tela 1 · PRODUTO · cadastro_enviado'));
      ok('estratégia: o briefing lista as 4 referências', lista.length === 4);
      ok('estratégia: o guia vem inteiro, com os itens 1 a 22', await ler('guia-estrategia-product-designers.md').then((x) => !x.isError && Array.from({ length: 22 }, (_, i) => `\n### ${i + 1}. `).every((t) => x.text.includes(t))));
      for (const [f, capitulos] of Object.entries(LEITURA_BASE)) {
        const indice = await ler(f); const secoes = secoesDoIndice(indice.text);
        ok(`estratégia: ${f} devolve o índice`, !indice.isError && indice.text.startsWith('ÍNDICE') && indice.text.length < 10_000);
        for (const c of capitulos) {
          const s = secoes.find((x) => x.titulo.startsWith(`Capítulo ${c}:`)); const x = s && await ler(f, [s.n]);
          ok(`estratégia: ${f}, capítulo ${c} lido inteiro pelo índice`, !!x && !x.isError && x.text.startsWith(`## Capítulo ${c}:`) && x.text.length === s.tamanho);
        }
        const porNumero = await capitulo(f, capitulos.slice(0, 2)); ok(`estratégia: ${f} abre pelo número do capítulo`, !porNumero.isError && porNumero.text.startsWith(`## Capítulo ${capitulos[0]}:`) && porNumero.text.includes(`\n## Capítulo ${capitulos[1]}:`));
        const tudo = await ler(f, secoes.map((x) => x.n)); ok(`estratégia: ${f} inteiro de uma vez é recusado`, tudo.isError && /menos seções/.test(tudo.text));
      }
      const artigos = secoesDoIndice((await ler('artigos-medium.md')).text).filter((x) => /^Capítulo \d\d — /.test(x.titulo));
      ok('estratégia: o índice dos artigos tem os 51', artigos.length === 51);
      const dois = await ler('artigos-medium.md', [artigos[8].n, artigos[3].n]);
      ok('estratégia: duas seções vêm na ordem pedida', dois.text.startsWith('## Capítulo 09') && dois.text.indexOf('\n## Capítulo 04') > 0);
      ok('estratégia: seção inexistente é recusada', await ler('artigos-medium.md', [999]).then((x) => x.isError && /inexistente/.test(x.text)));
      ok('estratégia: capítulo inexistente é recusado', await capitulo('artigos-medium.md', [99]).then((x) => x.isError && /inexistente/.test(x.text)));
      ok('estratégia: referência da heurística é recusada', (await ler('teixeira-boas-praticas-ux.md')).isError);
    } else {
      ok(`${passo}: o briefing não fala de referências e a leitura é recusada`, !/REFERÊNCIAS DA SKILL|obter_referencia/.test(r.text) && (await ler('teixeira-boas-praticas-ux.md')).isError);
    }
    if (passo === 'heuristica') {
      const file = await tool(token, 'obter_anexo', { anexoId: r.text.match(/Tela 1 · id (\S+)/)?.[1] });
      ok('obter_anexo devolve a tela enviada', file.content[1]?.type === 'image' && Buffer.from(file.content[1].data, 'base64').equals(png));
      await p.waitForSelector('text=/1 DE 5 PASSOS/'); await shot('2-andamento');
    }
    if (passo === 'heuristica') {
      const longo = await tool(token, 'enviar_resultado', { iniciativaId: iid, passo, resultado: { ...RESULTS.heuristica, resumo: 'a'.repeat(5000) } });
      ok('texto acima do limite é recusado com o campo, o tamanho e o limite', longo.isError && /resumo: tem 5000 caracteres e o limite é \d+/.test(longo.text));
    }
    r = await tool(token, 'enviar_resultado', { iniciativaId: iid, passo, resultado: RESULTS[passo] });
  }
  ok('a plataforma avisa que terminou', /Análise concluída/.test(r.text));
  ok('depois do fim não dá para ler referências', await ler('livro-ux-estrategico.md').then((x) => x.isError && /Não há análise em andamento/.test(x.text)));
  ok('depois do fim não sobra análise antiga aberta', (await tool(token, 'enviar_resultado', { iniciativaId: iid, passo: 'heuristica', resultado: RESULTS.heuristica })).isError);
  ok('pedir o briefing depois do fim não abre outra análise', /já foi concluída/.test((await tool(token, 'obter_briefing', { iniciativaId: iid })).text));

  // ---------- resultado na tela ----------
  const run = (await api(`/api/initiatives/${iid}/analysis`)).data.run;
  ok('análise concluída no banco, com origem MCP', run?.status === 'DONE' && run.source === 'MCP');
  await p.click('button:text-is("Ver o parecer")'); await p.waitForURL('**/analise');
  ok('o parecer aparece na plataforma', (await p.locator('body').innerText()).includes(run.result.consolidar.resumo.slice(0, 40))); if (SHOTS) await p.screenshot({ path: `${SHOTS}/3-parecer.png`, fullPage: true });
  await p.click('a[aria-label^="Abrir Estratégia"]'); await p.waitForURL('**/analise/estrategia'); let estr = '';
  for (const id of ['e0', 'e-leituras']) { await p.click(`[data-card-id="${id}"]`); await p.waitForSelector('.coops-focus'); await p.waitForTimeout(600); estr += await p.locator('.coops-focus').innerText(); await shot(`3b-${id}`); await p.keyboard.press('Escape'); await p.waitForSelector('.coops-focus', { state: 'detached' }); }
  ok('a leitura estratégica mostra o trecho, a interpretação e as leituras', estr.includes('“trecho copiado do livro”. Interpretação: supus') && estr.includes('artigos 31, 36 e 30'));
  await p.goto(`${BASE}/p/${pid}/iniciativas/${iid}/mesa`); ok('a mesa mostra o momento', await p.locator(`text=Momento ${run.result.consolidar.momento} ·`).waitFor({ timeout: 10000 }).then(() => true, () => false));
  await p.click('button:text-is("Analisar de novo com o meu Claude")'); ok('analisar de novo pede para recomeçar', await p.locator('text=com recomecar=true').isVisible());

  // ---------- iniciativa encerrada e revogação ----------
  await api(`/api/initiatives/${iid}/close`, 'POST', { outcome: 'ENTREGUE', note: '', participants: [], delivery: '', result: 'CEDO' });
  ok('iniciativa encerrada não abre análise nova', (await tool(token, 'obter_briefing', { iniciativaId: iid })).isError);
  await api(`/api/initiatives/${iid}/close`, 'DELETE');
  const row = (await api('/api/me/integrations/mcp')).data.tokens[0];
  await api('/api/me/integrations/mcp', 'DELETE', { id: row.id });
  ok('token revogado: 401', (await post({ jsonrpc: '2.0', id: 1, method: 'ping' }, token)).status === 401);

  // ---------- OAuth (o caminho do conector do Claude) ----------
  const form = (f) => fetch(meta.token_endpoint, { method: 'POST', body: new URLSearchParams(f) }).then(async (r) => ({ status: r.status, ...(await r.json()) }));
  const res = await (await fetch(`${BASE}/.well-known/oauth-protected-resource/api/mcp`)).json();
  const meta = await (await fetch(`${res.authorization_servers[0]}/.well-known/oauth-authorization-server`)).json();
  ok('descoberta do OAuth com o endereço do site', res.resource === `${BASE}/api/mcp` && meta.issuer === BASE);
  const redirect = `http://127.0.0.1:${process.env.S3_PORT ?? 3199}/callback`;
  const client = await (await fetch(meta.registration_endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [redirect] }) })).json();
  const verifier = randomBytes(32).toString('base64url');
  const q = new URLSearchParams({ response_type: 'code', client_id: client.client_id, redirect_uri: redirect, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state: 'abc' });
  await p.goto(`${meta.authorization_endpoint}?${q}`); await shot('4-consentimento'); await p.click('button:text-is("Permitir")'); await p.waitForURL('**/callback?**');
  const back = new URL(p.url()).searchParams; ok('volta ao aplicativo com o código e o state', !!back.get('code') && back.get('state') === 'abc');
  const grant = { grant_type: 'authorization_code', code: back.get('code'), code_verifier: verifier, client_id: client.client_id, redirect_uri: redirect };
  const t1 = await form(grant); ok('código vira token e o token funciona', (await tool(t1.access_token, 'listar_iniciativas')).text.includes(iid));
  const t2 = await form({ grant_type: 'refresh_token', refresh_token: t1.refresh_token, client_id: client.client_id });
  ok('renovação troca o par: o novo funciona, o antigo não', (await post({ jsonrpc: '2.0', id: 1, method: 'ping' }, t2.access_token)).status === 200 && (await post({ jsonrpc: '2.0', id: 1, method: 'ping' }, t1.access_token)).status === 401);
  ok('código usado duas vezes é recusado e derruba o acesso', (await form(grant)).status === 400 && (await post({ jsonrpc: '2.0', id: 1, method: 'ping' }, t2.access_token)).status === 401);
} catch (e) { errors.push(e.message); if (SHOTS) await p.screenshot({ path: `${SHOTS}/falha.png` }).catch(() => {}); }
console.log('ERROS:', errors.length ? errors.join('\n') : 'nenhum');
await b.close(); s3.closeAllConnections(); s3.close(); process.exit(errors.length ? 1 : 0);
