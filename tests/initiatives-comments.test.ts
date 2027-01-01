import { beforeEach, describe, expect, it, vi } from 'vitest';

// Totais de comentários da lista. A rota real roda contra um banco falso com dois projetos: p1, de `ic` e `mgr`, e p2, de outra pessoa.
const s = vi.hoisted(() => ({
  user: null as any, counted: 0,
  members: { p1: ['ic', 'mgr'], p2: ['outra'] } as Record<string, string[]>,
  comments: [
    { initiativeId: 'i1', projectId: 'p1', thread: 'INICIATIVA' }, { initiativeId: 'i1', projectId: 'p1', thread: 'CONTEXTO:IMPACTO' }, { initiativeId: 'i1', projectId: 'p1', thread: 'CAMINHO:r1' },
    { initiativeId: 'i2', projectId: 'p1', thread: 'INICIATIVA' }, { initiativeId: 'i9', projectId: 'p2', thread: 'INICIATIVA' },
  ],
}));
vi.mock('@/lib/session', () => ({ sessionUser: async () => s.user }));
vi.mock('@/lib/db', () => ({ db: {
  project: { findFirst: async ({ where }: any) => (s.members[where.id]?.includes(where.OR[0].ownerId) ? { id: where.id } : null) }, // OR vem de accessibleWhere
  initiativeComment: { groupBy: async ({ by, where }: any) => {
    s.counted++;
    expect(by).toEqual(['initiativeId']);
    const n = new Map<string, number>();
    for (const c of s.comments) if (!where?.initiative?.projectId || c.projectId === where.initiative.projectId) n.set(c.initiativeId, (n.get(c.initiativeId) ?? 0) + 1);
    return [...n].map(([initiativeId, _all]) => ({ initiativeId, _count: { _all } }));
  } },
} }));

import { GET } from '@/app/api/projects/[id]/initiatives/comments/route';

const get = (id: string) => GET(new Request('http://x/api'), { params: Promise.resolve({ id }) });
beforeEach(() => { s.user = null; s.counted = 0; });

describe('totais de comentários das iniciativas', () => {
  it('sem sessão, 401, sem contar nada', async () => {
    expect((await get('p1')).status).toBe(401);
    expect(s.counted).toBe(0);
  });
  it('projeto de outra pessoa ou que não existe, 404, também para manager', async () => {
    for (const role of ['IC', 'MANAGER']) for (const id of ['p2', 'nao-existe']) {
      s.user = { id: 'ic', role };
      expect((await get(id)).status).toBe(404);
    }
    expect(s.counted).toBe(0);
  });
  it('IC e manager recebem os mesmos totais: todas as conversas, só deste projeto', async () => {
    for (const u of [{ id: 'ic', role: 'IC' }, { id: 'mgr', role: 'MANAGER' }]) {
      s.user = u;
      const r = await get('p1');
      expect(r.status).toBe(200);
      expect(await r.json()).toEqual({ counts: { i1: 3, i2: 1 } });
    }
  });
});
