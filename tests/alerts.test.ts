import { describe, expect, it } from 'vitest';
import { DISMISS_TTL, actionFor, groupAlerts, isDismissed, pillSummary, retriggerIds, sortAlerts, visibleAlerts, type Alert } from '@/lib/alerts/rules';

const mk = (o: Partial<Alert> & { id: string }): Alert => ({
  pages: ['time'], severity: 'warn', category: 'Time', icon: 'info', title: o.id, body: '', action: { label: 'Ver', key: 'open' }, resolver: 'manager', createdAt: 1000, ...o,
});
const NOW = 10 * DISMISS_TTL;

describe('avisos · regras', () => {
  it('01 ordena por gravidade e, no mesmo nível, pelo mais recente', () => {
    const l = sortAlerts([mk({ id: 'i', severity: 'info', createdAt: 9 }), mk({ id: 'w-old', createdAt: 1 }), mk({ id: 'b', severity: 'block', createdAt: 0 }), mk({ id: 'w-new', createdAt: 5 })]);
    expect(l.map((a) => a.id)).toEqual(['b', 'w-new', 'w-old', 'i']);
  });
  it('03 agrupa mesma causa e mesma ação, com a maior gravidade', () => {
    const l = groupAlerts([mk({ id: 'a', groupKey: 'g', severity: 'info', createdAt: 1 }), mk({ id: 'b', groupKey: 'g', severity: 'warn', createdAt: 7 }), mk({ id: 'c' })]);
    expect(l).toHaveLength(2);
    const g = l.find((a) => a.children)!;
    expect(g.severity).toBe('warn'); expect(g.createdAt).toBe(7); expect(g.children).toEqual(['a', 'b']); expect(g.title).toBe('2 time pedem a mesma ação');
  });
  it('03 ações diferentes não agrupam', () => {
    expect(groupAlerts([mk({ id: 'a', groupKey: 'g' }), mk({ id: 'b', groupKey: 'g', action: { label: 'x', key: 'other' } })])).toHaveLength(2);
  });
  it('04 bloqueio nunca é dispensado; dispensado volta em 7 dias', () => {
    expect(isDismissed(mk({ id: 'b', severity: 'block' }), { b: NOW }, NOW)).toBe(false);
    expect(isDismissed(mk({ id: 'w' }), { w: NOW - 1000 }, NOW)).toBe(true);
    expect(isDismissed(mk({ id: 'w' }), { w: NOW - DISMISS_TTL - 1 }, NOW)).toBe(false);
  });
  it('04 grupo só some se todos os filhos foram dispensados', () => {
    const g = groupAlerts([mk({ id: 'a', groupKey: 'g' }), mk({ id: 'b', groupKey: 'g' })])[0];
    expect(isDismissed(g, { a: NOW }, NOW)).toBe(false);
    expect(isDismissed(g, { a: NOW, b: NOW }, NOW)).toBe(true);
  });
  it('04 retrigger devolve só os dispensados com aquele trigger', () => {
    const l = [mk({ id: 'a', triggers: ['t'] }), mk({ id: 'b', triggers: ['t'] }), mk({ id: 'c' })];
    expect(retriggerIds(l, { a: 1, c: 1 }, 't')).toEqual(['a']);
  });
  it('05 IC vê "Avisar o manager" quando o manager resolve', () => {
    const a = mk({ id: 'x' });
    expect(actionFor(a, 'member')).toEqual({ label: 'Avisar o manager', key: 'notify-manager:x' });
    expect(actionFor(a, 'manager')).toEqual(a.action);
    expect(actionFor(mk({ id: 'y', resolver: 'self' }), 'member')).toEqual({ label: 'Ver', key: 'open' });
  });
  it('pipeline e pill: no máximo 5 pontos e "+N"', () => {
    const all = Array.from({ length: 7 }, (_, i) => mk({ id: `a${i}`, createdAt: i }));
    const v = visibleAlerts(all, { dismissed: { a0: NOW }, now: NOW });
    expect(v).toHaveLength(6);
    expect(pillSummary(v)).toMatchObject({ count: 6, top: 'warn', more: 1 });
    expect(pillSummary(v).dots).toHaveLength(5);
    expect(pillSummary([])).toMatchObject({ count: 0, top: null });
  });
});
