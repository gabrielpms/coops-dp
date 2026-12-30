// Limites de uso, quem vê os convites, quem registrou o feedback, novidade de senha provisória e cabeçalhos.
// Uso, no shell que carregou scripts/ambiente-teste.sh: node e2e/limites-e-acesso.mjs [analise|figma|convites|feedback|anexos|aplicativo|senha|cabecalhos]   (sem nome, roda tudo)
// Sobe um armazenamento falso (S3_PORT). Os contadores são levados ao limite pelo banco. SHOTS=/pasta guarda as telas.
import { createHmac } from 'node:crypto';
import { primeiraEntrada } from './apoio/pagina.mjs';
import { ate, BASE, cabe, cifra, comMesa, confere, db, dona, em, foto, joana, LINK_FIGMA, objetos, pessoa, pr, roda, s3falha, teo } from './apoio/iniciativas.mjs';

const H = 3_600_000, LARGURAS = [1280, 390];
const chave = (tipo, quem) => `${tipo}:${createHmac('sha256', process.env.SESSION_SECRET).update(quem).digest('base64url')}`; // lib/throttle.ts
/** Deixa o contador no limite, com o tempo que falta para zerar. */
const cheio = (tipo, quem, count, ms) => { const d = { count, resetAt: new Date(Date.now() + ms) }; return db.throttle.upsert({ where: { key: chave(tipo, quem) }, create: { key: chave(tipo, quem), ...d }, update: d }); };
const zera = (tipo, quem) => db.throttle.deleteMany({ where: { key: chave(tipo, quem) } });
const conta = async (tipo, quem) => (await db.throttle.findUnique({ where: { key: chave(tipo, quem) } }))?.count ?? 0;
const idDe = async (quem) => (await quem.api('GET', '/api/me')).d.id;
const nas2 = async (p, f) => { for (const w of LARGURAS) { await p.setViewportSize({ width: w, height: w < 500 ? 844 : 900 }); await f(w); } };

async function analise() {
  const skill = { skillId: 's' }, x = await comMesa('Com a chave'), y = await comMesa('Outra mesa');
  // sem o orquestrador, o primeiro passo é por regra e não sai para a rede
  await db.user.update({ where: { email: dona.email }, data: { anthropicKey: cifra('sk-ant-teste'), anthropicSkills: { heuristica: skill, metricas: skill, estrategia: skill }, anthropicSkillsOff: ['integrada'] } });
  const nova = (i) => joana.api('POST', `${i}/analysis`), rs = await Promise.all(Array.from({ length: 6 }, () => nova(x.i)));
  confere('1 · seis pedidos juntos: uma nova e cinco com a mesma', `${rs.map((r) => r.status).sort()} ${new Set(rs.map((r) => r.d.id)).size}`, '200,200,200,200,200,201 1');
  confere('1 · só uma no banco, e só ela conta', `${await db.agentRun.count({ where: { initiativeId: x.id } })} ${await conta('analysis', pr)}`, '1 1');
  await cheio('analysis', pr, 20, 5 * H - 1000);
  const r = await nova(y.i); confere('1 · no limite do projeto', `${r.status} ${r.d.error}`, '429 Este projeto já começou 20 análises em 24 horas. Espere 5 horas e tente de novo.');
  confere('1 · a já aberta continua', (await nova(x.i)).status, 200);
  const passo = () => joana.api('POST', `${x.i}/analysis/${rs[0].d.id}/advance`);
  await cheio('analysisStep', pr, 200, 2 * H - 1000); const antes = await db.agentRun.findFirst({ where: { initiativeId: x.id } });
  const q = await passo(), depois = await db.agentRun.findFirst({ where: { initiativeId: x.id } });
  confere('1 · passo no limite', `${q.status} ${q.d.error}`, '429 As análises deste projeto já usaram os 200 passos de 24 horas. Espere 2 horas e tente de novo.');
  confere('1 · e a análise fica como estava', `${depois.status} ${depois.lockedAt}`, `${antes.status} null`);
  await zera('analysisStep', pr); confere('1 · com espaço, o passo roda e conta', `${(await passo()).status} ${await conta('analysisStep', pr)}`, '200 1');
  await db.user.update({ where: { email: dona.email }, data: { anthropicKey: null, anthropicSkillsOff: [] } });
}

async function figma() {
  const x = await comMesa('Do Figma'), importa = (url) => joana.api('POST', `${x.i}/figma`, { kind: 'FLUXO', url });
  await db.user.update({ where: { email: dona.email }, data: { figmaToken: cifra('figd_simulado') } });
  await importa('https://exemplo.com/x'); confere('2 · link que não é do Figma não conta', await conta('figma', pr), 0);
  await cheio('figma', pr, 60, 24 * H - 1000); const r = await importa(LINK_FIGMA);
  confere('2 · no limite do projeto', `${r.status} ${r.d.error}`, '429 Este projeto já fez 60 importações do Figma em 24 horas. Espere 24 horas e tente de novo.');
  const p = await dona.aba();
  await nas2(p, async (w) => {
    await p.goto(`${BASE}/admin/integracoes`); await p.locator('button', { hasText: 'Importar telas por link' }).click();
    const frase = p.locator('[role=dialog]', { hasText: 'Quem participa do projeto importa telas com este token. Prefira uma conta que alcance só os arquivos do time.' });
    await frase.waitFor(); confere(`2 · ${w}: o deck do token orienta a conta, sem rolagem lateral`, await cabe(p)); await foto(p, `figma-${w}`, false);
  });
}

async function convites() {
  const espera = em('convidada'), base = { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Facilitação'], indicators: [], competitors: [], links: [] };
  const atuais = (await dona.api('GET', `/api/projects/${pr}`)).d.project.invites.map(({ name, email, position }) => ({ name, email, position }));
  await dona.api('PATCH', `/api/projects/${pr}`, { ...base, invites: [...atuais, { name: 'Lia Convidada', email: espera, position: 'IC' }] });
  const ve = async (quem) => [(await quem.api('GET', `/api/projects/${pr}`)).d.project, (await quem.api('GET', '/api/projects')).d.projects.find((x) => x.id === pr)];
  const m = await ve(dona), i = await ve(joana);
  confere('4 · o manager recebe os convites', m.every((x) => x.invites.some((v) => v.email === espera) && x.pendingInvites === 1));
  confere('4 · o IC recebe lista vazia e zero', i.every((x) => x.invites.length === 0 && x.pendingInvites === 0));
  confere('4 · o total de pessoas é o mesmo', i[0].counts.people, m[0].counts.people);
  const html = async (quem, onde) => (await quem.ctx.request.get(BASE + onde)).text();
  confere('4 · nem a página do IC leva o e-mail', [await html(joana, '/hub'), await html(joana, '/admin')].some((t) => t.includes(espera) || t.includes(teo.email)), false);
  confere('4 · a do manager continua levando', (await html(dona, '/hub')).includes(espera));
}

async function feedback() {
  const eu = (await db.person.findFirst({ where: { projectId: pr, email: joana.email } })).id, eventos = `/api/people/${eu}/events`;
  const longo = 'Marina Alves, Head de Design da Nimbo Pay, no review de sexta';
  await joana.api('POST', eventos, { type: 'FEEDBACK', title: 'A síntese ajudou', body: 'Dito no review.', autor: longo });
  await dona.api('POST', eventos, { type: 'FEEDBACK', title: 'Boa facilitação', body: 'Na oficina.', autor: 'Téo' });
  for (const [quem, texto] of [[joana, 'você'], [dona, 'Joana Reis']]) {
    const p = await quem.aba();
    await nas2(p, async (w) => {
      await p.goto(`${BASE}/p/${pr}/pessoas/${eu}/eventos`); const carta = (t) => p.locator(`button[aria-label="Abrir o registro ${t}"]`);
      confere(`5 · ${quem.nome}, ${w}: a carta diz quem registrou`, (await carta('A síntese ajudou').innerText()).includes(`Registrado por ${texto} · ${longo}`));
      confere(`5 · ${quem.nome}, ${w}: e o nome cabe antes do corte`, await carta('A síntese ajudou').evaluate((b, t) => { const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const i = n.data.indexOf(t); if (i < 0) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + t.length); return r.getBoundingClientRect().bottom <= n.parentElement.getBoundingClientRect().bottom + 1; } return false; }, `Registrado por ${texto}`));
      confere(`5 · ${quem.nome}, ${w}: registro do manager não muda`, /registrado por/i.test(await carta('Boa facilitação').innerText()), false);
      confere(`5 · ${quem.nome}, ${w}: sem rolagem lateral`, await cabe(p)); await foto(p, `feedback-lista-${quem.nome.split(' ')[0]}-${w}`);
      await carta('A síntese ajudou').click(); const d = p.locator('[role=dialog]', { hasText: 'AUTOR DO FEEDBACK' }); await d.waitFor();
      confere(`5 · ${quem.nome}, ${w}: o detalhe também`, (await d.innerText()).includes(`${longo} · registrado por ${texto}`)); await foto(p, `feedback-${quem.nome.split(' ')[0]}-${w}`, false);
    });
  }
}

async function anexos() {
  const x = await comMesa('Velha'), y = await comMesa('Nova'), pede = () => joana.api('POST', `${y.i}/attachments`, { kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 3 });
  const poe = async (nome, horas, uploaded = false) => { const key = `velhos/${nome}-${Date.now()}`; objetos.set(`/coops-teste/${key}`, { body: Buffer.from('abc'), type: 'image/png' }); const a = await db.attachment.create({ data: { initiativeId: x.id, kind: 'FLUXO', name: nome, mime: 'image/png', size: 3, key, uploaded, uploadedById: 'x', createdAt: new Date(Date.now() - horas * H) } }); return async () => `${await db.attachment.count({ where: { id: a.id } })}${objetos.has(`/coops-teste/${key}`) ? 1 : 0}`; };
  const velho = await poe('velho', 25), recente = await poe('recente', 23), pronto = await poe('pronto', 99, true);
  s3falha.apagar = true; confere('6 · armazenamento sem apagar: o envio segue', (await pede()).status, 201); confere('6 · e a linha fica', await velho(), '11');
  s3falha.apagar = false; confere('6 · novo envio', (await pede()).status, 201);
  confere('6 · some o não confirmado há mais de 24 h; o recente e o confirmado ficam', `${await velho()} ${await recente()} ${await pronto()}`, '00 11 11');
  const eu = await idDe(joana); await cheio('upload', eu, 200, H); const r = await pede();
  confere('6 · no limite da pessoa', `${r.status} ${r.d.error}`, '429 Você já enviou 200 arquivos em 24 horas. Espere 60 minutos e tente de novo.'); await zera('upload', eu);
}

async function aplicativo() {
  const ip = `203.0.113.${Date.now() % 250}`, registra = (de) => fetch(`${BASE}/api/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': de }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: ['https://claude.ai/api/mcp/auth_callback'] }) });
  confere('7 · registra', (await registra(ip)).status, 201); await cheio('oauthClient', ip, 100, H / 2);
  const r = await registra(ip), d = await r.json();
  confere('7 · no limite: formato OAuth, com CORS', `${r.status} ${d.error} ${typeof d.error_description} ${r.headers.get('access-control-allow-origin')} ${r.headers.get('retry-after') > 0}`, '429 temporarily_unavailable string * true');
  confere('7 · outro endereço segue', (await registra('198.51.100.9')).status, 201);
}

async function senha() {
  const email = em('rui'), nova = 'provisoria-nova-9';
  await dona.api('POST', `/api/projects/${pr}/members`, { name: 'Rui Lopes', email, password: 'provisoria-1' });
  const conta = await db.user.findUnique({ where: { email } });
  confere('8 · o acesso criado não gera novidade de troca', await db.notification.count({ where: { userId: conta.id, type: 'ACESSO' } }), 0);
  confere('8 · a liderança troca', (await dona.api('PATCH', `/api/projects/${pr}/users/${conta.id}`, { password: nova })).status, 200);
  const rui = await pessoa('Rui Navegador', em('rui-nav')), p = await rui.aba(); await rui.ctx.clearCookies();
  await primeiraEntrada(p, BASE, email, nova);
  const n = (await rui.api('GET', '/api/notifications')).d.items.find((i) => i.type === 'ACESSO');
  confere('8 · a novidade diz quem e o que mudou', `${n?.title} | ${n?.detail} | ${n?.href}`, 'Marina Alves criou uma senha provisória para você | Suas sessões e as conexões do Claude foram encerradas. Se você não pediu, fale com a sua liderança. | /admin');
  confere('8 · sem a senha', JSON.stringify(await db.notification.findMany({ where: { userId: conta.id } })).includes(nova), false);
  await nas2(p, async (w) => {
    await p.goto(`${BASE}/hub`); await p.locator('.coops-nvb').click(); const carta = p.locator('.coops-nvc', { hasText: 'criou uma senha provisória' }); await carta.waitFor();
    confere(`8 · ${w}: a carta aparece inteira, sem rolagem lateral`, (await carta.innerText()).includes('fale com a sua liderança') && await cabe(p)); await foto(p, `senha-${w}`, false);
    await carta.click(); confere(`8 · ${w}: leva a Meus dados`, !!(await ate(() => new URL(p.url()).pathname === '/admin')));
  });
}

async function cabecalhos() {
  const espera = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'", 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' };
  const faltam = async (onde, mais = {}) => { const h = (await fetch(BASE + onde, { redirect: 'manual' })).headers; return Object.entries({ ...espera, ...mais }).filter(([k, v]) => h.get(k) !== v).map(([k]) => `${k}=${h.get(k)}`).join() || 'nenhum'; };
  for (const onde of ['/', '/entrar', '/hub', '/api/me', '/api/mcp', '/.well-known/oauth-authorization-server', '/nao-existe']) confere(`9 · ${onde}: cabeçalhos que faltam`, await faltam(onde), 'nenhum');
  confere('9 · a página do design system mantém os dela', await faltam('/ds-exemplo', { 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow, noarchive' }), 'nenhum');
}

await roda({ analise, figma, convites, feedback, anexos, aplicativo, senha, cabecalhos });
