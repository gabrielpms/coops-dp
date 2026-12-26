import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';

// components/ds/OpenDeckBanner.tsx + styles/banner.css são a fonte única do banner.
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const html = (props: Partial<Parameters<typeof OpenDeckBanner>[0]> = {}) => renderToStaticMarkup(createElement(OpenDeckBanner, { bg: 'red', icon: null, title: 'T', ...props }));

describe('banner compartilhado', () => {
  it('a pilha atrás do ícone segue o número de camadas', () => {
    expect(html({ layers: 0, empty: true })).toContain('data-empty="true"');
    expect(html({ layers: 1 }).match(/data-layer=/g)).toHaveLength(1);
    expect(html({ layers: 2 }).match(/data-layer=/g)).toHaveLength(2);
  });
  it('mostra a ação para quem edita e o aviso para quem só lê', () => {
    expect(html({ cta: { label: '+ Carta', onClick: () => {} }, locked: 'Só o manager edita' })).not.toContain('Só o manager edita');
    expect(html({ cta: null, locked: 'Só o manager edita' })).toContain('Só o manager edita');
  });
  it('o quadro só é clicável quando leva a algum lugar', () => {
    expect(html({ tile: '3/5' })).toMatch(/<span class="coops-mban-me">3\/5<\/span>/);
    expect(html({ tile: '3/5', onTile: () => {}, tileLabel: 'Ver os seus dados' })).toMatch(/<button type="button" aria-label="Ver os seus dados"/);
  });
  it('o CSS é carregado no layout e nenhuma tela desenha o próprio banner', () => {
    expect(read('app/layout.tsx')).toContain("'@/styles/banner.css'");
    const own = [...walk('app'), ...walk('components')].filter((f) => f.endsWith('.tsx') && f !== 'components/ds/OpenDeckBanner.tsx' && /className=[^>]*coops-(mban|dkban)(?!-ic)/.test(read(f)));
    expect(own, 'Use <OpenDeckBanner> de components/ds/OpenDeckBanner').toEqual([]);
  });
});
