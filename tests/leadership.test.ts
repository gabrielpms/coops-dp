import { describe, expect, it } from 'vitest';
import { isLeader } from '@/lib/leadership';

describe('coroa de liderança', () => {
  it('aparece para manager e para quem tem liderança ativa', () => {
    expect(isLeader({ user: { role: 'MANAGER' }, leads: null })).toBe(true);
    expect(isLeader({ user: null, leads: { deletedAt: null } })).toBe(true);
  });
  it('não aparece para IC, pessoa sem conta ou liderança removida', () => {
    expect(isLeader({ user: { role: 'IC' }, leads: null })).toBe(false);
    expect(isLeader({ user: null, leads: null })).toBe(false);
    expect(isLeader({ user: { role: 'IC' }, leads: { deletedAt: new Date() } })).toBe(false);
  });
});
