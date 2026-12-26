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
  it('a cor do deck entra só como variável, sem repetir a aparência', () => {
    expect(renderToStaticMarkup(createElement(Button, { variant: 'accent', color: 'red' }, 'Ok'))).toContain('style="--btn:red"');
    expect(read('styles/button.css')).toContain('var(--btn,var(--lilac-300))');
  });
  it('nenhuma tela desenha o próprio botão (ficam fora a landing, os botões só com ícone, as opções de escolha e os botões de texto)', () => {
    const own = [...walk('app'), ...walk('components')].filter((f) => f.endsWith('.tsx') && !f.startsWith('components/landing/') && !/^(app\/ds|components\/ds\/AppHeader)/.test(f)).flatMap((f) => (read(f).match(/<(?:button|a|CoopsLink)\b[^\n]*?style=\{\{.*?\}\}/g) ?? [])
      .filter((t) => /minHeight: (4[4-9]|5[0-2])\b/.test(t) && /borderRadius: 'var\(--r-1[24]\)'/.test(t) && /fontWeight: 600/.test(t) && !/aria-(checked|pressed|selected)=/.test(t) && !/border: 0, background: 'transparent'/.test(t)).map((t) => `${f}: ${t.slice(0, 80)}`));
    expect(own, 'Use <Button> ou <ButtonLink> de components/ds/Button').toEqual([]);
  });
  it('o estilo antigo copiado (darkBtn) não volta', () => {
    const back = [...walk('app'), ...walk('components')].filter((f) => /\.tsx?$/.test(f) && /\bdarkBtn\b/.test(read(f)));
    expect(back, 'Use <Button> de components/ds/Button').toEqual([]);
  });
});
