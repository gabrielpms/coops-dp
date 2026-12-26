import { describe, expect, it } from 'vitest';
import { ago } from '../lib/format';

const now = new Date(2026, 11, 26, 15, 0);
const at = (...a: [number, number, number, number, number]) => ago(new Date(...a).toISOString(), now);

describe('ago', () => {
  it('segue os textos da especificação', () => {
    expect(at(2026, 11, 26, 15, 0)).toBe('agora');
    expect(at(2026, 11, 26, 15, 3)).toBe('agora'); // relógio do servidor adiantado
    expect(at(2026, 11, 26, 14, 55)).toBe('há 5 min');
    expect(at(2026, 11, 26, 12, 0)).toBe('há 3 h');
    expect(at(2026, 11, 25, 15, 1)).toBe('há 23 h');
    expect(at(2026, 11, 25, 14, 0)).toBe('ontem');
    expect(at(2026, 11, 23, 9, 0)).toBe('há 3 dias');
    expect(at(2026, 11, 20, 9, 0)).toBe('há 6 dias');
    expect(at(2026, 11, 12, 9, 0)).toBe('12 dez');
  });
});
