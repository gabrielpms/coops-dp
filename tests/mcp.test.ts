import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

// Banco em memória só com o que o MCP usa.
const store = vi.hoisted(() => ({ runs: [] as any[], init: { id: 'i1', projectId: 'p1', product: 'Checkout', problem: 'Abandono', tableOpenedAt: new Date(), closedAt: null as Date | null, moment: null as number | null }, off: [] as string[], members: ['u1', 'u2'] }));
const sees = vi.hoisted(() => (where: any) => store.members.includes(where.project.OR[0].ownerId)); // where.project vem de accessibleWhere
vi.mock('@/lib/db', () => ({
  db: {
    initiative: { findFirst: vi.fn(async ({ where }: any) => (sees(where) ? store.init : null)), findMany: vi.fn(async ({ where }: any) => (sees(where) ? [{ ...store.init, project: { name: 'Banco X' }, _count: { attachments: 1 } }] : [])), update: vi.fn(async ({ data }: any) => { Object.assign(store.init, data); }) },
    attachment: { findFirst: vi.fn(async ({ where }: any) => (sees(where.initiative) ? { id: 'a1', key: 'k', name: 'dados.csv', mime: 'text/csv', size: 10 } : null)) },
    project: { findUnique: vi.fn(async () => ({ owner: { anthropicSkillsOff: store.off } })) },
    agentRun: {
      findFirst: vi.fn(async ({ where }: any) => store.runs.filter((r) => !where.status || where.status.in.includes(r.status)).at(-1) ?? null),
      findUniqueOrThrow: vi.fn(async () => store.runs.at(-1)),
      create: vi.fn(async ({ data }: any) => { const r = { id: 'r1', createdAt: new Date(), updatedAt: new Date(), tokensIn: 0, tokensOut: 0, error: null, ...data }; store.runs.push(r); return r; }),
      updateMany: vi.fn(async ({ data }: any) => { Object.assign(store.runs.at(-1), data, { updatedAt: new Date() }); return { count: 1 }; }),
    },
    $transaction: async (fn: any) => fn((await import('@/lib/db')).db),
  },
}));
vi.mock('@/lib/agent/context', async (orig) => ({
  ...(await orig<typeof import('@/lib/agent/context')>()),
  loadRunInput: vi.fn(async () => ({
    initiative: { product: 'Checkout', problem: 'Abandono', need: 'Reduzir abandono' },
    project: { name: 'Banco X', segment: 'Finanças', strategy: '', indicators: ['Conversão'], competitors: [] },
    cards: [], doubts: [],
    attachments: [{ id: 'a1', kind: 'FLUXO', name: 'fluxo.png', mime: 'image/png', size: 10, material: 'tela' }],
  })),
}));

import { handleRpc, TOOLS } from '@/lib/mcp/server';
import { bearerOf } from '@/lib/mcp/token';

const manager: any = { id: 'u1', role: 'MANAGER' };
const ic: any = { id: 'u2', role: 'IC' };
const call = async (name: string, args: object, user = manager) => {
  const r: any = await handleRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, user);
  return { isError: !!r.result?.isError, text: r.result?.content?.[0]?.text as string, raw: r };
};
const heur = { score: 62, resumo: 'ok', achados: [] };
const metr = { coreAction: 'Pagar', confirmada: false, pontos: [], lacunas: [] };
const estr = { score: 70, problema: { veredito: 'PARCIAL', justificativa: 'j' }, gaps: [], cenarios: [], horizontes: { h1: '', h2: '', h3: '' }, dicas: { quick: [], estruturantes: [] }, provocacoes: [] };
const cons = { resumo: 'Resumo', scoreUsabilidade: 62, scoreEstrategico: 70, coreAction: 'Pagar', maiorRisco: 'r', recomendacao: 'x', prioridades: [], proximosPassos: [], momento: 2, motivoMomento: 'faltam dados', ferramentas: ['inventada'] };
const route = { tipoMaterial: 'telas', frentes: ['heuristica', 'metricas', 'estrategia'], coreAction: 'Pagar', suposicoes: [], justificativa: 'j' };

beforeEach(() => { store.runs.length = 0; store.off = []; store.init.moment = null; store.init.tableOpenedAt = new Date(); store.init.closedAt = null; });

describe('protocolo MCP', () => {
  it('initialize responde com a versão pedida e anuncia tools', async () => {
    const r: any = await handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, manager);
    expect(r.result.protocolVersion).toBe('2025-06-18');
    expect(r.result.capabilities.tools).toBeDefined();
  });
  it('versão desconhecida cai na mais nova suportada; notificação não tem resposta', async () => {
    const r: any = await handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } }, manager);
    expect(r.result.protocolVersion).toBe('2025-11-25');
    expect(await handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, manager)).toBeNull();
  });
  it('tools/list expõe as 5 ferramentas', async () => {
    const r: any = await handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, manager);
    expect(r.result.tools.map((t: any) => t.name)).toEqual(TOOLS.map((t) => t.name));
    expect(r.result.tools).toHaveLength(5);
    // sem isto o Claude Code corta o briefing, que leva a skill inteira
    for (const t of r.result.tools) expect(t._meta?.['anthropic/maxResultSizeChars'] ?? null).toBe(['obter_briefing', 'obter_referencia', 'enviar_resultado'].includes(t.name) ? 200_000 : null);
  });
  it('método e ferramenta desconhecidos viram erro JSON-RPC', async () => {
    expect((await handleRpc({ jsonrpc: '2.0', id: 3, method: 'x/y' }, manager) as any).error.code).toBe(-32601);
    expect((await handleRpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'nada' } }, manager) as any).error.code).toBe(-32602);
  });
  it('lê o token do cabeçalho Authorization', () => {
    expect(bearerOf(new Request('http://x', { headers: { authorization: 'Bearer coops_mcp_abc' } }))).toBe('coops_mcp_abc');
    expect(bearerOf(new Request('http://x'))).toBeNull();
  });
});

describe('fluxo da análise pelo MCP', () => {
  it('o IC do projeto lista, abre a análise, envia resultado e lê anexo', async () => {
    expect((await call('listar_iniciativas', {}, ic)).text).toMatch(/Checkout/);
    expect((await call('obter_briefing', { iniciativaId: 'i1' }, ic)).text).toMatch(/PASSO ATUAL: rotear/);
    expect(store.runs[0].createdById).toBe('u2');
    expect((await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route }, ic)).text).toMatch(/PASSO ATUAL: heuristica/);
    expect((await call('obter_anexo', { anexoId: 'a1' }, ic)).text).toMatch(/dados\.csv/); // achou o arquivo; o tipo é que não dá para exibir
  });
  it('pessoa de fora do projeto não vê nem altera nada, em qualquer papel', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    for (const out of [{ id: 'x', role: 'IC' }, { id: 'x', role: 'MANAGER' }] as any[]) {
      expect((await call('listar_iniciativas', {}, out)).text).toBe('Nenhuma iniciativa aberta nos seus projetos.');
      for (const r of [await call('obter_briefing', { iniciativaId: 'i1', recomecar: true }, out), await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route }, out), await call('obter_anexo', { anexoId: 'a1' }, out)]) {
        expect(r.isError).toBe(true);
        expect(r.text).toMatch(/não encontrad[oa]/);
      }
    }
    expect(store.runs).toHaveLength(1);
    expect(store.runs[0].state.steps[0].status).not.toBe('DONE');
  });
  it('exige a mesa aberta', async () => {
    store.init.tableOpenedAt = null as any;
    expect((await call('obter_briefing', { iniciativaId: 'i1' })).text).toMatch(/mesa/);
  });
  it('o primeiro briefing é o roteamento, com a skill, o contexto e o formato', async () => {
    const r = await call('obter_briefing', { iniciativaId: 'i1' });
    expect(r.isError).toBe(false);
    expect(r.text).toMatch(/PASSO ATUAL: rotear/);
    expect(r.text).toMatch(/SKILL "analise-integrada-de-material"/);
    expect(r.text).toMatch(/INICIATIVA: Checkout/);
    expect(r.text).toMatch(/enviar_resultado/);
    expect(store.runs[0].source).toBe('MCP');
  });
  it('percorre rotear → frentes → consolidar e fecha a iniciativa no momento', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    let r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route });
    expect(r.text).toMatch(/PASSO ATUAL: heuristica/);
    expect(r.text).toMatch(/Tela 1 · id a1/); // a frente de telas lista os anexos
    expect(r.text).toMatch(/SKILL "screen-ia-usability-review"/);
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'heuristica', resultado: heur });
    expect(r.text).toMatch(/PASSO ATUAL: metricas/);
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'metricas', resultado: metr });
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'estrategia', resultado: estr });
    expect(r.text).toMatch(/PASSO ATUAL: consolidar/);
    expect(r.text).toMatch(/RESULTADOS DAS FRENTES/);
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'consolidar', resultado: cons });
    expect(r.text).toMatch(/Análise concluída/);
    expect(store.runs[0].status).toBe('DONE');
    expect(store.init.moment).toBe(2);
    // ferramenta inventada sai; o catálogo do momento completa de 4 a 6
    const fer = store.runs[0].state.results.consolidar.ferramentas as string[];
    expect(fer).not.toContain('inventada');
    expect(fer.length).toBeGreaterThanOrEqual(4);
  });
  it('recusa passo fora de ordem e formato inválido, sem avançar', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    let r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'estrategia', resultado: estr });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/passo atual é "rotear"/);
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: { frentes: [] } });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/validação/);
    expect(store.runs[0].state.steps.filter((s: any) => s.status === 'DONE')).toHaveLength(0);
  });
  it('texto acima do limite é recusado com o campo, o tamanho e o limite; o passo não avança e a correção passa', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route });
    const achado = { titulo: 't', descricao: 'd' };
    let r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'heuristica', resultado: { ...heur, resumo: 'a'.repeat(1700), achados: [achado, { ...achado, titulo: 'b'.repeat(161) }] } });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('- resumo: tem 1700 caracteres e o limite é 1600');
    expect(r.text).toContain('- achados.1.titulo: tem 161 caracteres e o limite é 160');
    expect(store.runs[0].state.results.heuristica).toBeUndefined();
    expect(store.runs[0].state.steps.find((s: any) => s.id === 'heuristica').status).not.toBe('DONE');
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'heuristica', resultado: { ...heur, resumo: 'a'.repeat(1600) } });
    expect(r.text).toMatch(/PASSO ATUAL: metricas/);
    expect(store.runs[0].state.results.heuristica.resumo).toBe('a'.repeat(1600));
  });
  it('a recusa com muitos campos lista os primeiros 40 e diz quantos faltam', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route });
    const r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'heuristica', resultado: { ...heur, achados: Array(50).fill({ titulo: 'b'.repeat(161), descricao: 'd' }) } });
    expect(r.text.match(/^- achados/gm)).toHaveLength(40);
    expect(r.text).toMatch(/mais 11 campo/);
  });
  it('sem motivo do momento, guarda o resumo inteiro', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    for (const [passo, resultado] of [['rotear', { ...route, frentes: ['estrategia'] }], ['estrategia', estr], ['consolidar', { ...cons, resumo: 'c'.repeat(900), motivoMomento: '' }]] as const) await call('enviar_resultado', { iniciativaId: 'i1', passo, resultado });
    expect((store.init as any).momentReason).toBe('c'.repeat(900));
  });
  it('o roteamento lista as telas com id, e o briefing da heurística fica abaixo de 30 mil caracteres, sem a página modelo', async () => {
    let r = await call('obter_briefing', { iniciativaId: 'i1' });
    expect(r.text).toMatch(/Tela 1 · id a1 · fluxo\.png/);
    r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route });
    expect(r.text.length).toBeLessThan(30_000);
    expect(r.text).not.toMatch(/<!DOCTYPE|template\.html/);
    expect(r.text).toMatch(/# 5\. Score de qualidade/);
  });
  it('aceita o resultado como texto JSON', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    const r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: JSON.stringify(route) });
    expect(r.isError).toBe(false);
  });
  it('respeita as configurações do dono: sem orquestrador o roteamento é por regra, e frente desligada não roda', async () => {
    store.off = ['integrada', 'metricas'];
    const r = await call('obter_briefing', { iniciativaId: 'i1' });
    expect(r.text).toMatch(/PASSO ATUAL: heuristica/); // o roteamento já foi resolvido pela regra
    const steps = store.runs[0].state.steps.map((s: any) => s.id);
    expect(steps).toEqual(['rotear', 'heuristica', 'estrategia', 'consolidar']);
    expect(r.text).not.toMatch(/SKILL "analise-integrada/);
  });
  it('todas as frentes desligadas bloqueia a análise', async () => {
    store.off = ['heuristica', 'metricas', 'estrategia'];
    const r = await call('obter_briefing', { iniciativaId: 'i1' });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/desligadas/);
  });
  const finish = async () => {
    for (const [passo, resultado] of [['rotear', route], ['heuristica', heur], ['metricas', metr], ['estrategia', estr], ['consolidar', cons]] as const) await call('enviar_resultado', { iniciativaId: 'i1', passo, resultado });
  };
  it('a análise descartada por um recomeço não volta depois que a nova termina', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    await call('obter_briefing', { iniciativaId: 'i1', recomecar: true });
    expect(store.runs).toHaveLength(2);
    await finish();
    expect(store.runs.map((r) => r.status)).toEqual(['RUNNING', 'DONE']);
    expect((await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route })).isError).toBe(true);
  });
  it('concluída, só abre outra análise com recomecar', async () => {
    await call('obter_briefing', { iniciativaId: 'i1' });
    await finish();
    expect((await call('obter_briefing', { iniciativaId: 'i1' })).text).toMatch(/já foi concluída/);
    expect(store.runs).toHaveLength(1);
    expect((await call('obter_briefing', { iniciativaId: 'i1', recomecar: true })).text).toMatch(/PASSO ATUAL: rotear/);
  });
  it('iniciativa encerrada não é analisada', async () => {
    store.init.closedAt = new Date();
    expect((await call('obter_briefing', { iniciativaId: 'i1' })).text).toMatch(/encerrada/);
    expect(store.runs).toHaveLength(0);
  });
  it('sem análise em andamento, enviar_resultado orienta a chamar obter_briefing', async () => {
    const r = await call('enviar_resultado', { iniciativaId: 'i1', passo: 'rotear', resultado: route });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/obter_briefing/);
  });
});
