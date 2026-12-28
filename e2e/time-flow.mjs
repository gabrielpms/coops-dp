import { createRequire } from 'node:module';
import { placar } from './apoio/placar.mjs';
import { esperaPronta } from './apoio/pagina.mjs';
const { confere, fim } = placar();
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const S = process.env.SHOTS ?? '/tmp/coops-time-';
const b = await chromium.launch(); const errors = [];
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = esperaPronta(await ctx.newPage());
p.on('pageerror', (e) => errors.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('401') && !m.text().includes('409')) errors.push('console ' + m.text()); });
const stamp = Date.now(); const manager = `mgr${stamp}@x.com`, convidado = `joana${stamp}@x.com`;
await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', 'Marina Gestora'); await p.fill('#cad-email', manager); await p.fill('#cad-senha', 'senha-forte-123');
await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle');
const id = await p.evaluate(async () => { const r = await fetch('/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa com usuários', 'Facilitação'] }) }); return (await r.json()).project.id; });
await p.goto(`${BASE}/p/${id}/time`); await p.waitForSelector('h1:text-is("Gestão de time")');
confere('vazio: chamada p/ convidar', await p.locator('button:text-is("+ Adicionar primeira pessoa")').isVisible());
confere('vazio: chamada p/ criar squad', await p.locator('button:text-is("+ Criar primeiro squad")').isVisible());
await p.screenshot({ path: S + '1-vazio.png' });
// convidar a primeira pessoa
await p.click('button:text-is("+ Adicionar primeira pessoa")'); await p.waitForSelector('[role=dialog]');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(300); confere('nome obrigatório', await p.locator('span[role=alert]').innerText(), /Escreva o nome/);
await p.fill('input[aria-label="Nome da pessoa"]', 'Joana Reis'); await p.fill('#mw-cargo', 'Senior Product Designer');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); // avatar
await p.click('button:text-is("Coque")'); await p.click('button:text-is("Blazer")');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); // skill
await p.click('button:text-is("Pesquisa com usuários")');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); // entrada
await p.selectOption('select[aria-label="Ano"]', '2024'); await p.selectOption('select[aria-label="Mês"]', '2'); await p.click('button[aria-label="10 de março de 2024"]');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); // email
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(400); confere('e-mail e senha provisória obrigatórios', (await p.locator('span[role=alert]').allInnerTexts()).join(' '), /e-mail válido.*8 caracteres/);
await p.fill('input[aria-label="E-mail da pessoa"]', convidado); await p.fill('input[aria-label="Senha provisória"]', 'senha-da-joana-1');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); await p.screenshot({ path: S + '2-resumo-membro.png' });
await p.click('button:text-is("Criar e liberar acesso")'); await p.waitForSelector('a[aria-label="Abrir Joana Reis"]'); await p.waitForTimeout(400);
confere('com a primeira pessoa, o painel de convidar some', await p.locator('button:text-is("+ Adicionar primeira pessoa")').count(), 0); confere('e o de criar squad segue', await p.locator('button:text-is("+ Criar primeiro squad")').isVisible());
// primeiro squad com a Joana
await p.click('button:text-is("+ Criar primeiro squad")'); await p.waitForSelector('[role=dialog]');
await p.fill('input[aria-label="Nome do squad"]', 'Onboarding');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); await p.click('button[aria-label="Cor #F5A9D6"]');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650);
await p.click('button[aria-pressed]:has-text("Joana Reis")'); await p.click('button[aria-label="Coroa para Joana Reis"]');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650);
await p.click('button:text-is("Criar squad")'); await p.waitForSelector('[role=tab]:has-text("Onboarding")'); await p.waitForTimeout(600);
confere('filtro do squad', (await p.locator('[role=tab]:has-text("Onboarding")').innerText()).replace(/\s+/g, ' '), 'Onboarding · 1'); confere('painéis vazios somem', await p.locator('section[aria-label="Primeiros passos do time"]').count(), 0);
await p.screenshot({ path: S + '3-time.png' });
await p.reload(); await p.waitForSelector('[role=tab]:has-text("Onboarding")');
confere('persistiu após recarregar', true);
await p.click('[role=tab]:has-text("Onboarding")'); await p.waitForTimeout(300);
confere('filtrando pelo squad mostra', (await p.locator('a[aria-label^="Abrir "]:not([aria-label*="mesa do time"])').allInnerTexts()).length, 1);
// a pessoa entra com o e-mail e a senha criados pelo manager (sem cadastro nem e-mail de convite)
const p2 = esperaPronta(await (await b.newContext()).newPage()); await p2.goto(BASE + '/entrar'); await p2.fill('#ent-email', convidado); await p2.fill('#ent-senha', 'senha-da-joana-1');
await p2.click('button[type=submit]'); await p2.waitForURL('**/nova-senha'); await p2.fill('#ns-senha', 'so-da-joana-1'); await p2.click('button[type=submit]'); await p2.waitForURL('**/hub'); confere('pessoa cria a própria senha e entra no hub', true);
await p.reload(); await p.click('[role=tab]:has-text("Todos")'); await p.waitForTimeout(300);
confere('carta deixa de ser "convite pendente"', await p.locator('text=CONVITE PENDENTE').count() === 0);
const st = await p2.evaluate(async (pid) => (await fetch(`/api/projects/${pid}/members`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'X', email: 'x@x.com' }) })).status, id);
confere('IC não cria membro (esperado 403)', st, 403);
await p2.goto(`${BASE}/p/${id}/time`); await p2.waitForURL(/\/pessoas\//); confere('IC não vê a gestão de time: vai para o próprio perfil', true);
await fim(b, errors);
