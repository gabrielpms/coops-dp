// Gera docs/design-system.html: uma foto estática e autocontida da página /ds (componentes, ícones, cores, tipografia, tokens e animações).
// Uso: com o app rodando em modo dev (npm run dev), `node scripts/build-ds-html.mjs [http://localhost:3000]`.
import { writeFileSync, mkdirSync } from 'node:fs';

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
const get = async (path) => { const r = await fetch(base + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.text(); };

let html = await get('/ds');

// 1) CSS do app embutido (links /_next/static/css/...)
const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*href="(\/_next\/static\/css\/[^"]+)"[^>]*\/?>/g)];
for (const [tag, href] of links) html = html.replace(tag, `<style>/* ${href.split('?')[0]} */\n${await get(href)}</style>`);

// 1b) o /ds chega em streaming: o conteúdo vem num <div hidden id="S:n"> que um script do Next move para o lugar do "loading".
//     Sem esse script, a gente faz a troca aqui (acha o </div> par e substitui o fallback).
const balanced = (src, start) => { let depth = 0; const re = /<div\b|<\/div>/g; re.lastIndex = start; for (let m; (m = re.exec(src));) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) return m.index + 6; } return -1; };
for (const [, n] of [...html.matchAll(/<div hidden id="S:(\d+)">/g)]) {
  const open = `<div hidden id="S:${n}">`, at = html.indexOf(open), end = balanced(html, at);
  if (at < 0 || end < 0) continue;
  const inner = html.slice(at + open.length, end - 6);
  html = html.slice(0, at) + html.slice(end);
  html = html.replace(new RegExp(`<!--\\$\\?--><template id="B:${n}"></template>[\\s\\S]*?<!--\\/\\$-->`), () => inner);
}

// 2) estático: sem scripts do Next (a hidratação não existe fora do app) nem pré-carregamentos
html = html.replace(/<script[\s\S]*?<\/script>/g, (tag) => (tag.startsWith('<script>(function(){var nav=') ? tag : '')) // fica só o script do menu (destaque da seção e busca).replace(/<link[^>]+rel="(preload|modulepreload)"[^>]*>/g, '');

// 3) o menu lateral e as âncoras já vêm da própria página /ds; aqui só o aviso de versão estática
const note = `<p style="margin:0;padding:12px 24px;background:#17171D;border-bottom:1px solid #2C2C36;color:#A3A1AD;font:14px 'Schibsted Grotesk',system-ui,sans-serif">Versão estática gerada de <code>/ds</code>. Passe o mouse ou foque (Tab) nas cartas e ícones para ver as micro-interações em CSS. Os botões das demos (repetir a entrada, criar carta, deck de perguntas) só funcionam na página <code>/ds</code> do app.</p>`;
html = html.replace(/<body([^>]*)>/, (m) => `${m}${note}`);
html = html.replace(/<title>[^<]*<\/title>/, '<title>Coops · Design System</title>');

mkdirSync('docs', { recursive: true });
writeFileSync('docs/design-system.html', html);
console.log(`docs/design-system.html · ${(html.length / 1024).toFixed(0)} KB · ${(html.match(/class="ds-sec"/g) ?? []).length} seções`);
