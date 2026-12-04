/**
 * Progresso do objetivo da Jornada, calculado pelas atividades.
 * Cada atividade fica em um de três estados: não alcançada (0), parcial (0,5) ou alcançada (1).
 * O progresso é a soma dos pontos dividida pelo número de atividades; o objetivo só conta como atingido com todas alcançadas.
 * Objetivos antigos, sem atividades, seguem a nota manual de 1 a 5 (`progress`).
 */
export type ActivityStatus = 'NAO' | 'PARCIAL' | 'ATINGIDA';
export const ACTIVITY_STATUSES = ['NAO', 'PARCIAL', 'ATINGIDA'] as const;
export const STATUS_POINTS: Record<ActivityStatus, number> = { NAO: 0, PARCIAL: 0.5, ATINGIDA: 1 };
export const STATUS_LABEL: Record<ActivityStatus, string> = { NAO: 'Não alcançada', PARCIAL: 'Parcial', ATINGIDA: 'Alcançada' };

export type GoalActivity = { title: string; signal: string; status?: ActivityStatus };

export const statusOf = (a: { status?: string }): ActivityStatus => (a.status === 'PARCIAL' || a.status === 'ATINGIDA' ? a.status : 'NAO');

/** Lê o JSON `activities` do banco com segurança (estado ausente vira "não alcançada"). */
export function parseActivities(json: unknown): GoalActivity[] {
  if (!Array.isArray(json)) return [];
  return json.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').map((x) => ({ title: String(x.title ?? ''), signal: String(x.signal ?? ''), status: statusOf({ status: x.status as string }) }));
}

type GoalLike = { progress: number; activities?: GoalActivity[] };

/** Fração de 0 a 1: pelas atividades, ou pela nota manual (0-5) nos objetivos antigos. */
export function goalFraction(g: GoalLike): number {
  const acts = g.activities ?? [];
  if (acts.length) return acts.reduce((s, a) => s + STATUS_POINTS[statusOf(a)], 0) / acts.length;
  return Math.max(0, Math.min(5, g.progress)) / 5;
}
export const goalPercent = (g: GoalLike) => Math.round(goalFraction(g) * 100);
export const goalReached = (g: GoalLike) => goalFraction(g) >= 1;
/** Valor de 0 a 5 guardado em `progress`, para as telas que ainda leem a escala antiga (nunca chega a 5 sem tudo alcançado). */
export const legacyLevel = (fraction: number) => Math.floor(fraction * 5 + 1e-9);

/** Média dos objetivos (0-100) e quantos estão atingidos. */
export function cycleProgress(goals: GoalLike[]) {
  if (!goals.length) return { percent: 0, reached: 0 };
  return { percent: Math.round((goals.reduce((s, g) => s + goalFraction(g), 0) / goals.length) * 100), reached: goals.filter(goalReached).length };
}
