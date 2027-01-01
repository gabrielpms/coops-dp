import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Renaming } from './useSkillEditor';
import type { SkillEntry } from './skillEdits';

/** Peças de texto comuns às cartas dos decks de perguntas. */
export const Title = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{children}</span>;
export const Help = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</span>;
export const Err = ({ show, children }: { show?: boolean; children: ReactNode }) => (show ? <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{children}</span> : null);
export const SummaryRow = ({ k, v }: { k: string; v: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px' }}>
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-11)', letterSpacing: '0.06em' }}>{k}</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4, whiteSpace: 'pre-line' }}>{v}</span>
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
          {it}<Cross />
        </button>
      ))}
    </div>
  );
}

const Cross = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;

/**
 * Skills do projeto: tocar no nome de uma skill salva abre a edição ali mesmo; o × tira.
 * A escrita agora só tem o ×. Estado e regras em useSkillEditor. Fica fora dos decks para não perder o foco a cada tecla.
 */
export function SkillChips({ items, renaming, maxLength = 200, onStart, onText, onSave, onCancel, onRemove }: {
  items: SkillEntry[]; renaming: Renaming | null; maxLength?: number;
  onStart: (id: string) => void; onText: (v: string) => void; onSave: () => void; onCancel: () => void; onRemove: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  // o foco volta ao nome quando a edição fecha, e vai ao × vizinho quando uma skill sai
  const editing = renaming?.id ?? null;
  const before = useRef({ editing, count: items.length });
  const removed = useRef<number | null>(null);
  useEffect(() => {
    const was = before.current;
    before.current = { editing, count: items.length };
    if (was.editing && !editing) box.current?.querySelector<HTMLElement>(`[data-skill="${was.editing}"]`)?.focus();
    if (removed.current !== null && items.length < was.count) {
      const all = box.current?.querySelectorAll<HTMLElement>('[data-remove]') ?? [];
      (all[Math.min(removed.current, all.length - 1)] ?? box.current)?.focus();
    }
    removed.current = null;
  }, [editing, items.length]);
  return (
    <div ref={box} role="group" aria-label="Skills escolhidas" tabIndex={-1} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', outline: 'none' }}>
      {items.map((s, i) => (s.id !== null && s.id === editing && renaming ? (
        <form key={s.id} onSubmit={(e) => { e.preventDefault(); onSave(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCancel(); } }}
          style={{ flex: '1 1 100%', minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', alignItems: 'center' }}>
          <Input type="text" autoFocus onFocus={(e) => e.target.select()} aria-label={`Novo nome de ${s.name}`} aria-invalid={!!renaming.error} aria-describedby={renaming.error ? 'skill-nome-erro' : undefined} maxLength={maxLength} value={renaming.text} onChange={(e) => onText(e.target.value)} style={{ flex: '1 1 200px', width: 'auto', minWidth: 0 }} />
          <Button variant="dark" size="sm" type="submit">Salvar nome</Button>
          <Button variant="outline" size="sm" onClick={onCancel}>Cancelar</Button>
          {renaming.error && <span id="skill-nome-erro" style={{ flex: '1 1 100%' }}><Err show>{renaming.error}</Err></span>}
        </form>
      ) : (
        <span key={s.id ?? `nova-${s.name}`} className="wz-skill">
          {s.id !== null ? <button type="button" className="wz-skill-name" data-skill={s.id} aria-label={`Renomear ${s.name}`} onClick={() => onStart(s.id!)}>{s.name}</button> : <span className="wz-skill-name">{s.name}</span>}
          <button type="button" className="wz-skill-x" data-remove="" aria-label={`Remover ${s.name}`} onClick={() => { removed.current = i; onRemove(i); }}><Cross /></button>
        </span>
      )))}
    </div>
  );
}
