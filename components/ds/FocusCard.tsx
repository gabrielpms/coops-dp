'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { inAnotherDialog, trapTab } from './trapTab';

/**
 * Carta em foco: abre a partir da posição da carta clicada (`coopsFocusIn`/`coopsFocusOut` com --fdx, --fdy, --fs)
 * e volta para ela ao fechar. Esc e clique fora fecham.
 * `startAt`: a carta já abre rolada até este elemento, que recebe o foco. Sem ele, abre do começo, com o foco na carta.
 * `returnFocus`: quem recebe o foco ao fechar. Sem ele, volta para o que estava em foco ao abrir.
 */
export function FocusCard({ origin, bg, ariaLabel, onClose, children, extraClass, width = 560, startAt, returnFocus }: { origin: DOMRect | null; bg: string; ariaLabel: string; onClose: () => void; children: ReactNode; extraClass?: string; /** largura máxima, em px */ width?: number; startAt?: RefObject<HTMLElement | null>; returnFocus?: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vars, setVars] = useState<CSSProperties>({});
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current; if (!el || !origin) return;
    const r = el.getBoundingClientRect();
    const dx = origin.left + origin.width / 2 - (r.left + r.width / 2);
    const dy = origin.top + origin.height / 2 - (r.top + r.height / 2);
    setVars({ ['--fdx' as string]: `${Math.round(dx)}px`, ['--fdy' as string]: `${Math.round(dy)}px`, ['--fs' as string]: String(Math.min(1, origin.width / r.width).toFixed(3)) } as CSSProperties);
  }, [origin]);

  // antes da pintura: a carta já aparece no ponto certo
  useLayoutEffect(() => { startAt?.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); }, [startAt]);

  const close = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !origin) { onClose(); return; }
    setLeaving(true); window.setTimeout(onClose, 260);
  };
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const ov = document.body.style.overflow; document.body.style.overflow = 'hidden';
    if (startAt?.current) startAt.current.focus({ preventScroll: true }); else ref.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current && !inAnotherDialog(ref.current)) close(); trapTab(e, ref.current); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = ov; window.removeEventListener('keydown', esc); (returnFocus?.current ?? prev)?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <button type="button" aria-label="Fechar" onClick={close} className="coops-overlay" style={{ position: 'fixed', inset: 0, zIndex: 90, border: 0, padding: 0, background: 'color-mix(in srgb, var(--ink-900) 78%, transparent)', backdropFilter: 'blur(3px)', cursor: 'pointer' }} />
      <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-16)', pointerEvents: 'none' }}>
        <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={ariaLabel} className={`coops-focus${extraClass ? ` ${extraClass}` : ''}`}
          style={{ ...vars, ['--fbg' as string]: bg, pointerEvents: 'auto', width: `min(${width}px, 100%)`, maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-28)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)', outline: 'none',
            animation: leaving ? 'coopsFocusOut 260ms cubic-bezier(.65,0,.25,1) both' : origin ? 'coopsFocusIn 420ms cubic-bezier(.22,1,.36,1) both' : 'coopsRise 320ms ease both' }}>
          {children}
        </div>
      </div>
    </>
  );
}

/** Botão fechar do protótipo (`coops-x`): inverte cores e gira o X no hover/foco. */
export function FocusClose({ onClick }: { onClick: () => void }) {
  return <button type="button" className="coops-x" aria-label="Fechar" onClick={onClick} style={{ flex: '0 0 44px', height: 44, borderRadius: 'var(--r-14)', background: 'transparent', border: '1.5px solid var(--ink-900)', color: 'var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>;
}
