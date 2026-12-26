import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FilterPill } from '@/components/ds/FilterPill';

// components/ds/FilterPill.tsx + styles/filter.css são a fonte única do filtro em pílula.
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const html = (props: Parameters<typeof FilterPill>[0]) => renderToStaticMarkup(createElement(FilterPill, props));

describe('filtro compartilhado', () => {
  it('anuncia o estado conforme o uso', () => {
    expect(html({ on: true, children: 'A' })).toBe('<button type="button" role="tab" aria-selected="true" class="coops-filter">A</button>');
    expect(html({ on: false, as: 'radio', children: 'A' })).toBe('<button type="button" role="radio" aria-checked="false" class="coops-filter">A</button>');
    expect(html({ on: true, as: 'toggle', children: 'A' })).toBe('<button type="button" aria-pressed="true" class="coops-filter">A</button>');
  });
  it('o CSS é carregado no layout e o componente aparece na página /ds', () => {
    expect(read('app/layout.tsx')).toContain("'@/styles/filter.css'");
    expect(read('app/ds/DsPieces.tsx')).toContain('<FilterPill ');
  });
  it('nenhuma tela desenha a própria pílula de filtro (ficam fora a landing, com identidade própria, e as abas de nível, que são chips sobre carta clara)', () => {
    const own = [...walk('app'), ...walk('components')].filter((f) => f.endsWith('.tsx') && !f.startsWith('components/landing/'))
      .filter((f) => (read(f).match(/<(?:button|CoopsLink)\b[^<]*?style=\{\{[^<]*?r-pill/g) ?? []).some((t) => /aria-(selected|pressed|checked)=/.test(t) && !/role="switch"|pw-seg/.test(t)));
    expect(own, 'Use <FilterPill> de components/ds/FilterPill').toEqual([]);
  });
});
