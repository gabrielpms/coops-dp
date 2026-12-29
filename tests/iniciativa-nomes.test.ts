import { describe, expect, it } from 'vitest';
import { teamLine } from '@/components/initiative/teamLine';

describe('quem está na mesa, em uma linha', () => {
  it.each([
    [[], ''], [['Ana Reis'], 'Ana'], [['Ana Reis', 'Bruno Sá'], 'Ana e Bruno'], [['Ana Reis', 'Bruno Sá', 'Caio', 'Duda'], 'Ana, Bruno e mais 2'],
    [['Ana Reis', 'Ana Souza'], 'Ana R. e Ana S.'], [['Ana Reis', 'Bruno Sá', 'Ána Souza'], 'Ana R., Bruno e mais 1'],
    [['Ana', 'Ana Souza'], 'Ana e Ana S.'], [['Ana Maria Reis', 'Ana Rocha'], 'Ana Maria Reis e Ana Rocha'],
  ])('%j', (names, line) => { expect(teamLine(names)).toBe(line); });
});
