'use client';
import { Card } from '@/components/ds/Card';
import { TextArea } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { LongText } from '@/components/ds/LongText';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { useKeptDrafts } from '@/components/initiative/useKeptDrafts';
import { useConversations } from '@/components/initiative/useConversations';
import { ConversationSheet } from '@/components/initiative/Conversation';
import { threadTitle, useOpenThread } from '@/components/initiative/useOpenThread';
import { DeleteInitiative, type Holds } from '@/components/initiative/DeleteInitiative';
import { InitiativeEditDeck, type InitiativeEditDraft } from '@/components/initiative/InitiativeDeck';
import { InitiativeTeam } from '@/components/initiative/InitiativeTeam';
import type { Contagens, Participante } from '@/lib/initiativeThreads';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { AgentCardIcon, BannerAgent, type AgentKind } from '@/components/ds/icons/AgentIcons';
import { label } from '@/components/ds/tokens';
import { plural } from '@/lib/format';
import { request } from '@/components/net/request';

type Msg = { id: string; role: 'USER' | 'AGENT'; text: string };
type Doubt = { id: string; question: string; resolved: boolean; summary: string; messages: Msg[] };

export function ConfereClient({ user, projectId, initiative, doubts, team, people, counts, openThread, closed: ended, canDelete, editDraft: editDraft0, holds }: {
  /** quem abriu ou manager do projeto */ canDelete: boolean; editDraft: InitiativeEditDraft | null; /** o que some junto ao excluir */ holds: Holds;
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string;
  initiative: { id: string; product: string; problem: string; need: string; deducedNeed: string; tableOpened: boolean }; doubts: Doubt[];
  team: Participante[]; /** pessoas ativas do projeto */ people: { id: string; name: string }[]; counts: Contagens; /** conversa que já abre na chegada (`?conversa=`) */ openThread: string | null; closed: boolean;
}) {
  const { refresh, go: push } = useCoopsRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const { drafts, put, flush, hold, release } = useKeptDrafts<string>('initiative:doubts', initiative.id); // respostas ainda não enviadas, por dúvida
  const [closedNow, setClosed] = useState(false); // outra pessoa encerrou com esta tela aberta: reabrir é na mesa
  const closed = ended || closedNow;
  const talks = useConversations(initiative.id, counts);
  const { talk, openTalk, closeTalk } = useOpenThread(openThread);
  const [editingTexts, setEditingTexts] = useState(false);
  const [editDraft, setEditDraft] = useState(editDraft0);
  // encerrada com o deck aberto: o "Editar" sai da tela, e o foco fica nas cartas
  const own = useRef<HTMLElement>(null), wasEditing = useRef(false);
  useEffect(() => { if (wasEditing.current && !editingTexts && document.activeElement === document.body) own.current?.focus({ preventScroll: true }); wasEditing.current = editingTexts; }, [editingTexts]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = doubts.filter((d) => !d.resolved).length;
  // a dúvida do problema sai da lista quando alguém preenche o problema em "Editar": a folha aberta segue com a última cópia
  const live = doubts.find((d) => d.id === openId), seen = useRef<Doubt | null>(null);
  if (live) seen.current = live;
  const current = openId ? live ?? seen.current : null;
  const [gone, setGone] = useState<string | null>(null); // a frase do servidor, com o texto da pessoa ainda na folha
  const [copied, setCopied] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null), errorRef = useRef<HTMLSpanElement>(null), back = useRef<HTMLElement | null>(null);
  useEffect(() => { if (gone) noticeRef.current?.focus(); }, [gone]);
  useEffect(() => { if (error && !openId) errorRef.current?.scrollIntoView({ block: 'center' }); }, [error, openId, doubts]); // de novo quando a página chega atualizada, com outra altura
  const text = drafts[openId ?? ''] ?? '';
  const setText = (t: string) => { if (openId) put(openId, t || null); };
  const api = `/api/initiatives/${initiative.id}`;

  const call = async (url: string, method: string, body?: object) => {
    setBusy(true); setError(null);
    try {
      const res = await request(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (data.code === 'DOUBT_GONE') {
        back.current = own.current; // o botão que abriu a folha sai da tela
        if (openId && text.trim()) setGone(data.error); else { setOpenId(null); setError(data.error); own.current?.focus({ preventScroll: true }); }
        refresh(); return false;
      }
      if (!res.ok) { if (data.code === 'CLOSED') setClosed(true); setError(data.error ?? 'Não deu certo. Tente de novo.'); return false; }
      return true;
    } catch { setError('Sem conexão. Tente de novo.'); return false; } finally { setBusy(false); }
  };
  const closeDoubt = () => { if (gone && openId) put(openId, null); else flush(); setGone(null); setOpenId(null); };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { const f = document.getElementById('conf-reply') as HTMLTextAreaElement | null; f?.focus(); f?.select(); /* sem permissão: o texto fica selecionado para copiar à mão */ } };
  const send = async () => { if (!text.trim()) return; if (await call(`${api}/doubts/${openId}/messages`, 'POST', { text })) { setText(''); refresh(); } };
  const resolve = async () => { if (await call(`${api}/doubts/${openId}/resolve`, 'POST')) { setOpenId(null); refresh(); } };
  const reopen = async (id: string) => { if (await call(`${api}/doubts/${id}/resolve`, 'DELETE')) refresh(); };
  const openTable = async () => { if (await call(`${api}/table`, 'POST')) { refresh(); push(`/p/${projectId}/iniciativas/${initiative.id}/mesa`); } };

  const info = (tag: string, bg: string, body: string, kind: AgentKind, flag?: string, action?: ReactNode) => (
    <Card as="div" key={tag} size="free" bg={bg}>
      <AgentCardIcon kind={kind} />
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-8)', ...label(11, '0.08em') }}><span>{tag}</span>{flag && <span style={{ border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>{flag}</span>}</span>
      <span style={{ fontSize: 'var(--fs-16)', lineHeight: 1.35, fontWeight: 600 }}>{body}</span>
      {action}
    </Card>
  );
  const lastIsAgent = current?.messages.at(-1)?.role === 'AGENT';

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner alertsPage="iniciativas" bg="var(--deck-agente)" icon={<BannerAgent />} back={{ href: `/p/${projectId}/iniciativas`, label: 'Iniciativas' }} title="Confere se entendi?" desc={missing > 0 ? `${initiative.product}: o agente tem ${missing} ${plural(missing, 'dúvida', 'dúvidas')} para resolver antes de abrir a mesa.` : `${initiative.product}: tudo entendido. ${initiative.tableOpened ? 'A mesa já está aberta.' : 'Falta confirmar para abrir a mesa.'}`} />

        <InitiativeTeam initiativeId={initiative.id} team={team} people={people} closed={closed} talks={talks} onTalk={openTalk} onRefresh={refresh} />

        <section ref={own} tabIndex={-1} aria-label="O que o agente entendeu" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)', outline: 'none' }}>
          {info('PRODUTO', 'var(--lilac-300)', initiative.product, 'prod', undefined, !closed && (
            <Button variant="dark" size="sm" aria-haspopup="dialog" onClick={() => { setError(null); setEditingTexts(true); }} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>Editar</Button>
          ))}
          {info('PROBLEMA', 'var(--deck-skills)', initiative.problem || 'Ainda não informado', 'prob')}
          {info('NECESSIDADE', 'var(--deck-saude)', initiative.need || initiative.deducedNeed, 'nec', initiative.need ? undefined : 'PRECISA CONFIRMAR')}
          {doubts.map((d, n) => d.resolved ? (
            <Card as="div" key={d.id} size="free" bg="var(--paper)">
              <AgentCardIcon kind="ctx" />
              <span style={label(11, '0.08em')}>{String(n + 1).padStart(2, '0')} CONTEXTO · RESOLVIDO COM O AGENTE</span>
              <span style={{ fontSize: 'var(--fs-15)', fontWeight: 700, lineHeight: 1.3 }}>{d.question}</span>
              <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><LongText about={d.question}>{d.summary}</LongText></span>
              {!initiative.tableOpened && !closed && <Button variant="dark" size="sm" disabled={busy} onClick={() => reopen(d.id)} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>Reabrir dúvida</Button>}
            </Card>
          ) : (
            <Card as="div" key={d.id} size="free" bg="var(--deck-agente)">
              <AgentCardIcon kind="ask" />
              <span style={label(11, '0.08em')}>DÚVIDA {n + 1}</span>
              <span style={{ fontSize: 'var(--fs-18)', fontWeight: 700, lineHeight: 1.3 }}>{d.question}</span>
              <Button variant="dark" size="sm" onClick={() => { back.current = null; setOpenId(d.id); setError(null); }} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>{drafts[d.id] ? 'Continuar a resposta' : 'Responder'}</Button>
            </Card>
          ))}
        </section>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-16)', flexWrap: 'wrap' }}>
          {initiative.tableOpened || closed ? <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/mesa`} style={{ fontWeight: 600, fontSize: 'var(--fs-16)', minHeight: 52, display: 'inline-flex', alignItems: 'center' }}>Ir para a mesa →</CoopsLink> : (
            <>
              <Button variant="primary" size="md" disabled={missing > 0 || busy} onClick={openTable} style={{ cursor: missing ? 'not-allowed' : 'pointer', opacity: missing ? 0.45 : 1 }}>Isso mesmo, abrir a mesa</Button>
              {missing > 0 && <span style={{ ...label(12, '0.08em'), color: 'var(--deck-skills)' }}>FALTAM RESOLVER {missing} {plural(missing, 'DÚVIDA', 'DÚVIDAS')}</span>}
            </>
          )}
          {canDelete && <DeleteInitiative projectId={projectId} initiativeId={initiative.id} product={initiative.product} holds={holds} canFinish={initiative.tableOpened && !closed} onOpen={refresh} hold={async () => (await Promise.all([hold(), talks.hold()])).every(Boolean)} release={() => { release(); talks.release(); }} />}
          {error && !current && <span ref={errorRef} role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        </div>
      </div>

      {current && (
        <BottomSheet tag="AGENTE · DÚVIDA" title="Conversa com o agente" sub={null} onClose={closeDoubt} returnFocus={back}>
          <p style={{ margin: 0, fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.3 }}>{current.question}</p>
          {gone ? <>
            <div ref={noticeRef} tabIndex={-1} style={{ outline: 'none' }}><InlineNotice severity="info" role="status">{gone}</InlineNotice></div>
            {initiative.problem && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
              <span style={label()}>PROBLEMA, COMO FICOU</span>
              <span style={{ fontSize: 'var(--fs-16)', lineHeight: 1.45, overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>{initiative.problem}</span>
            </div>}
            <label htmlFor="conf-reply" style={label()}>O QUE VOCÊ ESCREVEU</label>
            <TextArea id="conf-reply" readOnly aria-describedby="conf-sai" value={text} style={{ minHeight: 100 }} />
            <span id="conf-sai" style={{ fontSize: 'var(--fs-14)' }}>Copie se quiser aproveitar. Ao fechar, este texto é descartado.</span>
            <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
              <Button variant="ghost" size="md" onClick={copy}>{copied ? 'Copiado ✓' : 'Copiar texto'}</Button>
              <Button variant="primary" size="md" onClick={closeDoubt}>Fechar</Button>
            </div>
          </> : <>
          <div role="log" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
            {current.messages.map((m) => (
              <div key={m.id} className="ag-msg" style={{ alignSelf: m.role === 'USER' ? 'flex-end' : 'flex-start', maxWidth: '85%', overflowWrap: 'anywhere', whiteSpace: 'pre-line', borderRadius: 'var(--r-14)', padding: '10px 14px', fontSize: 'var(--fs-15)', lineHeight: 1.45, background: m.role === 'USER' ? 'var(--ink-600)' : '#9BE3C3', color: m.role === 'USER' ? 'var(--paper)' : 'var(--ink-900)' }}>{m.text}</div>
            ))}
          </div>
          {lastIsAgent ? (
            <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
              <Button variant="ghost" size="md" disabled={busy} onClick={() => document.getElementById('conf-reply')?.focus()}>Não, vou explicar melhor</Button>
              <Button variant="primary" size="md" disabled={busy} onClick={resolve}>Sim, resolver dúvida</Button>
            </div>
          ) : null}
          <form onSubmit={(e) => { e.preventDefault(); void send(); }} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
            <TextArea id="conf-reply" aria-label="Sua resposta" maxLength={2000} placeholder="Explique com suas palavras" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 100 }} />
            <Button variant="dark" size="md" type="submit" className="ag-send" disabled={busy || !text.trim()} style={{ alignSelf: 'flex-start', opacity: text.trim() ? 1 : 0.5 }}>{busy ? 'Enviando…' : 'Enviar'}</Button>
          </form>
          </>}
          {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
          {closed && <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/mesa`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ir para a mesa →</CoopsLink>}
        </BottomSheet>
      )}
      {editingTexts && <InitiativeEditDeck initiativeId={initiative.id} current={{ product: initiative.product, problem: initiative.problem, need: initiative.need }} analyzed={holds.analysis} draft={editDraft} onDraftChange={setEditDraft} onClose={() => setEditingTexts(false)} onSaved={() => { setEditingTexts(false); refresh(); }} onClosed={() => setClosed(true)} />}
      {talk && <ConversationSheet title={threadTitle(talk)} initiativeId={initiative.id} thread={talk} closed={closed} talks={talks} onClosed={() => { setClosed(true); refresh(); }} onClose={closeTalk} />}
    </div>
  );
}
