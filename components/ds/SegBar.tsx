import { STATUS_LABEL, goalPercent, statusOf, type GoalActivity } from '@/lib/journeyProgress';

/** Barra do objetivo: um segmento por atividade (cheio = alcançada, metade = parcial, vazio = não alcançada). */
export const SegBar = ({ goal, big }: { goal: { progress: number; activities: GoalActivity[] }; big?: boolean }) => (
  <div role="img" aria-label={`${goalPercent(goal)}% das atividades: ${goal.activities.map((a) => STATUS_LABEL[statusOf(a)].toLowerCase()).join(', ')}`} style={{ display: 'flex', gap: big ? 6 : 4 }}>
    {goal.activities.map((a, i) => { const st = statusOf(a); return <span key={i} style={{ flex: 1, minWidth: 0, height: big ? 22 : 14, borderRadius: big ? 8 : 6, border: '2px solid var(--ink-900)', background: st === 'ATINGIDA' ? 'var(--ink-900)' : st === 'PARCIAL' ? 'linear-gradient(90deg, var(--ink-900) 50%, transparent 50%)' : 'transparent' }} />; })}
  </div>
);
