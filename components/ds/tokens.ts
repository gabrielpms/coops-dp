import type { CSSProperties } from 'react';

export const mono: CSSProperties = { fontFamily: "'JetBrains Mono', monospace" };
export const label = (size = 11, ls = '0.06em'): CSSProperties => ({ ...mono, fontSize: size, letterSpacing: ls });

export const chipStyle = (on: boolean): CSSProperties => ({
  fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-13)', textAlign: 'left', color: on ? 'var(--paper)' : 'var(--ink-900)', background: on ? 'var(--ink-900)' : 'transparent',
  border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 44, minWidth: 44, padding: '6px 10px', cursor: 'pointer',
});
export const removableChip: CSSProperties = {
  fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)',
  minHeight: 44, padding: '6px 10px 6px 14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)',
};

export const SEGMENT_ICON: Record<string, string> = {
  Healthtech: 'M32 54S10 40 10 24a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 16-22 30-22 30zM18 30h8l3-6 5 12 3-6h9',
};
export const BUILDING_ICON = 'M12 20h40v36H12zM24 20v-8h16v8M12 34h40M28 34v6h8v-6';
export const segmentIcon = (seg: string) => SEGMENT_ICON[seg] ?? BUILDING_ICON;
