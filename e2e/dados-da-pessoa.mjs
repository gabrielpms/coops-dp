// Dados da pessoa, pelas telas: acordo da saúde, baixar, pedir a exclusão, responder ao pedido, passar o projeto e sair da lista de espera.
// Especificação: docs/iniciativas/dados-da-pessoa/. Uso: source scripts/ambiente-teste.sh && npx next dev -p 3000; node e2e/dados-da-pessoa.mjs [1280|390]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { placar } from './apoio/placar.mjs';
import { aparece, esperaPronta, gravando } from './apoio/pagina.mjs';
const { confere, fim } = placar(), { chromium } = createRequire(import.meta.url)('playwright');
const B = process.env.BASE ?? 'http://localhost:3000', W = +process.argv[2] || 1280, x = Date.now(), PASS = 'senha-boa-123', em = (n) => `${n}${x}@t.co`, S = `${process.env.SHOTS ?? '/tmp/coops-dados-'}${W}-`;
const b = await chromium.launch(), errors = []; let n = 0;
const mk = async (nome) => {
  const p = esperaPronta(await (await b.newContext({ viewport: { width: W, height: W < 500 ? 844 : 900 }, acceptDownloads: true })).newPage()); p.setDefaultTimeout(20_000);
  p.on('pageerror', (e) => errors.push(`pageerror (${nome}) ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) errors.push(`console (${nome}) ${m.text().slice(0, 300)}`); });
  return p;
};
const foto = async (p, t) => { await p.waitForTimeout(900); await p.screenshot({ path: `${S}${String(++n).padStart(2, '0')}-${t}.png` }); confere(`sem rolagem lateral em ${t}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); };
const j = (p, m, u, d) => p.evaluate(async ([m, u, d]) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: d && JSON.stringify(d) }); return { s: r.status, j: await r.json().catch(() => null) }; }, [m, u, d]);
const folha = '[role=dialog]:not(.coops-asheet)', botao = (t) => `${folha} button:text-is("${t}")`;
const fechou = (p) => p.waitForSelector(folha, { state: 'detached' });
const segue = async (p, t = 'Próxima') => { await p.click(botao(t)); await p.waitForTimeout(700); };
const meusDados = async (p, carta) => { await p.goto(B + '/admin'); const aba = p.locator('button[role=tab]:text-is("Meus dados")'); if (await aba.count()) await aba.click(); await p.click(`button[aria-label="${carta}"]`); await p.waitForSelector(folha); };
const cria = async (nome, papel) => { const p = await mk(nome); await p.goto(B + '/entrar'); await j(p, 'POST', '/api/auth/signup', { name: nome, email: em(nome.split(' ')[0].toLowerCase()), role: papel, password: PASS }); return p; };
/** Entra com a senha provisória e cria a própria. */
const entra = async (nome, email) => { const p = await mk(nome); await p.goto(B + '/entrar'); await j(p, 'POST', '/api/auth/login', { email, password: PASS }); await j(p, 'POST', '/api/me/password', { newPassword: 'so-da-pessoa-1' }); return p; };
const SUA = 'so-da-pessoa-1';

const olga = await cria('Olga Dona', 'MANAGER'), pr = (await j(olga, 'POST', '/api/projects', { name: 'Nimbo', segment: 'x', skills: ['s'] })).j.project.id;
const ana = (await j(olga, 'POST', `/api/projects/${pr}/members`, { name: 'Ana Prado', email: em('ana'), password: PASS })).j.person.id;
await j(olga, 'POST', `/api/projects/${pr}/leaderships`, { name: 'Bia Lima', email: em('bia'), password: PASS, squadIds: [], memberIds: [ana] });
const a = await entra('Ana', em('ana')), bia = await entra('Bia', em('bia')), saude = `${B}/p/${pr}/pessoas/${ana}/saude`;

// ---------- acordo da saúde
await a.goto(saude); confere('antes de responder, a tela pede o acordo', await aparece(a, 'h2:text-is("Antes de responder")') && await a.locator('button:text-is("Enviar check-in de saúde")').count() === 0);
confere('diz quem vê, pelo nome', await aparece(a, 'dd:has-text("Você e Bia Lima")')); await foto(a, 'acordo');
const responde = async () => { for (const t of ['Saúde no período', 'Estratégia do time de design', 'Estratégia do produto', 'Estratégia de negócio']) await a.click(`button[aria-label="${t}: nota 4"]`); await a.fill('#sd-nota', 'nota-da-ana'); await a.click('button:text-is("Enviar check-in de saúde")'); await a.waitForSelector('text=Check-in enviado ✓'); };
await a.focus('button:text-is("Concordo e quero responder")'); await gravando(a, '/health/consent', () => a.keyboard.press('Enter')); await responde();
await a.reload(); confere('o acordo vale nas próximas visitas', await aparece(a, 'button:text-is("Check-in enviado ✓")')); await foto(a, 'saude');
await a.click('button:text-is("Retirar o acordo")'); await a.waitForSelector(folha); await foto(a, 'retirar');
await gravando(a, '/health/consent', () => a.click(botao('Retirar e apagar respostas'))); await fechou(a); confere('retirar volta ao acordo', await aparece(a, 'h2:text-is("Antes de responder")'));
await bia.goto(saude); confere('retirar apaga as respostas', await aparece(bia, 'text=ainda não fez nenhum check-in'));
await a.click('button:text-is("Concordo e quero responder")'); await a.waitForSelector('#sd-nota'); confere('a resposta apagada não volta', await a.inputValue('#sd-nota'), ''); await responde();

// ---------- respondeu antes de o acordo existir: pode apagar sem concordar
const db = new PrismaClient(), teo = await db.person.create({ data: { projectId: pr, name: 'Téo Antigo', email: em('teo') } }).then(async (q) => { const c = await cria('Teo Antigo', 'IC'); const u = await db.user.findUnique({ where: { email: em('teo') } }); await db.person.update({ where: { id: q.id }, data: { userId: u.id } }); await db.healthCheckin.create({ data: { personId: q.id, cycle: '2026-Q3', saude: 4, design: 4, produto: 4, negocio: 4 } }); return { p: c, id: q.id }; });
await teo.p.goto(`${B}/p/${pr}/pessoas/${teo.id}/saude`); await teo.p.click('button:text-is("Apagar minhas respostas")'); await teo.p.waitForSelector(folha); await foto(teo.p, 'apagar-antigas');
await gravando(teo.p, '/health/consent', () => teo.p.click(botao('Apagar respostas'))); await fechou(teo.p); confere('apagar as antigas não exige acordo', await db.healthCheckin.count({ where: { personId: teo.id } }), 0);
await teo.p.waitForSelector('button:text-is("Apagar minhas respostas")', { state: 'detached' }); confere('sem respostas, o botão some', true);

// ---------- baixar
await meusDados(a, 'Baixar meus dados'); await foto(a, 'baixar');
for (const [t, ext] of [['Baixar para ler', 'html'], ['Baixar em JSON', 'json']]) {
  const [d] = await Promise.all([a.waitForEvent('download'), a.click(botao(t))]); const texto = readFileSync(await d.path(), 'utf8');
  confere(`arquivo ${ext} traz os dados da pessoa`, d.suggestedFilename().endsWith(`.${ext}`) && texto.includes('nota-da-ana') && texto.includes('Nimbo')); await a.waitForSelector('text=Arquivo pronto');
}
await a.keyboard.press('Escape'); await fechou(a); await a.waitForTimeout(700); await a.evaluate(() => scrollTo(0, document.body.scrollHeight)); await foto(a, 'meus-dados');

// ---------- pedir, desistir e pedir de novo
const pede = async (p, senha = SUA) => { await p.fill('#ec-senha', senha); await p.keyboard.press('Enter'); };
await meusDados(a, 'Excluir minha conta'); await a.waitForSelector('#ec-senha'); await foto(a, 'excluir');
await a.click(botao('Pedir a exclusão')); confere('sem a senha, a tela pede', await aparece(a, `${folha} [role=alert]:has-text("senha atual")`));
await pede(a, 'errada-123'); confere('senha errada, a tela explica', await aparece(a, `${folha} [role=alert]:has-text("não confere")`));
await pede(a); confere('mostra a situação e quem responde', await aparece(a, `${folha} li:has-text("Nimbo"):has-text("Bia Lima")`)); await foto(a, 'situacao');
await a.click(botao('Desistir do pedido')); await a.waitForSelector(botao('Manter o pedido')); await foto(a, 'desistir'); await gravando(a, '/api/me/deletion', () => a.click(botao('Desistir do pedido'))); await fechou(a);
confere('depois de desistir, a carta volta ao começo', await aparece(a, 'button[aria-label="Excluir minha conta"]:has-text("antes de pedir")'));
await meusDados(a, 'Excluir minha conta'); await a.waitForSelector('#ec-senha'); await pede(a); await a.waitForSelector(`${folha} li:has-text("Nimbo")`);

// ---------- responder: a novidade abre o pedido
await bia.goto(B + '/hub'); await bia.click('.coops-nvb'); await bia.waitForSelector(`${folha} a[href*="/admin/exclusao/"]`); await foto(bia, 'novidade'); await bia.locator(`${folha} a[href*="/admin/exclusao/"]`).first().click();
await bia.waitForURL('**/admin/exclusao/*'); const pedido = bia.url(), abre = async () => { await bia.goto(pedido); await bia.click('button[aria-label^="Responder ao pedido de Ana"]'); await bia.waitForSelector(folha); await bia.waitForTimeout(700); };
confere('diz quem pediu', await aparece(bia, 'text=Ana Prado pediu para excluir a conta')); await foto(bia, 'pedido');
await abre(); await segue(bia); confere('sem resposta não segue', await aparece(bia, `${folha} [role=alert]:has-text("Escolha uma resposta")`));
await bia.click(`${folha} [role=radio]:has-text("Recusar")`); await segue(bia); await segue(bia); confere('recusa pede o motivo', await aparece(bia, `${folha} [role=alert]:has-text("Escreva o motivo")`));
await bia.fill('textarea[aria-label="Motivo da recusa"]', 'Vamos conversar antes.'); await bia.keyboard.press('Escape'); await fechou(bia); await bia.click('button[aria-label^="Responder ao pedido de Ana"]'); await bia.waitForSelector(folha); await bia.waitForTimeout(700); await segue(bia);
confere('fechar não perde o motivo', await bia.inputValue('textarea[aria-label="Motivo da recusa"]'), 'Vamos conversar antes.'); await foto(bia, 'motivo'); await segue(bia);
await gravando(bia, '/api/deletions/', () => bia.click(`${folha} .wz-nav button:text-is("Recusar")`)); confere('recusa registrada', await aparece(bia, 'text=Pedido recusado'));
await a.goto(B + '/hub'); await a.click('.coops-nvb'); await a.locator(`${folha} a:has-text("recusou o pedido")`).first().click(); await a.waitForURL('**/admin?dados=1'); confere('a novidade da recusa abre Meus dados', await aparece(a, 'button[aria-label="Excluir minha conta"]:has-text("recusado")'));
await meusDados(a, 'Excluir minha conta'); confere('a pessoa lê o motivo', await aparece(a, `${folha} >> text=Vamos conversar antes.`)); await foto(a, 'recusado');
await a.click(botao('Pedir de novo')); await a.waitForSelector('#ec-senha'); await pede(a); await a.waitForSelector(`${folha} li:has-text("Nimbo")`);
const novo = (await j(a, 'GET', '/api/me/deletion')).j.deletion.id;
await bia.goto(`${B}/admin/exclusao/${novo}`); await bia.click('button[aria-label^="Responder ao pedido de Ana"]'); await bia.waitForSelector(folha); await bia.waitForTimeout(700);
await bia.click(`${folha} [role=radio]:has-text("Aprovar")`); await segue(bia); await foto(bia, 'registros'); await bia.click(`${folha} [role=radio]:has-text("Guardar")`); await segue(bia);
confere('avisa que não tem volta', await aparece(bia, `${folha} >> text=Aprovar não tem volta.`)); await foto(bia, 'aprovar');
await gravando(bia, '/api/deletions/', () => bia.click(`${folha} .wz-nav button:text-is("Aprovar")`)); confere('conta excluída', await aparece(bia, 'text=A conta foi excluída')); await foto(bia, 'excluida');
await a.goto(B + '/hub'); confere('a sessão da pessoa caiu', !a.url().endsWith('/hub')); confere('a conta não entra mais', (await j(a, 'POST', '/api/auth/login', { email: em('ana'), password: SUA })).s, 401);
await bia.goto(pedido); confere('pedido encerrado, a tela explica', await aparece(bia, 'text=Este pedido não está aberto para você'));

// ---------- quem criou o projeto passa ele adiante antes
await meusDados(olga, 'Excluir minha conta'); await olga.waitForSelector(`${folha} >> text=Quem fica com Nimbo?`); await foto(olga, 'passar');
await olga.click(`${folha} [role=radio]:has-text("Bia Lima")`); await segue(olga); await olga.click(botao('Passar projeto')); confere('passar pede a senha', await aparece(olga, `${folha} [role=alert]:has-text("Escreva a senha atual")`));
await olga.fill('#pp-senha', PASS); await foto(olga, 'passar-senha'); await gravando(olga, '/owner', () => olga.click(botao('Passar projeto')));
await olga.waitForSelector('#ec-senha'); confere('depois de passar, a tela segue para o pedido', true); await pede(olga, PASS); confere('quem recebeu o projeto responde', await aparece(olga, `${folha} li:has-text("Bia Lima")`));

// ---------- sai do projeto com o pedido aberto: nada é apagado, e ela mesma conclui
await meusDados(teo.p, 'Excluir minha conta'); await teo.p.waitForSelector('#ec-senha'); await pede(teo.p, PASS); await teo.p.waitForSelector(`${folha} li:has-text("Nimbo")`);
const idTeo = (await db.user.findUnique({ where: { email: em('teo') } })).id; confere('sai do projeto', (await j(bia, 'DELETE', `/api/projects/${pr}/users/${idTeo}`)).s, 200);
confere('sair do projeto não apaga a conta', !!(await db.user.findUnique({ where: { id: idTeo } })));
await meusDados(teo.p, 'Excluir minha conta'); await teo.p.waitForSelector(botao('Excluir minha conta')); await foto(teo.p, 'concluir'); await pede(teo.p, PASS); await teo.p.waitForURL(B + '/'); confere('ela mesma conclui', await db.user.findUnique({ where: { id: idTeo } }), null); await db.$disconnect();

// ---------- sem ninguém para esperar: exclui na hora
const sol = await cria('Sol Só', 'MANAGER'); await meusDados(sol, 'Excluir minha conta'); await sol.waitForSelector(botao('Excluir minha conta')); await foto(sol, 'sem-espera'); await pede(sol, PASS); await sol.waitForURL(B + '/');
confere('sem espera, a conta some na hora', (await j(sol, 'GET', '/api/me')).s, 401);

// ---------- lista de espera
const v = await mk('Visita'), email = em('visita'); await v.goto(B + '/');
const lista = async () => { await v.click('.promessa .btn >> nth=0'); await v.waitForSelector('dialog[open]'); await v.waitForTimeout(600); };
await lista(); await v.fill('#wl-nome', 'Vera'); await v.fill('#wl-email', email); await v.locator('#wl-papeis button').first().click(); await v.check('#wl-aceite'); await v.click('dialog button[type=submit]'); await v.waitForSelector('text=Cadeira reservada');
await v.reload(); await lista(); await v.click('#wl-sair'); await v.locator('#wl-saida').scrollIntoViewIfNeeded(); await foto(v, 'lista-sair');
await gravando(v, '/api/wishlist', () => v.click('dialog .envia .btn:not(.sec)')); confere('saiu da lista', await aparece(v, 'text=Você saiu da lista.')); await foto(v, 'lista-saiu');
await v.reload(); await lista(); confere('a inscrição não volta', await v.inputValue('#wl-email'), '');
await fim(b, errors);
