import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import type { ReactNode } from 'react';

/** Peças de texto comuns às cartas dos decks de perguntas. */
export const Title = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{children}</span>;
export const Help = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</span>;
export const Err = ({ show, children }: { show?: boolean; children: ReactNode }) => (show ? <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{children}</span> : null);
export const SummaryRow = ({ k, v }: { k: string; v: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px' }}>
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-10)', letterSpacing: '0.06em' }}>{k}</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4, whiteSpace: 'pre-line' }}>{v}</span>
  </div>
);

import { removableChip } from '../ds/tokens';

/** Campo + botão "Adicionar" (Enter também adiciona). Definido fora do deck para não perder o foco a cada tecla. */
export function AddRow({ value, onChange, onAdd, placeholder, aria }: { value: string; onChange: (v: string) => void; onAdd: () => void; placeholder: string; aria: string }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onAdd(); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}>
      <Input type="text" aria-label={aria} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} style={{ flex: '1 1 auto' }} />
      <Button variant="dark" type="submit">Adicionar</Button>
    </form>
  );
}
export function ChipList({ items, onRemove }: { items: string[]; onRemove: (i: number) => void }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
      {items.map((it, i) => (
        <button key={it} type="button" onClick={() => onRemove(i)} aria-label={`Remover ${it}`} className="tw-chip" style={removableChip}>
          {it}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      ))}
    </div>
  );
}
