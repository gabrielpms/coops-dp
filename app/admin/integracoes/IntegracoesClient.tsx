'use client';
import { useState } from 'react';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { IconDeck, IconPlug } from '@/components/ds/icons/AdminIcons';
import { ApiKeyDeck } from '@/components/admin/ApiKeyDeck';
import { FigmaTokenDeck } from '@/components/admin/FigmaTokenDeck';
import { McpDeck } from '@/components/admin/McpDeck';
import { Spinner } from '@/components/ds/ScreenLoader';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { label } from '@/components/ds/tokens';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { MODELS, type SkillStatus } from '@/lib/agent/catalog';
import type { IntegrationState } from '@/lib/agent/settings';

const STATUS_BG: Record<SkillStatus, string> = { ENVIADA: 'var(--deck-agente)', PENDENTE: 'var(--paper)', DESATUALIZADA: 'var(--deck-skills)' };
const OFF_BG = 'var(--ink-300)';
const STATUS_TXT: Record<SkillStatus, string> = { ENVIADA: 'ENVIADA', PENDENTE: 'PENDENTE', DESATUALIZADA: 'DESATUALIZADA' };

/** Chave liga/desliga (role="switch"): trilho com contorno em tinta, bolinha menta quando ligada. Fica sobre o card, fora do botão dele. */
function Toggle({ on, label, busy, onChange }: { on: boolean; label: string; busy: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => onChange(!on)} className="coops-tg"
      style={{ position: 'absolute', top: 22, left: 90, zIndex: 2, width: 54, height: 32, boxSizing: 'border-box', borderRadius: 'var(--r-pill)', border: '2px solid var(--ink-900)', background: on ? 'var(--ink-900)' : 'transparent', padding: 'var(--sp-4)', cursor: busy ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start', transition: 'background-color .2s ease' }}>
      <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', background: on ? 'var(--deck-agente)' : 'var(--ink-900)', transition: 'background-color .2s ease' }} />
    </button>
  );
}

export function IntegracoesClient({ user, state, }: { user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; state: IntegrationState }) {
  const { refresh } = useCoopsRouter();
  const [deck, setDeck] = useState(false);
  const [figmaDeck, setFigmaDeck] = useState(false);
  const [mcpDeck, setMcpDeck] = useState(false);
  const [busy, setBusy] = useState<null | 'skills' | 'test'>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const meAvatar = { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) };
  const allSent = state.skills.filter((s) => s.enabled).every((s) => s.status === 'ENVIADA');
  const modelName = MODELS.find((m) => m.id === state.model)?.name ?? state.model;

  const call = async (kind: 'skills' | 'test', body?: object) => {
    if (!state.configured) { const text = 'Cadastre a chave da Anthropic primeiro.'; if (kind === 'test') setTest({ ok: false, text }); else setMsg({ ok: false, text }); return; }
    setBusy(kind); setMsg(null); if (kind === 'test') setTest(null);
    try {
      const r = await fetch(`/api/me/integrations/anthropic/${kind === 'skills' ? 'skills' : 'test'}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { const text = d.error ?? 'Não deu certo. Tente de novo.'; if (kind === 'test') setTest({ ok: false, text }); else setMsg({ ok: false, text }); return; }
      if (kind === 'test') setTest({ ok: true, text: `A Anthropic respondeu com ${d.skills ?? 'as'} ${d.skills === 1 ? 'skill carregada' : 'skills carregadas'}${d.reply ? ` ("${d.reply}")` : ''}.` });
      else { setMsg({ ok: true, text: 'Skills enviadas para o workspace da Anthropic.' }); refresh(); }
    } catch { const text = 'Sem conexão. Tente de novo.'; if (kind === 'test') setTest({ ok: false, text }); else setMsg({ ok: false, text }); } finally { setBusy(null); }
  };

  const toggle = async (key: string, enabled: boolean) => {
    setToggling(key); setMsg(null); setTest(null);
    try {
      const r = await fetch('/api/me/integrations/anthropic/skills', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, enabled }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg({ ok: false, text: d.error ?? 'Não deu certo. Tente de novo.' }); return; }
      refresh();
    } catch { setMsg({ ok: false, text: 'Sem conexão. Tente de novo.' }); } finally { setToggling(null); }
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view="int" title="Integrações" desc="A chave da Anthropic e as 4 skills que são o motor da análise das iniciativas (ou, no lugar da chave, o MCP para a análise rodar no Claude de cada pessoa), mais o token do Figma para importar telas por link. As chaves são cifradas e só você as gerencia. O passo a passo de onde achar cada chave está dentro do cadastro, na primeira carta." meAvatar={meAvatar} back={{ href: '/admin', label: 'Administração' }}
          cta={state.configured ? { label: busy === 'skills' ? 'Enviando…' : allSent ? 'Atualizar as 4 skills' : 'Enviar as 4 skills', onClick: () => busy === null && call('skills') } : { label: 'Cadastrar a chave', onClick: () => setDeck(true) }} />
        {msg && <div role="status" style={{ borderRadius: 'var(--r-14)', padding: '12px 16px', fontSize: 'var(--fs-15)', fontWeight: 600, background: msg.ok ? 'var(--deck-agente)' : 'var(--deck-jornada)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)' }}>{msg.text}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          <AdminCard bg="var(--deck-saude)" icon={<IconPlug bg="var(--deck-saude)" />} big={state.configured ? 'ON' : 'OFF'} bigLabel="CHAVE" kicker="ANTHROPIC" title="Chave da API" foot={state.configured ? `Conectada · •••• ${state.last4} · modelo ${modelName}` : 'Não configurada. Toque para ver onde achar a chave e cadastrar'} aria="Cadastrar ou trocar a chave da Anthropic" onClick={() => setDeck(true)} />
          {state.skills.map((s, i) => {
            const bg = s.enabled ? STATUS_BG[s.status] : OFF_BG;
            return (
              <div key={s.key} style={{ position: 'relative', opacity: s.enabled ? 1 : 0.82 }}>
                <AdminCard bg={bg} icon={<IconDeck bg={bg} />} big={String(i + 1).padStart(2, '0')} bigLabel={s.enabled ? STATUS_TXT[s.status] : 'DESLIGADA'} kicker="SKILL DO MOTOR" title={s.title}
                  foot={!s.enabled ? 'Desligada: não entra nas análises' : s.status === 'ENVIADA' ? s.sub : s.status === 'DESATUALIZADA' ? `${s.sub} · toque para atualizar` : `${s.sub} · toque para enviar`} aria={`Enviar a skill ${s.title}`} onClick={() => busy === null && call('skills', { keys: [s.key] })} />
                <Toggle on={s.enabled} busy={toggling === s.key} label={`${s.enabled ? 'Desligar' : 'Ligar'} a skill ${s.title}`} onChange={(next) => toggle(s.key, next)} />
              </div>
            );
          })}
          <AdminCard bg="var(--deck-brain)" icon={<IconPlug bg="var(--deck-brain)" />} big={state.figma.configured ? 'ON' : 'OFF'} bigLabel="TOKEN" kicker="FIGMA" title="Importar telas por link" foot={state.figma.configured ? `Conectado · •••• ${state.figma.last4}` : 'Opcional. Toque para ver onde achar o token e importar telas por link'} aria="Cadastrar ou trocar o token do Figma" onClick={() => setFigmaDeck(true)} />
          <AdminCard bg="var(--deck-agente)" icon={<IconPlug bg="var(--deck-agente)" />} big="MCP" bigLabel="SEU CLAUDE" kicker="CLAUDE DO USUÁRIO" title="Analisar com o seu Claude" foot="Alternativa à chave da API: a análise roda no Claude da pessoa, com as skills da plataforma. Toque para gerar um token" aria="Conectar o Claude do usuário ao MCP da plataforma" onClick={() => setMcpDeck(true)} />
          <button type="button" onClick={() => busy === null && call('test')} className={test ? 'coops-card' : 'tw-add'} aria-live="polite" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: test ? (test.ok ? 'var(--deck-agente)' : 'var(--deck-jornada)') : 'transparent', border: test ? '2px solid var(--ink-900)' : '1.5px dashed var(--ink-400)', color: test ? 'var(--ink-900)' : 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)', boxShadow: test ? '0 16px 36px rgba(0,0,0,0.45)' : undefined }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: `1.5px solid ${test ? 'var(--ink-900)' : 'var(--ink-400)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {busy === 'test' ? <Spinner /> : test ? (test.ok
                ? <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l4.5 4.5L19 7" /></svg>
                : <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>)
                : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l4.5 4.5L19 7" /></svg>}
            </span>
            <span style={{ ...label(11, '0.08em') }}>{busy === 'test' ? 'TESTANDO' : test ? (test.ok ? 'CONEXÃO OK' : 'FALHOU') : 'TESTE DE PONTA A PONTA'}</span>
            <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{busy === 'test' ? 'Testando…' : test ? (test.ok ? 'Tudo certo' : 'Não conectou') : 'Testar conexão'}</span>
            <span style={{ fontSize: 'var(--fs-13)', color: test ? 'var(--ink-900)' : 'var(--ink-300)', textAlign: 'center', maxWidth: 220 }}>{busy === 'test' ? 'Falando com a Anthropic com a chave e as skills ligadas' : test ? `${test.text} Toque para testar de novo.` : 'Faz uma chamada de ponta a ponta com a chave, o modelo e as skills ligadas'}</span>
          </button>
        </div>
      </div>
      {mcpDeck && <McpDeck onClose={() => setMcpDeck(false)} />}
      {figmaDeck && <FigmaTokenDeck configured={state.figma.configured} last4={state.figma.last4} onClose={() => setFigmaDeck(false)} onSaved={(text) => { setFigmaDeck(false); setMsg({ ok: true, text }); refresh(); }} />}
      {deck && <ApiKeyDeck configured={state.configured} last4={state.last4} model={state.model} onClose={() => setDeck(false)} onSaved={() => { setDeck(false); setMsg({ ok: true, text: 'Integração salva. Envie as skills para o motor funcionar.' }); refresh(); }} />}
    </div>
  );
}
