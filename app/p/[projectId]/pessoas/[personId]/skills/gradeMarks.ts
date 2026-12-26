/** Notas marcadas nesta tela que os dados do servidor ainda não trazem. Ficam por cima deles, na ordem em que foram dadas. */
export type GradeKind = 'self' | 'manager';
export type Mark = { n: number; skillId: string; kind: GradeKind; value: number; saved: boolean };
type Graded = { id: string; self: number; manager: number };

const same = (a: Mark, b: Mark) => a.skillId === b.skillId && a.kind === b.kind;

export const withMarks = <T extends Graded>(server: T[], marks: Mark[]): T[] =>
  marks.length ? server.map((s) => marks.reduce((x, m) => (m.skillId === s.id ? { ...x, [m.kind]: m.value } : x), s)) : server;

/**
 * Chegaram dados novos: tira as marcas que eles já refletem.
 * Se o valor não mudou em relação aos dados anteriores, a leitura pode ter sido feita antes de salvar, e a marca fica.
 * Se mudou para um valor que não veio daqui, alguém deu outra nota depois: vale a do servidor.
 */
export function settleMarks(marks: Mark[], before: Graded[], now: Graded[]): Mark[] {
  return marks.filter((m) => {
    const old = before.find((s) => s.id === m.skillId)?.[m.kind], cur = now.find((s) => s.id === m.skillId)?.[m.kind];
    const group = marks.filter((x) => same(x, m));
    const reflected = group.findLast((x) => x.saved && x.value === cur);
    if (reflected) return m.n > reflected.n;
    if (cur === old || group.some((x) => x.value === cur)) return true;
    const last = group.findLast((x) => x.saved);
    return !last || m.n > last.n;
  });
}
