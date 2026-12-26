import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SESSION_SECRET = 'a'.repeat(40);

const store = vi.hoisted(() => ({ run: null as any, init: null as any, off: [] as string[], saved: null as any }));
vi.mock('@/lib/db', () => ({
  db: {
    initiative: { findFirst: vi.fn(async () => store.init) },
    project: { findUnique: vi.fn(async () => ({ owner: { anthropicSkillsOff: store.off } })) },
    agentRun: { findFirst: vi.fn(async () => store.run), findUniqueOrThrow: vi.fn(async () => store.run) },
    user: { update: vi.fn(async ({ data }: any) => { store.saved = data.anthropicSkills; return { ...user, ...data }; }) },
  },
}));
vi.mock('@/lib/api/http', async (orig) => ({ ...(await orig<typeof import('@/lib/api/http')>()), requireUser: vi.fn(async () => user) }));

import { POST } from '@/app/api/me/integrations/anthropic/skills/route';
import { ENGINE_SKILLS } from '@/lib/agent/catalog';
import { readSkill, skillStatuses } from '@/lib/agent/catalog.server';
import { MAX_SECTIONS, missingReferences, readReference, splitSections } from '@/lib/agent/references';
import { handleRpc } from '@/lib/mcp/server';
import { sealSecret } from '@/lib/secret';

const user: any = { id: 'u1', role: 'MANAGER', anthropicKey: sealSecret('sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789'), anthropicModel: null, anthropicSkills: null, anthropicSkillsOff: [] };
const HEUR = 'screen-ia-usability-review';
const ESTR = 'estrategia-jungle';

// Skills sintéticas em disco: os testes não dependem dos textos reais.
const real = process.cwd();
let root = '';
const put = (file: string, content: string) => { const f = path.join(root, 'skills', file); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, content); };
const SMALL = '# Pequeno\n\n## Um\ntexto curto';
const BIG = `# Livro\nabertura\n${[1, 2, 3].map((n) => `\n## Capítulo ${n}: tema ${n}\n${String(n).repeat(25_000)}\n`).join('')}`;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'coops-skills-'));
  for (const s of ENGINE_SKILLS) put(`${s.dir}/SKILL.md`, `---\nname: "${s.dir}"\n---\nmétodo`);
  put(`${HEUR}/SKILL.md`, 'Leia `references/livro.md` e `references/resumo.md`.');
  put(`${HEUR}/references/resumo.md`, SMALL);
  put(`${HEUR}/references/livro.md`, BIG);
  put(`${HEUR}/references/rascunho.txt`, 'não é md');
  vi.spyOn(process, 'cwd').mockReturnValue(root);
  store.init = { id: 'i1', projectId: 'p1', product: 'Checkout', tableOpenedAt: new Date(), closedAt: null };
  store.off = []; store.saved = null;
  at('heuristica');
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); rmSync(root, { recursive: true, force: true }); });

/** Deixa a análise parada no passo pedido. */
function at(stepId: string, status = 'RUNNING') {
  const input = {
    initiative: { product: 'Checkout', problem: 'Abandono', need: '' }, project: { name: 'X', segment: '', strategy: '', indicators: [], competitors: [] }, cards: [], doubts: [],
    attachments: [{ id: 'a1', kind: 'FLUXO', name: 'fluxo.png', mime: 'image/png', size: 10, material: 'tela' }],
  };
  store.run = { id: 'r1', initiativeId: 'i1', source: 'MCP', status, createdAt: new Date(), updatedAt: new Date(), tokensIn: 0, tokensOut: 0, error: null, input, state: { steps: [{ id: stepId, status: status === 'DONE' ? 'DONE' : 'PENDING' }], results: {} } };
}
const call = async (name: string, args: object, who = user) => {
  const r: any = await handleRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { iniciativaId: 'i1', ...args } } }, who);
  return { isError: !!r.result?.isError, text: r.result?.content?.[0]?.text as string };
};
const ler = (arquivo: string, secoes?: unknown, who = user) => call('obter_referencia', { arquivo, ...(secoes !== undefined ? { secoes } : {}) }, who);
const cap = (arquivo: string, capitulos: unknown, secoes?: unknown) => call('obter_referencia', { arquivo, capitulos, ...(secoes !== undefined ? { secoes } : {}) });

describe('readSkill com referências', () => {
  it('traz só os .md, em ordem alfabética, e lista vazia sem a pasta', async () => {
    expect((await readSkill(HEUR)).references.map((r) => r.name)).toEqual(['livro.md', 'resumo.md']);
    expect((await readSkill(ESTR)).references).toEqual([]);
  });
  it('sem referências o hash é o do SKILL.md; com elas, muda com conteúdo e com nome', async () => {
    const s = await readSkill(ESTR);
    expect(s.hash).toBe(createHash('sha256').update(s.content).digest('hex').slice(0, 16));
    const seen = new Set([s.hash]);
    put(`${ESTR}/references/a.md`, 'x'); seen.add((await readSkill(ESTR)).hash);
    put(`${ESTR}/references/a.md`, 'y'); seen.add((await readSkill(ESTR)).hash);
    rmSync(path.join(root, 'skills', ESTR, 'references/a.md')); put(`${ESTR}/references/b.md`, 'y'); seen.add((await readSkill(ESTR)).hash);
    expect(seen.size).toBe(4);
  });
  it('mudar uma referência deixa a skill enviada desatualizada', async () => {
    const stored = { heuristica: { skillId: 's', displayTitle: 'x', hash: (await readSkill(HEUR)).hash, uploadedAt: '2026-01-01' } };
    const status = async () => (await skillStatuses(stored)).find((s) => s.key === 'heuristica')!.status;
    expect(await status()).toBe('ENVIADA');
    put(`${HEUR}/references/resumo.md`, `${SMALL}!`);
    expect(await status()).toBe('DESATUALIZADA');
  });
  it('no repositório, cada skill tem tudo o que cita, e todo capítulo cabe numa chamada', async () => {
    vi.mocked(process.cwd).mockReturnValue(real);
    for (const { dir } of ENGINE_SKILLS) {
      const s = await readSkill(dir);
      expect(s.references).toHaveLength(({ [HEUR]: 2, [ESTR]: 4 } as Record<string, number>)[dir] ?? 0);
      expect(missingReferences(s.content, s.references)).toEqual([]);
      for (const r of s.references) for (const x of splitSections(r.content)) expect(x.text.length).toBeLessThanOrEqual(MAX_SECTIONS);
    }
  });
});

describe('leitura das referências', () => {
  it('divide por "## " e a seção 0 é o que vem antes', () => {
    expect(splitSections('intro\n## A\na\n### A1\n## B\nb').map((s) => [s.n, s.title])).toEqual([[0, 'Abertura'], [1, 'A'], [2, 'B']]);
    expect(splitSections('## A\na').map((s) => s.n)).toEqual([1]);
    expect(splitSections('sem títulos').map((s) => s.n)).toEqual([0]);
  });
  it('o limite do arquivo inteiro é 40 mil caracteres', () => {
    const of = (n: number) => readReference([{ name: 'a.md', content: 'x'.repeat(n) }], 'a.md') as { text: string };
    expect(of(40_000).text).toHaveLength(40_000);
    expect(of(40_001).text).toMatch(/^ÍNDICE/);
  });
  it('acha só os arquivos citados que faltam, uma vez cada', () => {
    expect(missingReferences('`references/a.md`, references/b-c.md, references/a.md, references/<arquivo>.md, references/*.md', [{ name: 'b-c.md', content: '' }])).toEqual(['a.md']);
  });
});

describe('obter_referencia', () => {
  it('arquivo pequeno vem inteiro, também com o prefixo que a skill usa', async () => {
    expect(await ler('resumo.md')).toEqual({ isError: false, text: SMALL });
    expect((await ler('references/resumo.md')).text).toBe(SMALL);
  });
  it('arquivo grande devolve o índice, sem o texto', async () => {
    const r = await ler('livro.md');
    expect(r.isError).toBe(false);
    expect(r.text).toMatch(/0 · Abertura/);
    expect(r.text).toMatch(/2 · Capítulo 2: tema 2 \(25\.\d{3} caracteres\)/);
    expect(r.text.length).toBeLessThan(1000);
  });
  it('entrega as seções na ordem pedida', async () => {
    const r = await ler('livro.md', [3, 0, 1]);
    const pos = ['## Capítulo 3', '# Livro\nabertura', '## Capítulo 1'].map((t) => r.text.indexOf(t));
    expect(pos[0]).toBe(0);
    expect(pos).toEqual([...pos].sort((a, b) => a - b));
    expect(r.text).not.toContain('## Capítulo 2');
  });
  it('recusa mais de 60 mil caracteres, seção inexistente e números inválidos', async () => {
    expect(await ler('livro.md', [1, 2, 3])).toMatchObject({ isError: true, text: expect.stringMatching(/menos seções/) });
    expect(await ler('livro.md', [1, 9])).toMatchObject({ isError: true, text: expect.stringMatching(/inexistente.*: 9\..*0 a 3/) });
    for (const s of [[1.5], [-1], ['1'], 'tudo']) expect((await ler('livro.md', s)).isError).toBe(true);
  });
  it('lê pelo número do capítulo, na ordem pedida, com zero à esquerda ou não', async () => {
    const LIVRO = `## Sumário\nlista\n## Abertura\n${'x'.repeat(41_000)}\n## Capítulo 04 — quatro\nD\n## Capítulo 9: nove\nI\n## Capítulo 12 — doze\nM`;
    put(`${HEUR}/references/livro.md`, LIVRO);
    expect((await ler('livro.md')).text).toMatch(/"capitulos"/);
    expect(await cap('livro.md', [9, 4, 9])).toEqual({ isError: false, text: '## Capítulo 9: nove\nI\n\n## Capítulo 04 — quatro\nD' });
    expect((await ler('livro.md', [4])).text).toContain('nove'); // a seção 4 é outra coisa
  });
  it('recusa capítulo inexistente, capitulos com secoes, arquivo sem capítulos, excesso e número inválido', async () => {
    expect(await cap('livro.md', [2, 7])).toMatchObject({ isError: true, text: expect.stringMatching(/Capítulo inexistente.*: 7\..*1, 2, 3/) });
    expect(await cap('livro.md', [1], [1])).toMatchObject({ isError: true, text: expect.stringMatching(/não os dois/) });
    expect(await cap('resumo.md', [1])).toMatchObject({ isError: true, text: expect.stringMatching(/não tem capítulos/) });
    expect(await cap('livro.md', [1, 2, 3])).toMatchObject({ isError: true, text: expect.stringMatching(/menos capítulos/) });
    for (const c of [[0], [1.5], ['1'], 'todos']) expect((await cap('livro.md', c)).isError).toBe(true);
  });
  it('nos livros do repositório, todo capítulo que a estratégia pede abre pelo número', async () => {
    vi.mocked(process.cwd).mockReturnValue(real);
    at('estrategia');
    for (const [f, last] of [['livro-ux-estrategico.md', 13], ['livro-estrategia-jungle.md', 14], ['artigos-medium.md', 51]] as const) {
      for (let n = 1; n <= last; n++) expect((await cap(f, [n])).text).toMatch(new RegExp(`^## Capítulo 0?${n}\\b`));
    }
  });
  it('recusa nome fora da lista, inclusive com ../, e lista os válidos', async () => {
    for (const f of ['../SKILL.md', 'references/../../estrategia-jungle/SKILL.md', '/etc/passwd', 'SKILL.md', 'rascunho.txt', 'outro.md']) {
      expect(await ler(f)).toMatchObject({ isError: true, text: expect.stringMatching(/livro\.md, resumo\.md/) });
    }
  });
  it('só as da skill do passo atual', async () => {
    put(`${ESTR}/references/guia.md`, 'guia');
    expect((await ler('guia.md')).isError).toBe(true);
    at('estrategia');
    expect((await ler('guia.md')).text).toBe('guia');
    expect((await ler('resumo.md')).isError).toBe(true);
    at('metricas');
    expect((await ler('resumo.md')).text).toMatch(/não tem referências/);
  });
  it('exige acesso à iniciativa, iniciativa aberta e análise em andamento', async () => {
    expect((await ler('resumo.md', undefined, { id: 'u2', role: 'IC' })).text).toBe(SMALL); // o IC com acesso conduz a iniciativa
    at('heuristica', 'DONE');
    expect((await ler('resumo.md')).text).toMatch(/obter_briefing/);
    store.run = null;
    expect((await ler('resumo.md')).text).toMatch(/obter_briefing/);
    at('heuristica');
    store.init.closedAt = new Date();
    expect((await ler('resumo.md')).text).toMatch(/encerrada/);
    store.init = null;
    expect((await ler('resumo.md')).text).toMatch(/não encontrada/);
  });
  it('skill desligada pelo dono não entrega referência', async () => {
    store.off = ['heuristica'];
    expect((await ler('resumo.md')).isError).toBe(true);
  });
});

describe('briefing', () => {
  const briefing = async () => (await call('obter_briefing', {})).text;
  it('lista os arquivos e diz como lê-los', async () => {
    const t = await briefing();
    expect(t).toMatch(/REFERÊNCIAS DA SKILL\n/);
    expect(t).toMatch(/- livro\.md \(/);
    expect(t).toMatch(/- resumo\.md \(/);
    expect(t).toMatch(/não os arquivos inteiros/);
    expect(t).toMatch(/"capitulos"/);
    expect(t).toMatch(/grep ou sed em references\/, use obter_referencia/);
    expect(t).not.toMatch(/não estão disponíveis/);
  });
  it('sem referências, não fala delas', async () => {
    at('metricas');
    expect(await briefing()).not.toMatch(/refer[eê]nc/i);
  });
  it('referência citada que não existe: segue com o resumo e não cita o que não leu', async () => {
    vi.mocked(process.cwd).mockReturnValue(real);
    at('estrategia');
    const { references, content } = await readSkill(ESTR);
    const missing = missingReferences(content, references);
    const t = await briefing();
    for (const f of missing) expect(t).toContain(f);
    if (missing.length) expect(t).toMatch(/resumo do método.*não cite capítulo/);
    // o mesmo caso, sem depender do que está no repositório hoje
    vi.mocked(process.cwd).mockReturnValue(root);
    put(`${ESTR}/SKILL.md`, 'Leia `references/ausente.md`.');
    const s = await briefing();
    expect(s).toMatch(/não estão disponíveis na plataforma: ausente\.md/);
    expect(s).toMatch(/resumo do método.*não cite capítulo/);
    expect(s).not.toMatch(/obter_referencia/);
  });
});

describe('envio pela chave da Anthropic', () => {
  it('leva o SKILL.md e as referências, e guarda o hash do conjunto', async () => {
    const forms: FormData[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      if (init.body instanceof FormData) forms.push(init.body);
      return new Response(JSON.stringify(init.body ? { id: 'skill_1' } : { data: [] }));
    }));
    const r = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ keys: ['heuristica', 'metricas'] }) }));
    expect(r.status).toBe(200);
    const files = forms.map((f) => f.getAll('files[]') as File[]);
    expect(files.map((l) => l.map((x) => x.name))).toEqual([[`${HEUR}/SKILL.md`, `${HEUR}/references/livro.md`, `${HEUR}/references/resumo.md`], ['screen-metrics-tagging/SKILL.md']]);
    expect(await files[0][2].text()).toBe(SMALL);
    expect(store.saved.heuristica.hash).toBe((await readSkill(HEUR)).hash);
  });
});
