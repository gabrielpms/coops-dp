'use client';
import { useState } from 'react';
import { darkBtn, label } from '@/components/ds/tokens';

type Params = { client_id: string; redirect_uri: string; code_challenge: string; state: string };
export function AuthorizeClient({ app, host, params, user, isManager, problem }: { app?: string; host?: string; params?: Params; user?: { name: string; email: string }; isManager?: boolean; problem?: string }) {
  const [busy, setBusy] = useState<null | 'yes' | 'no'>(null);
  const [error, setError] = useState('');
  const decide = async (approve: boolean) => {
    if (!params) return;
    setBusy(approve ? 'yes' : 'no'); setError('');
    try {
      const r = await fetch('/api/oauth/authorize', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...params, state: params.state || undefined, approve }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? 'Não deu certo. Tente de novo.'); setBusy(null); return; }
      window.location.assign(d.redirect);
    } catch { setError('Sem conexão. Tente de novo.'); setBusy(null); }
  };
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-20)' }}>
      <div style={{ width: '100%', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
        <span style={{ color: 'var(--paper)', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em' }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></span>
        <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>CONECTAR O SEU CLAUDE</span>
        {problem ? (<>
          <h1 style={{ margin: 0, fontSize: 'var(--fs-34)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Não deu para conectar</h1>
          <p role="alert" style={{ margin: 0, fontSize: 'var(--fs-16)', color: 'var(--ink-300)' }}>{problem} Volte ao aplicativo e tente conectar de novo.</p>
        </>) : !isManager ? (<>
          <h1 style={{ margin: 0, fontSize: 'var(--fs-34)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Só managers conectam o Claude</h1>
          <p style={{ margin: 0, fontSize: 'var(--fs-16)', color: 'var(--ink-300)' }}>Você entrou como {user?.email}. Peça a um manager do projeto, ou entre com a conta dele.</p>
        </>) : (<>
          <h1 style={{ margin: 0, fontSize: 'var(--fs-34)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Permitir que <span style={{ color: 'var(--deck-agente)' }}>{app}</span> acesse as suas iniciativas?</h1>
          <div style={{ background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', fontSize: 'var(--fs-15)' }}>
            <span>Conta: <b>{user?.name}</b> · {user?.email}</span>
            <span style={{ color: 'var(--ink-300)' }}>O aplicativo poderá, em seu nome: ver as iniciativas dos seus projetos, ler o contexto e os arquivos do material, e enviar o resultado da análise para a mesa. Ele não vê senhas nem chaves das integrações.</span>
            <span style={{ color: 'var(--ink-300)', fontSize: 'var(--fs-13)' }}>Retorno para: {host}. Você pode revogar o acesso em Administração › Integrações.</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
            <button type="button" disabled={busy !== null} onClick={() => decide(true)} style={{ ...darkBtn, background: 'var(--lilac-300)', color: 'var(--ink-900)', opacity: busy ? 0.7 : 1 }}>{busy === 'yes' ? 'Conectando…' : 'Permitir'}</button>
            <button type="button" disabled={busy !== null} onClick={() => decide(false)} style={{ ...darkBtn, background: 'transparent', border: '1.5px solid var(--ink-400)' }}>{busy === 'no' ? 'Voltando…' : 'Negar'}</button>
          </div>
          {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        </>)}
      </div>
    </main>
  );
}
