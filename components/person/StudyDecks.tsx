'use client';
import { Input } from '@/components/ds/Field';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { chipStyle, label } from '../ds/tokens';

export type StudyType = 'CURSO' | 'LIVRO' | 'VIDEO' | 'ARTIGO' | 'PODCAST' | 'LINK';
export const STUDY_META: Record<StudyType, { label: string; hint: string; q: string; unit: string }> = {
  LIVRO: { label: 'Livro', hint: 'Um livro que você está lendo, capítulo a capítulo.', q: 'Qual é o livro?', unit: 'capítulos' },
  VIDEO: { label: 'Vídeo', hint: 'Palestra, aula gravada ou vídeo de referência.', q: 'Qual é o vídeo?', unit: 'partes' },
  ARTIGO: { label: 'Artigo', hint: 'Um texto ou estudo para ler com calma.', q: 'Qual é o artigo?', unit: 'seções' },
  CURSO: { label: 'Curso', hint: 'Curso ou power up com módulos.', q: 'Qual é o curso?', unit: 'módulos' },
  PODCAST: { label: 'Podcast', hint: 'Episódios para ouvir no seu ritmo.', q: 'Qual é o podcast?', unit: 'episódios' },
  LINK: { label: 'Link', hint: 'Qualquer outro material que você quer guardar.', q: 'Qual é o material?', unit: 'blocos' },
};
export type StudyView = { id: string; type: StudyType; title: string; url: string; skillId: string; skillName: string; progress: number; total: number; notes: string; fromPowerUp?: boolean; /** nome de quem sugeriu o conteúdo */ suggestedBy?: string | null };
export type StudyForm = { title: string; total: number; url: string; skillId: string };
export type StudyDraft = Draft<StudyForm>;
const SIZES = [5, 10, 20];
const LAST = 2;

export function TypePicker({ onPick, onClose }: { onPick: (t: StudyType) => void; onClose: () => void }) {
  return (
    <BottomSheet tag="BRAIN GYM · NOVO CONTEÚDO" title="O que você vai estudar?" sub={null} onClose={onClose}>
      <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Escolha uma carta. Depois vêm as perguntas, uma por carta.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--sp-12)' }}>
        {(Object.keys(STUDY_META) as StudyType[]).map((t) => (
          <button key={t} type="button" onClick={() => onPick(t)} className="coops-card ev-opt" style={{ ['--evs' as string]: '#B0507F', fontFamily: 'inherit', textAlign: 'left', minHeight: 150, borderRadius: 'var(--r-18)', background: 'var(--deck-brain)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer' }}>
            <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700 }}>{STUDY_META[t].label}</span><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4 }}>{STUDY_META[t].hint}</span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

export function StudyDeck({ personId, type, skills, draft, onDraftChange, onChangeType, onClose, onSaved }: {
  personId: string; type: StudyType; skills: { id: string; name: string }[]; draft: StudyDraft | null; onDraftChange: (d: StudyDraft | null) => void; onChangeType: () => void; onClose: () => void; onSaved: () => void;
}) {
  const m = STUDY_META[type];
  const d = useDeckDraft<StudyForm>({ scope: 'study', entityId: personId, empty: { title: '', total: 10, url: '', skillId: '' }, draft, last: LAST, onDraftChange });
  const { form, set } = d;
  const [errTitle, setErrTitle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const TAG = `BRAIN GYM · NOVO CONTEÚDO · ${m.label.toUpperCase()}`;

  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const r = await fetch(`/api/people/${personId}/study`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, title: form.title.trim(), total: form.total, url: form.url.trim(), skillId: form.skillId || null }) });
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
  const cards: DeckCard[] = [
    { id: 'titulo', bg: 'var(--deck-brain)', node: (<>
      <Title>{m.q}</Title><Help>Vira o título da carta no deck.</Help>
      <Input type="text" aria-label="Título do conteúdo" value={form.title} onChange={(e) => { set({ title: e.target.value }); setErrTitle(false); }} />
      <Err show={errTitle}>Dê um título ao conteúdo para seguir.</Err>
      <span style={label()}>TAMANHO · OPCIONAL</span>
      <div role="radiogroup" aria-label="Tamanho" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{SIZES.map((n) => <button key={n} type="button" role="radio" aria-checked={form.total === n} className="tw-chip" onClick={() => set({ total: n })} style={chipStyle(form.total === n)}>{n} blocos</button>)}</div>
    </>) },
    { id: 'extra', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Quer completar a carta?</Title><Help>Tudo aqui é opcional. Dá para pular e adicionar depois.</Help>
      <label htmlFor="sw-link" style={label()}>LINK</label>
      <Input id="sw-link" type="text" placeholder="https://" value={form.url} onChange={(e) => set({ url: e.target.value })} />
      <span style={label()}>LIGADO A UMA SKILL</span>
      <div role="radiogroup" aria-label="Skill" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        <button type="button" role="radio" aria-checked={!form.skillId} className="tw-chip" onClick={() => set({ skillId: '' })} style={chipStyle(!form.skillId)}>Nenhuma</button>
        {skills.map((s) => <button key={s.id} type="button" role="radio" aria-checked={form.skillId === s.id} className="tw-chip" onClick={() => set({ skillId: s.id })} style={chipStyle(form.skillId === s.id)}>{s.name}</button>)}
      </div>
    </>) },
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a carta?</Title><Help>Ela entra no seu Brain gym na fila, com 0 de {form.total} blocos.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}><SummaryRow k={m.label.toUpperCase()} v={form.title || '—'} /><SummaryRow k="SKILL" v={skills.find((s) => s.id === form.skillId)?.name ?? 'Nenhuma'} /><SummaryRow k="LINK" v={form.url || 'Sem link'} /></div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={`Novo ${m.label.toLowerCase()}`} onClose={onClose}>
      <button type="button" onClick={onChangeType} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 'var(--fs-14)', color: 'var(--lilac-300)', background: 'none', border: 0, minHeight: 44, cursor: 'pointer', padding: 0 }}>Trocar o tipo</button>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Criando carta…" error={serverError} nextLabel={d.step === LAST ? 'Criar carta' : 'Próxima'} />
    </BottomSheet>
  );
}
