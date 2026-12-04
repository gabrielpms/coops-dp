import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// styles/tokens.css é a fonte única das cores do design system: mudou lá, mudam a plataforma e a página /ds.
// Estes testes impedem que uma cor da paleta volte a ser escrita à mão no código (e que alguém use uma variável que não existe).
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => {
  const rel = `${dir}/${n}`;
  return statSync(join(ROOT, rel)).isDirectory() ? (n === 'node_modules' || n === '.next' ? [] : walk(rel)) : [rel];
});
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

const tokensCss = read('styles/tokens.css');
const PALETTE = [...tokensCss.matchAll(/--[\w-]+\s*:\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => m[1].toUpperCase());

// Dados e casos em que o hex é o valor certo (não CSS): avatares, dados da landing, cores de squad salvas no banco, themeColor do layout.
const ALLOWED = [/^components\/avatar\//, /^components\/landing\/data\.ts$/, /^lib\/validation\.ts$/, /^app\/layout\.tsx$/, /^app\/ds\//, /^tests\//];
const sources = [...walk('app'), ...walk('components'), ...walk('lib'), ...walk('styles')].filter((f) => /\.(tsx?|css)$/.test(f));

describe('tokens de cor', () => {
  it('a paleta tem as cores principais', () => {
    expect(PALETTE.length).toBeGreaterThanOrEqual(19);
    for (const c of ['#0E0E12', '#F5F2EC', '#B7A6FF']) expect(PALETTE).toContain(c);
  });
  it('nenhuma cor da paleta escrita à mão fora dos tokens', () => {
    const offenders: string[] = [];
    for (const f of sources) {
      if (f === 'styles/tokens.css' || ALLOWED.some((r) => r.test(f))) continue;
      const hits = [...read(f).matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase()).filter((c) => PALETTE.includes(c));
      if (hits.length) offenders.push(`${f}: ${[...new Set(hits)].join(', ')}`);
    }
    expect(offenders, `Use var(--token) de styles/tokens.css em vez da cor fixa:\n${offenders.join('\n')}`).toEqual([]);
  });
  it('toda variável --token usada existe em algum arquivo de estilo', () => {
    const defined = new Set<string>();
    for (const f of sources) for (const m of read(f).matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
    const missing: string[] = [];
    for (const f of sources) {
      for (const m of read(f).matchAll(/var\((--(?:ink|lilac|paper|deck)[\w-]*)\)/g)) if (!defined.has(m[1])) missing.push(`${f}: ${m[1]}`);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
