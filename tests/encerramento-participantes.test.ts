import { describe, expect, it } from 'vitest';
import { mergePeople } from '@/components/initiative/CloseDeck';

describe('rascunho do encerramento e quem está na mesa', () => {
  it('entra quem entrou, sai quem saiu, e fica o que a pessoa marcou ou desmarcou', () => {
    expect(mergePeople(['ana', 'caio'], ['ana', 'bruno'], ['ana', 'bruno'])).toEqual(['ana', 'caio']); // Caio entrou, Bruno saiu
    expect(mergePeople(['ana', 'bruno', 'caio'], ['ana', 'bruno'], ['ana', 'duda'])).toEqual(['ana', 'caio', 'duda']); // tinha tirado Bruno e posto Duda
    expect(mergePeople(['ana'], ['ana'], [])).toEqual([]);
    expect(mergePeople(['ana'], ['bruno'], ['bruno', 'ana'])).toEqual(['ana']); // sem repetir
  });
});
