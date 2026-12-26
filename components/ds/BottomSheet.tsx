'use client';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { label } from '@/components/ds/tokens';
import { SHEET_EVENT } from '@/lib/alerts/client';

/** Um sheet por vez: o componente é montado por quem o controla; este contador garante o aviso em dev. */
let openSheets = 0;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

type Props = {
  tag: string; title: string; onClose: () => void; children: ReactNode; sub?: string;
  /** Largura do conteúdo, em px. */
  width?: number;
  /** Tab circula só dentro da folha. */
  trapFocus?: boolean;
  /** Renderiza no `body`, para a folha não depender de quem a abriu. Só para folhas abertas por uma ação, nunca na primeira renderização. */
  portal?: boolean;
  /** Dá acesso à folha, por exemplo para devolver o foco a ela quando um botão some. */
  sheetRef?: RefObject<HTMLElement | null>;
  /** Quem recebe o foco ao fechar. Sem isso, volta para o que estava em foco ao abrir. */
  returnFocus?: RefObject<HTMLElement | null>;
};

export function BottomSheet({ tag, title, onClose, children, sub = 'Uma pergunta por carta.', width = 680, trapFocus = false, portal = false, sheetRef, returnFocus }: Props) {
  const own = useRef<HTMLElement>(null);
  const ref = sheetRef ?? own;
  // onClose costuma ser uma função nova a cada render do pai (ex.: rascunho salvo); guardá-la em ref evita reexecutar o efeito e roubar o foco do campo.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    openSheets++;
    if (process.env.NODE_ENV !== 'production' && openSheets > 1) console.error('[coops] dois bottom sheets abertos ao mesmo tempo');
    const prev = document.activeElement as HTMLElement | null;
    const body = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    document.dispatchEvent(new CustomEvent(SHEET_EVENT, { detail: 'bottom-sheet' })); // uma sheet por vez: fecha a de avisos
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeRef.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      // o foco fica dentro da sheet: do último elemento volta ao primeiro (as cartas escondidas são inert e não contam)
      const items = [...ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter((el) => !el.closest('[inert]') && el.tabIndex >= 0 && el.getClientRects().length > 0);
      if (!items.length) return;
      const at = document.activeElement;
      const outside = !at || at === ref.current || !ref.current.contains(at);
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey ? outside || at === first : at === last || (outside && at !== ref.current)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    window.addEventListener('keydown', esc);
    return () => { openSheets--; document.body.style.overflow = body; window.removeEventListener('keydown', esc); (returnFocus?.current ?? prev)?.focus?.(); };
  }, []);
  useEffect(() => {
    if (!trapFocus) return;
    const tab = (e: KeyboardEvent) => {
      const box = ref.current;
      if (e.key !== 'Tab' || !box) return;
      const f = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.getClientRects().length);
      if (!f.length) { e.preventDefault(); return; }
      const a = document.activeElement, out = !box.contains(a);
      if (e.shiftKey ? out || a === box || a === f[0] : out || a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    window.addEventListener('keydown', tab);
    return () => window.removeEventListener('keydown', tab);
  }, [trapFocus, ref]);
  const sheet = (
    <>
      <button type="button" aria-label="Fechar" tabIndex={trapFocus ? -1 : undefined} onClick={onClose} className="coops-overlay"
        style={{ position: 'fixed', inset: 0, zIndex: 90, border: 0, padding: 0, background: 'color-mix(in srgb, var(--ink-900) 72%, transparent)', backdropFilter: 'blur(3px)', cursor: 'pointer' }} />
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="coops-sheet"
        /* as cartas de trás, giradas, passam da borda: sem isto, focar um botão empurra a sheet para o lado em tela estreita */
        onScroll={(e) => { if (e.currentTarget.scrollLeft) e.currentTarget.scrollLeft = 0; }}
        style={{ animation: 'coopsSheetIn 560ms cubic-bezier(.22,1,.36,1) both', position: 'fixed', left: 0, right: 0, bottom: 0, maxHeight: 'calc(100% - 64px)', zIndex: 100, background: 'var(--ink-900)',
          borderRadius: '32px 32px 0 0', borderTop: '3px solid var(--lilac-300)', boxShadow: '0 -30px 80px rgba(0,0,0,0.6)', overflowY: 'auto', overflowX: 'hidden', padding: '12px 32px 40px', boxSizing: 'border-box', outline: 'none' }}>
        <div aria-hidden="true" style={{ width: 56, height: 5, borderRadius: 'var(--r-3)', background: 'var(--ink-400)', margin: '0 auto 14px' }} />
        <div style={{ maxWidth: width, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
              <span style={{ ...label(12, '0'), color: 'var(--lilac-300)' }}>{tag}</span>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', overflowWrap: 'anywhere' }}>{title}</h2>
              <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{sub}</span>
            </div>
            <button type="button" aria-label="Fechar" onClick={onClose} className="coops-x"
              style={{ flex: '0 0 44px', height: 44, borderRadius: 'var(--r-14)', background: 'var(--ink-700)', border: '1.5px solid var(--ink-500)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          {children}
        </div>
      </section>
    </>
  );
  return portal ? createPortal(sheet, document.body) : sheet;
}
