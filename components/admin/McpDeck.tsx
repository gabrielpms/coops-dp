'use client';
import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { deskInput, darkBtn, label } from '../ds/tokens';

type Tok = { id: string; name: string; last4: string; lastUsedAt: string | null; createdAt: string };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : 'nunca usado');
const box = { background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' } as const;
const code = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 'var(--fs-13)', color: 'var(--paper)', background: 'var(--ink-900)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-10)', padding: '10px 12px', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all', userSelect: 'all' } as const;

/** Conectar o Claude do usuário (Claude Code, por exemplo) ao MCP da plataforma com um token pessoal. */
export function McpDeck({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [tokens, setTokens] = useState<Tok[] | null>(null);
  const [name, setName] = useState('');
  const [fresh, setFresh] = useState<string | null>(null); // o valor do token só existe aqui, até fechar
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const apply = (d: { url?: string; tokens?: Tok[] }) => { if (d.url) setUrl(d.url); if (d.tokens) setTokens(d.tokens); };
  useEffect(() => {
    setUrl(`${window.location.origin}/api/mcp`); // o endereço não depende do banco: aparece mesmo se a lista de tokens falhar
    fetch('/api/me/integrations/mcp')
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) { setError(d.error ?? `Não deu para carregar os tokens (erro ${r.status}).`); setTokens([]); return; }
        apply(d);
      })
      .catch(() => { setError('Sem conexão com a plataforma. Tente de novo.'); setTokens([]); });
  }, []);

  const send = async (method: 'POST' | 'DELETE', body: object) => {
    setBusy(true); setError(null);
    try {
      const r = await fetch('/api/me/integrations/mcp', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? 'Não deu certo. Tente de novo.'); return null; }
      apply(d); return d;
    } catch { setError('Sem conexão. Tente de novo.'); return null; } finally { setBusy(false); }
  };
  const create = async () => { const d = await send('POST', { name }); if (d?.token) { setFresh(d.token); setName(''); } };
  const copy = async (what: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(null), 1800); } catch { /* o texto é selecionável */ } };
  const cmd = fresh ? `claude mcp add --transport http coops ${url} --header "Authorization: Bearer ${fresh}"` : '';

  return (
    <BottomSheet tag="INTEGRAÇÕES · CLAUDE DO USUÁRIO" title="Conectar o seu Claude" sub="A análise roda no seu Claude, com as skills da plataforma. O resultado volta para a mesa da iniciativa." onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
        <div style={box}>
          <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>OPÇÃO A · CONECTOR DO CLAUDE (SEM TOKEN)</span>
          <span style={{ fontSize: 'var(--fs-14)' }}>Nos apps do Claude que aceitam conectores remotos, adicione um conector personalizado com este endereço. Na primeira vez, a plataforma pede o seu login e a sua autorização.</span>
          <pre style={code}>{url || '…'}</pre>
          <div><button type="button" disabled={!url} onClick={() => copy('url', url)} style={darkBtn}>{copied === 'url' ? 'Copiado' : 'Copiar o endereço'}</button></div>
        </div>

        <div style={box}>
          <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>OPÇÃO B · TOKEN PESSOAL (CLAUDE CODE E OUTROS CLIENTES MCP)</span>
          <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
            <input aria-label="Nome do token" placeholder="Ex.: Claude Code do meu notebook" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} style={{ ...deskInput(), flex: '1 1 240px' }} />
            <button type="button" disabled={busy || !name.trim()} onClick={create} style={{ ...darkBtn, background: 'var(--lilac-300)', color: 'var(--ink-900)', opacity: busy || !name.trim() ? 0.6 : 1 }}>{busy ? 'Gerando…' : 'Gerar token'}</button>
          </div>
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>O token dá ao seu Claude o mesmo acesso que você tem às iniciativas. Ele aparece uma única vez e dá para revogar a qualquer momento.</span>
        </div>

        {fresh && (
          <div style={{ ...box, borderColor: 'var(--lilac-300)' }} role="status">
            <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>CONECTE (COPIE AGORA: ELE NÃO APARECE DE NOVO)</span>
            <span style={{ fontSize: 'var(--fs-14)' }}>No Claude Code, rode no terminal:</span>
            <pre style={code}>{cmd}</pre>
            <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => copy('cmd', cmd)} style={darkBtn}>{copied === 'cmd' ? 'Copiado' : 'Copiar o comando'}</button>
              <button type="button" onClick={() => copy('tok', fresh)} style={{ ...darkBtn, background: 'transparent', border: '1.5px solid var(--ink-400)' }}>{copied === 'tok' ? 'Copiado' : 'Copiar só o token'}</button>
            </div>
            <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Em outro cliente MCP, use o endereço <b>{url}</b> (HTTP) e o cabeçalho <b>Authorization: Bearer</b> com o token. Depois, no Claude, peça: “analise a iniciativa X da plataforma”.</span>
          </div>
        )}

        <div style={box}>
          <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>TOKENS ATIVOS</span>
          {tokens === null ? <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Carregando…</span> : tokens.length === 0 ? <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Nenhum token ativo.</span> : tokens.map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-12)', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 'var(--fs-15)' }}>{t.name}</b><span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>•••• {t.last4} · criado em {when(t.createdAt)} · {t.lastUsedAt ? `usado em ${when(t.lastUsedAt)}` : 'nunca usado'}</span></span>
              <button type="button" disabled={busy} onClick={() => send('DELETE', { id: t.id })} aria-label={`Revogar o token ${t.name}`} style={{ ...darkBtn, minHeight: 40, background: 'transparent', border: '1.5px solid var(--ink-400)' }}>Revogar</button>
            </div>
          ))}
        </div>
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        <button type="button" onClick={onClose} style={{ ...darkBtn, alignSelf: 'flex-start', background: 'transparent', border: '1.5px solid var(--ink-400)' }}>Fechar</button>
      </div>
    </BottomSheet>
  );
}
