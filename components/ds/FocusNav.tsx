'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { FocusClose } from './FocusCard';
import { label } from './tokens';

const Seta = ({ d, onClick }: { d: -1 | 1; onClick: () => void }) => (
  <button type="button" className="tw-calnav" aria-label={d < 0 ? 'Carta anterior' : 'Próxima carta'} onClick={onClick} style={{ width: 44, height: 44, flex: 'none', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-900)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
  </button>
);

/**
 * Passar de uma carta em foco a outra, pelas setas do topo ou do teclado. Dá a volta: da última, a próxima é a primeira,
 * então as duas setas ficam sempre no mesmo lugar e nenhuma se apaga. A carta seguinte abre do topo, e o teclado não sai dela.
 */
export function useFocusNav(id: string, order: string[], onHop?: (id: string) => void): { pos: number; hop?: (d: -1 | 1) => void } {
  const pos = order.indexOf(id);
  const hop = pos >= 0 && order.length > 1 && onHop ? (d: -1 | 1) => onHop(order[(pos + d + order.length) % order.length]) : undefined;
  const ref = useRef(hop); ref.current = hop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowLeft') ref.current?.(-1); if (e.key === 'ArrowRight') ref.current?.(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = document.querySelector<HTMLElement>('.coops-focus');
    if (!el) return;
    el.scrollTop = 0;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [id]);
  return { pos, hop };
}

/**
 * Ao fechar, o foco vai para a carta que estava à vista: a pessoa pode ter passado para outra, e o FocusCard devolve à que abriu.
 * `id` é a carta aberta; `card` acha a carta dela na lista. Chame o que ela devolve no `onClose`, antes de fechar.
 */
export function useFocusReturn(id: string | undefined, card: (id: string) => HTMLElement | null) {
  const last = useRef(''), closing = useRef(false);
  if (id) last.current = id;
  useEffect(() => { if (!id && closing.current) { closing.current = false; card(last.current)?.focus({ preventScroll: true }); } }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return () => { closing.current = true; };
}

/** O Fechar do topo passa pelo overlay do FocusCard, para a carta voltar ao lugar com a animação. */
const fechar = (onClose: () => void) => { const ov = document.querySelector<HTMLButtonElement>('button.coops-overlay'); if (ov) ov.click(); else onClose(); };

/** Topo da carta em foco: ícone, nome da carta com a posição embaixo, as setas e o Fechar. Sem `hop` (uma carta só), sem setas. Mora dentro de um bloco `coops-fx-body eco-fx`, antes do que troca com a carta (`<Fragment key={id}>`): assim o teclado continua na seta e a posição é anunciada. */
export function FocusNav({ icon, name, count, hop, onClose }: { icon: ReactNode; name: string; /** "5 de 9", na lista com o filtro ligado */ count?: string; hop?: (d: -1 | 1) => void; onClose: () => void }) {
  return (
    <div className="eco-fx-top">
      {icon}
      <span role="status" style={{ ...label(11, '0'), flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><b>{name}</b>{count && <span>{count}</span>}</span>
      {hop && <span style={{ display: 'flex', gap: 'var(--sp-4)' }}><Seta d={-1} onClick={() => hop(-1)} /><Seta d={1} onClick={() => hop(1)} /></span>}
      <FocusClose onClick={() => fechar(onClose)} />
    </div>
  );
}

/** Barra da ação da carta em foco: uma só, de ponta a ponta, com o fio que a separa do texto. Fica fora do bloco que troca com a carta. */
export const FocusBar = ({ children }: { children: ReactNode }) => (
  <div className="coops-fx-foot" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', margin: '0 calc(-1 * var(--sp-28))', padding: 'var(--sp-12) var(--sp-28) 0', borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' }}>{children}</div>
);
