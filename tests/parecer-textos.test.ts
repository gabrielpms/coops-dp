import { describe, expect, it } from 'vitest';
import { descartado, doPonto, esperando, etiqueta, reavaliados, resumoDoEstado } from '@/components/parecer/estado';
import { conclusao, corte, leu, rodou, selo, telasDe, totalDe } from '@/components/parecer/textos';
import type { Resultados } from '@/lib/agent/schemas';
import type { Estado, Reanalise } from '@/lib/reanalysis';

const rodada = (estado: Estado) => ({ id: estado, contexto: 'c', autor: 'Ana', meu: true, quando: '2027-01-01T00:00:00Z', estado, resposta: ['MANTIDO', 'AJUSTADO', 'DESCARTADO'].includes(estado) ? { texto: 't', quando: '2027-01-01T00:00:00Z', mudou: [] } : null });
const rean = (pontos: Record<string, Estado[]>, mais: Partial<Reanalise> = {}): Reanalise => ({ runId: 'r', notas: {}, conclusoes: {}, encerrada: false, pontos: Object.fromEntries(Object.entries(pontos).map(([k, l]) => [k, { rodadas: l.map(rodada), origem: null }])), ...mais });

describe('textos do parecer', () => {
  it('corta no fim de uma frase e, sem caber, entre palavras', () => {
    expect(corte('Uma frase. Outra frase longa.', 15)).toBe('Uma frase.');
    expect(corte('Uma frase sem ponto que não cabe', 22)).toBe('Uma frase sem ponto…');
    expect(corte('a'.repeat(30), 10)).toHaveLength(10);
  });
  it('acha as telas citadas só entre as que existem; com PDF, todo número vale', () => {
    expect(telasDe('Telas 2 e 3', 2)).toEqual([2]);
    expect(telasDe('Telas 2 e 3', totalDe(null))).toEqual([2, 3]);
    expect(telasDe('Onboarding', 4)).toEqual([]);
    expect(selo('Sem tela')).toBe('');
    expect([leu(null), leu([])].join()).toMatch(/leu as telas do material.*sem telas/);
  });
  it('a conclusão de métricas não conta o que foi descartado', () => {
    const r = { metricas: { coreAction: 'Concluir.', confirmada: true, lacunas: [], pontos: [{ tela: 'Tela 1' }, { tela: 'Tela 2' }] } } as unknown as Resultados;
    expect(conclusao(r, 'metricas', 2, rean({}))).toBe('São 2 pontos para medir em 2 telas. A ação principal é “Concluir”.');
    expect(conclusao(r, 'metricas', 2, rean({ m0: ['DESCARTADO'] }))).toBe('Há 1 ponto para medir em 1 tela. A ação principal é “Concluir”.');
    expect([rodou(r, 'metricas'), rodou(r, 'prioridades')]).toEqual([true, false]);
  });
});

describe('estado da reanálise', () => {
  it('separa o que espera do que já foi respondido, por categoria', () => {
    const r = rean({ h0: ['SALVO'], h1: ['FALHOU'], h2: ['REAVALIANDO'], h3: ['MANTIDO'], p0: ['SALVO'] });
    expect([esperando(r), esperando(r, 'usabilidade'), reavaliados(r, 'usabilidade'), esperando({ ...r, encerrada: true })]).toEqual([['h0', 'h1', 'p0'], ['h0', 'h1'], ['h3'], []]);
  });
  it('o descartado com contexto novo continua fora até a resposta', () => {
    expect(descartado(rean({ h0: ['DESCARTADO', 'SALVO'] }), 'h0')).toBe(true);
    expect(descartado(rean({ h0: ['DESCARTADO', 'MANTIDO'] }), 'h0')).toBe(false);
  });
  it('concorda com o nome do ponto', () => {
    const r = rean({ p0: ['AJUSTADO'], h0: ['AJUSTADO'] }); r.pontos.h1 = { rodadas: [], origem: { de: 'p0', texto: 't', mudou: [] } };
    expect([etiqueta(r, 'p0'), etiqueta(r, 'h0'), doPonto('Prioridade 1'), doPonto('Achado 1')]).toEqual(['AJUSTADA', 'AJUSTADO', 'da prioridade 1', 'do achado 1']);
    expect(resumoDoEstado(r, 'h1', () => ({ id: 'p0', nome: 'Prioridade 1', titulo: '', categoria: 'prioridades' }))).toBe('Pela reanálise da prioridade 1');
  });
});
