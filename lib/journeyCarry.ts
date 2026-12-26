/**
 * Virada do ciclo na Jornada: quais cartas do ciclo anterior ainda esperam uma decisão (continuar ou encerrar).
 * Só o ciclo de origem, o que termina por último fora o atual, gera pendências; os mais antigos não voltam.
 */
import { cycleRange } from './cycles';
import { cycleLabel, plural } from './format';
import { goalReached, type GoalActivity } from './journeyProgress';

export type CarryGoal = { id: string; kind: 'OBJETIVO' | 'FOCO'; cycle: string; progress: number; activities?: GoalActivity[]; outcome: string | null; continuedFromId: string | null };

/**
 * Ciclos de origem: entre os diferentes do atual, os que terminam por último, do início mais recente ao mais antigo.
 * É mais de um quando a duração do ciclo mudou (Q4 e S2 terminam juntos). Ids inválidos ficam de fora.
 * O fim conta no máximo até o início do atual: se a duração diminuiu, o S2 ainda aberto não esconde o Q3 na virada para o Q4.
 * Com o mesmo início (Q3 e S2), vem antes o mais curto, para o nome no aviso não depender da ordem das cartas.
 */
function originCycles(goals: CarryGoal[], current: string): string[] {
  const limit = cycleRange(current)?.start.getTime() ?? Infinity;
  const ranges = [...new Set(goals.map((g) => g.cycle))].flatMap((id) => {
    const r = id === current ? null : cycleRange(id);
    return r ? [{ id, start: r.start.getTime(), end: Math.min(r.end.getTime(), limit), months: r.months }] : [];
  });
  const last = Math.max(...ranges.map((r) => r.end));
  return ranges.filter((r) => r.end === last).sort((a, b) => b.start - a.start || a.months - b.months).map((r) => r.id);
}

/** Objetivo atingido não continua; foco não tem conclusão, então sempre conta. */
export const carryReached = (g: Pick<CarryGoal, 'kind' | 'progress' | 'activities'>) => g.kind === 'OBJETIVO' && goalReached(g);

/** Recebe todas as cartas não removidas da pessoa. `cycle` é o ciclo das pendentes; se vierem de mais de um, o de início mais recente. */
export function pendingCarry<T extends CarryGoal>(goals: T[], current: string): { cycle: string | null; goals: T[] } {
  const origins = originCycles(goals, current);
  const inCurrent = new Set(goals.filter((g) => g.cycle === current).map((g) => g.id));
  const pending = goals.filter((g) => origins.includes(g.cycle) && !g.outcome && !carryReached(g) && !(g.continuedFromId && inCurrent.has(g.continuedFromId)));
  return { cycle: origins.find((id) => pending.some((g) => g.cycle === id)) ?? origins[0] ?? null, goals: pending };
}

/** "2 cartas ficaram do Q4 2026" */
export const carryTitle = (n: number, cycle: string) => `${n} ${plural(n, 'carta ficou', 'cartas ficaram')} do ${cycleLabel(cycle)}`;
