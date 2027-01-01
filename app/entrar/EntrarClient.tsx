'use client';
import { Button } from '@/components/ds/Button';
import { Input } from '@/components/ds/Field';
import { useState } from 'react';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { Spinner } from '@/components/ds/ScreenLoader';
import { PasswordField } from '@/components/ds/PasswordField';
import { label } from '@/components/ds/tokens';
import { request } from '@/components/net/request';

export function EntrarClient({ next }: { next?: string }) {
  const { go } = useCoopsRouter();
  const [v, setV] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) });
      const d = await r.json();
      if (!r.ok) { setError(d.error ?? 'Não foi possível entrar.'); setBusy(false); return; }
      if (d.provisional) go(`${d.next}${next ? `?next=${encodeURIComponent(next)}` : ''}`);
      else if (next && next.startsWith('/oauth/')) window.location.assign(next); else go(next ?? d.next);
    } catch { setError('Sem conexão. Tente de novo.'); setBusy(false); }
  };
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-20)' }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}>
        <CoopsLink href="/" style={{ color: 'var(--paper)', textDecoration: 'none', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></CoopsLink>
        <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>ENTRAR</span>
        <h1 style={{ margin: 0, fontSize: 'var(--fs-40)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Que bom ter você de volta</h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
          <label htmlFor="ent-email" style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>E-mail de trabalho</label>
          <Input tone="desk" id="ent-email" type="email" required autoComplete="email" placeholder="voce@empresa.com" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </div>
        <PasswordField id="ent-senha" label="Senha" autoComplete="current-password" value={v.password} onChange={(password) => setV({ ...v, password })} />
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        <Button variant="accent" type="submit" disabled={busy} style={{ cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1 }}>{busy && <Spinner />}{busy ? 'Entrando…' : 'Entrar'}</Button>
        <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)', textAlign: 'center' }}>Ainda não tem conta? <CoopsLink href={next?.startsWith('/convite/') ? next : '/cadastro'}>Criar conta</CoopsLink></p>
      </form>
    </main>
  );
}
