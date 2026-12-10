import type { CSSProperties } from 'react';

export const mono: CSSProperties = { fontFamily: "'JetBrains Mono', monospace" };
export const label = (size = 11, ls = '0.06em'): CSSProperties => ({ ...mono, fontSize: size, letterSpacing: ls });

/** Campo sobre carta clara (deck de perguntas) */
export const cardInput: CSSProperties = {
  fontFamily: 'inherit', fontSize: 'var(--fs-16)', lineHeight: 1.5, color: 'var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 65%, transparent)',
  border: '1.5px solid color-mix(in srgb, var(--ink-900) 30%, transparent)', borderRadius: 'var(--r-12)', padding: '12px 14px', boxSizing: 'border-box', width: '100%', minHeight: 52,
};
/** Campo sobre a mesa (formulários escuros) */
export const deskInput = (focus = false): CSSProperties => ({
  fontFamily: 'inherit', fontSize: 'var(--fs-16)', color: 'var(--paper)', background: 'var(--ink-800)', borderRadius: 'var(--r-10)', minHeight: 52, padding: '0 14px',
  border: `1.5px solid ${focus ? 'var(--lilac-300)' : 'var(--ink-600)'}`, boxShadow: focus ? '0 0 0 4px color-mix(in srgb, var(--lilac-300) 18%, transparent)' : 'none', boxSizing: 'border-box', width: '100%',
});
export const darkBtn: CSSProperties = {
  flex: 'none', fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'var(--ink-900)', border: 0, borderRadius: 'var(--r-12)', minHeight: 52, padding: '0 18px', cursor: 'pointer',
};
export const chipStyle = (on: boolean): CSSProperties => ({
  fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-13)', textAlign: 'left', color: on ? 'var(--paper)' : 'var(--ink-900)', background: on ? 'var(--ink-900)' : 'transparent',
  border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 38, padding: '6px 12px', cursor: 'pointer',
});
export const removableChip: CSSProperties = {
  fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)',
  minHeight: 40, padding: '6px 10px 6px 14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)',
};

export const SEGMENT_ICON: Record<string, string> = {
  Healthtech: 'M32 54S10 40 10 24a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 16-22 30-22 30zM18 30h8l3-6 5 12 3-6h9',
};
export const BUILDING_ICON = 'M12 20h40v36H12zM24 20v-8h16v8M12 34h40M28 34v6h8v-6';
export const segmentIcon = (seg: string) => SEGMENT_ICON[seg] ?? BUILDING_ICON;
