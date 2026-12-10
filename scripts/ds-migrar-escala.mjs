// Troca borderRadius/fontSize/gap/padding numéricos pelos tokens da escala (styles/tokens.css). Valores fora da escala vão para o mais próximo (empate: o menor), se a diferença for de até 4 px; valores mais distantes ficam como estão.
// Uso: node scripts/ds-migrar-escala.mjs arquivo1.tsx arquivo2.tsx   (imprime o que mudou fora da escala, para revisão visual)
import { readFileSync, writeFileSync } from 'node:fs';

const SCALE = { r: [3, 4, 5, 10, 12, 14, 18, 22, 26, 32], fs: [9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 28, 34, 38, 40, 44, 48, 52], sp: [4, 6, 8, 10, 12, 16, 20, 28, 40, 48, 56, 96] };
const KIND = { borderRadius: 'r', fontSize: 'fs', gap: 'sp', rowGap: 'sp', columnGap: 'sp', padding: 'sp' };
const nearest = (list, n) => list.reduce((best, v) => (Math.abs(v - n) < Math.abs(best - n) ? v : best), list[0]);

for (const file of process.argv.slice(2)) {
  const snapped = [], skipped = [];
  const out = readFileSync(file, 'utf8').replace(/\b(borderRadius|fontSize|gap|rowGap|columnGap|padding)(\s*:\s*)(\d+)\b(?!\s*[%.\w'"])/g, (m, prop, sep, num) => {
    const n = Number(num), kind = KIND[prop];
    if (n === 0) return m;
    if (kind === 'r' && n >= 99) return `${prop}${sep}'var(--r-pill)'`;
    let to = SCALE[kind].includes(n) ? n : nearest(SCALE[kind], n);
    if (Math.abs(to - n) > 4) { skipped.push(`${prop} ${n}`); return m; } // valor grande demais para arredondar: fica como está, para decidirmos à mão
    if (to !== n) snapped.push(`${prop} ${n}→${to}`);
    return `${prop}${sep}'var(--${kind}-${to})'`;
  });
  writeFileSync(file, out);
  console.log(`${file}${snapped.length ? '\n  arredondado: ' + [...new Set(snapped)].join(', ') : ''}${skipped.length ? '\n  mantido (longe da escala): ' + [...new Set(skipped)].join(', ') : ''}`);
}
