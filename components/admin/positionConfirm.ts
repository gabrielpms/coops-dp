import { plural } from '@/lib/format';
import { matchLevelIds, type PositionView } from '@/lib/positions';

/** O que perguntar antes de remover a posição, com o número de pessoas ligadas. */
export function removePositionText({ name, people = 0 }: Pick<PositionView, 'name' | 'people'>): string {
  if (!people) return `Remover a posição "${name}"? Os níveis e as descrições dela também saem.`;
  return `Remover a posição "${name}"? ${people} ${plural(people, 'pessoa fica', 'pessoas ficam')} sem posição e sem nível. Os níveis e as descrições da posição também saem.`;
}

/** O que perguntar antes de salvar sem níveis em que há gente, ou null. Quem saiu e voltou com o mesmo nome não conta: o servidor mantém o vínculo. */
export function dropLevelsText(before: PositionView['levels'], after: readonly { id?: string; name: string }[]): string | null {
  const kept = matchLevelIds(before, after);
  const gone = kept ? before.filter((l) => l.people && !kept.includes(l.id)) : [];
  if (!gone.length) return null;
  const names = new Intl.ListFormat('pt-BR').format(gone.map((l) => `"${l.name}"`)), people = gone.reduce((n, l) => n + (l.people ?? 0), 0);
  return `Salvar sem ${plural(gone.length, 'o nível', 'os níveis')} ${names}? ${people} ${plural(people, 'pessoa fica', 'pessoas ficam')} só com a posição, até um manager escolher outro nível.`;
}
