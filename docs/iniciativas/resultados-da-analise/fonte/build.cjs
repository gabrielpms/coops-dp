// Gera ../prototipo.html a partir dos componentes e estilos reais do app.
// Uso: npm i esbuild em uma pasta fora do repositório e, da raiz dele: NODE_PATH=<pasta>/node_modules node docs/iniciativas/resultados-da-analise/fonte/build.cjs
const esbuild = require('esbuild'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../../../..');
const ler = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const acha = (p) => ['', '.tsx', '.ts', '/index.ts', '/index.tsx'].map((e) => p + e).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
const troca = { name: 'troca', setup(b) {
  b.onResolve({ filter: /^next\/(link|navigation)$/ }, () => ({ path: path.join(__dirname, 'stubs.tsx') }));
  b.onResolve({ filter: /^@\// }, (a) => ({ path: acha(path.join(R, a.path.slice(2))) }));
} };
(async () => {
  const js = (await esbuild.build({ entryPoints: [path.join(__dirname, 'app.tsx')], bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic', target: 'es2022', define: { 'process.env.NODE_ENV': '"production"', fetch: 'semRede' }, banner: { js: 'const semRede=()=>Promise.resolve(new Response("{}"));' }, plugins: [troca], legalComments: 'none', charset: 'utf8' })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  // todos os estilos, na ordem de app/layout.tsx
  const css = [...ler('app/layout.tsx').matchAll(/import '@\/(styles\/[\w-]+\.css)'/g)].map((m) => m[1]);
  const min = (await esbuild.transform(css.map(ler).join('\n'), { loader: 'css', minify: true, charset: 'utf8' })).code;
  // as fontes que o app carrega do Google, embutidas
  const fontes = ler('docs/iniciativas/landing-storytelling/prototipo.html').match(/^@font-face\{.*$/gm).join('\n');
  const html = `<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Coops · Parecer da iniciativa (protótipo)</title>\n<!-- Gerado por fonte/build.cjs a partir dos componentes e estilos do app. Não edite aqui. -->\n<style>${fontes}</style>\n<style>${min}</style>\n</head>\n<body>\n<div id="raiz"></div>\n<script>${js}</script>\n</body>\n</html>\n`;
  fs.writeFileSync(path.join(__dirname, '../prototipo.html'), html);
  console.log(css.length, 'estilos,', html.length, 'bytes');
})();
