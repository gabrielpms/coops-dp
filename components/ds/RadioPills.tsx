import type { KeyboardEvent } from 'react';
import { FilterPill } from './FilterPill';

/**
 * Escolha única em pílulas, sobre carta clara. O Tab entra no grupo uma vez só; as setas trocam a opção.
 * `labelledBy` aponta para o texto que dá nome ao grupo; sem ele, use `aria`.
 */
export function RadioPills<T extends string>({ options, value, onChange, aria, labelledBy, describedBy }: {
  options: readonly (readonly [T, string])[]; value: T | null; onChange: (v: T) => void; aria?: string; labelledBy?: string; describedBy?: string;
}) {
  const at = options.findIndex(([v]) => v === value);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const to = (i + dir + items.length) % items.length;
    items[to].focus(); onChange(options[to][0]);
  };
  return (
    <div role="radiogroup" aria-label={aria} aria-labelledby={labelledBy} aria-describedby={describedBy} onKeyDown={keys} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
      {options.map(([v, text], i) => <FilterPill key={v} as="radio" tone="card" on={v === value} tabIndex={i === Math.max(0, at) ? 0 : -1} onClick={() => onChange(v)}>{text}</FilterPill>)}
    </div>
  );
}
