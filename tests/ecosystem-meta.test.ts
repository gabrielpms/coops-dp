import { describe, expect, it } from 'vitest';
import { cardFace, cycleLine, deckFoot, goalProgress, kindCounts } from '@/components/ecosystem/meta';
import type { EcoCardView, EcoDeckId, EcoDirection } from '@/lib/ecosystem';

describe('goalProgress sem direção: igual ao que era antes', () => {
  const pctOf = (v: string, t: string) => goalProgress(v, t, '')?.pct ?? null;
  it.each([
    ['4.8', '5', 96], ['4,8', '5', 96], ['42%', '55%', 76], ['42 %', '55%', 76], ['0.5', '2', 25], ['0.500', '1', 50],
    ['1.200', '2.400', 50], ['1.200,50', '2.401', 50], ['R$ 1.200', 'r$ 2.400', 50], ['1200', '2.400', 50], ['1.200.000', '2.400.000', 50],
    ['3 dias', '4 dias', 75], ['0', '5', 0],
  ])('%s de %s é %i%%', (v, t, p) => expect(goalProgress(v, t, '')).toEqual({ pct: p, text: null, note: `${p}% da meta do ciclo` }));
  it('igual à meta é 100%, e quase lá não arredonda para 100%', () => {
    expect(pctOf('5%', '5%')).toBe(100);
    expect(pctOf('5,0', '5')).toBe(100);
    expect(pctOf('99,9%', '100%')).toBe(99);
  });
  it.each([['8%', '5%'], ['5.1', '5'], ['1.200', '5']])('acima da meta não mostra: %s de %s', (v, t) => expect(goalProgress(v, t, '')).toBeNull());
  it.each([['42', '55%'], ['900 mil', '1,2 mi'], ['3 dias', '1 semana'], ['R$ 10', 'US$ 20']])('unidades diferentes não mostram: %s de %s', (v, t) => expect(goalProgress(v, t, '')).toBeNull());
  it.each([['', '5'], ['4', ''], ['alto', '5'], ['4 de 5', '5'], ['4/5', '5'], ['10-20', '30'], ['-3', '5'], ['1,200.50', '2.000'], ['1.2.3', '5'], ['~4', '5'], ['0', '0']])('texto que não é número claro não mostra: "%s" de "%s"', (v, t) => expect(goalProgress(v, t, '')).toBeNull());
});

describe('goalProgress com direção', () => {
  const met = { pct: 100, text: 'Meta atingida', note: null };
  it.each([['60%', '55%'], ['55%', '55%'], ['0', '0'], ['3', '0']])('subindo, %s de %s: meta atingida', (v, t) => expect(goalProgress(v, t, 'sobe')).toEqual(met));
  it.each([['3%', '5%'], ['5%', '5%'], ['5,0', '5'], ['0', '5'], ['0', '0']])('caindo, %s de %s: meta atingida', (v, t) => expect(goalProgress(v, t, 'cai')).toEqual(met));
  it.each([['42%', '55%', 76, 'Falta subir de 42% para 55%'], ['0', '5', 0, 'Falta subir de 0 para 5']])('subindo, %s de %s: quanto falta e, no apoio, %i%%', (v, t, pct, text) => expect(goalProgress(v, t, 'sobe')).toEqual({ pct, text, note: `${pct}% da meta do ciclo` }));
  it.each([['8%', '5%', 63, 'Falta cair de 8% para 5%'], ['10 dias', '5 dias', 50, 'Falta cair de 10\u00a0dias para 5\u00a0dias']])('caindo, %s de %s: quanto falta, sem porcentagem da meta em texto', (v, t, pct, text) => expect(goalProgress(v, t, 'cai')).toEqual({ pct, text, note: null }));
  it('valor e meta não se partem entre linhas', () => {
    expect(goalProgress(' R$ 2.400 ', 'R$ 1.200', 'cai')?.text).toBe('Falta cair de R$\u00a02.400 para R$\u00a01.200');
    expect(goalProgress('R$ 1.200', 'R$ 2.400', 'sobe')?.text).toBe('Falta subir de R$\u00a01.200 para R$\u00a02.400');
  });
  it('para em 99 enquanto a meta não é atingida', () => {
    expect(goalProgress('99,9%', '100%', 'sobe')?.pct).toBe(99);
    expect(goalProgress('100,1', '100', 'cai')?.pct).toBe(99);
  });
  it('caindo para zero: diz o que falta, sem barra', () => expect(goalProgress('3', '0', 'cai')).toEqual({ pct: null, text: 'Falta cair de 3 para 0', note: null }));
  it.each([['42', '55%'], ['3 dias', '1 semana'], ['alto', '5'], ['', '5'], ['4', '']])('sem números na mesma unidade não mostra: "%s" de "%s"', (v, t) => {
    expect(goalProgress(v, t, 'sobe')).toBeNull();
    expect(goalProgress(v, t, 'cai')).toBeNull();
  });
});

describe('cardFace do indicador', () => {
  const foot = (direction: EcoDirection, target = '5%') => cardFace({ deck: 'indicadores', kind: 'Semanal', title: 'x', description: '', level: '', value: '8%', target, direction, scoreNow: null, scoreTarget: null, cycle: '2026-Q4', origin: null }, { id: '2026-Q4', short: 'Q4', week: 1, total: 13 }).foot;
  it('só avisa quando melhora caindo, e antes da meta', () => {
    expect(foot('cai')).toBe('Semanal · melhora caindo · meta 5%');
    expect(foot('cai', '')).toBe('Semanal · melhora caindo · sem meta');
    expect(foot('sobe')).toBe('Semanal · meta 5%');
    expect(foot('')).toBe('Semanal · meta 5%');
  });
});

describe('deckFoot', () => {
  const foot = (deck: EcoDeckId, ...kinds: string[]) => deckFoot(deck, kinds.map((kind, i) => ({ id: String(i), deck, kind, title: 'x', description: '', level: '', value: '', target: '', direction: '', scoreNow: null, scoreTarget: null, cycle: '2026-Q4', origin: null }) satisfies EcoCardView));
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

describe('aprendizado de iniciativa no deck Insights', () => {
  const agora = { id: '2026-Q4', short: 'Q4', week: 1, total: 13 };
  const carta = (kind: string, origin: EcoCardView['origin'] = null): EcoCardView => ({ id: kind, deck: 'insights', kind, title: 'x', description: '', level: '', value: '', target: '', direction: '', scoreNow: null, scoreTarget: null, cycle: '2026-Q4', origin });
  const de = (o: object = {}) => carta('Iniciativa', { initiativeId: 'i1', outcome: 'PARCIAL', result: 'PARTE', impact: '', closedAt: '2026-10-02T12:00:00.000Z', ...o });
  it('conta no filtro, por último, e no rodapé da pilha', () => {
    expect(kindCounts('insights', [de(), de(), carta('Suporte')])).toEqual([{ kind: 'Suporte', n: 1 }, { kind: 'Iniciativa', n: 2 }]);
    expect(deckFoot('insights', [de(), de(), carta('Suporte')])).toBe('2 iniciativas · 1 suporte');
    expect(deckFoot('insights', [de()])).toBe('1 iniciativa');
  });
  it('a face diz como terminou, o resultado e o ciclo; a cancelada não tem resultado', () => {
    expect(cardFace(de(), agora)).toMatchObject({ kicker: 'INSIGHT · INICIATIVA', tag: 'ENTREGUE EM PARTE', foot: 'Veio em parte · Ciclo Q4' });
    expect(cardFace(de({ outcome: 'CANCELADA', result: null }), agora)).toMatchObject({ tag: 'CANCELADA', foot: 'Ciclo Q4' });
    expect(cardFace(carta('Suporte'), agora)).toMatchObject({ tag: '', foot: 'Ciclo Q4' });
  });
  it('ciclo com a semana só no atual', () => expect([cycleLine('2026-Q4', agora), cycleLine('2026-Q3', agora), cycleLine('2025-Q3', agora)]).toEqual(['Q4 · semana 1 de 13', 'Q3', 'Q3 2025']));
});
