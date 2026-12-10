import { describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const boom = vi.hoisted(() => ({ err: null as any }));
vi.mock('@/lib/api/http', async (orig) => ({ ...(await orig<typeof import('@/lib/api/http')>()), requireUser: vi.fn(async () => ({ id: 'u1', role: 'MANAGER' })) }));
vi.mock('@/lib/db', () => ({ db: { mcpToken: { findMany: vi.fn(async () => { throw boom.err; }) } } }));

import { GET } from '@/app/api/me/integrations/mcp/route';

describe('/api/me/integrations/mcp quando o banco falha', () => {
  it('tabela inexistente (P2021) vira 503 com instrução clara, em JSON', async () => {
    boom.err = Object.assign(new Error('The table does not exist'), { code: 'P2021' });
    const r = await GET(new Request('http://x/api/me/integrations/mcp'));
    expect(r.status).toBe(503);
    const d = await r.json();
    expect(d.code).toBe('DB_NOT_READY');
    expect(d.error).toMatch(/prisma db push/);
  });
  it('qualquer outro erro vira 500 em JSON, sem vazar detalhes', async () => {
    boom.err = new Error('segredo interno');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await GET(new Request('http://x/api/me/integrations/mcp'));
    expect(r.status).toBe(500);
    expect(JSON.stringify(await r.json())).not.toMatch(/segredo/);
  });
});
