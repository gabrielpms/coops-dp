import { describe, expect, it } from 'vitest';
import { consolidadoSchema, estrategiaSchema, heuristicaSchema, metricasSchema, routerSchema, shapeOf, STRICT_SCHEMA } from '@/lib/agent/schemas';
import { frontPrompt } from '@/lib/agent/prompts';

const x = (n: number) => 'x'.repeat(n);
const heur = { score: 50, resumo: 'r', achados: [{ titulo: 't', descricao: 'd' }] };

describe('limites do resultado', () => {
  it('campos novos têm padrão vazio e o tipo da prioridade é CORRECAO', () => {
    expect(heuristicaSchema.parse(heur)).toMatchObject({ funciona: [], perguntas: [] });
    expect(metricasSchema.parse({ coreAction: 'c', pontos: [{ evento: 'e' }] }).pontos[0]).toMatchObject({ pergunta: '', gatilho: '', atributos: '', metrica: '' });
    const e = estrategiaSchema.parse({ score: 1, problema: { justificativa: 'j' }, gaps: [{ titulo: 't', descricao: 'd' }] });
    expect(e.funciona).toEqual([]);
    expect(e.leituras).toBe('');
    expect(e.gaps[0]).toMatchObject({ tela: '', recomendacao: '', fonte: '' });
    expect(e.horizontes).toEqual({ h1: '', h2: '', h3: '' });
    const c = consolidadoSchema.parse({ resumo: 'r', momento: 1, prioridades: [{ item: 'i' }, { item: 'i', tipo: 'DECISAO' }, { item: 'i', tipo: 'outro' }], proximosPassos: ['NEGOCIO', 'ATENDIMENTO', 'COMPLIANCE', 'outro'].map((dono) => ({ acao: 'a', dono })) });
    expect(c.prioridades.map((p) => p.tipo)).toEqual(['CORRECAO', 'DECISAO', 'CORRECAO']);
    expect(c.proximosPassos.map((p) => p.dono)).toEqual(['NEGOCIO', 'ATENDIMENTO', 'COMPLIANCE', 'PRODUTO']);
  });
  it('estrito: no limite passa inteiro; acima recusa todos os campos, com tamanho e limite', () => {
    expect(STRICT_SCHEMA.heuristica.parse({ ...heur, resumo: x(1600) }).resumo).toHaveLength(1600);
    const r = STRICT_SCHEMA.heuristica.safeParse({ ...heur, resumo: x(1601), achados: Array(16).fill({ titulo: x(161), descricao: 'd' }), funciona: [x(401)] });
    const msgs = r.error!.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    expect(msgs).toContain('resumo: tem 1601 caracteres e o limite é 1600');
    expect(msgs).toContain('achados: tem 16 itens e o limite é 15');
    expect(msgs).toContain('achados.15.titulo: tem 161 caracteres e o limite é 160');
    expect(msgs).toContain('funciona.0: tem 401 caracteres e o limite é 400');
  });
  it('pela chave: texto e lista acima do limite são cortados, nunca recusados', () => {
    const r = heuristicaSchema.parse({ ...heur, resumo: x(5000), achados: Array(20).fill(heur.achados[0]), funciona: Array(9).fill('f') });
    expect(r.resumo).toHaveLength(1600);
    expect(r.resumo.endsWith('…')).toBe(true);
    expect(r.achados).toHaveLength(15);
    expect(r.funciona).toHaveLength(6);
  });
  it('ferramentas: 6 passam, 7 são recusadas no conector e cortadas pela chave', () => {
    const c = (n: number) => ({ resumo: 'r', momento: 1, ferramentas: Array(n).fill('pesquisa') });
    expect(STRICT_SCHEMA.consolidar.safeParse(c(6)).success).toBe(true);
    expect(STRICT_SCHEMA.consolidar.safeParse(c(7)).error?.issues[0].message).toBe('tem 7 itens e o limite é 6');
    expect(consolidadoSchema.parse(c(13)).ferramentas).toHaveLength(6);
  });

  it('o formato de cada passo traz todos os campos do schema e o limite de cada texto', () => {
    const all = { rotear: routerSchema, heuristica: heuristicaSchema, metricas: metricasSchema, estrategia: estrategiaSchema, consolidar: consolidadoSchema };
    for (const [step, schema] of Object.entries(all)) {
      const shape = shapeOf(step as keyof typeof all);
      for (const k of Object.keys(schema.shape)) expect(shape).toContain(`"${k}":`);
      expect(shape).not.toContain('undefined');
      expect(shape).not.toMatch(/"…"/); // nenhum texto sem limite
    }
    expect(shapeOf('heuristica')).toMatch(/"titulo":"… \(até 160 caracteres\)".*até 15 itens/);
  });
});

describe('briefing da estratégia', () => {
  const input: any = { initiative: { product: 'P', problem: '', need: '' }, project: { name: 'N', segment: 'S', strategy: '', indicators: [], competitors: [] }, cards: [], doubts: [], attachments: [] };
  it('traz todos os achados numerados na ordem e todos os pontos de métrica', () => {
    const heuristica = heuristicaSchema.parse({ ...heur, achados: Array.from({ length: 12 }, (_, i) => ({ tela: `Tela ${i % 4 + 1}`, titulo: `achado ${i + 1}!`, severidade: 'ALTO', descricao: 'd', recomendacao: `corrigir ${i + 1}!` })) });
    const metricas = metricasSchema.parse({ coreAction: 'Pagar', pontos: Array.from({ length: 20 }, (_, i) => ({ tela: 'Tela 3', camada: 'NEGOCIO', evento: `evento_${i + 1}`, porque: 'p' })), lacunas: ['sem erro'] });
    const t = frontPrompt('estrategia', input, { heuristica, metricas });
    for (let n = 1; n <= 12; n++) { expect(t).toContain(`#${n} · ALTO · Tela ${(n - 1) % 4 + 1} · achado ${n}!`); expect(t).toContain(`corrigir ${n}!`); }
    for (let n = 1; n <= 20; n++) expect(t).toContain(`- Tela 3 · NEGOCIO · evento_${n}: p`);
    expect(t).toContain('- sem erro');
  });
  it('sem outras frentes, não fala delas', () => {
    expect(frontPrompt('estrategia', input, {})).not.toMatch(/OUTRAS FRENTES|undefined/);
    expect(frontPrompt('estrategia', input, { heuristica: heuristicaSchema.parse(heur) })).not.toMatch(/undefined|\nfalse|MÉTRICAS ·/);
  });
});
