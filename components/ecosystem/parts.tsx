import type { CSSProperties, ReactNode, Ref } from 'react';
import { EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';

const paper = (pct: number) => `color-mix(in srgb, var(--paper) ${pct}%, transparent)`;
const ink = (pct: number) => `color-mix(in srgb, var(--ink-900) ${pct}%, transparent)`;
export const clamp = (lines: number): CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' });

/** Banner das três telas. `layers` desenha a pilha atrás do ícone (deck aberto): 1 camada com 1+ cartas, 2 com 3+. */
export function EcoBanner({ bg, kicker, title, text, stats, icon, action, layers, empty, bannerRef }: {
  bg: string; kicker?: string; title: string; text?: string; stats: [string, string][]; icon: ReactNode; action?: { label: string; onClick: () => void } | null; layers?: number; empty?: boolean; bannerRef?: Ref<HTMLElement>;
}) {
  const deck = layers !== undefined, k = deck ? 'coops-dkban' : 'coops-mban';
  const layer = (n: number, shade: number, t: string) => <span key={n} className="coops-dkly" data-layer={n} style={{ background: `color-mix(in srgb, ${bg} ${shade}%, black)`, transform: t }} />;
  return (
    <section ref={bannerRef} className={deck ? 'coops-icdemo coops-dkban' : 'coops-mban'} aria-labelledby="eco-title" style={{ position: 'relative', borderRadius: 'var(--r-26)', border: '2px solid var(--ink-900)', background: bg, color: 'var(--ink-900)', padding: '26px 30px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '24px 28px', overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.45)' }}>
      <span aria-hidden="true" className={`${k}-ring`} style={{ position: 'absolute', right: -70, bottom: -110, width: 320, height: 320, borderRadius: '50%', border: `2px solid ${ink(18)}`, boxShadow: `0 0 0 44px ${ink(4)}`, pointerEvents: 'none' }} />
      <div aria-hidden="true" style={{ position: 'relative', flex: 'none', width: 116, height: 116 }}>
        {(layers ?? 0) >= 2 && layer(2, 62, 'rotate(6deg) translate(7px,-7px)')}
        {(layers ?? 0) >= 1 && layer(1, 80, 'rotate(3deg) translate(3px,-3px)')}
        <div className={`${k}-ic`} style={{ position: 'relative', width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: `2px ${empty ? 'dashed' : 'solid'} var(--ink-900)`, background: `linear-gradient(${paper(55)}, ${paper(55)}), ${bg}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-52)', fontWeight: 800, letterSpacing: '-0.05em' }}>{icon}</div>
      </div>
      <div style={{ position: 'relative', flex: '1 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        {kicker && <span style={label(12, '0.1em')}>{kicker}</span>}
        <h1 id="eco-title" style={{ margin: 0, fontSize: 'clamp(38px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1, overflowWrap: 'anywhere' }}>{title}</h1>
        {text && <p data-subtitle style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.45, maxWidth: 640, overflowWrap: 'anywhere' }}>{text}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', marginTop: 6 }}>
          {stats.map(([n, t]) => <span key={t} data-stat style={{ display: 'inline-flex', alignItems: 'baseline', gap: 'var(--sp-6)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '6px 12px', fontSize: 'var(--fs-13)', fontWeight: 600, background: paper(55) }}><span style={mono}>{n}</span>{t}</span>)}
        </div>
      </div>
      <div style={{ position: 'relative', flex: 'none' }}>
        {action
          ? <button type="button" className={deck ? 'coops-dkban-add' : 'coops-mban-btn'} onClick={action.onClick} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 20px', cursor: 'pointer' }}>{action.label}</button>
          : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', minHeight: 48, boxSizing: 'border-box', padding: '0 14px', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: paper(55), fontSize: 'var(--fs-13)' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>Só o manager edita</span>}
      </div>
    </section>
  );
}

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
