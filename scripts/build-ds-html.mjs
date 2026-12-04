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
html = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<link[^>]+rel="(preload|modulepreload)"[^>]*>/g, '');

// 3) navegação por seção: id em cada <h2> e uma barra fixa com os títulos
const titles = [];
html = html.replace(/<h2 style="([^"]*)">([^<]*)<\/h2>/g, (_, style, t) => {
  const id = t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  titles.push([id, t.replace(/&amp;/g, '&')]);
  return `<h2 id="${id}" style="${style};scroll-margin-top:72px">${t}</h2>`;
});
const nav = `<nav aria-label="Seções" style="position:sticky;top:0;z-index:50;background:rgba(14,14,18,.92);backdrop-filter:blur(8px);border-bottom:1px solid #2C2C36;padding:10px 24px;display:flex;gap:8px;overflow-x:auto;white-space:nowrap">${titles.map(([id, t]) => `<a href="#${id}" style="font:600 13px 'Schibsted Grotesk',system-ui,sans-serif;color:#F5F2EC;text-decoration:none;border:1px solid #3A3846;border-radius:999px;padding:6px 12px">${t}</a>`).join('')}</nav>`;
const note = `<p style="margin:0 auto;max-width:1216px;padding:16px 32px 0;color:#A3A1AD;font:14px 'Schibsted Grotesk',system-ui,sans-serif">Versão estática gerada de <code>/ds</code>. Passe o mouse ou foque (Tab) nas cartas e ícones para ver as micro-interações em CSS. Os botões das demos (repetir a entrada, criar carta, deck de perguntas) só funcionam na página <code>/ds</code> do app.</p>`;
html = html.replace(/<body([^>]*)>/, (m) => `${m}${nav}${note}`);
html = html.replace(/<title>[^<]*<\/title>/, '<title>Coops · Design System</title>');

mkdirSync('docs', { recursive: true });
writeFileSync('docs/design-system.html', html);
console.log(`docs/design-system.html · ${(html.length / 1024).toFixed(0)} KB · ${titles.length} seções`);
