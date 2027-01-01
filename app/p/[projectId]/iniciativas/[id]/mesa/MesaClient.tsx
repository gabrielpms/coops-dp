'use client';
import { AddCard, Card, CardTag, CardTop } from '@/components/ds/Card';
import { Input, TextArea } from '@/components/ds/Field';
import { Button, buttonClass } from '@/components/ds/Button';
import { LongText } from '@/components/ds/LongText';
import { retriggerAlerts } from '@/lib/alerts/client';
import { ClaudeAnalysisSheet } from '@/components/initiative/ClaudeAnalysisSheet';
import { CloseDeck, ClosedSummary, type CloseDraft, type Closing } from '@/components/initiative/CloseDeck';
import { DeleteInitiative, type Holds } from '@/components/initiative/DeleteInitiative';
import { InitiativeEditDeck, type InitiativeEditDraft } from '@/components/initiative/InitiativeDeck';
import { MesaLigacoes, type MesaDelivery, type MesaPath } from '@/components/initiative/MesaLigacoes';
import { UnreadMark } from '@/components/initiative/MaterialClaude';
import { CLAUDE_MAX_FILES, claudePicks } from '@/lib/material';
import { useMaterialUpload } from '@/components/initiative/useMaterialUpload';
import { useKeptDrafts } from '@/components/initiative/useKeptDrafts';
import { useConversations } from '@/components/initiative/useConversations';
import { CommentButton, ConversationSheet } from '@/components/initiative/Conversation';
import { threadTitle, useOpenThread } from '@/components/initiative/useOpenThread';
import type { EcoCycle } from '@/components/ecosystem/meta';
import { ProductLine, choiceOf } from '@/components/initiative/ProductField';
import type { EcoChoice } from '@/lib/ecosystem';
import { InitiativeTeam } from '@/components/initiative/InitiativeTeam';
import { conversaDoContexto, type Contagens, type Participante } from '@/lib/initiativeThreads';
import { InitiativeIcon } from '@/components/ds/icons/InitiativeIcon';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { McpDeck } from '@/components/admin/McpDeck';
import type { Readiness } from '@/lib/agent/readiness';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { label } from '@/components/ds/tokens';
import { CONTEXT_KINDS, CONTEXT_META } from '@/lib/validation';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Kind = (typeof CONTEXT_KINDS)[number];
type Att = { id: string; kind: string; name: string; mime: string; size: number };
const sizeLabel = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
type Card = { kind: string; text: string; links: string[] };
type Draft = { text: string; links: string[]; link: string; figmaUrl: string };
const MOMENTS = ['', 'Entendimento do desafio', 'Soft prepare', 'Explore the solutions', 'Risk mitigation', 'Articulando decisões'];
const CLOSED_MSG = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.'; // a mesma da API

export function MesaClient({ user, projectId, initiative, products, cycle, cards, attachments, paths, deliveries, resolved, hasAnalysis, readiness, people, suggested, closing, closeDraft: draft0, team, counts, openThread, canDelete, editDraft: editDraft0, holds }: {
  /** quem abriu ou manager do projeto */ canDelete: boolean; editDraft: InitiativeEditDraft | null; /** o que some junto ao excluir */ holds: Holds;
  team: Participante[]; counts: Contagens; /** conversa que já abre na chegada (`?conversa=`) */ openThread: string | null;
  readiness: Readiness;
  /** já existe uma análise concluída do agente para esta iniciativa */ hasAnalysis: boolean;
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string;
  initiative: { id: string; product: string; problem: string; need: string; /** a necessidade escrita pela pessoa; `need` pode ser a que o agente deduziu */ writtenNeed: string; status: 'ABERTA' | 'ENCERRADA'; moment: number | null; momentReason: string; /** produto do Ecossistema; nulo se foi removido */ ecoProductId: string | null }; products: EcoChoice[]; cycle: EcoCycle;
  cards: Card[]; attachments: Att[]; paths: MesaPath[]; deliveries: MesaDelivery[]; resolved: { question: string; summary: string }[];
  /** pessoas ativas do projeto */ people: { id: string; name: string }[]; /** quem abriu e quem está vendo, para o encerramento sem ninguém na mesa */ suggested: string[]; closing: Closing; closeDraft: CloseDraft | null;
}) {
  const { refresh, go } = useCoopsRouter();
  const closed = initiative.status === 'ENCERRADA';
  const canEdit = !closed;
  const eco = choiceOf(products, initiative.ecoProductId);
  const [editing, setEditing] = useState<Kind | null>(null);
  const [editingTexts, setEditingTexts] = useState(false);
  const [editDraft, setEditDraft] = useState(editDraft0);
  // encerrada com o deck aberto: o "Editar" sai da tela, e o foco fica na carta
  const wasEditing = useRef(false);
  useEffect(() => { if (wasEditing.current && !editingTexts && document.activeElement === document.body) document.querySelector<HTMLElement>('.ms-ini')?.focus({ preventScroll: true }); wasEditing.current = editingTexts; }, [editingTexts]);
  const [text, setText] = useState('');
  const [links, setLinks] = useState<string[]>([]);
  const [link, setLink] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [closeDraft, setCloseDraft] = useState(draft0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const talks = useConversations(initiative.id, counts);
  const { talk, openTalk, closeTalk } = useOpenThread(openThread);
  const api = `/api/initiatives/${initiative.id}`;
  const filesOf = (k: string) => attachments.filter((a) => a.kind === k);
  const picks = claudePicks(attachments); // a mesma escolha do briefing
  const left = new Map(picks.left.map((x) => [x.file.id, x.reason]));
  const onTable = (k: string): Card | undefined => cards.find((c) => c.kind === k) ?? (filesOf(k).length ? { kind: k, text: '', links: [] } : undefined);
  const [figmaUrl, setFigmaUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tall, setTall] = useState<string[]>([]); // telas do Figma que entraram pequenas demais para o Claude ler

  // Outra pessoa encerrou com esta tela aberta: a tela se atualiza.
  const fail = (data: { error?: string; code?: string }, fallback: string) => { setError(data.error ?? fallback); if (data.code === 'CLOSED') refresh(); };

  const call = async (url: string, method: string, body?: object) => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { fail(data, 'Não deu certo. Tente de novo.'); return null; }
      return data;
    } catch { setError('Sem conexão. Tente de novo.'); return null; } finally { setBusy(false); }
  };
  const { gridRef, capture } = useDeckEntry(CONTEXT_KINDS.filter((k) => cards.some((c) => c.kind === k)));
  // O que está na folha e ainda não foi para a mesa fica guardado como rascunho da pessoa: fechar, dar erro ou recarregar não perde.
  const { drafts, ready, put, flush, hold, release } = useKeptDrafts<Draft>('initiative:context', initiative.id);
  const start = useRef({ text: '', links: '' }); // a carta como estava ao abrir
  const [removing, setRemoving] = useState(false); // "Tirar da mesa" esperando confirmação
  const fill = (d: Draft) => { setText(d.text); setLinks(d.links); setLink(d.link); setFigmaUrl(d.figmaUrl); };
  const asOnTable = (k: Kind): Draft => { const c = onTable(k); return { text: c?.text ?? '', links: c?.links ?? [], link: '', figmaUrl: '' }; };
  const open = (k: Kind, discard = false) => { const c = asOnTable(k); start.current = { text: c.text, links: c.links.join('\n') }; fill(discard ? c : drafts[k] ?? c); setError(null); setNotice(null); setTall([]); setRemoving(false); setEditing(k); };
  const changed = text !== start.current.text || links.join('\n') !== start.current.links || !!link.trim() || !!figmaUrl.trim();
  useEffect(() => { if (editing && !closed && (changed || drafts[editing])) put(editing, changed ? { text, links, link, figmaUrl } : null); }, [text, links, link, figmaUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && editing && !changed && drafts[editing]) fill(drafts[editing]); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps -- a folha foi aberta antes de o rascunho chegar
  const dismiss = () => { flush(); setEditing(null); };
  const addLink = () => { const v = link.trim(); if (v && !links.includes(v)) setLinks([...links, v]); setLink(''); };
  const saveCard = async () => { const pending = link.trim(); const all = pending && !links.includes(pending) ? [...links, pending] : links; if (!text.trim() && !all.length && filesOf(editing!).length) { put(editing!, null); setEditing(null); return; } if (await call(`${api}/context/${editing}`, 'PUT', { text, links: all })) { if (!onTable(editing!)) capture(); put(editing!, null); setEditing(null); refresh(); } };
  const remove = async () => { if (await call(`${api}/context/${editing}`, 'DELETE')) { put(editing!, null); setEditing(null); refresh(); } };
  const { step: uploading, upload, stuck } = useMaterialUpload({ api, onStart: () => { setError(null); setNotice(null); setTall([]); }, onFail: fail, onNotice: setNotice, refresh });
  /** Importa as telas de um link do Figma: o servidor baixa os frames como PNG e os anexa à carta. */
  const importFigma = async (url: string) => {
    if (!editing || !url.trim()) return;
    setImporting(true); setError(null); setNotice(null); setTall([]);
    try {
      const res = await fetch(`${api}/figma`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: editing, url: url.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { fail(data, 'Não deu para importar do Figma. Tente de novo.'); return; }
      setFigmaUrl(''); setTall(data.tall ?? []);
      setNotice(data.imported ? `${data.imported} ${data.imported === 1 ? 'tela importada' : 'telas importadas'} do Figma${data.truncated ? ` (o limite é de ${CLAUDE_MAX_FILES} arquivos por mesa; o resto ficou de fora)` : ''}.` : 'Essas telas já estavam na mesa.');
      refresh();
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setImporting(false); }
  };
  // As partes que chegam empurram a folha: o aviso do envio volta para a vista quando elas entram.
  const feedback = useRef<HTMLDivElement>(null);
  const told = !!notice || !!stuck;
  useEffect(() => { if (told) feedback.current?.scrollIntoView({ block: 'nearest' }); }, [told, notice, tall, attachments.length]);
  const removeFile = async (id: string) => { setNotice(null); setTall([]); if (await call(`/api/attachments/${id}`, 'DELETE')) refresh(); };
  // A análise roda sempre no Claude da pessoa (MCP): o painel mostra o pedido para copiar e acompanha os passos que o Claude envia.
  const [claude, setClaude] = useState<'off' | 'panel' | 'connect'>('off');
  const identify = () => { retriggerAlerts('run-analysis'); setError(null); setClaude('panel'); refresh(); }; // regra 04: tentar a ação afetada traz de volta o aviso dispensado
  // O pedido da análise vai pelo Claude, sem passar por uma rota que recuse: abrir o painel confere a situação, e ele não fica aberto na encerrada.
  useEffect(() => { if (closed && claude !== 'off') { setClaude('off'); setError(CLOSED_MSG); } }, [closed, claude]);
  const reopen = async () => { if (await call(`${api}/close`, 'DELETE')) refresh(); };


  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`/p/${projectId}/iniciativas`} label="Iniciativas" alerts="iniciativas" />
        <section style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderRadius: 'var(--r-32)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'clamp(20px, 4vw, 36px)' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>{initiative.product.toUpperCase()} · MESA DA INICIATIVA</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Dê profundidade com cartas de contexto</h1>
          {closed && <ClosedSummary initiativeId={initiative.id} closing={closing} onSaved={refresh} />}
          <InitiativeTeam initiativeId={initiative.id} team={team} people={people} closed={closed} talks={talks} onTalk={openTalk} onRefresh={refresh} />
          <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', marginTop: 8 }}>
            {canEdit && <Button variant="primary" size="md" disabled={busy} onClick={identify} style={{ cursor: busy ? 'wait' : 'pointer' }}>{initiative.moment ? 'Analisar de novo com o meu Claude' : 'Analisar com o meu Claude'}</Button>}
            {closed ? <Button variant="ghost" size="md" disabled={busy} onClick={reopen}>Reabrir</Button> : <Button variant="ghost" size="md" onClick={() => { setError(null); setFinishing(true); refresh(); /* quem entrou ou saiu da mesa por outra tela aparece no deck */ }}>Finalizar iniciativa</Button>}
            {canDelete && <DeleteInitiative projectId={projectId} initiativeId={initiative.id} product={initiative.product} holds={holds} learnedIn={closed && closing.note.trim() ? eco : null} canFinish={!closed} onOpen={refresh} hold={() => Promise.all([hold(), talks.hold()])} release={() => { release(); talks.release(); }} />}
          </div>
          {hasAnalysis && <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/analise`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ver a análise do agente →</CoopsLink>}
          {initiative.moment && <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/momento`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ver ferramentas do momento →</CoopsLink>}
          {initiative.moment && <p style={{ margin: '8px 0 0', fontSize: 'var(--fs-15)', lineHeight: 1.45 }}><b>Momento {initiative.moment} · {MOMENTS[initiative.moment]}.</b> <span style={{ color: 'var(--ink-300)' }}>{initiative.momentReason}</span></p>}
          {error && !editing && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        </section>

        <section ref={gridRef} aria-label="Cartas da mesa" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          <Card as="div" size="free" bg="var(--lilac-300)" className="coops-ichov ms-ini" tabIndex={0} style={{ minHeight: 300, borderRadius: 'var(--r-32)', boxShadow: '12px 12px 0 var(--lilac-700)', margin: '0 12px 12px 0' }}>
            <CardTop big={String(CONTEXT_KINDS.filter((k) => onTable(k)).length).padStart(2, '0')} bigLabel="CONTEXTOS" icon={<InitiativeIcon size={60} />} />
            <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>A INICIATIVA</span>
            <span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, lineHeight: 1.1 }}>{initiative.product}</span>
            {eco && <ProductLine projectId={projectId} product={eco} />}
            {initiative.problem && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Problema:</b> {initiative.problem}</span>}
            <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Necessidade:</b> {initiative.need}</span>
            {resolved.length > 0 && <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', fontSize: 'var(--fs-13)', lineHeight: 1.4 }}><span style={label(11)}>RESOLVIDO COM O AGENTE</span>{resolved.map((r) => <span key={r.question} style={{ display: 'flex', gap: 'var(--sp-6)' }}><span aria-hidden="true">•</span><LongText about={r.question}>{r.summary}</LongText></span>)}</span>}
            {canEdit && <Button variant="dark" size="sm" aria-haspopup="dialog" onClick={() => { setError(null); setEditingTexts(true); }} style={{ alignSelf: 'flex-start' }}>Editar</Button>}
          </Card>
          {CONTEXT_KINDS.map((k) => {
            const m = CONTEXT_META[k], c = onTable(k);
            return c ? (
              <Card as="div" key={k} data-card-id={k} size="free" className="" bg={m.bg}>
                <span style={label(11, '0.08em')}>{m.title.toUpperCase()}</span>
                {c.text && <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>{c.text}</span>}
                {(filesOf(k).length > 0 || c.links.length > 0) && <span style={{ display: 'flex', flexDirection: 'column' }}>
                  {filesOf(k).map((f) => <span key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44, color: 'var(--ink-900)', fontSize: 'var(--fs-13)', wordBreak: 'break-all' }}>📎 {f.name} · {sizeLabel(f.size)}</a><UnreadMark mime={f.mime} reason={left.get(f.id)} /></span>)}
                  {c.links.map((l) => <a key={l} href={/^https?:\/\//i.test(l) ? l : `https://${l}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44, color: 'var(--ink-900)', fontSize: 'var(--fs-13)', wordBreak: 'break-all' }}>{l}</a>)}
                </span>}
                <span style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
                  {canEdit && <Button variant="dark" size="sm" onClick={() => open(k)}>Editar</Button>}
                  <CommentButton thread={conversaDoContexto(k)} title={m.title} talks={talks} closed={closed} onOpen={openTalk} />
                </span>
              </Card>
            ) : talks.count(conversaDoContexto(k)) > 0 ? (
              // tirada da mesa, mas com conversa: o que o time disse continua à mão
              <Card as="article" key={k} size="free" className="" bg="var(--ink-300)">
                <span style={label(11, '0.08em')}>{m.title.toUpperCase()}</span>
                <CardTag>FORA DA MESA</CardTag>
                {canEdit && drafts[k] && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>Rascunho salvo: continue de onde parou</span>}
                <span style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
                  {canEdit && <Button variant="dark" size="sm" aria-label={`Adicionar ${m.title}`} onClick={() => open(k)}>Adicionar</Button>}
                  <CommentButton thread={conversaDoContexto(k)} title={m.title} talks={talks} closed={closed} onOpen={openTalk} />
                </span>
              </Card>
            ) : canEdit ? (
              <AddCard key={k} size="free" title={m.title} sub={drafts[k] ? 'Rascunho salvo: continue de onde parou' : m.hint} aria={`Adicionar ${m.title}`} onClick={() => open(k)} />
            ) : null;
          })}
        </section>
        <MesaLigacoes projectId={projectId} initiativeId={initiative.id} paths={paths} deliveries={deliveries} own={user.role === 'IC'} closed={closed} talks={talks} onTalk={openTalk} />
      </div>

      {editing && (
        <BottomSheet tag="MESA · CONTEXTO" title={CONTEXT_META[editing].title} sub={null} onClose={dismiss}>
          <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{CONTEXT_META[editing].hint}</p>
          {drafts[editing] && canEdit && <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-10)', fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Rascunho guardado, só você vê. Ainda não está na mesa.<Button variant="ghost" size="compact" onClick={() => { put(editing, null); open(editing, true); }} style={{ flex: 'none' }}>Descartar</Button></span>}
          <TextArea aria-label="Texto da carta" maxLength={2000} readOnly={closed} placeholder="Escreva o que sabemos" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 130 }} />
          {canEdit && <form onSubmit={(e) => { e.preventDefault(); addLink(); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}>
            <Input type="text" aria-label="Novo link" placeholder="+ Link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} style={{ flex: '1 1 auto' }} />
            <Button variant="dark" type="submit">Adicionar</Button>
          </form>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
            {links.map((l) => <button key={l} type="button" aria-label={closed ? l : `Remover ${l}`} disabled={closed} onClick={() => setLinks(links.filter((x) => x !== l))} style={{ fontFamily: 'inherit', fontSize: 'var(--fs-13)', color: 'var(--paper)', background: 'var(--ink-600)', border: 0, borderRadius: 'var(--r-18)', minHeight: 44, padding: '8px 14px', textAlign: 'left', lineHeight: 1.4, cursor: closed ? 'default' : 'pointer', overflowWrap: 'anywhere' }}>{l}{canEdit && ' ✕'}</button>)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
            {filesOf(editing).map((f) => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', background: 'var(--ink-600)', borderRadius: 'var(--r-12)', padding: '4px 4px 4px 12px' }}>
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44, fontSize: 'var(--fs-14)', color: 'var(--paper)', overflowWrap: 'anywhere' }}>📎 {f.name} · {sizeLabel(f.size)}</a><UnreadMark mime={f.mime} reason={left.get(f.id)} /></span>
                {canEdit && <button type="button" aria-label={`Remover ${f.name}`} onClick={() => removeFile(f.id)} style={{ flex: 'none', width: 44, height: 44, border: 0, background: 'transparent', color: 'var(--paper)', cursor: 'pointer' }}>✕</button>}
              </div>
            ))}
            {canEdit && (<>
            <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)', marginTop: 4 }}>TELAS DO MATERIAL · escolha como enviar</span>
            <label className={buttonClass('ghost', 'md')} style={{ alignSelf: 'flex-start', cursor: uploading ? 'wait' : 'pointer' }}>
              {uploading ?? '+ Subir PNG, PDF ou outro arquivo'}
              <input type="file" disabled={!!uploading || importing} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(editing, f); }} />
            </label>
            <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>Imagem, PDF, Office, texto ou vídeo, até 25 MB. O Claude lê texto, e imagem e PDF de até 3 MB; imagem maior é reduzida no envio, e captura comprida é dividida em partes. Cada análise leva até {CLAUDE_MAX_FILES} arquivos. PowerPoint, Word, Excel e vídeo ficam só para o time: para ele ler, exporte em PDF.</span>
            {uploading && <span role="status" style={{ fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--deck-agente)' }}>{uploading.startsWith('Preparando') ? 'Ajustando a imagem para o Claude conseguir ler. Pode levar alguns segundos.' : uploading}</span>}
            <div ref={feedback} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', scrollMargin: '24px' }}>
              {stuck?.kind === editing && !uploading && <InlineNotice action={{ label: 'Tentar de novo', onClick: () => void stuck.retry() }}>{stuck.text}</InlineNotice>}
              {notice && <span role="status" style={{ fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--deck-agente)', overflowWrap: 'anywhere' }}>{notice}</span>}
              {tall.length > 0 && <InlineNotice severity="warn">{tall.length === 1 ? `A tela “${tall[0]}” é comprida e entrou pequena` : `${tall.length} telas são compridas e entraram pequenas: ${tall.map((n) => `“${n}”`).join(', ')}`}. O Claude pode não ler o texto. Exporte do Figma em PNG e anexe aqui, no lugar da importada: a mesa divide em partes.</InlineNotice>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void importFigma(figmaUrl); }} style={{ display: 'flex', gap: 'var(--sp-8)', marginTop: 6 }}>
              <Input type="text" aria-label="Link do Figma" placeholder="Ou cole um link do Figma (arquivo, página ou frame)" value={figmaUrl} onChange={(e) => setFigmaUrl(e.target.value)} disabled={importing} style={{ flex: '1 1 auto' }} />
              <Button variant="dark" type="submit" disabled={importing || !figmaUrl.trim()} style={{ cursor: importing ? 'wait' : 'pointer', opacity: figmaUrl.trim() ? 1 : 0.5 }}>{importing ? 'Importando…' : 'Importar telas'}</Button>
            </form>
            {!figmaUrl.trim() && links.filter((l) => /figma\.com\//i.test(l)).slice(0, 2).map((l) => <Button variant="ghost" key={l} disabled={importing} onClick={() => void importFigma(l)} style={{ alignSelf: 'flex-start', overflowWrap: 'anywhere', textAlign: 'left', height: 'auto', minHeight: 44, padding: '10px 18px', lineHeight: 1.4, fontSize: 'var(--fs-13)' }}>Importar telas do link já adicionado · {l.replace(/^https?:\/\//, '').slice(0, 48)}</Button>)}
            {importing && <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>Buscando os frames no Figma… pode levar até um minuto.</span>}
            </>)}
          </div>
          {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
          {removing && canEdit ? (
            <div role="group" aria-labelledby="mesa-tirar" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', borderTop: '1px solid var(--ink-600)', paddingTop: 'var(--sp-16)' }}>
              <span id="mesa-tirar" style={{ fontSize: 'var(--fs-15)', fontWeight: 600 }}>Tirar esta carta apaga também {filesOf(editing).length === 1 ? 'o arquivo dela' : `os ${filesOf(editing).length} arquivos dela`}, para todo o time. Não dá para desfazer.</span>
              <span style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
                <Button variant="ghost" size="md" autoFocus onClick={() => setRemoving(false)}>Cancelar</Button>
                <Button variant="primary" size="md" disabled={busy} onClick={remove}>{busy ? 'Tirando…' : 'Tirar e apagar'}</Button>
              </span>
            </div>
          ) : (
          <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {canEdit && onTable(editing) ? <Button variant="ghost" size="md" disabled={busy} onClick={() => (filesOf(editing).length ? setRemoving(true) : void remove())}>Tirar da mesa</Button> : <span />}
            <Button variant="primary" size="md" disabled={busy} onClick={closed ? dismiss : saveCard} style={{ cursor: busy ? 'wait' : 'pointer' }}>{closed ? 'Fechar' : busy ? 'Salvando…' : 'Colocar na mesa'}</Button>
          </div>
          )}
        </BottomSheet>
      )}

      {talk && <ConversationSheet title={threadTitle(talk, paths)} initiativeId={initiative.id} thread={talk} closed={closed} talks={talks} onClosed={refresh} onClose={closeTalk} />}
      {editingTexts && <InitiativeEditDeck initiativeId={initiative.id} current={{ product: initiative.product, problem: initiative.problem, need: initiative.writtenNeed, ecoProductId: initiative.ecoProductId }} analyzed={hasAnalysis} products={products} cycle={cycle} onStale={refresh} draft={editDraft} onDraftChange={setEditDraft} onClose={() => setEditingTexts(false)} onSaved={() => { setEditingTexts(false); refresh(); }} onClosed={refresh} />}
      {finishing && <CloseDeck initiativeId={initiative.id} product={initiative.product} products={products} linkedId={initiative.ecoProductId} people={people} suggested={suggested} closing={closing} draft={closeDraft} onDraftChange={setCloseDraft} onClose={() => setFinishing(false)} onSaved={() => { setFinishing(false); refresh(); }} onStale={refresh} />}
      {claude === 'panel' && <ClaudeAnalysisSheet api={api} initiativeId={initiative.id} product={initiative.product} analyzed={hasAnalysis} files={attachments.length} unread={picks.left.map((x) => ({ name: x.file.name, reason: x.reason }))} blocked={readiness.agent.ok ? null : readiness} onClose={() => { setClaude('off'); refresh(); }} onConnect={() => setClaude('connect')} onDone={() => go(`/p/${projectId}/iniciativas/${initiative.id}/analise`)} />}
      {claude === 'connect' && <McpDeck onClose={() => setClaude('panel')} />}
    </div>
  );
}
