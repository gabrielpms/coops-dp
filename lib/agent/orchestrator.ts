import type { ZodType } from 'zod';
import { toolsOf } from '@/lib/tools';
import { converse, uploadFile, type SkillRef } from './anthropic';
import type { EngineSkillKey } from './catalog';
import { hasScreens, sendable, type RunInput, type Via } from './context';
import { consolidarPrompt, frontPrompt, routerPrompt, SYSTEM } from './prompts';
import type { Review } from './reanalysisRules';
import { consolidadoSchema, extractJson, FRONT_SCHEMA, routerSchema, type Consolidado, type Frente, type Resultados, type Router, type Skipped } from './schemas';

export type StepId = 'rotear' | Frente | 'consolidar';
export type StepStatus = 'PENDING' | 'DONE' | 'FAILED';
export type StepState = { id: StepId; label: string; status: StepStatus; tokensIn: number; tokensOut: number; error?: string };
export type RunState = { steps: StepState[]; files: Record<string, string>; results: Resultados; /** o que a reanálise de pontos mudou; ausente sem reanálise */ review?: Review };

export const LABELS: Record<StepId, string> = {
  rotear: 'Lendo o material e escolhendo as frentes', heuristica: 'Heurística de usabilidade', metricas: 'Métricas e tagueamento', estrategia: 'Leitura estratégica', consolidar: 'Consolidando o parecer',
};
export const step = (id: StepId): StepState => ({ id, label: LABELS[id], status: 'PENDING', tokensIn: 0, tokensOut: 0 });
export const initialState = (): RunState => ({ steps: [step('rotear')], files: {}, results: {} });

const FRENTES: Frente[] = ['heuristica', 'metricas', 'estrategia'];
/** A estratégia roda sempre e por último; heurística e métricas só existem com telas. */
export function planFronts(router: Router, input: RunInput, off: readonly string[] = [], via: Via = 'API'): Frente[] {
  const wanted = new Set<Frente>(router.frentes);
  wanted.add('estrategia');
  return FRENTES.filter((f) => wanted.has(f) && !off.includes(f) && (f === 'estrategia' || hasScreens(input, via)));
}

/** O motivo de cada frente que ficou fora do plano. Sem motivo quando havia telas e o roteamento preferiu não pedir a frente. */
export function skippedFronts(planned: readonly string[], input: RunInput, off: readonly string[] = [], via: Via = 'API'): Skipped {
  const out: Skipped = {};
  for (const f of FRENTES.filter((x) => !planned.includes(x))) {
    if (off.includes(f)) out[f] = 'DESLIGADA';
    else if (f !== 'estrategia' && !hasScreens(input, via)) out[f] = 'SEM_TELAS';
  }
  return out;
}
/** Guarda o roteamento, acrescenta os passos das frentes planejadas e registra por que as outras não rodam. */
export function plan(state: RunState, router: Router, input: RunInput, off: readonly string[] = [], via: Via = 'API') {
  const fronts = planFronts(router, input, off, via);
  state.results.rotear = router;
  state.results.skipped = skippedFronts(fronts, input, off, via);
  state.steps.push(...fronts.map(step), step('consolidar'));
}
/** Parecer anterior ao registro do motivo: dá para saber quando não havia tela, pela cópia do contexto; frente desligada, não. */
export function withSkipped(results: Resultados, input: RunInput | null): Resultados {
  if (results.skipped || !input) return results;
  return { ...results, skipped: skippedFronts(FRENTES.filter((f) => results[f]), input) };
}

export type Deps = {
  key: string; model: string; skills: Partial<Record<EngineSkillKey, SkillRef>>;
  /** Skills desligadas pelo dono: a frente não roda; sem o orquestrador, o roteamento é por regra e a consolidação é uma chamada sem skill. */
  off?: readonly EngineSkillKey[];
  /** Lê o arquivo anexado (do bucket) para enviá-lo à Anthropic. */
  loadFile: (attachmentId: string) => Promise<{ name: string; mime: string; bytes: Uint8Array }>;
  /** Prazo (ms epoch) para a etapa terminar. */
  deadline: number;
};

const STEP_SKILL: Record<StepId, EngineSkillKey> = { rotear: 'integrada', heuristica: 'heuristica', metricas: 'metricas', estrategia: 'estrategia', consolidar: 'integrada' };

async function ensureFiles(state: RunState, input: RunInput, deps: Deps): Promise<string | null> {
  for (const a of sendable(input)) {
    if (state.files[a.id]) continue;
    const f = await deps.loadFile(a.id).catch(() => null);
    if (!f) return `Não consegui ler o arquivo "${a.name}".`;
    const up = await uploadFile(deps.key, f);
    if (!up.ok) return up.message;
    state.files[a.id] = up.data.fileId;
  }
  return null;
}

/** 4 a 6 ferramentas: completa com as do momento quando o agente trouxe poucas. */
export function withTools(c: Consolidado): Consolidado {
  const ids = [...c.ferramentas];
  for (const t of toolsOf(c.momento)) if (ids.length < 4 && !ids.includes(t.id)) ids.push(t.id);
  return { ...c, ferramentas: ids };
}

/** Chama o agente e valida a saída; se o JSON vier inválido, pede uma vez para refazer só o formato. */
async function ask<T>(deps: Deps, id: StepId, prompt: string, files: string[], schema: ZodType<T>): Promise<{ ok: true; value: T; tin: number; tout: number } | { ok: false; message: string; tin: number; tout: number }> {
  const content: unknown[] = [{ type: 'text', text: prompt }, ...files.map((file_id) => ({ type: 'container_upload', file_id }))];
  const skill = deps.skills[STEP_SKILL[id]];
  const skills = skill && !deps.off?.includes(STEP_SKILL[id]) ? [skill] : [];
  let tin = 0, tout = 0, problem = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await converse(deps.key, { model: deps.model, system: SYSTEM, content: attempt ? [...content, { type: 'text', text: `Sua resposta anterior não passou na validação (${problem}). Refaça e responda SÓ com o bloco json no formato pedido.` }] : content, skills, deadline: deps.deadline });
    if (!r.ok) return { ok: false, message: r.message, tin, tout };
    tin += r.data.tokensIn; tout += r.data.tokensOut;
    try {
      const parsed = schema.safeParse(extractJson(r.data.text));
      if (parsed.success) return { ok: true, value: parsed.data, tin, tout };
      problem = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.') || 'raiz'}: ${i.message}`).join('; ');
    } catch (e) { problem = (e as Error).message; }
  }
  return { ok: false, message: `O agente devolveu uma resposta fora do formato (${problem}).`, tin, tout };
}

/** Roteamento sem IA, usado se o agente não devolver um JSON válido: com telas as três frentes, sem telas só a estratégia. */
export const fallbackRouter = (input: RunInput, via: Via = 'API'): Router => ({ tipoMaterial: hasScreens(input, via) ? 'telas' : 'texto', frentes: hasScreens(input, via) ? [...FRENTES] : ['estrategia'], coreAction: '', suposicoes: ['O roteamento automático não respondeu em formato válido; usei a regra padrão pelo tipo de material.'], justificativa: 'Regra padrão.' });

/** Executa o próximo passo pendente (ou refaz o que falhou) e devolve o novo estado. Nunca lança: erros ficam no passo. */
export async function advance(prev: RunState, input: RunInput, deps: Deps): Promise<{ state: RunState; finished: boolean; failed: boolean }> {
  const state: RunState = structuredClone(prev);
  const cur = state.steps.find((s) => s.status !== 'DONE');
  if (!cur) return { state, finished: true, failed: false };
  const fail = (message: string) => { cur.status = 'FAILED'; cur.error = message; return { state, finished: false, failed: true }; };
  delete cur.error;

  if (cur.id === 'rotear') {
    if (deps.off?.includes('integrada')) {
      // sem o orquestrador, a regra por tipo de material decide as frentes
      cur.status = 'DONE';
      plan(state, fallbackRouter(input), input, deps.off);
      return { state, finished: false, failed: false };
    }
    const r = await ask(deps, 'rotear', routerPrompt(input), [], routerSchema);
    cur.tokensIn += r.tin; cur.tokensOut += r.tout;
    if (!r.ok && /Tempo|tempo|demorou|Sem conexão|Limite|chave|permissão|indispon/.test(r.message)) return fail(r.message);
    cur.status = 'DONE';
    plan(state, r.ok ? r.value : fallbackRouter(input), input, deps.off);
    return { state, finished: false, failed: false };
  }

  if (cur.id === 'consolidar') {
    const r = await ask(deps, 'consolidar', consolidarPrompt(input, state.results), [], consolidadoSchema);
    cur.tokensIn += r.tin; cur.tokensOut += r.tout;
    if (!r.ok) return fail(r.message);
    state.results.consolidar = withTools(r.value);
    cur.status = 'DONE';
    return { state, finished: true, failed: false };
  }

  // frentes (heurística, métricas, estratégia)
  const err = await ensureFiles(state, input, deps);
  if (err) return fail(err);
  const files = sendable(input).map((a) => state.files[a.id]).filter(Boolean);
  const r = await ask(deps, cur.id, frontPrompt(cur.id as Frente, input, state.results), files, FRONT_SCHEMA[cur.id as Frente] as ZodType<unknown>);
  cur.tokensIn += r.tin; cur.tokensOut += r.tout;
  if (!r.ok) return fail(r.message);
  (state.results as Record<string, unknown>)[cur.id] = r.value;
  cur.status = 'DONE';
  return { state, finished: false, failed: false };
}

/** Quantos passos já terminaram e o total conhecido (o total cresce depois do roteamento). */
export const progress = (s: RunState) => ({ done: s.steps.filter((x) => x.status === 'DONE').length, total: s.steps.length });
export const tokensOf = (s: RunState) => s.steps.reduce((a, x) => ({ in: a.in + x.tokensIn, out: a.out + x.tokensOut }), { in: 0, out: 0 });
