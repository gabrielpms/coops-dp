'use client';
import { useState } from 'react';
import { Input, TextArea } from '@/components/ds/Field';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { label } from '@/components/ds/tokens';
import { QuestionDeck, type DeckCard } from '@/components/wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '@/components/wizard/useDeckDraft';
import { Err, Help, Title } from '@/components/wizard/parts';
import { ECO_DIRECTIONS, ECO_LIMITS, ECO_RULES, type EcoCardView, type EcoDeckId } from '@/lib/ecosystem';
import { DIRECTION_TEXT, ECO_META, cardFace, type EcoCycle } from './meta';
import { Choices, Meter, RemoveLink, ecoFetch } from './parts';

export type EcoCardForm = Omit<EcoCardView, 'id' | 'deck' | 'cycle' | 'origin'>;
export type EcoCardDraft = Draft<EcoCardForm>;
const LAST = 2;
const NOTES = [1, 2, 3, 4, 5] as const;
const emptyOf = (deck: EcoDeckId): EcoCardForm => { const r = ECO_RULES[deck]; return { kind: r.kinds?.[0] ?? '', title: '', description: '', level: r.levels?.[1] ?? '', value: '', target: '', direction: '', scoreNow: r.score ? 3 : null, scoreTarget: r.score ? 4 : null }; };

/** Criar e editar carta: 2 perguntas e o resumo, com os campos próprios de cada deck. */
export function EcoCardDeck({ productId, deck, editing, cycle, draft, onDraftChange, onClose, onSaved, onRemoved }: {
  productId: string; deck: EcoDeckId; editing: EcoCardView | null; cycle: EcoCycle; draft: EcoCardDraft | null; onDraftChange: (d: EcoCardDraft | null) => void; onClose: () => void; onSaved: (card: EcoCardView) => void; onRemoved: (id: string) => void;
}) {
  const m = ECO_META[deck], rule = ECO_RULES[deck];
  const d = useDeckDraft<EcoCardForm>({ scope: `eco:${deck}`, entityId: productId, empty: emptyOf(deck), draft: editing ? { form: editing, step: 0 } : draft, last: LAST, onDraftChange, persist: !editing });
  const { form, set } = d;
  const [err, setErr] = useState<'title' | 'direction' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tag = `${m.noun} · ${editing ? 'EDITAR' : 'NOVA'}`;
  const url = `/api/products/${productId}/cards`;
  const clean = { deck, kind: form.kind, title: form.title.trim(), description: form.description.trim(), level: form.level, value: form.value.trim(), target: form.target.trim(), direction: form.direction, scoreNow: form.scoreNow, scoreTarget: form.scoreTarget };

  const submit = async () => {
    setBusy(true); setError(null);
    const r = await ecoFetch<{ card?: { id: string } }>(editing ? `${url}/${editing.id}` : url, editing ? 'PATCH' : 'POST', clean);
    setBusy(false);
    if ('error' in r) { setError(r.error); return; }
    d.done(); onSaved({ ...clean, id: editing?.id ?? r.data.card!.id, cycle: editing?.cycle ?? cycle.id, origin: null });
  };
  const remove = async () => {
    if (!editing || !window.confirm(`Remover a carta "${editing.title}"?`)) return;
    setBusy(true); setError(null);
    const r = await ecoFetch(`${url}/${editing.id}`, 'DELETE');
    setBusy(false);
    if ('error' in r) setError(r.error); else onRemoved(editing.id);
  };
  const go = (k: number) => {
    if (k > 0 && !form.title.trim()) { setErr('title'); d.goTo(0); return; }
    // só em carta nova: indicador antigo sem direção continua podendo ser editado
    if (k > 1 && rule.direction && !editing && !form.direction) { setErr('direction'); d.goTo(1); return; }
    setErr(null);
    if (k > LAST) { void submit(); return; }
    d.goTo(k);
  };
  const pickTitle = (title: string) => { set({ title }); setErr(null); };
  const short = (key: 'value' | 'target', text: string, ph?: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><label htmlFor={`eco-${key}`} style={label()}>{text}</label><Input id={`eco-${key}`} type="text" placeholder={ph} maxLength={ECO_LIMITS[key]} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} /></div>
  );
  const face = cardFace({ ...clean, cycle: editing?.cycle ?? cycle.id, origin: null }, cycle);

  const cards: DeckCard[] = [
    { id: 'titulo', bg: m.bg, node: (<>
      <Title>{m.q1}</Title><Help>{m.h1}</Help>
      {rule.kinds && <Choices title={m.kL ?? 'TIPO'} items={rule.kinds} value={form.kind} onPick={(kind) => set({ kind })} />}
      <label htmlFor="eco-titulo" style={{ fontSize: 'var(--fs-15)', fontWeight: 700 }}>{m.tL}</label>
      <Input id="eco-titulo" type="text" aria-invalid={err === 'title'} placeholder={m.tPh} maxLength={ECO_LIMITS.title} value={form.title} onChange={(e) => pickTitle(e.target.value)} />
      <Err show={err === 'title'}>Escreva {m.tL.toLowerCase()} para seguir.</Err>
      {m.sugg && <Choices title="SUGESTÕES" items={m.sugg} value={form.title} onPick={pickTitle} />}
    </>) },
    { id: 'detalhe', bg: m.bg, node: (<>
      <Title>{m.q2}</Title><Help>{m.h2}</Help>
      <TextArea aria-label={m.q2} rows={4} placeholder={m.dPh} maxLength={ECO_LIMITS.description} value={form.description} onChange={(e) => set({ description: e.target.value })} style={{ minHeight: 120 }} />
      {rule.levels && <Choices title={m.xL ?? ''} items={rule.levels} value={form.level} onPick={(level) => set({ level })} />}
      {rule.value && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--sp-10)' }}>{short('value', m.s1L ?? '', m.s1Ph)}{rule.target && short('target', m.s2L ?? '', m.s2Ph)}</div>}
      {rule.direction && <><Choices title="ELE MELHORA" invalid={err === 'direction'} items={ECO_DIRECTIONS} value={form.direction || null} text={(v) => DIRECTION_TEXT[v]} onPick={(direction) => { set({ direction }); setErr(null); }} />
        <Err show={err === 'direction'}>Diga se ele melhora subindo ou caindo para seguir.</Err></>}
      {rule.score && <><Choices title="HOJE · DE 1 A 5" items={NOTES} value={form.scoreNow as (typeof NOTES)[number] | null} onPick={(scoreNow) => set({ scoreNow })} /><Choices title="ALVO NO CICLO" items={NOTES} value={form.scoreTarget as (typeof NOTES)[number] | null} onPick={(scoreTarget) => set({ scoreTarget })} /></>}
    </>) },
    { id: 'resumo', bg: m.bg, summary: true, node: (<>
      <Title>Confere a carta?</Title><Help>{editing ? 'As mudanças aparecem para todo o time do projeto.' : `A carta entra na frente do deck ${m.title}.`}</Help>
      <div style={{ display: 'flex', flexDirection: 'column', borderRadius: 'var(--r-22)', background: 'var(--paper)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', gap: 'var(--sp-10)', overflowWrap: 'anywhere' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-8)' }}><span style={{ ...label(11, '0.08em'), lineHeight: 1.4 }}>{face.kicker}</span>{face.tag && <span style={{ ...label(11, '0'), fontWeight: 700, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '3px 8px' }}>{face.tag}</span>}</span>
        {face.big && <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--sp-8)' }}><span style={{ fontSize: face.big.length > 10 ? 'var(--fs-22)' : 'var(--fs-40)', fontWeight: 600, lineHeight: 1 }}>{face.big}</span><span style={label(11, '0')}>{face.bigLabel}</span></span>}
        <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.2 }}>{face.title}</span>
        {clean.description && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, whiteSpace: 'pre-line' }}>{clean.description}</span>}
        {rule.score && <Meter now={form.scoreNow ?? 0} target={form.scoreTarget ?? 0} />}
        <span style={{ fontSize: 'var(--fs-13)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>{face.foot}</span>
      </div>
      {editing && <RemoveLink busy={busy} onClick={remove}>Remover esta carta</RemoveLink>}
    </>) },
  ];
  return (
    <BottomSheet tag={tag} title={editing ? 'Editar carta' : `Nova carta · ${m.title}`} onClose={onClose}>
      <QuestionDeck tag={tag} cards={cards} step={d.step} onGo={go} busy={busy} error={error} nextLabel={d.step === LAST ? (editing ? 'Salvar carta' : 'Colocar no deck') : 'Próxima'} />
    </BottomSheet>
  );
}
