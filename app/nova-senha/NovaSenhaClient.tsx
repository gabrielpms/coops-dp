'use client';
import { forgetSession } from '@/components/nav/forgetSession';
import { useState } from 'react';
import { Button } from '@/components/ds/Button';
import { PasswordField } from '@/components/ds/PasswordField';
import { label } from '@/components/ds/tokens';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { request } from '@/components/net/request';

/** Primeiro acesso com a senha provisória: a pessoa cria a sua antes de ver qualquer projeto. */
export function NovaSenhaClient({ email, next }: { email: string; next?: string }) {
  const { go } = useCoopsRouter();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const post = async (url: string, body: object, then: () => void) => {
    setBusy(true); setError('');
    try {
      const r = await request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? 'Não deu certo. Tente de novo.'); setBusy(false); return; }
      then();
    } catch { setError('Sem conexão. Tente de novo.'); setBusy(false); }
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 8) { setError('A senha precisa ter pelo menos 8 caracteres'); return; }
    void post('/api/me/password', { newPassword: password }, () => { if (next?.startsWith('/oauth/')) window.location.assign(next); else go(next ?? '/hub'); });
  };
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-20)', boxSizing: 'border-box' }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 460, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <CoopsLink href="/" style={{ color: 'var(--paper)', textDecoration: 'none', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></CoopsLink>
        <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>PRIMEIRO ACESSO</span>
        <h1 style={{ margin: 0, fontSize: 'var(--fs-40)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Crie a sua senha</h1>
        <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5, color: 'var(--ink-300)' }}>A senha que você recebeu era provisória. A partir de agora, você entra com {email} e a senha que criar aqui. Só você sabe qual é.</p>
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField id="ns-senha" label="Nova senha" autoComplete="new-password" value={password} onChange={setPassword} hint="Mínimo de 8 caracteres, diferente da que você recebeu." />
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
          <Button variant="accent" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Criar senha e entrar'}</Button>
          <Button variant="ghost" disabled={busy} onClick={() => void post('/api/auth/logout', {}, () => { forgetSession(); window.location.assign('/entrar'); })}>Sair</Button>
        </div>
      </form>
    </main>
  );
}
