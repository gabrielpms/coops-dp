import { describe, expect, it } from 'vitest';
import { isLow, settleSent, withSent, type Sent } from '@/app/p/[projectId]/pessoas/[personId]/skills/sentSuggestions';
import { settleMarks, withMarks, type Mark } from '@/app/p/[projectId]/pessoas/[personId]/skills/gradeMarks';

const srv = (self: number, manager = 0) => [{ id: 'a', self, manager }];
const mark = (n: number, value: number, saved: boolean, kind: Mark['kind'] = 'self'): Mark => ({ n, skillId: 'a', kind, value, saved });
const after = (marks: Mark[], before: number, now: number) => withMarks(srv(now), settleMarks(marks, srv(before), srv(now)))[0].self;

describe('notas de skill ainda não trazidas pelo servidor', () => {
  it.each([
    ['envio em andamento, leitura antiga', [mark(1, 4, false)], 0, 0, 4],
    ['já salva, leitura feita antes', [mark(1, 4, true)], 0, 0, 4],
    ['duas notas salvas, leitura entre elas', [mark(1, 4, true), mark(2, 5, true)], 3, 4, 5],
    ['nota nova em andamento, leitura traz a anterior', [mark(1, 4, false), mark(2, 5, true)], 3, 4, 5],
    ['apagada, leitura antiga', [mark(1, 0, true)], 3, 3, 0],
    ['outra pessoa deu outra nota depois', [mark(1, 4, true)], 3, 2, 2],
    ['outra pessoa deu nota, mas a minha ainda está indo', [mark(1, 4, false)], 3, 2, 4],
  ])('%s', (_, marks, before, now, shown) => expect(after(marks, before, now)).toBe(shown));

  it('o que o servidor já traz sai da lista, e a outra nota da mesma skill não é tocada', () => {
    const mgr = mark(2, 5, false, 'manager');
    expect(settleMarks([mark(1, 4, true), mgr], srv(0), srv(4))).toEqual([mgr]);
  });
  it('desfazer uma nota mantém a anterior e os dados novos', () => {
    const marks = [mark(1, 4, true), mark(2, 5, false)];
    expect(withMarks(srv(0, 3), marks.filter((m) => m.n !== 2))).toEqual(srv(4, 3));
  });
});

describe('sugestões enviadas ainda não trazidas pelo servidor', () => {
  const p = (id: string, skillId = 'a'): Sent => ({ id, skillId, title: id, authorName: 'Ana', isMine: true });
  const skills = (...ids: string[]) => [{ id: 'a', pending: ids.map((id) => p(id)) }, { id: 'b', pending: [] }];
  const ids = (list: { pending: { id: string }[] }[]) => list.map((s) => s.pending.map((x) => x.id));
  it('entram na skill certa, antes das que já esperavam, e não se repetem', () => {
    expect(ids(withSent(skills('velha'), [p('nova'), p('outra', 'b')]))).toEqual([['nova', 'velha'], ['outra']]);
    expect(ids(withSent(skills('nova', 'velha'), [p('nova')]))).toEqual([['nova', 'velha'], []]);
  });
  it('ficam até o servidor trazer; depois, respondida, some', () => {
    expect(settleSent([p('nova')], skills('velha'))).toHaveLength(1);
    const left = settleSent([p('nova')], skills('nova'));
    expect(ids(withSent(skills(), left))).toEqual([[], []]);
  });
  it('o convite vale para a nota 1 ou 2 do manager', () => expect([0, 1, 2, 3, 4, 5].filter(isLow)).toEqual([1, 2]));
});
