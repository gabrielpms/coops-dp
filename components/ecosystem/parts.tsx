import type { CSSProperties, ReactNode, Ref } from 'react';
import { EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';

const paper = (pct: number) => `color-mix(in srgb, var(--paper) ${pct}%, transparent)`;
const ink = (pct: number) => `color-mix(in srgb, var(--ink-900) ${pct}%, transparent)`;
export const clamp = (lines: number): CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' });

/** Pilha de cartas que leva a um produto ou a um deck. */
export function EcoPile({ id, href, aria, colors, className = '', corner, count, countLabel, badge, footDashed, foot, children }: {
  id: string; href: string; aria: string; colors: { bg: string; b1: string; b2: string }; className?: string; corner: ReactNode; count: string; countLabel: string; badge?: string; footDashed?: boolean; foot: string; children: ReactNode;
}) {
  const layer = (cls: string, bg: string, left: number, top: number, right: number, rot: number) => <div className={cls} aria-hidden="true" style={{ position: 'absolute', left, top, right, height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: bg, border: '2px solid var(--ink-900)', transform: `rotate(${rot}deg)` }} />;
  return (
    <div data-pile={id} className={`coops-pile coops-enter ${className}`} style={{ position: 'relative', height: 380, ['--dc' as string]: colors.bg }}>
      {layer('coops-b2', colors.b2, 22, 0, 0, 5)}{layer('coops-b1', colors.b1, 12, 10, 10, 2.5)}
      <CoopsLink href={href} className="coops-front" aria-label={aria} style={{ position: 'absolute', left: 0, top: 24, right: 22, height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: colors.bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', boxShadow: '0 16px 36px rgba(0,0,0,0.45)', textDecoration: 'none' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {corner}
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span data-count style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{count}</span><span style={{ ...label(11, '0'), marginTop: 6 }}>{countLabel}</span></span>
        </span>
        {children}
        <span style={{ borderTop: `1.5px ${footDashed ? 'dashed' : 'solid'} currentColor`, paddingTop: 10 }}><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4, ...clamp(2) }}>{foot}</span></span>
      </CoopsLink>
      {badge && <span className="coops-nbadge" aria-hidden="true"><i />{badge}</span>}
    </div>
  );
}

/** Espaço tracejado com "+", no fim da mesa. */
export function AddTile({ title, sub, onClick, height = 340, marginTop = 0 }: { title: string; sub: string; onClick: () => void; height?: number; marginTop?: number }) {
  return (
    <button type="button" onClick={onClick} className="tw-add" style={{ fontFamily: 'inherit', height, marginTop, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)' }}>
      <span style={{ width: 52, height: 52, boxSizing: 'border-box', borderRadius: '50%', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
      <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{title}</span>
      <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)', textAlign: 'center', maxWidth: 220 }}>{sub}</span>
    </button>
  );
}

export function EcoEmpty({ color, icon, kicker, title, text, cta }: { color: string; icon: EcoIconName; kicker: string; title: string; text: string; cta?: { label: string; onClick: () => void } | null }) {
  return (
    <div style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-28)', padding: '8px 0 24px' }}>
      <div aria-hidden="true" className="coops-icdemo" style={{ flex: '0 0 260px', height: 320, boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: `2px dashed ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.8 }}><EcoIcon name={icon} size={64} stroke={color} /></div>
      <div style={{ flex: '1 1 260px', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
        <span style={{ ...label(11, '0.08em'), color }}>{kicker}</span>
        <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</h2>
        <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.55, color: 'var(--ink-300)' }}>{text}</p>
        {cta && <button type="button" onClick={cta.onClick} className="hb-new" style={{ alignSelf: 'flex-start', marginTop: 6, fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--ink-900)', background: color, border: '2px solid var(--ink-900)', borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 18px', cursor: 'pointer' }}>{cta.label}</button>}
      </div>
    </div>
  );
}

/** Notas de 1 a 5: cheio até hoje, tracejado até o alvo. O texto ao lado diz o mesmo, por isso é decorativo. */
export function Meter({ now, target, big }: { now: number; target: number; big?: boolean }) {
  return (
    <span aria-hidden="true" style={{ display: 'flex', gap: big ? 'var(--sp-8)' : 'var(--sp-6)' }}>
      {[1, 2, 3, 4, 5].map((i) => {
        const dot = <span key={i} className="eco-meter" style={{ ...(big ? { width: 30, height: 30 } : {}), background: i <= now ? 'var(--ink-900)' : i <= target ? 'transparent' : paper(55), border: `2px ${i > now && i <= target ? 'dashed' : 'solid'} var(--ink-900)` }} />;
        return big ? <span key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-6)' }}>{dot}<span style={label(11, '0')}>{i}</span></span> : dot;
      })}
    </span>
  );
}

export const SectionHead = ({ id, title, hint }: { id: string; title: string; hint: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--sp-8)' }}><h2 id={id} style={{ margin: 0, fontSize: 'var(--fs-22)', fontWeight: 700 }}>{title}</h2><span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{hint}</span></div>
);
/** Link "Remover…" do resumo, com a confirmação. */
export const RemoveLink = ({ children, busy, onClick }: { children: ReactNode; busy: boolean; onClick: () => void }) => (
  <button type="button" className="eco-link" disabled={busy} onClick={onClick} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--ink-900)', background: 'transparent', border: 0, minHeight: 44, padding: '6px 0', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{children}</button>
);
export const Choices = <T extends string | number>({ title, items, value, onPick, text }: { title: string; items: readonly T[]; value: T | null; onPick: (v: T) => void; text?: (v: T) => string }) => (
  <>
    <span style={label()}>{title}</span>
    <div role="radiogroup" aria-label={title} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
      {items.map((v) => <button key={v} type="button" role="radio" aria-checked={value === v} className="tw-chip" onClick={() => onPick(v)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-13)', color: value === v ? 'var(--paper)' : 'var(--ink-900)', background: value === v ? 'var(--ink-900)' : 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 40, minWidth: 40, padding: '6px 12px', cursor: 'pointer' }}>{text ? text(v) : v}</button>)}
    </div>
  </>
);
export const pageStyle: CSSProperties = { minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px', overflowX: 'clip' };
export const columnStyle: CSSProperties = { maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' };
export const gridStyle: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-28)' };

/** Chamada às rotas do ecossistema: devolve o corpo ou a mensagem para mostrar. */
export async function ecoFetch<T = unknown>(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<{ data: T } | { error: string }> {
  try {
    const r = await fetch(url, { method, ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    const data = await r.json().catch(() => ({}));
    return r.ok ? { data } : { error: data.error ?? `Não deu para ${method === 'DELETE' ? 'remover' : 'salvar'}. Tente de novo.` };
  } catch { return { error: 'Sem conexão. Tente de novo.' }; }
}
