'use client';
import { Input } from '@/components/ds/Field';
import { useState } from 'react';

/** Campo de senha com botão de mostrar/ocultar (alvo de toque de 44 px). */
export function PasswordField({ id, label, value, onChange, autoComplete, hint, required = true }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: 'new-password' | 'current-password'; hint?: string; required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
      <label htmlFor={id} style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <Input tone="desk" id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} required={required} value={value} onChange={(e) => onChange(e.target.value)} style={{ paddingRight: 72 }} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} style={{ position: 'absolute', right: 8, top: 4, width: 56, height: 44, padding: 0, border: 0, background: 'transparent', color: 'var(--lilac-300)', fontFamily: 'inherit', fontSize: 'var(--fs-13)', fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer' }}>{show ? 'Ocultar' : 'Mostrar'}</button>
      </div>
      {hint && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{hint}</span>}
    </div>
  );
}
