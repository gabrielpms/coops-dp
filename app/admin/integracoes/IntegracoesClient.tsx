'use client';
import { useState } from 'react';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { IconDeck, IconPlug } from '@/components/ds/icons/AdminIcons';
import { OldKeySheet } from '@/components/admin/OldKeySheet';
import { FigmaTokenDeck } from '@/components/admin/FigmaTokenDeck';
import { McpDeck } from '@/components/admin/McpDeck';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import type { IntegrationState } from '@/lib/agent/settings';
import { request } from '@/components/net/request';

const OFF_BG = 'var(--ink-300)';

/** Chave liga/desliga (role="switch"): trilho com contorno em tinta, bolinha menta quando ligada. Fica sobre o card, fora do botão dele. */
function Toggle({ on, label, busy, onChange }: { on: boolean; label: string; busy: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => onChange(!on)} className="coops-tg"
      style={{ position: 'absolute', top: 22, left: 90, zIndex: 2, width: 54, height: 32, boxSizing: 'border-box', borderRadius: 'var(--r-pill)', border: '2px solid var(--ink-900)', background: on ? 'var(--ink-900)' : 'transparent', padding: 'var(--sp-4)', cursor: busy ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start', transition: 'background-color .2s ease' }}>
      <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', background: on ? 'var(--deck-agente)' : 'var(--ink-900)', transition: 'background-color .2s ease' }} />
    </button>
  );
}

export function IntegracoesClient({ user, state }: { user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; state: IntegrationState }) {
  const { refresh } = useCoopsRouter();
  const [keySheet, setKeySheet] = useState(false);
  const [figmaDeck, setFigmaDeck] = useState(false);
  const [mcpDeck, setMcpDeck] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const meAvatar = { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) };

  const toggle = async (key: string, enabled: boolean) => {
    setToggling(key); setMsg(null);
    try {
      const r = await request('/api/me/integrations/anthropic/skills', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, enabled }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg({ ok: false, text: d.error ?? 'Não deu certo. Tente de novo.' }); return; }
      refresh();
    } catch { setMsg({ ok: false, text: 'Sem conexão. Tente de novo.' }); } finally { setToggling(null); }
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view="int" title="Integrações" desc="A análise das iniciativas roda no Claude de cada pessoa: cada uma conecta o seu. Aqui você liga ou desliga as frentes que entram na análise dos seus projetos, e conecta o Figma para importar telas por link." meAvatar={meAvatar} back={{ href: '/admin', label: 'Administração' }}
          cta={{ label: 'Conectar o meu Claude', onClick: () => setMcpDeck(true) }} />
        {msg && <div role="status" style={{ borderRadius: 'var(--r-14)', padding: '12px 16px', fontSize: 'var(--fs-15)', fontWeight: 600, background: msg.ok ? 'var(--deck-agente)' : 'var(--deck-jornada)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)' }}>{msg.text}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          <AdminCard bg="var(--deck-saude)" icon={<IconPlug bg="var(--deck-saude)" />} big="MCP" bigLabel="SEU CLAUDE" kicker="CLAUDE DE CADA PESSOA" title="Analisar com o seu Claude" foot="Toque para conectar o seu ou ver as conexões" aria="Conectar o seu Claude" onClick={() => setMcpDeck(true)} />
          {state.skills.map((s, i) => {
            const bg = s.enabled ? 'var(--deck-agente)' : OFF_BG;
            return (
              <div key={s.key} style={{ position: 'relative', opacity: s.enabled ? 1 : 0.82 }}>
                <AdminCard bg={bg} icon={<IconDeck bg={bg} />} big={String(i + 1).padStart(2, '0')} bigLabel={s.enabled ? 'LIGADA' : 'DESLIGADA'} kicker="SKILL DA ANÁLISE" title={s.title} foot={s.enabled ? s.sub : 'Desligada: não entra nas análises'} />
                <Toggle on={s.enabled} busy={toggling === s.key} label={`${s.enabled ? 'Desligar' : 'Ligar'} a skill ${s.title}`} onChange={(next) => toggle(s.key, next)} />
              </div>
            );
          })}
          <AdminCard bg="var(--deck-brain)" icon={<IconPlug bg="var(--deck-brain)" />} big={state.figma.configured ? 'ON' : 'OFF'} bigLabel="TOKEN" kicker="FIGMA" title="Importar telas por link" foot={state.figma.configured ? `Conectado · •••• ${state.figma.last4}` : 'Opcional. Toque para ver onde achar o token e importar telas por link'} aria="Cadastrar ou trocar o token do Figma" onClick={() => setFigmaDeck(true)} />
          {state.configured && <AdminCard bg="var(--ink-300)" icon={<IconPlug bg="var(--ink-300)" />} big={`•• ${state.last4}`} bigLabel="CHAVE" kicker="ANTHROPIC" title="Chave da API" foot="Não é mais usada nas análises. Toque para remover" aria="Remover a chave da Anthropic" onClick={() => setKeySheet(true)} />}
        </div>
      </div>
      {mcpDeck && <McpDeck onClose={() => setMcpDeck(false)} />}
      {figmaDeck && <FigmaTokenDeck configured={state.figma.configured} last4={state.figma.last4} onClose={() => setFigmaDeck(false)} onSaved={(text) => { setFigmaDeck(false); setMsg({ ok: true, text }); refresh(); }} />}
      {keySheet && <OldKeySheet last4={state.last4} onClose={() => setKeySheet(false)} onRemoved={() => { setKeySheet(false); setMsg({ ok: true, text: 'Chave da Anthropic removida.' }); refresh(); }} />}
    </div>
  );
}
