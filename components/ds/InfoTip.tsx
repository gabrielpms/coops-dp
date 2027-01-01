'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

/** Altura do maior hint, com folga (px). */
const HINT_ROOM = 104;

/**
 * Ícone de "mais informação" do DS: botão redondo com "i" que abre um balão com o texto de apoio.
 * Abre ao clicar, tocar ou focar com o teclado (e ao passar o mouse); fecha com Esc, clique fora ou novo clique.
 * Use ao lado do título de uma área em vez de deixar texto explicativo solto na tela.
 * Com `icon` vira o hint de um ícone: o balão nasce do elemento posicionado em volta (o grupo de ícones) e sobe, ou desce se não houver espaço acima. Abre também no foco e fecha ao sair.
 */
export function InfoTip({ label, children, align = 'left', icon }: { label: string; children: ReactNode; align?: 'left' | 'right'; icon?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  const shown = open || hover, hint = !!icon;
  useEffect(() => {
    if (!shown) return;
    const away = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) { setOpen(false); setHover(false); } };
    // Esc fecha mesmo com o mouse em cima (balão dispensável sem mover o ponteiro)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setHover(false); } };
    document.addEventListener('mousedown', away); document.addEventListener('touchstart', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('touchstart', away); document.removeEventListener('keydown', esc); };
  }, [shown]);
  const [below, setBelow] = useState(false);
  useLayoutEffect(() => { if (shown && hint) setBelow((box.current!.offsetParent ?? box.current!).getBoundingClientRect().top < HINT_ROOM); }, [shown, hint]);
  // perto da borda, o balão recua para caber na tela
  const pop = useRef<HTMLSpanElement>(null);
  const [back, setBack] = useState(0);
  useLayoutEffect(() => { if (shown && !hint && align === 'left') setBack(Math.max(0, box.current!.getBoundingClientRect().left + pop.current!.offsetWidth + 16 - document.documentElement.clientWidth)); }, [shown, hint, align]);
  // no hint, só o mouse conta como "passar por cima": no toque, o navegador simula uma saída logo depois do clique
  const over = (on: boolean) => (e: PointerEvent) => { if (e.pointerType === 'mouse') { setHover(on); if (!on) setOpen(false); } };
  const events = hint
    ? { onPointerEnter: over(true), onPointerLeave: over(false), onFocus: () => setOpen(true), onBlur: () => setOpen(false) }
    : { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) };
  return (
    <span ref={box} style={{ position: hint ? undefined : 'relative', display: 'inline-flex', alignItems: 'center' }} {...events}>
      <button type="button" className="coops-info" aria-label={label} aria-expanded={shown} aria-controls={id} onClick={() => setOpen((o) => hint || !o)}>
        {icon ?? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v5.5" /><path d="M12 7.6v.01" /></svg>}
      </button>
      {shown && (
        <span ref={pop} id={id} role="tooltip" className="coops-info-pop" data-hint={hint ? (below ? 'desce' : 'sobe') : undefined} style={{ position: 'absolute', [hint && !below ? 'bottom' : 'top']: hint ? 'calc(100% + 8px)' : 'calc(100% + 4px)', [align === 'left' ? 'left' : 'right']: hint ? 8 : -back, zIndex: 20, width: hint ? 'max-content' : 300, maxWidth: hint ? 180 : 'calc(100vw - 48px)', boxSizing: 'border-box', borderRadius: 'var(--r-14)', background: 'var(--ink-800)', border: '1.5px solid var(--ink-600)', boxShadow: hint ? '0 8px 20px rgba(0,0,0,0.35)' : '0 24px 50px rgba(0,0,0,0.55)', padding: hint ? '10px 12px' : '12px 14px', fontSize: hint ? 'var(--fs-13)' : 'var(--fs-14)', textWrap: hint ? 'balance' : undefined, fontWeight: 400, lineHeight: 1.45, color: 'var(--paper)', textAlign: 'left', letterSpacing: 0 }}>{children}</span>
      )}
    </span>
  );
}
