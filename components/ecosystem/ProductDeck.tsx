'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { cardInput, label } from '@/components/ds/tokens';
import { QuestionDeck, type DeckCard } from '@/components/wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '@/components/wizard/useDeckDraft';
import { Err, Help, Title } from '@/components/wizard/parts';
import { ECO_COLORS, ECO_DECKS, ECO_LIMITS, ECO_STAGES, type EcoDeckId, type EcoProductView } from '@/lib/ecosystem';
import { plural } from '@/lib/format';
import { ECO_META, ECO_PILE, initial, sortDecks } from './meta';
import { Choices, RemoveLink, ecoFetch } from './parts';

export type ProductForm = Omit<EcoProductView, 'id'>;
export type ProductDraft = Draft<ProductForm>;
const EMPTY: ProductForm = { name: '', tagline: '', stage: 'Descoberta', color: 'azul', decks: [...ECO_DECKS] };
const LAST = 3;

/** Cadastro e edição de produto: 3 perguntas e o resumo. `startAt` abre direto numa pergunta (ligar um deck). */
export function ProductDeck({ projectId, editing, startAt = 0, draft, onDraftChange, onClose, onSaved, onRemoved }: {
  projectId: string; editing?: EcoProductView | null; startAt?: number; draft?: ProductDraft | null; onDraftChange?: (d: ProductDraft | null) => void; onClose: () => void; onSaved: (id: string) => void; onRemoved?: () => void;
}) {
  const start = editing ? { form: { name: editing.name, tagline: editing.tagline, stage: editing.stage, color: editing.color, decks: editing.decks }, step: startAt } : draft;
  const d = useDeckDraft<ProductForm>({ scope: 'eco:product', entityId: projectId, empty: EMPTY, draft: start, last: LAST, onDraftChange, persist: !editing });
  const { form, set } = d;
  const [err, setErr] = useState<0 | 2 | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tag = editing ? 'PRODUTO · EDITAR' : 'PRODUTO · NOVO';
  const bg = ECO_PILE[form.color].bg;

  const submit = async () => {
    setBusy(true); setError(null);
    const body = { ...form, name: form.name.trim(), tagline: form.tagline.trim(), decks: sortDecks(form.decks) };
    const r = await ecoFetch<{ product?: { id: string } }>(editing ? `/api/products/${editing.id}` : `/api/projects/${projectId}/products`, editing ? 'PATCH' : 'POST', body);
    setBusy(false);
    if ('error' in r) { setError(r.error); return; }
    d.done(); onSaved(editing?.id ?? r.data.product!.id);
  };
  const remove = async () => {
    if (!editing || !window.confirm(`Remover o produto ${editing.name}? As cartas dele saem junto.`)) return;
    setBusy(true); setError(null);
    const r = await ecoFetch(`/api/products/${editing.id}`, 'DELETE');
    setBusy(false);
    if ('error' in r) setError(r.error); else onRemoved?.();
  };
  const go = (k: number) => {
    if (k > 0 && !form.name.trim()) { setErr(0); d.goTo(0); return; }
    if (k > 2 && !form.decks.length) { setErr(2); d.goTo(2); return; }
    setErr(null);
    if (k > LAST) { void submit(); return; }
    d.goTo(k);
  };
  const toggle = (id: EcoDeckId) => { set({ decks: form.decks.includes(id) ? form.decks.filter((x) => x !== id) : [...form.decks, id] }); setErr(null); };

  const cards: DeckCard[] = [
    { id: 'nome', bg, node: (<>
      <Title>Como o produto se chama?</Title><Help>O nome que o time usa no dia a dia.</Help>
      <input type="text" aria-label="Nome do produto" aria-invalid={err === 0} placeholder="Ex.: Nimbo Conta" maxLength={ECO_LIMITS.name} value={form.name} onChange={(e) => { set({ name: e.target.value }); setErr(null); setError(null); }} style={cardInput} />
      <Err show={err === 0}>Escreva o nome do produto para seguir.</Err>
      <label htmlFor="eco-frase" style={{ fontSize: 'var(--fs-15)', fontWeight: 700 }}>Em uma frase, o que ele faz?</label>
      <textarea id="eco-frase" rows={3} placeholder="Ex.: A conta digital para quem abre a primeira conta" maxLength={ECO_LIMITS.tagline} value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} style={{ ...cardInput, minHeight: 110, resize: 'vertical' }} />
    </>) },
    { id: 'momento', bg, node: (<>
      <Title>Em que momento ele está?</Title><Help>O momento muda o que o time precisa acompanhar.</Help>
      <Choices title="MOMENTO" items={ECO_STAGES} value={form.stage} onPick={(stage) => set({ stage })} />
      <Choices title="COR DA PILHA" items={ECO_COLORS} value={form.color} onPick={(color) => set({ color })} text={(c) => ECO_PILE[c].label} />
    </>) },
    { id: 'decks', bg, node: (<>
      <Title>Quais decks ele vai ter?</Title><Help>Todos começam ligados. Dá para ligar ou desligar depois.</Help>
      <div role="group" aria-label="Decks do produto" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 'var(--sp-8)' }}>
        {ECO_DECKS.map((id) => { const on = form.decks.includes(id); return (
          <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} className="tw-chip" style={{ fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink-900)', background: on ? 'var(--paper)' : 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-14)', minHeight: 52, padding: '8px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 'var(--sp-10)' }}>
            <span aria-hidden="true" style={{ flex: 'none', width: 22, height: 22, boxSizing: 'border-box', borderRadius: 'var(--r-5)', border: '1.5px solid var(--ink-900)', background: on ? ECO_META[id].bg : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{on && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>}</span>
            <span style={{ fontWeight: 600, fontSize: 'var(--fs-14)', lineHeight: 1.2 }}>{ECO_META[id].title}</span>
          </button>); })}
      </div>
      <Err show={err === 2}>Ligue pelo menos um deck para seguir.</Err>
    </>) },
    { id: 'resumo', bg, summary: true, node: (<>
      <Title>Confere o produto?</Title><Help>{editing ? 'Decks desligados saem da mesa do produto, mas as cartas ficam guardadas.' : 'O produto entra no ecossistema com os decks vazios, prontos para a primeira carta.'}</Help>
      <div style={{ borderRadius: 'var(--r-18)', background: 'var(--paper)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', overflowWrap: 'anywhere' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)' }}>
          <span aria-hidden="true" style={{ flex: 'none', width: 48, height: 48, boxSizing: 'border-box', borderRadius: 'var(--r-14)', border: '2px solid var(--ink-900)', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-22)', fontWeight: 800 }}>{initial(form.name)}</span>
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span style={label(11, '0')}>PRODUTO · {form.stage.toUpperCase()}</span><span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, lineHeight: 1.15 }}>{form.name.trim() || 'Nome do produto'}</span></span>
        </span>
        <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{form.tagline.trim() || 'Sem frase ainda.'}</span>
        <span style={{ ...label(11, '0'), borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>{form.decks.length} {plural(form.decks.length, 'DECK', 'DECKS')}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{sortDecks(form.decks).map((id) => <span key={id} style={{ fontSize: 'var(--fs-13)', fontWeight: 600, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '5px 10px', background: ECO_META[id].bg }}>{ECO_META[id].title}</span>)}</div>
      </div>
      {editing && <RemoveLink busy={busy} onClick={remove}>Remover este produto</RemoveLink>}
    </>) },
  ];
  return (
    <BottomSheet tag={tag} title={editing ? form.name.trim() || 'Produto' : 'Novo produto'} onClose={onClose}>
      <QuestionDeck tag={tag} cards={cards} step={d.step} onGo={go} busy={busy} error={error} nextLabel={d.step === LAST ? (editing ? 'Salvar produto' : 'Criar produto') : 'Próxima'} />
    </BottomSheet>
  );
}
