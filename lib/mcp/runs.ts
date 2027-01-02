import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { travar } from '@/lib/initiativeClose';
import { NAO_ENCONTRADA } from '@/lib/initiatives';
import { accessibleWhere } from '@/lib/projects';
import { readSkill } from '@/lib/agent/catalog.server';
import { ENGINE_SKILLS, FRONT_KEYS, type EngineSkillKey } from '@/lib/agent/catalog';
import { hasScreens, loadRunInput, readable, unread, type RunInput } from '@/lib/agent/context';
import { isText } from '@/lib/material';
import { fallbackRouter, initialState, LABELS, plan, withTools, type RunState, type StepId } from '@/lib/agent/orchestrator';
import { asMcpHint, consolidarPrompt, frontPrompt, referencesText, routerPrompt, systemMcp } from '@/lib/agent/prompts';
import { OMISSIONS, omitSections } from '@/lib/agent/omissions';
import { missingReferences, readReference } from '@/lib/agent/references';
import { STRICT_SCHEMA, type Resultados } from '@/lib/agent/schemas';
import { latestRun, publicRun, type PublicRun } from '@/lib/agent/runs';
import type { SessionUser } from '@/lib/session';

export type Fail = { ok: false; message: string };
export const bad = (message: string): Fail => ({ ok: false, message });

export const ENCERRADA = 'Esta iniciativa está encerrada. Reabra na mesa, na plataforma, para analisar.';
/** O Claude do usuário só enxerga iniciativas de projetos a que ele tem acesso, e quem tem acesso conduz a análise, IC ou manager (a mesma regra da tela). */
export async function access(user: SessionUser, id: string): Promise<{ ok: true; initiative: { id: string; projectId: string; product: string; tableOpenedAt: Date | null } } | Fail> {
  const initiative = await db.initiative.findFirst({ where: { id, project: accessibleWhere(user.id) }, select: { id: true, projectId: true, product: true, tableOpenedAt: true, closedAt: true } });
  if (!initiative) return bad(NAO_ENCONTRADA);
  return initiative.closedAt ? bad(ENCERRADA) : { ok: true, initiative };
}

/** As configurações do dono do projeto valem também no MCP: as frentes e o orquestrador que ele desligou não entram na análise. */
export async function ownerOff(projectId: string): Promise<EngineSkillKey[]> {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { owner: { select: { anthropicSkillsOff: true } } } });
  return (p?.owner.anthropicSkillsOff ?? []).filter((k): k is EngineSkillKey => ENGINE_SKILLS.some((s) => s.key === k));
}

export async function listInitiatives(user: SessionUser) {
  const rows = await db.initiative.findMany({
    where: { project: accessibleWhere(user.id), closedAt: null },
    orderBy: { updatedAt: 'desc' }, take: 50,
    select: { id: true, product: true, problem: true, moment: true, tableOpenedAt: true, project: { select: { name: true } }, _count: { select: { attachments: { where: { uploaded: true } } } } },
  });
  const runs = await Promise.all(rows.map((r) => latestRun(r.id)));
  return rows.map((r, n) => ({
    id: r.id, iniciativa: r.product, projeto: r.project.name, problema: r.problem ?? '', momento: r.moment ?? null,
    mesaAberta: !!r.tableOpenedAt, anexos: r._count.attachments,
    ultimaAnalise: runs[n] ? { status: runs[n]!.status, origem: runs[n]!.source, em: runs[n]!.createdAt.toISOString() } : null,
  }));
}

/** A análise do MCP que vale é sempre a mais recente: as anteriores que ficaram pela metade foram descartadas por um recomeço. */
const currentRun = (initiativeId: string) => db.agentRun.findFirst({ where: { initiativeId, source: 'MCP' }, orderBy: { createdAt: 'desc' } });
const isOpen = (run: { status: string } | null) => !!run && ['QUEUED', 'RUNNING'].includes(run.status);

type Next =
  | { done: false; stepId: StepId; run: PublicRun; text: string }
  | { done: true; run: PublicRun };

const STEP_SKILL: Record<StepId, EngineSkillKey> = { rotear: 'integrada', heuristica: 'heuristica', metricas: 'metricas', estrategia: 'estrategia', consolidar: 'integrada' };

/** Por que heurística e métricas não rodaram, quando nenhum arquivo é uma tela que o Claude consegue abrir. Vai para as suposições do parecer. */
function whyNoScreens(input: RunInput, off: readonly EngineSkillKey[]): string[] {
  const fronts = (['heuristica', 'metricas'] as const).filter((k) => !off.includes(k));
  if (hasScreens(input, 'MCP') || !fronts.length) return [];
  const out = unread(input), rest = out.length - 3;
  const files = out.slice(0, 3).map((a) => `"${a.name}" (${a.why})`).join(', ') + (rest > 0 ? ` e mais ${rest}` : '');
  const names = { heuristica: 'heurística', metricas: 'métricas' };
  return [`Sem ${fronts.map((k) => names[k]).join(' e ')} nesta análise: não havia tela que o Claude conseguisse abrir${files ? `. Ficaram de fora: ${files}. Exporte em PDF ou imagem de até 3 MB e analise de novo` : ''}.`];
}

/** Guarda o roteamento e planeja as frentes que o conector consegue fazer com o material. */
function route(state: RunState, router: NonNullable<Resultados['rotear']>, input: RunInput, off: readonly EngineSkillKey[]) {
  plan(state, { ...router, suposicoes: [...router.suposicoes, ...whyNoScreens(input, off)] }, input, off, 'MCP');
}

/** Análise aberta antes da regra do que o Claude lê: sai a frente de telas que ainda não rodou e não tem tela para ver. */
function openState(run: { state: unknown }, input: RunInput, off: readonly EngineSkillKey[]): RunState {
  const state = structuredClone(run.state as RunState);
  if (hasScreens(input, 'MCP')) return state;
  const steps = state.steps.filter((s) => s.status === 'DONE' || (s.id !== 'heuristica' && s.id !== 'metricas'));
  if (steps.length < state.steps.length && state.results.rotear) state.results.rotear.suposicoes = [...(state.results.rotear.suposicoes ?? []), ...whyNoScreens(input, off)];
  for (const s of state.steps) if (!steps.includes(s)) state.results.skipped = { ...state.results.skipped, [s.id]: 'SEM_TELAS' };
  return { ...state, steps };
}

/** Resolve o que não precisa do Claude: sem o orquestrador, o roteamento é por regra. */
function settle(state: RunState, input: RunInput, off: readonly EngineSkillKey[]) {
  const cur = state.steps.find((s) => s.status !== 'DONE');
  if (cur?.id === 'rotear' && off.includes('integrada')) {
    cur.status = 'DONE';
    route(state, fallbackRouter(input, 'MCP'), input, off);
  }
}

/** A skill do passo, ou null se o dono a desligou (ou se o arquivo não está no servidor). */
async function stepSkill(id: StepId, off: readonly EngineSkillKey[]) {
  const key = STEP_SKILL[id];
  if (off.includes(key)) return null;
  const dir = ENGINE_SKILLS.find((s) => s.key === key)!.dir;
  const s = await readSkill(dir).catch(() => null);
  return s && { dir, ...s };
}

function promptFor(id: StepId, input: RunInput, results: Resultados): string {
  if (id === 'rotear') return routerPrompt(input);
  if (id === 'consolidar') return consolidarPrompt(input, results);
  return frontPrompt(id, input, results);
}

/** Os arquivos que o conector entrega, com as telas numeradas como o método cita (Tela 1, Tela 2…). */
export function filesText(input: RunInput, id: StepId): string {
  const files = readable(input);
  if (id === 'consolidar' || !files.length) return '';
  const row = (label: string, a: (typeof files)[number]) => `- ${label} · id ${a.id} · ${a.name} (${a.mime})`;
  const screens = files.filter((a) => !isText(a.mime)), texts = files.filter((a) => isText(a.mime));
  return [
    // no roteamento, para propor a core action pelas telas e não pelo nome dos arquivos
    `ARQUIVOS DO MATERIAL (${id === 'rotear' && screens.length ? 'veja as telas antes de propor a core action; ' : ''}use obter_anexo com o id${screens.length ? ', na ordem: Tela 1, Tela 2…' : ''}):`,
    ...screens.map((a, n) => row(`Tela ${n + 1}`, a)), ...texts.map((a) => row('Texto', a)),
  ].join('\n');
}
/** Os que ele não entrega, para a análise não supor o conteúdo pelo nome. */
export function unreadText(input: RunInput): string {
  const out = unread(input);
  return out.length ? `ARQUIVOS NÃO LIDOS (estão na mesa, mas o conector não entrega; não contam como tela):\n${out.map((a) => `- ${a.name}: ${a.why}`).join('\n')}\nNão suponha o conteúdo deles. Se fizerem falta para uma conclusão, diga que não foram lidos.` : '';
}

/** Texto do briefing do passo atual: instruções do ambiente, a skill (conteúdo do repositório), o contexto e o formato de saída. */
async function briefing(run: { id: string; initiativeId: string }, state: RunState, input: RunInput, off: readonly EngineSkillKey[]): Promise<Next> {
  const cur = state.steps.find((s) => s.status !== 'DONE');
  const pub = publicRun(await db.agentRun.findUniqueOrThrow({ where: { id: run.id } }));
  if (!cur) return { done: true, run: pub };
  const skill = await stepSkill(cur.id, off);
  const references = skill ? referencesText(run.initiativeId, skill.references, missingReferences(skill.content, skill.references)) : '';
  const text = [
    `ANÁLISE ${run.id} · iniciativa ${run.initiativeId}\nPASSO ATUAL: ${cur.id} — ${LABELS[cur.id]}\nPROGRESSO: ${pub.progress.done} de ${pub.progress.total} passos${cur.id === 'rotear' ? ' (o total cresce depois do roteamento)' : ''}`,
    systemMcp(!!references),
    skill ? `SKILL "${skill.dir}" (siga este método):\n\n${omitSections(skill.content, OMISSIONS[cur.id]).text}` : '',
    references,
    asMcpHint(promptFor(cur.id, input, state.results)),
    filesText(input, cur.id),
    unreadText(input),
    `QUANDO TERMINAR: chame enviar_resultado com iniciativaId "${run.initiativeId}", passo "${cur.id}" e o objeto no argumento "resultado". A resposta traz o próximo passo.`,
  ].filter(Boolean).join('\n\n---\n\n');
  return { done: false, stepId: cur.id, run: pub, text };
}

/** Excluída entre a conferência do acesso e a gravação, a análise some junto e o banco recusa: vira a mesma mensagem, e não uma falha. */
async function orGone<T>(initiativeId: string, run: () => Promise<T>): Promise<T | Fail> {
  try { return await run(); } catch (e) {
    if (await db.initiative.findUnique({ where: { id: initiativeId }, select: { id: true } })) throw e;
    return bad(NAO_ENCONTRADA);
  }
}

/** Briefing do passo atual. Abre a análise (origem MCP) se ainda não há uma ou se a última falhou; depois de concluída, só um pedido explícito (restart) abre outra. */
export const nextBriefing = (user: SessionUser, initiativeId: string, restart = false) => orGone(initiativeId, () => openBriefing(user, initiativeId, restart));
async function openBriefing(user: SessionUser, initiativeId: string, restart: boolean): Promise<{ ok: true; next: Next } | Fail> {
  const a = await access(user, initiativeId);
  if (!a.ok) return a;
  if (!a.initiative.tableOpenedAt) return bad('Abra a mesa da iniciativa na plataforma antes de analisar.');
  const off = await ownerOff(a.initiative.projectId);
  if (FRONT_KEYS.every((k) => off.includes(k))) return bad('Todas as frentes de análise estão desligadas em Administração › Integrações.');
  const last = restart ? null : await currentRun(initiativeId);
  let run = last && (isOpen(last) || last.status === 'DONE') ? last : null;
  if (!run) {
    const input = await loadRunInput(initiativeId);
    if (!input) return bad(NAO_ENCONTRADA);
    const state = initialState();
    settle(state, input, off);
    run = await db.agentRun.create({ data: { initiativeId, createdById: user.id, source: 'MCP', status: 'RUNNING', model: 'claude (usuário)', state: state as unknown as Prisma.InputJsonValue, input: input as unknown as Prisma.InputJsonValue } });
  }
  const input = run.input as unknown as RunInput;
  return { ok: true, next: await briefing(run, openState(run, input, off), input, off) };
}

const MAX_ISSUES = 40;
/** A recusa lista todos os campos de uma vez, para o Claude corrigir numa só tentativa. */
export function refusal(issues: readonly { path: PropertyKey[]; message: string }[], depois = 'Depois envie o objeto inteiro de novo, no mesmo passo.'): string {
  const rest = issues.length - MAX_ISSUES;
  return [
    'O resultado não passou na validação e nada foi guardado. Corrija estes campos (os números contam a partir de 0):',
    ...issues.slice(0, MAX_ISSUES).map((i) => `- ${i.path.join('.') || 'raiz'}: ${i.message}`),
    rest > 0 && `- e mais ${rest} campo(s) com problema`,
    `Texto acima do limite: reescreva mais curto, sem cortar frase no meio. ${depois}`,
  ].filter(Boolean).join('\n');
}

/** Recebe o resultado de um passo, valida com os mesmos campos e limites do motor (aqui, recusando o que passa do limite) e devolve o briefing do passo seguinte. */
export const submitStep = (user: SessionUser, initiativeId: string, stepId: string, raw: unknown) => orGone(initiativeId, () => saveStep(user, initiativeId, stepId, raw));
async function saveStep(user: SessionUser, initiativeId: string, stepId: string, raw: unknown): Promise<{ ok: true; next: Next } | Fail> {
  const a = await access(user, initiativeId);
  if (!a.ok) return a;
  const run = await currentRun(initiativeId);
  if (!run || !isOpen(run)) return bad('Não há análise em andamento para esta iniciativa. Chame obter_briefing para começar.');
  const input = run.input as unknown as RunInput;
  const off = await ownerOff(a.initiative.projectId);
  const state = openState(run, input, off);
  const cur = state.steps.find((s) => s.status !== 'DONE');
  if (!cur) return bad('Esta análise já terminou.');
  if (cur.id !== stepId) return bad(`O passo atual é "${cur.id}", não "${stepId}". Envie o resultado do passo atual.`);

  let value: unknown = raw;
  if (typeof raw === 'string') { try { value = JSON.parse(raw); } catch { return bad('O resultado precisa ser um objeto JSON válido.'); } }
  const parsed = STRICT_SCHEMA[cur.id].safeParse(value);
  if (!parsed.success) return bad(refusal(parsed.error.issues));

  if (cur.id === 'rotear') {
    cur.status = 'DONE';
    route(state, parsed.data as NonNullable<Resultados['rotear']>, input, off);
  } else if (cur.id === 'consolidar') {
    state.results.consolidar = withTools(parsed.data as never);
    cur.status = 'DONE';
  } else {
    (state.results as Record<string, unknown>)[cur.id] = parsed.data;
    cur.status = 'DONE';
  }
  settle(state, input, off);
  const finished = state.steps.every((s) => s.status === 'DONE');

  // trava otimista: se outro envio mexeu na análise no meio do caminho, este não sobrescreve
  const saved = await db.$transaction(async (tx) => {
    if (!(await travar(tx, initiativeId))) return 'GONE' as const; // a iniciativa antes da análise, na mesma ordem de excluir
    const upd = await tx.agentRun.updateMany({ where: { id: run.id, updatedAt: run.updatedAt }, data: { state: state as unknown as Prisma.InputJsonValue, status: finished ? 'DONE' : 'RUNNING', error: null } });
    if (upd.count === 0) return null;
    const c = state.results.consolidar;
    if (finished && c) await tx.initiative.update({ where: { id: initiativeId }, data: { moment: c.momento, momentReason: c.motivoMomento || c.resumo } });
    return tx.agentRun.findUniqueOrThrow({ where: { id: run.id } });
  });
  if (saved === 'GONE') return bad(NAO_ENCONTRADA);
  if (!saved) return bad('Outro envio alterou esta análise ao mesmo tempo. Chame obter_briefing para ver o passo atual.');
  return { ok: true, next: await briefing(saved, state, input, off) };
}

/** Referência da skill do passo atual, só com a análise aberta e para quem conduz a iniciativa. */
export async function referenceFor(user: SessionUser, initiativeId: string, file: string, pick: { sections?: number[]; chapters?: number[] } = {}): Promise<{ ok: true; text: string } | Fail> {
  const a = await access(user, initiativeId);
  if (!a.ok) return a;
  const run = await currentRun(initiativeId);
  const off = await ownerOff(a.initiative.projectId);
  const cur = run && isOpen(run) ? openState(run, run.input as unknown as RunInput, off).steps.find((s) => s.status !== 'DONE') : null;
  if (!cur) return bad('Não há análise em andamento para esta iniciativa. Chame obter_briefing para começar.');
  const skill = await stepSkill(cur.id, off);
  if (!skill?.references.length) return bad(`O passo atual ("${cur.id}") não tem referências para ler. Siga o briefing.`);
  return readReference(skill.references, file, pick);
}

/** Anexo da iniciativa, só se a pessoa tem acesso a ela. */
export async function attachmentFor(user: SessionUser, attachmentId: string) {
  return db.attachment.findFirst({ where: { id: attachmentId, uploaded: true, initiative: { project: accessibleWhere(user.id) } }, select: { id: true, key: true, name: true, mime: true, size: true } });
}
