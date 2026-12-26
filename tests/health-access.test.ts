import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/db', () => ({ db: {} }));
import { pickLeader } from '@/lib/healthAccess';

const ana = { id: 'p-ana', userId: 'u-ana' }, owner = { id: 'u-dona', name: 'Dona' };
const lead = (id: string, o: { userId?: string | null; off?: boolean; gone?: boolean } = {}) => ({ leadership: { deletedAt: o.off ? new Date() : null, person: { id: `p-${id}`, name: id, userId: o.userId === undefined ? `u-${id}` : o.userId, deletedAt: o.gone ? new Date() : null } } });

describe('quem vê a saúde de uma pessoa', () => {
  it('a liderança direta vem antes da do squad e de quem criou o projeto', () => {
    expect(pickLeader(ana, [lead('Bia')], [lead('Caio')], owner)).toEqual({ name: 'Bia', userId: 'u-Bia' });
    expect(pickLeader(ana, [], [lead('Caio')], owner)).toEqual({ name: 'Caio', userId: 'u-Caio' });
    expect(pickLeader(ana, [], [], owner)).toEqual({ name: 'Dona', userId: 'u-dona' });
  });
  it('liderança encerrada ou pessoa removida não conta', () => {
    expect(pickLeader(ana, [lead('Bia', { off: true })], [lead('Caio', { gone: true })], owner)?.userId).toBe('u-dona');
  });
  it('a liderança sem conta não passa a vez para mais ninguém', () => {
    expect(pickLeader(ana, [lead('Bia', { userId: null })], [], owner)).toEqual({ name: 'Bia', userId: null });
  });
  it('ninguém é liderança de si mesmo, e quem criou o projeto sem liderança só tem a si', () => {
    expect(pickLeader(ana, [], [lead('ana')], owner)?.userId).toBe('u-dona');
    expect(pickLeader({ id: 'p-dona', userId: 'u-dona' }, [], [lead('dona')], owner)).toBeNull();
  });
});
