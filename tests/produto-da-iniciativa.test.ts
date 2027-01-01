import { describe, expect, it } from 'vitest';
import { destinyPhrase, destinyShort, isGone, learnedPhrase } from '@/components/initiative/ProductField';
import type { EcoChoice, EcoLearning } from '@/lib/ecosystem';

const licao: EcoLearning = { initiativeId: 'i1', name: 'Selfie', text: 'Guia de luz ajuda.', outcome: 'ENTREGUE', result: 'VEIO', impact: '', closedAt: '2026-10-02T12:00:00.000Z' };
const conta = (n = 0, insights = true): EcoChoice => ({ id: 'e1', name: 'Conta', color: 'lilas', insights, learnings: Array.from({ length: n }, () => licao) });

describe('frases da escolha do produto', () => {
  it('ao criar, só fala de aprendizado que existe', () => {
    expect([null, conta(), conta(1), conta(3)].map(learnedPhrase)).toEqual(['', '', 'Conta já tem 1 aprendizado. Veja na próxima pergunta.', 'Conta já tem 3 aprendizados. Veja na próxima pergunta.']);
  });
  it.each([
    [conta(), 'x', false, 'O aprendizado vira uma carta em Insights de Conta, para todo o time.'],
    [conta(), 'x', true, 'Mesmo cancelada, o aprendizado vira uma carta em Insights de Conta, para todo o time.'],
    [conta(0, false), 'x', true, 'O deck Insights está desligado em Conta. O aprendizado aparece só para quem começar uma iniciativa nesse produto.'],
    [conta(0, false), '  ', false, 'Sem aprendizado escrito, nada aparece em Conta.'],
    [conta(), '', true, 'Sem aprendizado escrito, nada aparece em Conta.'],
    [null, 'x', false, 'Sem produto, o aprendizado fica só na mesa desta iniciativa.'],
    [null, '', false, 'Com um produto, o aprendizado chega a quem começar a próxima.'],
  ])('ao finalizar: %#', (p, nota, cancelada, frase) => expect(destinyPhrase(p, nota, cancelada)).toBe(frase));
  it('no resumo do encerramento', () => expect([conta(), conta(0, false), null].map(destinyShort)).toEqual(['Insights de Conta', 'Para quem começar uma iniciativa em Conta', 'Só na mesa desta iniciativa']));
  it('rascunho sem o campo ou sem produto não perdeu nada', () => expect([undefined, null, 'e1', 'outro'].map((id) => isGone([conta()], id))).toEqual([false, false, false, true]));
});
