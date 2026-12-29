'use client';
import { AddCard, Card, CardTop } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { Input, TextArea } from '@/components/ds/Field';
import { Button, buttonClass } from '@/components/ds/Button';
import { LongText } from '@/components/ds/LongText';
import { retriggerAlerts } from '@/lib/alerts/client';
import { ClaudeAnalysisSheet } from '@/components/initiative/ClaudeAnalysisSheet';
import { MesaLigacoes, type MesaDelivery, type MesaPath } from '@/components/initiative/MesaLigacoes';
import { UnreadMark, unreadBy } from '@/components/initiative/MaterialClaude';
import { mimeOf, needsShrink, shrinkImage } from '@/components/initiative/prepareFile';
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
const MOMENTS = ['', 'Entendimento do desafio', 'Soft prepare', 'Explore the solutions', 'Risk mitigation', 'Articulando decisões'];
const CLOSED_MSG = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.'; // a mesma da API
const OUTCOMES = { ENTREGUE: 'Entregue', PARCIAL: 'Entregue em parte', CANCELADA: 'Cancelada' } as const;

export function MesaClient({ user, projectId, initiative, cards, attachments, paths, deliveries, resolved, hasAnalysis, isOwner }: {
  readiness: Readiness;
  /** já existe uma análise concluída do agente para esta iniciativa */ hasAnalysis: boolean; /** quem vê é o dono do projeto (cuida de Integrações) */ isOwner: boolean;
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string;
  initiative: { id: string; product: string; problem: string; need: string; status: 'ABERTA' | 'ENCERRADA'; moment: number | null; momentReason: string; closeOutcome: string | null; closeNote: string };
  cards: Card[]; attachments: Att[]; paths: MesaPath[]; deliveries: MesaDelivery[]; resolved: { question: string; summary: string }[];
}) {
  const { refresh, go } = useCoopsRouter();
  const closed = initiative.status === 'ENCERRADA';
  const canEdit = !closed;
  const [editing, setEditing] = useState<Kind | null>(null);
  const [text, setText] = useState('');
  const [links, setLinks] = useState<string[]>([]);
  const [link, setLink] = useState('');
  const [closing, setClosing] = useState(false);
  const [outcome, setOutcome] = useState<keyof typeof OUTCOMES>('ENTREGUE');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const api = `/api/initiatives/${initiative.id}`;
  const filesOf = (k: string) => attachments.filter((a) => a.kind === k);
  const onTable = (k: string): Card | undefined => cards.find((c) => c.kind === k) ?? (filesOf(k).length ? { kind: k, text: '', links: [] } : undefined);
  const [uploading, setUploading] = useState(false);
  const [preparing, setPreparing] = useState(false); // a imagem grande sendo reduzida, antes do envio
  const [figmaUrl, setFigmaUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Outra pessoa encerrou com esta tela aberta: a tela se atualiza, e o que estava escrito fica guardado para depois de reabrir.
  const refused = useRef(false);
  const kept = useRef<Partial<Record<Kind, { text: string; links: string[]; link: string; figmaUrl: string }>>>({});
  const fail = (data: { error?: string; code?: string }, fallback: string) => { setError(data.error ?? fallback); if (data.code === 'CLOSED') { refused.current = true; refresh(); } };

  const call = async (url: string, method: string, body?: object) => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { fail(data, 'Não deu certo. Tente de novo.'); return null; }
      refused.current = false;
      return data;
    } catch { setError('Sem conexão. Tente de novo.'); return null; } finally { setBusy(false); }
  };
  const { gridRef, capture } = useDeckEntry(CONTEXT_KINDS.filter((k) => cards.some((c) => c.kind === k)));
  const open = (k: Kind) => { const c = kept.current[k] ?? onTable(k); setText(c?.text ?? ''); setLinks(c?.links ?? []); setLink(kept.current[k]?.link ?? ''); setError(null); setNotice(null); setFigmaUrl(kept.current[k]?.figmaUrl ?? ''); setEditing(k); };
  const dismiss = () => { if (editing && (closed || refused.current)) kept.current[editing] = { text, links, link, figmaUrl }; else if (editing) delete kept.current[editing]; setEditing(null); };
  const dismissClosing = () => { if (!closed && !refused.current) setNote(''); setClosing(false); };
  const addLink = () => { const v = link.trim(); if (v && !links.includes(v)) setLinks([...links, v]); setLink(''); };
  const saveCard = async () => { const pending = link.trim(); const all = pending && !links.includes(pending) ? [...links, pending] : links; if (!text.trim() && !all.length && filesOf(editing!).length) { setEditing(null); return; } if (await call(`${api}/context/${editing}`, 'PUT', { text, links: all })) { if (!onTable(editing!)) capture(); delete kept.current[editing!]; setEditing(null); refresh(); } };
  const remove = async () => { if (await call(`${api}/context/${editing}`, 'DELETE')) { delete kept.current[editing!]; setEditing(null); refresh(); } };
  /** Envio em 3 passos: pede a URL, envia direto ao armazenamento e confirma. */
  const upload = async (original: File) => {
    if (!editing) return;
    setUploading(true); setError(null); setNotice(null);
    try {
      let small: File | null = null;
      if (needsShrink(original)) { setPreparing(true); small = await shrinkImage(original); setPreparing(false); }
      const file = small ?? original, mime = mimeOf(file);
      const res = await fetch(`${api}/attachments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: editing, name: file.name, mime, size: file.size }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { fail(data, 'Não deu para enviar. Tente de novo.'); return; }
      const put = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'content-type': mime }, body: file });
      if (!put.ok) { await fetch(`/api/attachments/${data.attachment.id}`, { method: 'DELETE' }).catch(() => {}); setError('O envio falhou. Tente de novo.'); return; }
      const ok = await fetch(`/api/attachments/${data.attachment.id}`, { method: 'PATCH' });
      if (!ok.ok) { fail(await ok.json().catch(() => ({})), 'O envio não foi confirmado.'); return; }
      if (small) setNotice(`${file.name}: a imagem foi reduzida de ${sizeLabel(original.size)} para ${sizeLabel(file.size)}, para o Claude conseguir ler.`);
      refresh();
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setUploading(false); }
  };
  /** Importa as telas de um link do Figma: o servidor baixa os frames como PNG e os anexa à carta. */
  const importFigma = async (url: string) => {
    if (!editing || !url.trim()) return;
    setImporting(true); setError(null); setNotice(null);
    try {
      const res = await fetch(`${api}/figma`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: editing, url: url.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { fail(data, 'Não deu para importar do Figma. Tente de novo.'); return; }
      setFigmaUrl('');
      setNotice(data.imported ? `${data.imported} ${data.imported === 1 ? 'tela importada' : 'telas importadas'} do Figma${data.truncated ? ' (o limite é de 20 arquivos por mesa; o resto ficou de fora)' : ''}.` : 'Essas telas já estavam na mesa.');
      refresh();
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setImporting(false); }
  };
  const removeFile = async (id: string) => { if (await call(`/api/attachments/${id}`, 'DELETE')) refresh(); };
  // A análise roda sempre no Claude da pessoa (MCP): o painel mostra o pedido para copiar e acompanha os passos que o Claude envia.
  const [claude, setClaude] = useState<'off' | 'panel' | 'connect'>('off');
  const identify = () => { retriggerAlerts('run-analysis'); setError(null); setClaude('panel'); refresh(); }; // regra 04: tentar a ação afetada traz de volta o aviso dispensado
  // O pedido da análise vai pelo Claude, sem passar por uma rota que recuse: abrir o painel confere a situação, e ele não fica aberto na encerrada.
  useEffect(() => { if (closed && claude !== 'off') { setClaude('off'); setError(CLOSED_MSG); } }, [closed, claude]);
  const finish = async () => { if (await call(`${api}/close`, 'POST', { outcome, note })) { setNote(''); setClosing(false); refresh(); } };
  const reopen = async () => { if (await call(`${api}/close`, 'DELETE')) refresh(); };


  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`/p/${projectId}/iniciativas`} label="Iniciativas" alerts="iniciativas" />
        <section style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderRadius: 'var(--r-32)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'clamp(20px, 4vw, 36px)' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>{initiative.product.toUpperCase()} · MESA DA INICIATIVA</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Dê profundidade com cartas de contexto</h1>
          {closed && <span style={{ ...label(12, '0.08em'), color: 'var(--deck-skills)' }}>ENCERRADA · {OUTCOMES[initiative.closeOutcome as keyof typeof OUTCOMES]?.toUpperCase()}{initiative.closeNote ? ` · ${initiative.closeNote}` : ''}</span>}
          <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', marginTop: 8 }}>
            {canEdit && <Button variant="primary" size="md" disabled={busy} onClick={identify} style={{ cursor: busy ? 'wait' : 'pointer' }}>{initiative.moment ? 'Analisar de novo com o meu Claude' : 'Analisar com o meu Claude'}</Button>}
            {closed ? <Button variant="ghost" size="md" disabled={busy} onClick={reopen}>Reabrir</Button> : <Button variant="ghost" size="md" onClick={() => { setError(null); setClosing(true); }}>Finalizar iniciativa</Button>}
          </div>
          {hasAnalysis && <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/analise`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ver a análise do agente →</CoopsLink>}
          {initiative.moment && <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/momento`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ver ferramentas do momento →</CoopsLink>}
          {initiative.moment && <p style={{ margin: '8px 0 0', fontSize: 'var(--fs-15)', lineHeight: 1.45 }}><b>Momento {initiative.moment} · {MOMENTS[initiative.moment]}.</b> <span style={{ color: 'var(--ink-300)' }}>{initiative.momentReason}</span></p>}
          {error && !editing && !closing && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
        </section>

        <section ref={gridRef} aria-label="Cartas da mesa" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          <Card as="div" size="free" bg="var(--lilac-300)" className="coops-ichov ms-ini" tabIndex={0} style={{ minHeight: 300, borderRadius: 'var(--r-32)', boxShadow: '12px 12px 0 var(--lilac-700)', margin: '0 12px 12px 0' }}>
            <CardTop big={String(CONTEXT_KINDS.filter((k) => onTable(k)).length).padStart(2, '0')} bigLabel="CONTEXTOS" icon={<svg width="60" height="60" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="ic-tw" d="M12 10v6M9 13h6" /><path className="ic-tw ic-tw2" d="M53 26v5M50.5 28.5h5" /><path className="ic-tw ic-tw3" d="M10 36h.01" /><path className="ic-tw ic-tw4" d="M55 8h.01" /><g className="ic-rocket"><path d="M32 6c10 8 14 20 10 34H22C18 26 22 14 32 6z" /><circle cx="32" cy="24" r="5" /><path d="M22 40l-8 10h12M42 40l8 10H38" /></g><path className="ic-fire" d="M26 42c0 7 3 11 6 19 3-8 6-12 6-19" /><path className="ic-fire ic-fire2" d="M29.5 42c0 4 1 7 2.5 11 1.5-4 2.5-7 2.5-11" /></svg>} />
            <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>A INICIATIVA</span>
            <span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, lineHeight: 1.1 }}>{initiative.product}</span>
            {initiative.problem && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Problema:</b> {initiative.problem}</span>}
            <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Necessidade:</b> {initiative.need}</span>
            {resolved.length > 0 && <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', fontSize: 'var(--fs-13)', lineHeight: 1.4 }}><span style={label(10)}>RESOLVIDO COM O AGENTE</span>{resolved.map((r) => <span key={r.question} style={{ display: 'flex', gap: 'var(--sp-6)' }}><span aria-hidden="true">•</span><LongText about={r.question}>{r.summary}</LongText></span>)}</span>}
          </Card>
          {CONTEXT_KINDS.map((k) => {
            const m = CONTEXT_META[k], c = onTable(k);
            return c ? (
              <Card as="div" key={k} data-card-id={k} size="free" className="" bg={m.bg}>
                <span style={label(11, '0.08em')}>{m.title.toUpperCase()}</span>
                {c.text && <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>{c.text}</span>}
                {filesOf(k).map((f) => <span key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontSize: 'var(--fs-13)', wordBreak: 'break-all' }}>📎 {f.name} · {sizeLabel(f.size)}</a><UnreadMark file={f} /></span>)}
                {c.links.map((l) => <a key={l} href={/^https?:\/\//i.test(l) ? l : `https://${l}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontSize: 'var(--fs-13)', wordBreak: 'break-all' }}>{l}</a>)}
                {canEdit && <Button variant="dark" size="sm" onClick={() => open(k)} style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>Editar</Button>}
              </Card>
            ) : canEdit ? (
              <AddCard key={k} size="free" title={m.title} sub={m.hint} aria={`Adicionar ${m.title}`} onClick={() => open(k)} />
            ) : null;
          })}
        </section>
        <MesaLigacoes projectId={projectId} initiativeId={initiative.id} paths={paths} deliveries={deliveries} />
      </div>

      {editing && (
        <BottomSheet tag="MESA · CONTEXTO" title={CONTEXT_META[editing].title} onClose={dismiss}>
          <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{CONTEXT_META[editing].hint}</p>
          <TextArea aria-label="Texto da carta" maxLength={2000} readOnly={closed} placeholder="Escreva o que sabemos" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 130 }} />
          {canEdit && <form onSubmit={(e) => { e.preventDefault(); addLink(); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}>
            <Input type="text" aria-label="Novo link" placeholder="+ Link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} style={{ flex: '1 1 auto' }} />
            <Button variant="dark" type="submit">Adicionar</Button>
          </form>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
            {links.map((l) => <button key={l} type="button" aria-label={closed ? l : `Remover ${l}`} disabled={closed} onClick={() => setLinks(links.filter((x) => x !== l))} style={{ fontFamily: 'inherit', fontSize: 'var(--fs-13)', color: 'var(--paper)', background: 'var(--ink-600)', border: 0, borderRadius: 'var(--r-pill)', minHeight: 36, padding: '0 12px', cursor: closed ? 'default' : 'pointer', overflowWrap: 'anywhere' }}>{l}{canEdit && ' ✕'}</button>)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
            {filesOf(editing).map((f) => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', background: 'var(--ink-600)', borderRadius: 'var(--r-12)', padding: '4px 4px 4px 12px' }}>
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', padding: '6px 0' }}><a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 'var(--fs-14)', color: 'var(--paper)', overflowWrap: 'anywhere' }}>📎 {f.name} · {sizeLabel(f.size)}</a><UnreadMark file={f} /></span>
                {canEdit && <button type="button" aria-label={`Remover ${f.name}`} onClick={() => removeFile(f.id)} style={{ width: 44, height: 44, border: 0, background: 'transparent', color: 'var(--paper)', cursor: 'pointer' }}>✕</button>}
              </div>
            ))}
            {canEdit && (<>
            <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)', marginTop: 4 }}>TELAS DO MATERIAL · escolha como enviar</span>
            <label className={buttonClass('ghost', 'md')} style={{ alignSelf: 'flex-start', cursor: uploading ? 'wait' : 'pointer' }}>
              {preparing ? 'Preparando a imagem…' : uploading ? 'Enviando…' : '+ Subir PNG, PDF ou outro arquivo'}
              <input type="file" disabled={uploading || importing} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} />
            </label>
            <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>Imagem, PDF, Office, texto ou vídeo, até 25 MB. O Claude lê texto, e imagem e PDF de até 3 MB; imagem maior é reduzida no envio. PowerPoint, Word, Excel e vídeo ficam só para o time: para ele ler, exporte em PDF.</span>
            {preparing && <span role="status" style={{ fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--deck-agente)' }}>Reduzindo a imagem para o Claude conseguir ler. Pode levar alguns segundos.</span>}
            <form onSubmit={(e) => { e.preventDefault(); void importFigma(figmaUrl); }} style={{ display: 'flex', gap: 'var(--sp-8)', marginTop: 6 }}>
              <Input type="text" aria-label="Link do Figma" placeholder="Ou cole um link do Figma (arquivo, página ou frame)" value={figmaUrl} onChange={(e) => setFigmaUrl(e.target.value)} disabled={importing} style={{ flex: '1 1 auto' }} />
              <Button variant="dark" type="submit" disabled={importing || !figmaUrl.trim()} style={{ cursor: importing ? 'wait' : 'pointer', opacity: figmaUrl.trim() ? 1 : 0.5 }}>{importing ? 'Importando…' : 'Importar telas'}</Button>
            </form>
            {!figmaUrl.trim() && links.filter((l) => /figma\.com\//i.test(l)).slice(0, 2).map((l) => <Button variant="ghost" key={l} disabled={importing} onClick={() => void importFigma(l)} style={{ alignSelf: 'flex-start', overflowWrap: 'anywhere', textAlign: 'left', minHeight: 40, fontSize: 'var(--fs-13)' }}>Importar telas do link já adicionado · {l.replace(/^https?:\/\//, '').slice(0, 48)}</Button>)}
            {importing && <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>Buscando os frames no Figma… pode levar até um minuto.</span>}
            </>)}
            {notice && <span role="status" style={{ fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--deck-agente)' }}>{notice}</span>}
          </div>
          {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
          <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {canEdit && onTable(editing) ? <Button variant="ghost" size="md" disabled={busy} onClick={remove}>Tirar da mesa</Button> : <span />}
            <Button variant="primary" size="md" disabled={busy} onClick={closed ? dismiss : saveCard} style={{ cursor: busy ? 'wait' : 'pointer' }}>{closed ? 'Fechar' : busy ? 'Salvando…' : 'Colocar na mesa'}</Button>
          </div>
        </BottomSheet>
      )}

      {closing && (
        <BottomSheet tag="INICIATIVA · FINALIZAR" title="Como essa iniciativa terminou?" onClose={dismissClosing}>
          <p style={{ margin: 0, fontSize: 'var(--fs-20)', fontWeight: 700 }}>Como essa iniciativa terminou?</p>
          <div role="radiogroup" aria-label="Resultado" style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
            {(Object.keys(OUTCOMES) as (keyof typeof OUTCOMES)[]).map((o) => <FilterPill key={o} on={outcome === o} as="radio" onClick={() => setOutcome(o)}>{OUTCOMES[o]}</FilterPill>)}
          </div>
          <TextArea tone="desk" aria-label="O que ficou de aprendizado" maxLength={1000} readOnly={closed} placeholder="O que ficou de aprendizado? (opcional)" value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 100 }} />
          {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
          <Button variant="primary" size="md" disabled={busy} onClick={closed ? dismissClosing : finish} style={{ cursor: busy ? 'wait' : 'pointer', alignSelf: 'flex-start' }}>{closed ? 'Fechar' : busy ? 'Salvando…' : 'Finalizar e registrar no perfil'}</Button>
        </BottomSheet>
      )}
      {claude === 'panel' && <ClaudeAnalysisSheet api={api} initiativeId={initiative.id} product={initiative.product} analyzed={hasAnalysis} files={attachments.length} unread={unreadBy(attachments).map((a) => a.name)} onClose={() => { setClaude('off'); refresh(); }} onConnect={() => setClaude('connect')} onDone={() => go(`/p/${projectId}/iniciativas/${initiative.id}/analise`)} />}
      {claude === 'connect' && <McpDeck onClose={() => setClaude('panel')} />}
    </div>
  );
}
