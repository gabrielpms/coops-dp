'use client';
import { useEffect, useRef, useState } from 'react';
import { FocusBody, FocusCard } from './FocusCard';
import { OpenDetail } from './OpenDetail';

/**
 * Texto que pode ser longo dentro de uma carta clara: cortado em `lines` linhas, com "Ver tudo", que abre o texto inteiro na carta em foco.
 * O botão só existe quando o texto não cabe, e a área dele cobre o trecho cortado. `about` é o título da carta aberta e completa o nome do botão.
 */
export function LongText({ children, lines = 6, about, kicker }: { children: string; lines?: number; about: string; /** de onde veio, no topo da carta aberta */ kicker: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const section = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState<{ rect: DOMRect; bg: string } | null>(null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = text.current;
    if (!el) return;
    const measure = () => setLong(el.scrollHeight > lines * parseFloat(getComputedStyle(el).lineHeight) + 2);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children, lines]);
  // se o botão saiu da tela, o foco vai para a seção onde o texto estava (ela precisa de tabIndex)
  const back = () => (button.current ?? section.current)?.focus({ preventScroll: true });
  const show = (el: HTMLElement) => {
    const card = el.closest<HTMLElement>('.ds-card');
    section.current = el.closest('section');
    setOpen({ rect: (card ?? el).getBoundingClientRect(), bg: (card && getComputedStyle(card).getPropertyValue('--card').trim()) || 'var(--paper)' });
  };
  // a carta de origem pode sumir com o texto aberto, se outra pessoa reabrir a dúvida
  const isOpen = !!open;
  useEffect(() => { if (isOpen) return () => { if (!text.current) back(); }; }, [isOpen]);
  return (
    <span className="ds-long">
      <span ref={text} className="ds-long-text ds-clamp" style={{ ['--lines' as string]: lines }}>{children}</span>
      {long && <OpenDetail ref={button} look="text" aria-label={`Ver tudo: ${about}`} onClick={(e) => show(e.currentTarget)}>Ver tudo</OpenDetail>}
      {open && (
        <FocusCard origin={open.rect} bg={open.bg} ariaLabel={about} onClose={() => { setOpen(null); back(); }}>
          {(close) => <FocusBody kicker={kicker} title={about} close={close}><p className="ds-long-full">{children}</p></FocusBody>}
        </FocusCard>
      )}
    </span>
  );
}
