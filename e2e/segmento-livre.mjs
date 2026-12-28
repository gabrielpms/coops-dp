import { createRequire } from 'node:module';
import { placar } from './apoio/placar.mjs';
import { esperaPronta } from './apoio/pagina.mjs';
const { confere, fim } = placar();
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const b = await chromium.launch(); const p = esperaPronta(await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage());
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(BASE + '/cadastro'); await p.fill('#cad-nome', 'Seg Teste'); await p.fill('#cad-email', `seg${Date.now()}@x.com`); await p.fill('#cad-senha', 'senha-forte-123');
await p.click('button[type=submit]'); await p.waitForURL('**/primeiro-acesso'); await p.waitForLoadState('networkidle');
await p.click('button.fa-start'); await p.fill('input[aria-label="Nome da empresa"]', 'Segura SA');
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(300);
confere('sem segmento barra', await p.locator('span[role=alert]').innerText(), /segmento/i);
await p.fill('#pw-segmento', 'Seguros de vida');
confere('nenhuma tag marcada', await p.locator('button[aria-pressed=true]').count() === 0);
await p.click('button[aria-pressed]:text-is("Fintech")'); confere('atalho preenche o campo', await p.inputValue('#pw-segmento'), 'Fintech');
await p.fill('#pw-segmento', 'Seguros de vida');
for (let i = 0; i < 4; i++) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); }
await p.click('button:text-is("Próxima")'); await p.waitForTimeout(400);
confere('sem skill marcada, barra', await p.locator('span[role=alert]').innerText(), /skill/i);
await p.click('button:has-text("+ Facilitação")');
for (let i = 0; i < 2; i++) { await p.click('button:text-is("Próxima")'); await p.waitForTimeout(650); }
confere('resumo mostra', await p.locator('text=SEGUROS DE VIDA').first().isVisible());
await p.click('button:text-is("Criar projeto")'); await p.waitForSelector('text=Projeto criado. Bora pro time?');
confere('carta do projeto', await p.locator('text=SEGUROS DE VIDA').first().isVisible());
await p.reload(); await p.waitForTimeout(600);
confere('persistiu após recarregar', await p.locator('text=SEGUROS DE VIDA').first().isVisible());
await fim(b, errors);
