'use client';
import { forgetSession } from '@/components/nav/forgetSession';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/ds/Button';
import { PasswordField } from '@/components/ds/PasswordField';
import { label } from '@/components/ds/tokens';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import type { InviteView } from '@/app/cadastro/CadastroClient';
import { request } from '@/components/net/request';

/** Convite aberto por quem já está com a conta aberta, ou link que não vale mais. */
export function ConviteClient({ invite, me }: { invite?: InviteView; me?: { email: string; role: 'IC' | 'MANAGER'; /** a senha atual foi criada pela liderança de outro projeto */ needsPassword: boolean } }) {
  const { go } = useCoopsRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const mine = !!invite && invite.email === me?.email;
  const post = async (url: string, body?: object) => {
    setBusy(true); setError('');
    try {
      const r = await request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? 'Não deu certo. Tente de novo.'); setBusy(false); return null; }
      return d as { next?: string };
    } catch { setError('Sem conexão. Tente de novo.'); setBusy(false); return null; }
  };
  const roleName = invite?.position === 'MANAGER' ? 'manager' : 'IC';
  const accept = async () => { if (me?.needsPassword && password.length < 8) { setError('A senha precisa ter pelo menos 8 caracteres'); return; } const d = await post('/api/invites/accept', { code: invite!.code, ...(me?.needsPassword ? { newPassword: password } : {}) }); if (d) go(d.next ?? '/hub'); };
  // recarrega a página inteira para o convite abrir sem a conta anterior
  const leave = async () => { if (await post('/api/auth/logout')) { forgetSession(); window.location.reload(); } };
  const text = { margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5, color: 'var(--ink-300)' };
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-20)', boxSizing: 'border-box' }}>
      <form onSubmit={(e) => { e.preventDefault(); if (mine && !busy) void accept(); }} style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <CoopsLink href="/" style={{ color: 'var(--paper)', textDecoration: 'none', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></CoopsLink>
        <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>CONVITE</span>
        <h1 style={{ margin: 0, fontSize: 'var(--fs-40)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>{!invite ? 'Este convite não vale mais' : mine ? `Entrar em ${invite.project}?` : 'Este convite é de outra conta'}</h1>
        {!invite ? <p style={text}>Ele já foi usado ou foi cancelado. Peça um link novo a quem convidou você.</p>
          : mine ? <p style={text}>{invite.from} convidou você como {roleName}. Os managers do projeto passam a ver o seu perfil e os seus registros nele.{me!.role !== invite.position ? ` Sua conta passa a ter o papel de ${roleName}.` : ''}</p>
          : <p style={text}>O convite é para {invite.email}, e você está na conta {me?.email}. Saia e entre com o e-mail do convite.</p>}
        {mine && me?.needsPassword && <PasswordField id="cv-senha" label="Crie uma senha só sua" autoComplete="new-password" value={password} onChange={setPassword} hint="A atual foi criada por quem cadastrou você. Mínimo de 8 caracteres." />}
        {!invite ? <ButtonLink variant="accent" href="/hub">Ir para a Coops</ButtonLink>
          : <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
            {mine ? <Button variant="accent" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar no projeto'}</Button> : <Button variant="accent" disabled={busy} onClick={leave}>{busy ? 'Saindo…' : 'Sair desta conta'}</Button>}
            <Button variant="ghost" disabled={busy} onClick={() => go('/hub')}>Agora não</Button>
          </div>}
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      </form>
    </main>
  );
}
