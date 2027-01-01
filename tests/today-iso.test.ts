import { expect, it } from 'vitest';
import { todayIso } from '@/components/person/todayIso';

it('a data padrão de um registro é o dia em Brasília', () => {
  expect(todayIso(new Date('2027-02-01T01:00:00Z'))).toBe('2027-01-31'); // 22h do último dia do mês
  expect(todayIso(new Date('2027-02-01T02:59:59Z'))).toBe('2027-01-31');
  expect(todayIso(new Date('2027-02-01T03:00:00Z'))).toBe('2027-02-01');
});
