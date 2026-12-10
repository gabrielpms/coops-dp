import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Raios, tamanhos de fonte e espaços vêm da escala de styles/tokens.css (--r-*, --fs-*, --sp-*).
// "Catraca": tests/tokens-escala.baseline.json guarda quantos valores soltos cada arquivo ainda tem. O número só pode cair:
// arquivo novo ou migrado não aceita mais número escrito à mão. Para atualizar o baseline depois de migrar: UPDATE_BASELINE=1 npx vitest run tests/tokens-escala.test.ts
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => {
  const rel = `${dir}/${n}`;
  return statSync(join(ROOT, rel)).isDirectory() ? (n === 'node_modules' || n === '.next' ? [] : walk(rel)) : [rel];
});
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const files = [...walk('app'), ...walk('components')].filter((f) => /\.tsx?$/.test(f) && !/^app\/ds(-|\/)/.test(f));
const LOOSE = /\b(borderRadius|fontSize|gap|rowGap|columnGap|padding)\s*:\s*[1-9]\d*(?!\.)\b/g;
const count = (f: string) => (read(f).match(LOOSE) ?? []).length;
const BASELINE = join(ROOT, 'tests/tokens-escala.baseline.json');

const current = Object.fromEntries(files.map((f) => [f, count(f)]).filter(([, n]) => (n as number) > 0).sort());
if (process.env.UPDATE_BASELINE) writeFileSync(BASELINE, JSON.stringify(current, null, 1) + '\n');
const baseline: Record<string, number> = existsSync(BASELINE) ? JSON.parse(read('tests/tokens-escala.baseline.json')) : {};

describe('escala de raios, fontes e espaços', () => {
  it('a escala existe nos tokens', () => {
    const css = read('styles/tokens.css');
    for (const t of ['--r-14', '--r-pill', '--fs-14', '--sp-8']) expect(css).toContain(t + ':');
  });
  it('nenhum arquivo ganha valores soltos (borderRadius, fontSize, gap, padding)', () => {
    const worse = (Object.entries(current) as [string, number][]).filter(([f, n]) => n > (baseline[f] ?? 0)).map(([f, n]) => `${f}: ${n} (limite ${baseline[f] ?? 0})`);
    expect(worse, `Use var(--r-*), var(--fs-*) ou var(--sp-*) de styles/tokens.css:\n${worse.join('\n')}`).toEqual([]);
  });
});

describe('pacote do design system', () => {
  it('ícones ficam em components/ds/icons', () => {
    const stray = [...walk('components'), ...walk('lib')].filter((f) => /(Icons?|icons)\.tsx?$/.test(f) && !f.startsWith('components/ds/icons/'));
    expect(stray, `Mova para components/ds/icons (a página /ds lista essa pasta sozinha):\n${stray.join('\n')}`).toEqual([]);
  });
});
