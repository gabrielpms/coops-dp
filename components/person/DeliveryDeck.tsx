'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { chipStyle, label } from '../ds/tokens';
import { hostOf } from '@/lib/validation';
import { MONTHS_LONG, STATUS_LONG } from '@/lib/format';
import { request } from '@/components/net/request';

export type DeliveryForm = { title: string; description: string; initiativeId: string; status: 'ENTREGUE' | 'EM_ANDAMENTO' | 'PAUSADA'; role: string; links: string[]; date: string; impact: string };
export type DeliveryDraft = Draft<DeliveryForm>;
export type DeliveryView = DeliveryForm & { id: string; initiativeTitle: string | null };
const LAST = 4;
const todayIso = () => new Date().toISOString().slice(0, 10);
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS_LONG[m - 1]} de ${y}`; };
const isUrl = (v: string) => { try { new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return /\./.test(v); } catch { return false; } };

export function DeliveryDeck({ personId, editing, initiatives, draft, onDraftChange, onClose, onSaved }: {
  personId: string; editing: DeliveryView | null; initiatives: { id: string; title: string }[]; draft: DeliveryDraft | null; onDraftChange: (d: DeliveryDraft | null) => void; onClose: () => void; onSaved: () => void;
}) {
  const start: DeliveryForm = editing ? { ...editing } : { title: '', description: '', initiativeId: '', status: 'ENTREGUE', role: '', links: [], date: todayIso(), impact: '' };
  const d = useDeckDraft<DeliveryForm>({ scope: 'delivery', entityId: personId, empty: start, draft: editing ? null : draft, last: LAST, onDraftChange, persist: !editing });
  const { form, set } = d;
  const [errTitle, setErrTitle] = useState(false);
  const [typedLink, setTypedLink] = useState('');
  const [linkErr, setLinkErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const TAG = `SUAS ENTREGAS · ${editing ? 'EDITAR' : 'NOVA'}`;

  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const r = await request(editing ? `/api/people/${personId}/deliveries/${editing.id}` : `/api/people/${personId}/deliveries`, { method: editing ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: form.title.trim(), description: form.description.trim(), initiativeId: form.initiativeId || null, status: form.status, role: form.role.trim(), impact: form.impact, date: form.date, links: form.links }) });
      const data = await r.json();
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    if (to > 0 && !form.title.trim()) { setErrTitle(true); d.goTo(0); return; }
    setErrTitle(false);
    if (to > LAST) { void submit(); return; }
    d.goTo(to);
  };
  const addLink = () => { const v = typedLink.trim(); if (!v) return; if (!isUrl(v)) { setLinkErr(true); return; } setLinkErr(false); if (!form.links.includes(v)) set({ links: [...form.links, v] }); setTypedLink(''); };
  const ini = initiatives.find((i) => i.id === form.initiativeId);
  const kk = `ENTREGA · ${form.date.slice(8, 10)} ${MONTHS_LONG[Number(form.date.slice(5, 7)) - 1]?.slice(0, 3).toUpperCase()}`;
  void kk;

  const cards: DeckCard[] = [
    { id: 'qual', bg: 'var(--deck-agente)', node: (<>
      <Title>Qual foi a entrega?</Title><Help>O título vira o nome da carta no deck. A descrição conta o que foi para o ar.</Help>
      <span style={label(11)}>{longDate(form.date)} · {editing ? 'data da entrega' : 'registrada automaticamente'}</span>
      <label htmlFor="dw-titulo" style={label()}>TÍTULO</label>
      <Input id="dw-titulo" type="text" value={form.title} placeholder="Ex.: Captura guiada na câmera" onChange={(e) => { set({ title: e.target.value }); setErrTitle(false); }} />
      <Err show={errTitle}>Dê um título à entrega para seguir.</Err>
      <label htmlFor="dw-desc" style={label()}>DESCRIÇÃO · OPCIONAL</label>
      <TextArea id="dw-desc" value={form.description} onChange={(e) => set({ description: e.target.value })} style={{ minHeight: 100 }} />
    </>) },
    { id: 'ini', bg: 'var(--lilac-300)', node: (<>
      <Title>Ela faz parte de alguma iniciativa?</Title><Help>Se fizer, a entrega fica ligada à mesa da iniciativa.</Help>
      <div role="radiogroup" aria-label="Iniciativa" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        <button type="button" role="radio" aria-checked={!form.initiativeId} className="tw-chip" onClick={() => set({ initiativeId: '' })} style={chipStyle(!form.initiativeId)}>Nenhuma iniciativa</button>
        {initiatives.map((i) => <button key={i.id} type="button" role="radio" aria-checked={form.initiativeId === i.id} className="tw-chip" onClick={() => set({ initiativeId: i.id })} style={chipStyle(form.initiativeId === i.id)}>{i.title}</button>)}
      </div>
      <span style={label()}>COMO ELA ESTÁ?</span>
      <div role="radiogroup" aria-label="Status" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        {(['ENTREGUE', 'EM_ANDAMENTO', 'PAUSADA'] as const).map((s) => <button key={s} type="button" role="radio" aria-checked={form.status === s} className="tw-chip" onClick={() => set({ status: s })} style={chipStyle(form.status === s)}>{STATUS_LONG[s]}</button>)}
      </div>
    </>) },
    { id: 'papel', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Qual foi o seu papel?</Title><Help>O que você puxou de ponta a ponta.</Help>
      <TextArea aria-label="Seu papel" value={form.role} onChange={(e) => set({ role: e.target.value })} style={{ minHeight: 130 }} />
    </>) },
    { id: 'links', bg: 'var(--deck-brain)', optional: true, node: (<>
      <Title>Quer anexar links?</Title><Help>Opcional. Figma, documento, PR, dashboard: o que ajuda a contar essa entrega.</Help>
      <form onSubmit={(e) => { e.preventDefault(); addLink(); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}>
        <Input type="text" aria-label="Link" placeholder="https://" value={typedLink} onChange={(e) => { setTypedLink(e.target.value); setLinkErr(false); }} style={{ flex: '1 1 auto' }} /><Button variant="dark" type="submit">Adicionar</Button>
      </form>
      <Err show={linkErr}>Esse link não parece válido. Confere e tenta de novo.</Err>
      {form.links.length === 0 && <span style={{ fontSize: 'var(--fs-14)' }}>Nenhum link anexado ainda.</span>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>{form.links.map((l, i) => <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'var(--paper)', padding: '6px 6px 6px 12px' }}><span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 'var(--fs-14)' }}>{hostOf(l)}</b><br /><span style={{ fontSize: 'var(--fs-12)', wordBreak: 'break-all' }}>{l}</span></span><button type="button" aria-label={`Remover ${l}`} onClick={() => set({ links: form.links.filter((_, j) => j !== i) })} style={{ width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer' }}>✕</button></div>)}</div>
    </>) },
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a entrega?</Title><Help>Ela entra no deck de Entregas e aparece para o manager.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
        <SummaryRow k="ENTREGA" v={form.title || '—'} /><SummaryRow k="INICIATIVA" v={ini?.title ?? 'Nenhuma iniciativa'} /><SummaryRow k="STATUS" v={STATUS_LONG[form.status]} />
        <SummaryRow k="SEU PAPEL" v={form.role || 'Sem descrição'} /><SummaryRow k="LINKS" v={form.links.length ? form.links.map(hostOf).join(', ') : 'Nenhum'} />
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={editing ? 'Editar entrega' : 'Nova entrega'} onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? (editing ? 'Salvar alterações' : 'Criar entrega') : 'Próxima'} />
    </BottomSheet>
  );
}
