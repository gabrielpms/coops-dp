import { describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);
const user = { id: 'u1', role: 'MANAGER' };
vi.mock('@/lib/mcp/token', async (orig) => ({ ...(await orig<typeof import('@/lib/mcp/token')>()), userForToken: vi.fn(async (t: string | null) => (t === 'coops_mcp_ok' ? user : null)) }));
vi.mock('@/lib/mcp/runs', () => ({ listInitiatives: vi.fn(async () => []), nextBriefing: vi.fn(), submitStep: vi.fn(), attachmentFor: vi.fn() }));

import { DELETE, GET, POST } from '@/app/api/mcp/route';

const req = (body: unknown, token?: string) => new Request('http://x/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) });

describe('/api/mcp', () => {
  it('sem token ou com token inválido responde 401 com WWW-Authenticate', async () => {
    for (const t of [undefined, 'coops_mcp_errado']) {
      const r = await POST(req({ jsonrpc: '2.0', id: 1, method: 'ping' }, t));
      expect(r.status).toBe(401);
      expect(r.headers.get('www-authenticate')).toMatch(/Bearer/);
      // o texto serve para o IC e para o manager
      expect((await r.json()).error.message).toMatch(/Meus dados › Seu Claude.*Administração › Integrações/);
    }
  });
  it('com token válido responde o JSON-RPC', async () => {
    const r = await POST(req({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, 'coops_mcp_ok'));
    expect(r.status).toBe(200);
    expect((await r.json()).result.tools.map((t: any) => t.name)).toContain('enviar_resultado');
  });
  it('notificação devolve 202 sem corpo; lote devolve lista', async () => {
    expect((await POST(req({ jsonrpc: '2.0', method: 'notifications/initialized' }, 'coops_mcp_ok'))).status).toBe(202);
    const r = await POST(req([{ jsonrpc: '2.0', id: 1, method: 'ping' }, { jsonrpc: '2.0', id: 2, method: 'ping' }], 'coops_mcp_ok'));
    expect(await r.json()).toHaveLength(2);
  });
  it('JSON quebrado e lote vazio são 400; GET e DELETE são 405', async () => {
    expect((await POST(req('{nope', 'coops_mcp_ok'))).status).toBe(400);
    expect((await POST(req([], 'coops_mcp_ok'))).status).toBe(400);
    expect(GET().status).toBe(405);
    expect(DELETE().status).toBe(405);
  });
});
