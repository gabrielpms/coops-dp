import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AddCard, Card, CardFoot, CardTop } from '@/components/ds/Card';

// components/ds/Card.tsx + EmptyState.tsx + styles/card.css são a fonte única de cartas, pilhas, cartas de criar e quadros vazios.
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const screens = [...walk('app'), ...walk('components')].filter((f) => f.endsWith('.tsx') && !f.startsWith('components/ds/Card') && !f.startsWith('components/landing/'));
const using = (re: RegExp) => screens.filter((f) => read(f).split('\n').some((l) => re.test(l)));
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe('carta compartilhada', () => {
  it('é botão por padrão e bloco quando recebe `as`', () => {
    expect(html(createElement(Card, { bg: 'red' }))).toMatch(/^<button type="button"/);
    expect(html(createElement(Card, { bg: 'red', as: 'article', size: 'low' }))).toMatch(/^<article [^>]*data-size="low"/);
  });
  it('encolhe o que não cabe no lugar do número', () => {
    const top = (big: string) => html(createElement(CardTop, { icon: null, big }));
    expect(top('12')).not.toContain('data-len');
    expect(top('Alta demanda')).toContain('data-len="mid"');
    expect(top('Primeiro trimestre')).toContain('data-len="long"');
  });
  it('o rodapé corta o texto corrido e deixa livre o que não é texto', () => {
    expect(html(createElement(CardFoot, null, 'x'))).toContain('ds-clamp');
    expect(html(createElement(CardFoot, { lines: 0 } as never, 'x'))).not.toContain('ds-clamp');
  });
  it('a carta de criar mostra o apoio ou a ação', () => {
    expect(html(createElement(AddCard, { title: 'Nova carta', cta: 'Cadastrar', onClick: () => {} }))).toContain('ds-add-cta');
  });
  it('o CSS é carregado no layout', () => expect(read('app/layout.tsx')).toContain("'@/styles/card.css'"));
  // Fora da regra: em Integrações, "Testar conexão" é uma ação que vira a carta do resultado no mesmo elemento.
  it('nenhuma tela desenha a própria carta', () => expect(using(/0 16px 36px/), 'Use <Card> de components/ds/Card').toEqual(['app/admin/integracoes/IntegracoesClient.tsx']));
  it('nenhuma tela desenha a própria pilha', () => expect(using(/className=[^>]*coops-(pile|front)\b/), 'Use <DeckPile> de components/ds/Card').toEqual([]));
  // Também fora: "+ Power up", uma barra baixa na linha de chips do perfil.
  it('nenhuma tela desenha a própria carta de criar', () => expect(using(/className=[^>]*\btw-add\b/), 'Use <AddCard> de components/ds/Card').toEqual(['app/admin/integracoes/IntegracoesClient.tsx', 'app/p/[projectId]/pessoas/[personId]/ProfileClient.tsx']));
});
