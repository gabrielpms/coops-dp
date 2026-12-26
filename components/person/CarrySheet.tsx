'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { SegBar } from '@/components/ds/SegBar';
import { cardInput, label } from '@/components/ds/tokens';
import { JourneyCardIcon } from '@/components/ds/icons/JourneyCardIcon';
import { useDeckDraft, type Draft } from '@/components/wizard/useDeckDraft';
import { Err } from '@/components/wizard/parts';
import { goalPercent } from '@/lib/journeyProgress';
import type { JourneyView } from './JourneyDeck';

/** Prazos revistos e ainda não usados, por id da carta. */
export type CarryForm = Record<string, string>;
export type CarryDraft = Draft<CarryForm>;

/** Progresso do objetivo ou níveis do foco, em número grande. */
export const goalBig = (g: Pick<JourneyView, 'kind' | 'progress' | 'activities' | 'levelFrom' | 'levelTo'>) => (g.kind === 'FOCO' ? `${g.levelFrom}→${g.levelTo}` : g.activities.length ? `${goalPercent(g)}%` : `${g.progress}/5`);

/** "O que continua neste ciclo?": as cartas pendentes do ciclo anterior, uma decisão por carta. */
export function CarrySheet({ personId, goals, cycleName, draft, onDraftChange, busyId, notice, onDecide, onClose }: {
  personId: string; goals: JourneyView[]; cycleName: string; draft: CarryDraft | null; onDraftChange: (d: CarryDraft | null) => void;
  /** carta com decisão a caminho do servidor */ busyId: string | null; notice: ReactNode;
  /** devolve a mensagem quando a decisão falhou e a carta continua aqui */ onDecide: (g: JourneyView, action: 'CONTINUAR' | 'ENCERRAR', measure?: string) => Promise<string | null>; onClose: () => void;
}) {
  const { form, set } = useDeckDraft<CarryForm>({ scope: 'journey:carry', entityId: personId, empty: {}, draft, last: 0, onDraftChange });
  const [errs, setErrs] = useState<Record<string, string | null>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const ids = goals.map((g) => g.id), key = ids.join('|');
  const before = useRef(ids);
  // A carta decidida some junto com o botão focado: o foco segue para a que ficou no lugar dela, ou para a que voltou.
  useEffect(() => {
    const was = before.current; before.current = ids;
    if (was.join('|') === key || !ids.length) return;
    const back = ids.findIndex((id) => !was.includes(id)), gone = was.findIndex((id) => !ids.includes(id));
    listRef.current?.querySelectorAll<HTMLElement>(':scope > article')[Math.min(back >= 0 ? back : Math.max(0, gone), ids.length - 1)]?.focus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const decide = async (g: JourneyView, action: 'CONTINUAR' | 'ENCERRAR') => {
    if (busyId) return;
    setErrs((x) => ({ ...x, [g.id]: null }));
    const error = await onDecide(g, action, action === 'CONTINUAR' && g.kind === 'OBJETIVO' && g.measure ? (form[g.id] ?? g.measure).trim() : undefined);
    if (error) setErrs((x) => ({ ...x, [g.id]: error }));
  };
  return (
    <BottomSheet tag="JORNADA · VIRADA DO CICLO" title="O que continua neste ciclo?" sub={`O que continuar entra no ${cycleName} com o progresso de hoje. O resto fica no histórico.`} onClose={onClose}>
      {notice}
      <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
        {goals.map((g) => {
          const goal = g.kind === 'OBJETIVO', busy = busyId === g.id;
          return (
            <article key={g.id} tabIndex={-1} aria-label={g.title} aria-busy={busy} data-deck-summary={busy || undefined} className="coops-card jr-carry" style={{ boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: goal ? 'var(--deck-jornada)' : 'var(--deck-skills)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind={goal ? 'goal' : 'foco'} /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{goalBig(g)}</span><span style={label(11, '0')}>{goal ? 'PROGRESSO' : 'NÍVEL'}</span></span></span>
              <span style={label(11, '0.08em')}>{goal ? 'OBJETIVO' : 'FOCO DE DESENVOLVIMENTO'}</span>
              <h3 style={{ margin: 0, fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{g.title}</h3>
              {goal && g.activities.length > 0 && <SegBar goal={g} />}
              {goal && g.measure && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <label htmlFor={`carry-${g.id}`} style={label(11)}>PRAZO OU MEDIDA</label>
                <input id={`carry-${g.id}`} type="text" maxLength={2000} value={form[g.id] ?? g.measure} readOnly={busy} onChange={(e) => set({ [g.id]: e.target.value })} style={cardInput} />
              </div>}
              <Err show={!!errs[g.id]}>{errs[g.id]}</Err>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)' }}>
                <Button variant="dark" size="md" aria-disabled={!!busyId} aria-label={`Continuar neste ciclo: ${g.title}`} onClick={() => void decide(g, 'CONTINUAR')}>{busy ? 'Salvando…' : 'Continuar neste ciclo'}</Button>
                <Button variant="outline" size="md" aria-disabled={!!busyId} aria-label={`Encerrar: ${g.title}`} onClick={() => void decide(g, 'ENCERRAR')}>Encerrar</Button>
              </div>
            </article>
          );
        })}
      </div>
    </BottomSheet>
  );
}
