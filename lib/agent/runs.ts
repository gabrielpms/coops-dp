import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { travar, TX } from '@/lib/initiativeClose';
import { NAO_ENCONTRADA } from '@/lib/initiatives';
import { openSecret } from '@/lib/secret';
import { presignDownload, storageConfigured } from '@/lib/storage';
import { throttled } from '@/lib/throttle';
import { DEFAULT_MODEL, ENGINE_SKILLS, FRONT_KEYS, type EngineSkillKey, type StoredSkills } from './catalog';
import { loadRunInput, type RunInput } from './context';
import { advance, initialState, progress, tokensOf, type Deps, type RunState } from './orchestrator';

export const STEP_LOCK_MS = 320_000;
const STEP_BUDGET_MS = 290_000;

type Engine = { ok: true; deps: Omit<Deps, 'deadline'> } | { ok: false; code: 'NO_KEY' | 'NO_SKILLS' | 'NO_FRONTS'; message: string };

/** O motor pela chave não tem mais tela: quem chega aqui sem ele pronto é mandado para o caminho que vale. */
const USE_CLAUDE = 'A análise roda no seu Claude. Na mesa da iniciativa, use "Analisar com o meu Claude".';

/** O motor da iniciativa usa a chave, o modelo e as skills de quem é dono do projeto. */
export async function engineFor(projectId: string): Promise<Engine> {
  const project = await db.project.findUnique({ where: { id: projectId }, select: { owner: { select: { anthropicKey: true, anthropicModel: true, anthropicSkills: true, anthropicSkillsOff: true } } } });
  const owner = project?.owner;
  const key = openSecret(owner?.anthropicKey);
  if (!owner || !key) return { ok: false, code: 'NO_KEY', message: USE_CLAUDE };
  const stored = (owner.anthropicSkills as StoredSkills | null) ?? {};
  const off = owner.anthropicSkillsOff;
  if (FRONT_KEYS.every((k) => off.includes(k))) return { ok: false, code: 'NO_FRONTS', message: 'Ligue ao menos uma frente (heurística, métricas ou estratégia) em Administração › Integrações.' };
  if (ENGINE_SKILLS.some((s) => !off.includes(s.key) && !stored[s.key])) return { ok: false, code: 'NO_SKILLS', message: USE_CLAUDE };
  const skills = Object.fromEntries(ENGINE_SKILLS.filter((s) => stored[s.key]).map((s) => [s.key, { skillId: stored[s.key]!.skillId }])) as Deps['skills'];
  return { ok: true, deps: { key, model: owner.anthropicModel ?? DEFAULT_MODEL, skills, off: off.filter((k): k is EngineSkillKey => ENGINE_SKILLS.some((s) => s.key === k)), loadFile: loadAttachment } };
}

export async function loadAttachment(id: string) {
  if (!storageConfigured()) throw new Error('Armazenamento de arquivos não configurado.');
  const a = await db.attachment.findUnique({ where: { id }, select: { key: true, name: true, mime: true } });
  if (!a) throw new Error('Arquivo não encontrado.');
  const r = await fetch(await presignDownload(a.key, a.name));
  if (!r.ok) throw new Error('Não deu para ler o arquivo.');
  return { name: a.name, mime: a.mime, bytes: new Uint8Array(await r.arrayBuffer()) };
}

type Run = NonNullable<Awaited<ReturnType<typeof db.agentRun.findUnique>>>;
/** O que a tela recebe: passos, progresso e, quando concluída, o resultado. Nunca devolve prompts, ids de arquivo ou chave. */
export function publicRun(run: Run) {
  const st = run.state as unknown as RunState;
  return {
    id: run.id, source: run.source, status: run.status as 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED', createdAt: run.createdAt.toISOString(), error: run.error,
    steps: st.steps.map((s) => ({ id: s.id, label: s.label, status: s.status, error: s.error ?? null })),
    progress: progress(st),
    result: run.status === 'DONE' ? st.results : null,
  };
}
export type PublicRun = ReturnType<typeof publicRun>;

export const latestRun = (initiativeId: string) => db.agentRun.findFirst({ where: { initiativeId }, orderBy: { createdAt: 'desc' } });

type Limited = { limited: NonNullable<Awaited<ReturnType<typeof throttled>>> };

/** Uma análise da API aberta por iniciativa: se já há uma, devolve ela. Só a análise nova conta no limite do projeto. */
export async function startRun(initiativeId: string, userId: string, model: string): Promise<{ id: string; created: boolean } | Limited | null> {
  const input = await loadRunInput(initiativeId);
  if (!input) return null;
  return db.$transaction(async (tx) => {
    const i = await travar(tx, initiativeId); // quem chega junto espera aqui e encontra a análise que o primeiro criou
    if (!i) return null;
    const open = await tx.agentRun.findFirst({ where: { initiativeId, source: 'API', status: { in: ['QUEUED', 'RUNNING'] } }, orderBy: { createdAt: 'desc' }, select: { id: true } });
    if (open) return { id: open.id, created: false };
    const limited = await throttled([['analysis', i.projectId]], tx);
    if (limited) return { limited };
    const run = await tx.agentRun.create({ data: { initiativeId, createdById: userId, model, state: initialState() as unknown as Prisma.InputJsonValue, input: input as unknown as Prisma.InputJsonValue } });
    return { id: run.id, created: true };
  }, TX);
}

/** Roda o próximo passo da execução. Só um passo por vez por execução (trava com prazo); devolve o estado atual se outro já está rodando. */
export async function advanceRun(runId: string, initiativeId: string): Promise<{ run: PublicRun } | Limited | { error: string; status: number }> {
  const found = await db.agentRun.findFirst({ where: { id: runId, initiativeId }, include: { initiative: { select: { projectId: true } } } });
  if (!found) return { error: 'Execução não encontrada.', status: 404 };
  if (found.status === 'DONE' || found.source === 'MCP') return { run: publicRun(found) }; // análise do MCP: quem avança é o Claude do usuário
  // retomar uma que falhou só vale enquanto não há outra aberta na mesma iniciativa
  if (found.status === 'FAILED' && (await db.agentRun.findFirst({ where: { initiativeId, source: 'API', status: { in: ['QUEUED', 'RUNNING'] }, id: { not: runId } }, select: { id: true } }))) return { error: 'Já há outra análise em andamento nesta iniciativa.', status: 409 };
  const now = new Date();
  const locked = await db.agentRun.updateMany({ where: { id: runId, OR: [{ lockedAt: null }, { lockedAt: { lt: new Date(now.getTime() - STEP_LOCK_MS) } }] }, data: { lockedAt: now, status: 'RUNNING', error: null } });
  if (locked.count === 0) return { run: publicRun(found) }; // outro passo em andamento
  const engine = await engineFor(found.initiative.projectId);
  if (!engine.ok) {
    const failed = await db.agentRun.update({ where: { id: runId }, data: { status: 'FAILED', error: engine.message, lockedAt: null } });
    return { run: publicRun(failed) };
  }
  const limited = await throttled([['analysisStep', found.initiative.projectId]]);
  if (limited) { // o passo não roda: a análise volta a ficar como estava
    await db.agentRun.update({ where: { id: runId }, data: { status: found.status, error: found.error, lockedAt: null } });
    return { limited };
  }
  const result = await advance(found.state as unknown as RunState, found.input as unknown as RunInput, { ...engine.deps, deadline: Date.now() + STEP_BUDGET_MS });
  const tk = tokensOf(result.state);
  const failedStep = result.state.steps.find((s) => s.status === 'FAILED');
  const status = result.finished ? 'DONE' : failedStep ? 'FAILED' : 'RUNNING';
  const saved = await db.$transaction(async (tx) => {
    if (!(await travar(tx, initiativeId))) return null; // o passo leva minutos, e a iniciativa pode ter sido excluída no meio
    const r = await tx.agentRun.update({ where: { id: runId }, data: { state: result.state as unknown as Prisma.InputJsonValue, status, error: failedStep?.error ?? null, tokensIn: tk.in, tokensOut: tk.out, lockedAt: null } });
    const c = result.state.results.consolidar;
    if (result.finished && c) await tx.initiative.update({ where: { id: initiativeId }, data: { moment: c.momento, momentReason: c.motivoMomento || c.resumo.slice(0, 300) } });
    return r;
  });
  return saved ? { run: publicRun(saved) } : { error: NAO_ENCONTRADA, status: 404 };
}
