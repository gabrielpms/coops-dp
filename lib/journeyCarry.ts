/**
 * Virada do ciclo na Jornada: quais cartas do ciclo anterior ainda esperam uma decisão (continuar ou encerrar).
 * Só o ciclo de origem, o mais recente fora o atual, gera pendências; os mais antigos não voltam.
 */
import { cycleRange } from './cycles';
import { cycleLabel, plural } from './format';
import { goalReached, type GoalActivity } from './journeyProgress';

export type CarryGoal = { id: string; kind: 'OBJETIVO' | 'FOCO'; cycle: string; progress: number; activities?: GoalActivity[]; outcome: string | null; continuedFromId: string | null };

/** Ciclo de origem: o de início mais recente entre os diferentes do atual (empate: maior id). Ids inválidos ficam de fora. */
function originCycle(goals: CarryGoal[], current: string): string | null {
  let best: { id: string; start: number } | null = null;
  for (const id of new Set(goals.map((g) => g.cycle))) {
    const start = id === current ? undefined : cycleRange(id)?.start.getTime();
    if (start === undefined) continue;
    if (!best || start > best.start || (start === best.start && id > best.id)) best = { id, start };
  }
  return best?.id ?? null;
}

/** Objetivo atingido não continua; foco não tem conclusão, então sempre conta. */
export const carryReached = (g: Pick<CarryGoal, 'kind' | 'progress' | 'activities'>) => g.kind === 'OBJETIVO' && goalReached(g);

/** Recebe todas as cartas não removidas da pessoa. */
export function pendingCarry<T extends CarryGoal>(goals: T[], current: string): { cycle: string | null; goals: T[] } {
  const cycle = originCycle(goals, current);
  if (!cycle) return { cycle: null, goals: [] };
  const inCurrent = new Set(goals.filter((g) => g.cycle === current).map((g) => g.id));
  return {
    cycle,
    goals: goals.filter((g) => g.cycle === cycle && !g.outcome && !carryReached(g) && !(g.continuedFromId && inCurrent.has(g.continuedFromId))),
  };
}

/** "2 cartas ficaram do Q4 2026" */
export const carryTitle = (n: number, cycle: string) => `${n} ${plural(n, 'carta ficou', 'cartas ficaram')} do ${cycleLabel(cycle)}`;
