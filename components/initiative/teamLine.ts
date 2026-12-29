import { firstName } from '@/lib/format';

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Primeiros nomes; os repetidos ganham a inicial do sobrenome ("Ana R.") e, se ainda assim repetirem, o nome inteiro. */
export function shortNames(names: string[]): string[] {
  const unique = (list: string[], i: number) => list.filter((x) => plain(x) === plain(list[i])).length === 1;
  const first = names.map(firstName);
  const withInitial = names.map((n, i) => { const last = n.trim().split(/\s+/).slice(1).at(-1); return last ? `${first[i]} ${[...last][0].toUpperCase()}.` : first[i]; });
  return names.map((n, i) => (unique(first, i) ? first[i] : unique(withInitial, i) ? withInitial[i] : n.trim()));
}

/** "Ana", "Ana e Bruno", "Ana, Bruno e mais 2". */
export function teamLine(names: string[]): string {
  const [a, b, ...rest] = shortNames(names);
  return rest.length ? `${a}, ${b} e mais ${rest.length}` : [a, b].filter(Boolean).join(' e ');
}
