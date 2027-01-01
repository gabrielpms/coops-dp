'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';

/**
 * Texto que pode ser longo dentro de uma carta: recolhido em `lines` linhas, com "Ver tudo" e "Ver menos".
 * O botão só existe quando o texto não cabe; `about` completa o nome dele para leitores de tela.
 * `tone`: card sobre carta clara, desk sobre fundo escuro.
 */
export function LongText({ children, lines = 6, about, tone = 'card' }: { children: string; lines?: number; about?: string; tone?: 'card' | 'desk' }) {
  const id = useId();
  const text = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = text.current;
    if (!el) return;
    // conta as linhas do texto inteiro: o resultado é o mesmo com ele aberto ou recolhido
    const measure = () => setLong(el.scrollHeight > lines * parseFloat(getComputedStyle(el).lineHeight) + 2);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children, lines]);
  // ao recolher, a página encurta: o botão continua à vista
  const toggle = () => { if (open) requestAnimationFrame(() => button.current?.scrollIntoView({ block: 'nearest' })); setOpen(!open); };
  const name = open ? 'Ver menos' : 'Ver tudo';
  return (
    <span className="ds-long">
      <span ref={text} id={id} className={open ? 'ds-long-text' : 'ds-long-text ds-clamp'} style={{ ['--lines' as string]: lines }}>{children}</span>
      {long && <Button ref={button} variant={tone === 'desk' ? 'ghost' : 'outline'} size="compact" aria-expanded={open} aria-controls={id} aria-label={about ? `${name}: ${about}` : undefined} onClick={toggle} style={{ alignSelf: 'flex-start' }}>{name}</Button>}
    </span>
  );
}
