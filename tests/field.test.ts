import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FIELD_TONES, Input, TextArea } from '@/components/ds/Field';

// components/ds/Field.tsx + styles/field.css são a fonte única dos campos: mudou lá, mudam a página /ds e as telas migradas.
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

describe('campo compartilhado', () => {
  it('todo tom tem regra em styles/field.css, e o layout carrega o arquivo', () => {
    for (const t of Object.keys(FIELD_TONES)) expect(read('styles/field.css')).toContain(`.coops-field--${t}{`);
    expect(read('app/layout.tsx')).toContain("'@/styles/field.css'");
  });
  it('monta as classes e repassa os atributos', () => {
    expect(renderToStaticMarkup(createElement(Input, { tone: 'desk', type: 'email', className: 'x' }))).toBe('<input class="coops-field coops-field--desk x" type="email"/>');
    expect(renderToStaticMarkup(createElement(TextArea, { compact: true }))).toBe('<textarea class="coops-field coops-field--card coops-field--compact"></textarea>');
  });
  it('os estilos antigos copiados (cardInput, deskInput) não voltam', () => {
    const back = [...walk('app'), ...walk('components')].filter((f) => /\.tsx?$/.test(f) && /\b(cardInput|deskInput)\b/.test(read(f)));
    expect(back, 'Use <Input> ou <TextArea> de components/ds/Field').toEqual([]);
  });
});
