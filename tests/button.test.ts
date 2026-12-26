import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUTTON_SIZES, BUTTON_VARIANTS, Button } from '@/components/ds/Button';

// components/ds/Button.tsx + styles/button.css são a fonte única do botão: mudou lá, mudam a página /ds e as telas migradas.
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

describe('botão compartilhado', () => {
  it('toda variante e todo tamanho têm regra em styles/button.css (lg é a base)', () => {
    const css = read('styles/button.css');
    for (const v of Object.keys(BUTTON_VARIANTS)) expect(css).toContain(`.coops-btn--${v}{`);
    for (const s of BUTTON_SIZES.filter((s) => s !== 'lg')) expect(css).toContain(`.coops-btn--${s}{`);
  });
  it('monta as classes, soma a classe da tela e não envia formulário por padrão', () => {
    expect(renderToStaticMarkup(createElement(Button, { variant: 'ghost', size: 'md', className: 'ag-send' }, 'Ok'))).toBe('<button type="button" class="coops-btn coops-btn--md coops-btn--ghost ag-send">Ok</button>');
  });
  it('o CSS do botão é carregado no layout e o componente aparece na página /ds', () => {
    expect(read('app/layout.tsx')).toContain("'@/styles/button.css'");
    expect(read('app/ds/DsPage.tsx')).toContain('<Button ');
  });
  it('o estilo antigo copiado (darkBtn) não volta', () => {
    const back = [...walk('app'), ...walk('components')].filter((f) => /\.tsx?$/.test(f) && /\bdarkBtn\b/.test(read(f)));
    expect(back, 'Use <Button> de components/ds/Button').toEqual([]);
  });
});
