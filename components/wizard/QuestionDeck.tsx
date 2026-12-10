'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { label } from '../ds/tokens';
import { Spinner } from '../ds/ScreenLoader';

/** `size`: quando alguma carta define, o deck acompanha a altura da carta aberta (`sm` ≥ 340 px, `lg` ≥ 560 px); sem isso, todas têm a altura da mais alta. */
export type DeckCard = { id: string; bg: string; optional?: boolean; summary?: boolean; size?: 'sm' | 'lg'; node: ReactNode };
const MIN_H: Record<'sm' | 'lg', number> = { sm: 340, lg: 560 };

/** Deck de perguntas: uma carta por vez, as próximas aparecem atrás, as respondidas saem pela esquerda. */
export function QuestionDeck({ tag, cards, step, onGo, nextLabel, busy, busyLabel = 'Salvando…', error }: {
  tag: string; cards: DeckCard[]; step: number; onGo: (k: number) => void; nextLabel: string; busy?: boolean; busyLabel?: string; error?: string | null;
}) {
  const last = cards.length - 1;
  const m = cards.length - 1; // total de perguntas (o resumo não conta)
  // Altura adaptativa: mede o conteúdo da carta aberta (mais o respiro e a borda) e anima o deck até ela.
  const adaptive = cards.some((c) => c.size);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const min = MIN_H[cards[step]?.size ?? 'sm'];
  const [h, setH] = useState<number>(min);
  useEffect(() => {
    if (!adaptive) return;
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setH(Math.max(min, Math.ceil(el.offsetHeight) + 56));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [adaptive, step, min]);
  return (
    <>
      {/* Grade em pilha: todas as cartas ocupam a mesma célula, então a altura é a da carta mais alta (mín. 480) e nenhuma rola por dentro. */}
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', margin: '16px 28px 0 0', ...(adaptive ? { height: h, gridTemplateRows: 'minmax(0, 1fr)', transition: 'height 420ms cubic-bezier(.65,0,.25,1)' } : { minHeight: 480 }) }}>
        {cards.map((c, i) => {
          const g = i - step;
          const t = g < 0 ? 'translate(-118%, 24px) rotate(-12deg)' : `translate(${g * 16}px, ${-g * 12}px) rotate(${g * 3}deg) scale(${1 - g * 0.03})`;
          const active = g === 0;
          return (
            <div key={c.id} className="coops-wz-card" data-deck-summary={c.summary ? '' : undefined} aria-hidden={!active} inert={!active}
              style={{ gridArea: '1 / 1', position: 'relative', boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: c.bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-28)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', overflowY: 'auto',
                transform: t, opacity: g < 0 ? 0 : g > 2 ? 0 : 1, zIndex: g < 0 ? 20 : 10 - g, pointerEvents: active ? 'auto' : 'none', boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
                transition: 'transform 520ms cubic-bezier(.65,0,.25,1), opacity 400ms ease' }}>
              <div ref={active ? innerRef : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', flex: adaptive ? '0 0 auto' : '1 0 auto' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-8)', ...label(11, '0.08em') }}>
                  <span>{i === last ? 'RESUMO' : `PERGUNTA ${i + 1} DE ${m}${c.optional ? ' · OPCIONAL' : ''}`}</span><span>{tag}</span>
                </span>
                {c.node}
              </div>
            </div>
          );
        })}
      </div>
      {busy && <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{busyLabel}</span>}
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-12)', marginTop: 8 }}>
        <button type="button" onClick={() => step > 0 && onGo(step - 1)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'transparent', border: '1.5px solid var(--ink-400)', borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 18px', cursor: 'pointer', opacity: step === 0 ? 0.4 : 1 }}>Voltar</button>
        <div style={{ display: 'flex', gap: 'var(--sp-4)' }}>
          {cards.map((c, k) => (
            <button key={c.id} type="button" aria-label={`Ir para a pergunta ${k + 1}`} onClick={() => onGo(k)} style={{ width: 28, height: 44, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ width: 22, height: 6, borderRadius: 'var(--r-3)', background: k <= step ? 'var(--lilac-300)' : 'var(--ink-600)' }} />
            </button>
          ))}
        </div>
        <button type="button" disabled={busy} onClick={() => onGo(step + 1)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--ink-900)', background: 'var(--lilac-300)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 20px', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1, display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-10)' }}>{busy && <Spinner />}{busy ? busyLabel : nextLabel}</button>
      </div>
    </>
  );
}
