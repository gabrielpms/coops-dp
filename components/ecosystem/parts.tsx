import { Button } from '@/components/ds/Button';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { label, mono } from '@/components/ds/tokens';
import { request } from '@/components/net/request';

const paper = (pct: number) => `color-mix(in srgb, var(--paper) ${pct}%, transparent)`;
const ink = (pct: number) => `color-mix(in srgb, var(--ink-900) ${pct}%, transparent)`;
export const clamp = (lines: number): CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' });

export function EcoEmpty({ color, icon, kicker, title, text, cta }: { color: string; icon: EcoIconName; kicker: string; title: string; text: string; cta?: { label: string; onClick: () => void } | null }) {
  return (
    <div style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-28)', padding: '8px 0 24px' }}>
      <div aria-hidden="true" className="coops-icdemo" style={{ flex: '0 0 260px', height: 320, boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: `2px dashed ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.8 }}><EcoIcon name={icon} size={64} stroke={color} /></div>
      <div style={{ flex: '1 1 260px', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
        <span style={{ ...label(11, '0.08em'), color }}>{kicker}</span>
        <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</h2>
        <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.55, color: 'var(--ink-300)' }}>{text}</p>
        {cta && <Button variant="accent" color={color} size="md" onClick={cta.onClick} className="hb-new" style={{ alignSelf: 'flex-start', marginTop: 6 }}>{cta.label}</Button>}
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
export const Choices = <T extends string | number>({ title, items, value, onPick, text, invalid }: { title: string; items: readonly T[]; value: T | null; onPick: (v: T) => void; text?: (v: T) => string; invalid?: boolean }) => (
  <>
    <span style={label()}>{title}</span>
    <div role="radiogroup" aria-label={title} aria-invalid={invalid} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
      {items.map((v) => <button key={v} type="button" role="radio" aria-checked={value === v} className="tw-chip" onClick={() => onPick(v)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-13)', color: value === v ? 'var(--paper)' : 'var(--ink-900)', background: value === v ? 'var(--ink-900)' : 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 44, minWidth: 44, padding: '6px 10px', cursor: 'pointer' }}>{text ? text(v) : v}</button>)}
    </div>
  </>
);
export const pageStyle: CSSProperties = { minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px', overflowX: 'clip' };
export const columnStyle: CSSProperties = { maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' };
export const gridStyle: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-28)' };

/** Chamada às rotas do ecossistema: devolve o corpo ou a mensagem para mostrar. */
export async function ecoFetch<T = unknown>(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<{ data: T } | { error: string }> {
  try {
    const r = await request(url, { method, ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    const data = await r.json().catch(() => ({}));
    return r.ok ? { data } : { error: data.error ?? `Não deu para ${method === 'DELETE' ? 'remover' : 'salvar'}. Tente de novo.` };
  } catch { return { error: 'Sem conexão. Tente de novo.' }; }
}
