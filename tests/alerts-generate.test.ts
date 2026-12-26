import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const s = vi.hoisted(() => ({ off: [] as string[], tokens: 0, error: null as unknown }));
vi.mock('@/lib/db', () => ({
  db: {
    project: { findUnique: vi.fn(async () => ({ createdAt: new Date(0), ownerId: 'u1', owner: { name: 'Dona', anthropicSkillsOff: s.off, figmaToken: null }, _count: { skills: 1 }, invites: [] })) },
    mcpToken: { count: vi.fn(async () => { if (s.error) throw s.error; return s.tokens; }) },
  },
}));

import { projectAlerts } from '@/lib/alerts/generate';

const manager = { id: 'u1', role: 'MANAGER' as const };
const ic = { id: 'u2', role: 'IC' as const };
const analysis = async (viewer: { id: string; role: 'IC' | 'MANAGER' } = manager) => (await projectAlerts('p1', viewer)).filter((a) => a.triggers?.includes('run-analysis'));
beforeEach(() => { s.off = []; s.tokens = 0; s.error = null; });

describe('avisos · análise das iniciativas', () => {
  it('não exige a chave da Anthropic: com o Claude conectado não há aviso', async () => {
    s.tokens = 1;
    expect(await analysis()).toEqual([]);
  });
  it('sem conexão, IC e manager são convidados a conectar o próprio Claude, sem bloqueio', async () => {
    for (const viewer of [manager, ic]) {
      const [a, ...rest] = await analysis(viewer);
      expect(rest).toEqual([]);
      expect(a).toMatchObject({ id: 'integration:claude', severity: 'warn', resolver: 'self' });
    }
  });
  it('o IC com o próprio Claude conectado não recebe o convite', async () => {
    s.tokens = 1;
    expect(await analysis(ic)).toEqual([]);
  });
  it('todas as frentes desligadas bloqueiam a análise para todos', async () => {
    s.off = ['heuristica', 'metricas', 'estrategia']; s.tokens = 1;
    expect(await analysis()).toMatchObject([{ id: 'integration:fronts', severity: 'block' }]);
    expect(await analysis(ic)).toHaveLength(1);
  });
  it('banco sem as tabelas do MCP não derruba os outros avisos; outro erro aparece', async () => {
    s.error = { code: 'P2021' };
    expect((await projectAlerts('p1', manager)).map((a) => a.id)).toEqual(['integration:claude', 'integration:figma']);
    s.error = new Error('banco fora');
    await expect(projectAlerts('p1', manager)).rejects.toThrow('banco fora');
  });
});
