'use client';
import { useState } from 'react';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { Spinner } from '@/components/ds/ScreenLoader';
import { PasswordField } from '@/components/ds/PasswordField';
import { deskInput, label } from '@/components/ds/tokens';

export function EntrarClient({ next }: { next?: string }) {
  const { go } = useCoopsRouter();
  const [v, setV] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focus, setFocus] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) });
      const d = await r.json();
      if (!r.ok) { setError(d.error ?? 'Não foi possível entrar.'); setBusy(false); return; }
      if (next && next.startsWith('/oauth/')) window.location.assign(next); else go(next ?? d.next);
    } catch { setError('Sem conexão. Tente de novo.'); setBusy(false); }
  };
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-20)' }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}>
        <CoopsLink href="/" style={{ color: 'var(--paper)', textDecoration: 'none', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em' }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></CoopsLink>
        <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>ENTRAR</span>
        <h1 style={{ margin: 0, fontSize: 'var(--fs-40)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Que bom ter você de volta</h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
          <label htmlFor="ent-email" style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>E-mail de trabalho</label>
          <input id="ent-email" type="email" required autoComplete="email" placeholder="voce@empresa.com" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={deskInput(focus)} />
        </div>
        <PasswordField id="ent-senha" label="Senha" autoComplete="current-password" value={v.password} onChange={(password) => setV({ ...v, password })} />
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        <button type="submit" disabled={busy} style={{ minHeight: 52, color: 'var(--ink-900)', background: 'var(--lilac-300)', border: 0, fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-16)', borderRadius: 'var(--r-14)', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-10)' }}>{busy && <Spinner />}{busy ? 'Entrando…' : 'Entrar'}</button>
        <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)', textAlign: 'center' }}>Ainda não tem conta? <CoopsLink href="/cadastro">Criar conta</CoopsLink></p>
      </form>
    </main>
  );
}
