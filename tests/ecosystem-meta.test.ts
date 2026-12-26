import { describe, expect, it } from 'vitest';
import { deckFoot, goalProgress } from '@/components/ecosystem/meta';
import type { EcoCardView, EcoDeckId } from '@/lib/ecosystem';

describe('goalProgress', () => {
  it.each([
    ['4.8', '5', 96], ['4,8', '5', 96], ['42%', '55%', 76], ['42 %', '55%', 76], ['0.5', '2', 25], ['0.500', '1', 50],
    ['1.200', '2.400', 50], ['1.200,50', '2.401', 50], ['R$ 1.200', 'r$ 2.400', 50], ['1200', '2.400', 50], ['1.200.000', '2.400.000', 50],
    ['3 dias', '4 dias', 75], ['0', '5', 0],
  ])('%s de %s é %i%%', (v, t, p) => expect(goalProgress(v, t)).toBe(p));
  it('igual à meta é 100%, e quase lá não arredonda para 100%', () => {
    expect(goalProgress('5%', '5%')).toBe(100);
    expect(goalProgress('5,0', '5')).toBe(100);
    expect(goalProgress('99,9%', '100%')).toBe(99);
  });
  it.each([['8%', '5%'], ['5.1', '5'], ['1.200', '5']])('acima da meta não mostra: %s de %s', (v, t) => expect(goalProgress(v, t)).toBeNull());
  it.each([['42', '55%'], ['900 mil', '1,2 mi'], ['3 dias', '1 semana'], ['R$ 10', 'US$ 20']])('unidades diferentes não mostram: %s de %s', (v, t) => expect(goalProgress(v, t)).toBeNull());
  it.each([['', '5'], ['4', ''], ['alto', '5'], ['4 de 5', '5'], ['4/5', '5'], ['10-20', '30'], ['-3', '5'], ['1,200.50', '2.000'], ['1.2.3', '5'], ['~4', '5'], ['0', '0']])('texto que não é número claro não mostra: "%s" de "%s"', (v, t) => expect(goalProgress(v, t)).toBeNull());
});

describe('deckFoot', () => {
  const foot = (deck: EcoDeckId, ...kinds: string[]) => deckFoot(deck, kinds.map((kind, i) => ({ id: String(i), deck, kind, title: 'x', description: '', level: '', value: '', target: '', scoreNow: null, scoreTarget: null, cycle: '2026-Q4' }) satisfies EcoCardView));
  it('usa o singular com 1 e o plural com 2 ou mais', () => {
    expect(foot('desafios', 'Problema')).toBe('1 problema');
    expect(foot('desafios', 'Problema', 'Gap', 'Problema')).toBe('2 problemas · 1 gap');
    expect(foot('visao', 'Visão', 'Visão', 'Proposta de valor', 'Proposta de valor')).toBe('2 visões · 2 propostas de valor');
    expect(foot('visao', 'Diferencial', 'Diferencial', 'Estratégia')).toBe('2 diferenciais · 1 estratégia');
    expect(foot('experimentos', 'Concluído', 'Concluído')).toBe('2 concluídos');
  });
  it('mantém o que não muda no plural', () => {
    expect(foot('apostas', 'Validando', 'Validando')).toBe('2 validando');
    expect(foot('features', 'Em uso', 'Em uso')).toBe('2 em uso');
  });
});
