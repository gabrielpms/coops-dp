'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { NewsBell } from './icons/NewsIcons';

export const newsLabel = (n: number) => (n ? `Novidades: ${n} ${n === 1 ? 'não lida' : 'não lidas'}` : 'Novidades: nenhuma não lida');
const badge = (n: number) => (n > 9 ? '9+' : String(n));

/** Botão de ícone com contador. `unread` nulo é "ainda não carregou": a primeira carga não anima nem é anunciada. */
export function NewsButton({ unread, open, onClick, buttonRef }: { unread: number | null; open: boolean; onClick: () => void; buttonRef?: RefObject<HTMLButtonElement | null> }) {
  const own = useRef<HTMLButtonElement>(null);
  const ref = buttonRef ?? own;
  const num = useRef<HTMLSpanElement>(null);
  const last = useRef<number | null>(null);
  const [live, setLive] = useState('');
  const n = unread ?? 0;

  // contar, não piscar: o número rola, e o botão pula quando chega novidade
  useEffect(() => {
    const prev = last.current;
    last.current = unread;
    if (prev === null || unread === null || prev === unread) return;
    const up = unread > prev;
    setLive(up ? newsLabel(unread) : '');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || (!up && badge(prev) === badge(unread))) return;
    num.current?.animate([{ transform: `translateY(${up ? '' : '-'}100%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.65,0,.25,1)' });
    if (up) ref.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }, [unread, ref]);

  return (
    <>
      <button ref={ref} type="button" className="coops-nvb" title="Novidades" aria-haspopup="dialog" aria-expanded={open} aria-label={unread === null ? 'Novidades' : newsLabel(n)} onClick={onClick}>
        <NewsBell />
        {n > 0 && <span className="coops-nvb__n" aria-hidden="true"><span ref={num}>{badge(n)}</span></span>}
      </button>
      <span className="coops-asr" aria-live="polite">{live}</span>
    </>
  );
}
