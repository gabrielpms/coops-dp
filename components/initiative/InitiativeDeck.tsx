'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import type { EcoCycle } from '@/components/ecosystem/meta';
import type { EcoChoice } from '@/lib/ecosystem';
import { Learnings, useLearningFocus } from './Learnings';
import { PeoplePicker, toggled, type Pessoa } from './PeoplePicker';
import { PRODUCT_GONE, ProductField, choiceOf, isGone, learnedPhrase } from './ProductField';

export type InitiativeForm = { product: string; problem: string; need: string; /** ids das pessoas do projeto; um rascunho antigo não tem */ participants?: string[]; /** produto do Ecossistema; um rascunho antigo não tem */ ecoProductId?: string | null };
export type InitiativeDraft = { form: InitiativeForm; step: number };
const PEOPLE = 3, LAST = 4;

type Texts = Pick<InitiativeForm, 'product' | 'problem' | 'need'>;
/** As três perguntas de texto, iguais ao criar e ao editar. `choice` é a escolha do produto do Ecossistema; `learnings`, o que já se aprendeu nele. */
const textCards = (form: Texts, set: (p: Partial<Texts>) => void, err: boolean, clearErr: () => void, choice: ReactNode, learnings: ReactNode, readOnly?: boolean): DeckCard[] => [
    { id: 'produto', size: 'md', bg: 'var(--lilac-300)', node: (<>
      <Title>Como se chama a iniciativa?</Title><Help>É o nome que aparece na carta.</Help>
      <Input type="text" aria-label="Nome da iniciativa" readOnly={readOnly} maxLength={160} placeholder="Ex.: Selfie sem erro" value={form.product} onChange={(e) => { set({ product: e.target.value }); clearErr(); }} />
      <Err show={err}>Dê um nome à iniciativa para seguir.</Err>
      {choice}
    </>) },
    { id: 'problema', size: 'md', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Qual é o problema?</Title><Help>O que está acontecendo hoje. Se ainda não está claro, pode pular: o agente pergunta depois.</Help>
      <TextArea readOnly={readOnly} aria-label="Problema" maxLength={1000} placeholder="Ex.: 4 em cada 10 pessoas abandonam o cadastro na etapa de documentos." value={form.problem} onChange={(e) => set({ problem: e.target.value })} className={`ini-prob${learnings ? ' ini-prob--short' : ''}`} />
      {learnings}
    </>) },
    { id: 'necessidade', size: 'md', bg: 'var(--deck-saude)', optional: true, node: (<>
      <Title>O que o negócio precisa?</Title><Help>A necessidade por trás da iniciativa. Se ficar em branco, o agente deduz e pede a sua confirmação.</Help>
      <TextArea readOnly={readOnly} aria-label="Necessidade" maxLength={1000} placeholder="Ex.: Aumentar a conclusão do cadastro sem piorar a segurança." value={form.need} onChange={(e) => set({ need: e.target.value })} style={{ minHeight: 130 }} />
    </>) },
];

/** Deck "Nova iniciativa": nome (obrigatório) e produto do Ecossistema, problema, necessidade e quem participa (opcionais). */
export function InitiativeDeck({ projectId, people, me, products, cycle, draft, onDraftChange, onClose, onSaved, onStale }: {
  projectId: string; /** pessoas ativas do projeto */ people: Pessoa[]; /** a pessoa de quem cria, se ela for uma */ me: string | null; /** produtos do Ecossistema, com os aprendizados */ products: EcoChoice[]; cycle: EcoCycle; /** alguém saiu do projeto, ou o produto foi removido: a página busca as listas atuais */ onStale: () => void; draft?: InitiativeDraft | null; onDraftChange?: (d: InitiativeDraft | null) => void; onClose: () => void; onSaved: (id: string) => void;
}) {
  const [lost] = useState(() => isGone(products, draft?.form.ecoProductId)); // o produto do rascunho foi removido
  const [form, setForm] = useState<InitiativeForm>({ product: '', problem: '', need: '', ...(draft?.form ?? {}), ...(lost ? { ecoProductId: null } : {}) });
  const chosen = people.filter((p) => (form.participants ?? [me]).includes(p.id));
  const [step, setStep] = useState(lost ? 0 : Math.min(LAST, draft?.step ?? 0));
  const [gone, setGone] = useState(lost ? PRODUCT_GONE : null);
  const product = choiceOf(products, form.ecoProductId);
  const reading = useLearningFocus(product, cycle);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const touched = useRef(false);

  const save = useCallback((f: InitiativeForm, s: number) => {
    onDraftChange?.({ form: f, step: s });
    fetch('/api/drafts', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scope: 'initiative', entityId: projectId, payload: { form: f, step: s } }) }).catch(() => {});
  }, [projectId, onDraftChange]);
  const latest = useRef({ form, step });
  latest.current = { form, step };
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!touched.current) return;
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => save(latest.current.form, latest.current.step), 600);
    return () => clearTimeout(debounce.current);
  }, [form, save]);
  useEffect(() => () => { if (touched.current) save(latest.current.form, latest.current.step); }, [save]);

  const set = (patch: Partial<InitiativeForm>) => { touched.current = true; setForm((f) => ({ ...f, ...patch })); };

  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/initiatives`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...form, participants: chosen.map((p) => p.id) }) });
      const data = await res.json().catch(() => ({})); // o servidor pode falhar sem corpo, e isso não é falta de conexão
      if (!res.ok) {
        if (data.code === 'PRODUCT') { set({ ecoProductId: null }); setGone(data.error ?? PRODUCT_GONE); setStep(0); onStale(); return; }
        setServerError(data.error ?? 'Não deu para criar. Tente de novo.');
        if (res.status === 400 && chosen.length) { // alguém da lista saiu do projeto
          setStep(PEOPLE); onStale(); }
        return;
      }
      touched.current = false; clearTimeout(debounce.current); onDraftChange?.(null);
      onSaved(data.initiative.id);
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };

  const go = (k: number) => {
    touched.current = true;
    const target = Math.max(0, k);
    if (target > 0 && !form.product.trim()) { setErr(true); setStep(0); save(form, 0); return; }
    if (target > LAST) { void submit(); return; }
    setErr(false); setStep(target); save(form, target);
  };

  const cards: DeckCard[] = [
    ...textCards(form, set, err, () => setErr(false),
      <ProductField products={products} value={form.ecoProductId ?? null} phrase={learnedPhrase(product)} error={gone} onPick={(id) => { setGone(null); set({ ecoProductId: id }); }} />,
      product?.learnings.length ? <Learnings product={product} onOpen={reading.open} /> : null),
    { id: 'quem', size: 'md', bg: 'var(--deck-agente)', optional: true, node: (<>
      <Title>Quem participa?</Title><Help>Opcional. Quem você marcar é avisado, entra na conversa e ganha esta entrega em andamento no perfil.</Help>
      <PeoplePicker label="Quem participa?" people={people} chosen={chosen.map((p) => p.id)} onToggle={(id) => set({ participants: toggled(chosen.map((p) => p.id), id) })} />
    </>) },
    { id: 'resumo', size: 'md', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a iniciativa?</Title><Help>Em seguida o agente confere se entendeu.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}>
        <SummaryRow k="INICIATIVA" v={form.product} />
        {product && <SummaryRow k="PRODUTO" v={product.name} />}
        <SummaryRow k="PROBLEMA" v={form.problem || 'Ainda não informado'} />
        <SummaryRow k="NECESSIDADE" v={form.need || 'O agente deduz e pede confirmação'} />
        <SummaryRow k="QUEM PARTICIPA" v={chosen.map((p) => p.name).join(', ') || 'Ninguém marcado ainda'} />
      </div>
    </>) },
  ];
  return (<>
    <BottomSheet tag="INICIATIVA · NOVA" title="Nova iniciativa" onClose={onClose}>
      <QuestionDeck tag="INICIATIVA · NOVA" cards={cards} step={step} onGo={go} busy={busy} busyLabel="Criando iniciativa…" error={serverError} nextLabel={step === LAST ? 'Criar iniciativa' : 'Próxima'} />
    </BottomSheet>
    {reading.card}
  </>);
}

/** Só os textos que a pessoa mudou; os outros valem como estão na iniciativa. */
export type InitiativeEditDraft = Draft<Partial<InitiativeForm>>;
/** O que ficou diferente do que está na iniciativa, já sem os espaços das pontas. */
export function changedTexts(form: Partial<Texts>, current: Texts): Partial<Texts> {
  const keys = ['product', 'problem', 'need'] as const;
  return Object.fromEntries(keys.flatMap((k) => { const v = form[k]?.trim(); return v === undefined || v === current[k].trim() ? [] : [[k, v]]; }));
}
const EDIT_TAG = 'INICIATIVA · EDITAR', EDIT_LAST = 3;

/** Deck "Editar iniciativa": as mesmas perguntas, já preenchidas. Só vai para o servidor o que mudou, para duas edições ao mesmo tempo não se desfazerem. */
export function InitiativeEditDeck({ initiativeId, current, analyzed, products, cycle, draft, onDraftChange, onClose, onSaved, onClosed, onStale }: {
  initiativeId: string; /** `need` é a escrita pela pessoa, não a que o agente deduziu; `ecoProductId`, o produto ligado hoje */ current: Texts & { ecoProductId: string | null }; /** já existe uma análise pronta */ analyzed: boolean; products: EcoChoice[]; cycle: EcoCycle;
  draft: InitiativeEditDraft | null; onDraftChange: (d: InitiativeEditDraft | null) => void; onClose: () => void; onSaved: () => void; /** a API disse que a iniciativa já foi encerrada */ onClosed: () => void; /** o produto foi removido: a página busca a lista atual */ onStale: () => void;
}) {
  /** a escolha, se for diferente do que está ligado: só ela vai para o servidor */
  const picked = (id: string | null | undefined) => (id === undefined || id === current.ecoProductId ? {} : { ecoProductId: id });
  const [lost] = useState(() => isGone(products, draft?.form.ecoProductId)); // o produto do rascunho foi removido: volta a valer o que está ligado
  const [start] = useState(() => { const form = { ...changedTexts(draft?.form ?? {}, current), ...picked(lost ? undefined : draft?.form.ecoProductId) }; return draft && (lost || Object.keys(form).length) ? { form, step: lost ? 0 : draft.step } : null; });
  const d = useDeckDraft<Partial<InitiativeForm>>({ scope: 'initiative-edit', entityId: initiativeId, empty: {}, draft: start, last: EDIT_LAST, onDraftChange });
  const { step } = d;
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [gone, setGone] = useState(lost ? PRODUCT_GONE : null);
  const linked = choiceOf(products, current.ecoProductId);
  const product = d.form.ecoProductId === undefined ? linked : choiceOf(products, d.form.ecoProductId);
  const reading = useLearningFocus(product, cycle);
  const pick = (id: string | null) => d.set({ ecoProductId: picked(id).ecoProductId }); // voltar ao produto ligado também tira do rascunho
  const form: Texts = { product: d.form.product ?? current.product, problem: d.form.problem ?? current.problem, need: d.form.need ?? current.need };
  // voltar ao texto original tira o campo do rascunho
  const set = (p: Partial<Texts>) => d.set(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === current[k as keyof Texts] ? undefined : v])));

  const submit = async () => {
    const body = { ...changedTexts(d.form, current), ...picked(d.form.ecoProductId) };
    setBusy(true); setServerError(null);
    await d.hold();
    if (!Object.keys(body).length) {
      if (draft) fetch(`/api/drafts?scope=initiative-edit&entityId=${initiativeId}`, { method: 'DELETE' }).catch(() => {});
      d.done(); onClose(); return;
    }
    let deleted = false;
    try {
      const res = await fetch(`/api/initiatives/${initiativeId}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) { d.done(); onSaved(); return; }
      const data = await res.json().catch(() => ({}));
      if (data.code === 'PRODUCT') { d.set({ ecoProductId: undefined }); setGone(data.error ?? PRODUCT_GONE); d.goTo(0); onStale(); }
      else setServerError(data.error ?? 'Não deu para salvar. Tente de novo.');
      if (data.code === 'CLOSED') onClosed();
      deleted = res.status === 404; // excluída por outra pessoa: o texto fica na tela, mas não há mais onde guardar o rascunho
    } catch { setServerError('Sem conexão. Tente de novo.'); }
    if (!deleted) d.release();
    setBusy(false);
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    if (to > 0 && !form.product.trim()) { setErr(true); d.goTo(0); return; }
    setErr(false);
    if (to > EDIT_LAST) { void submit(); return; }
    setServerError(null); d.goTo(to);
  };

  const cards: DeckCard[] = [
    ...textCards(form, set, err, () => setErr(false),
      <ProductField products={products} value={product?.id ?? null} first={current.ecoProductId} phrase={learnedPhrase(product)} error={gone} onPick={(id) => { if (busy) return; setGone(null); pick(id); }} />,
      product?.learnings.length ? <Learnings product={product} onOpen={reading.open} /> : null, busy),
    { id: 'resumo', size: 'md', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere as mudanças?</Title>
      {analyzed && <Help>A análise que já existe não muda. Para considerar o que você mudou, analise de novo.</Help>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}>
        <SummaryRow k="INICIATIVA" v={form.product} />
        {(product || linked) && <SummaryRow k="PRODUTO" v={product ? product.name : `Nenhum. Deixa de ser de ${linked!.name}`} />}
        <SummaryRow k="PROBLEMA" v={form.problem.trim() || 'Ainda não informado'} />
        <SummaryRow k="NECESSIDADE" v={form.need.trim() || 'O agente deduz e pede confirmação'} />
      </div>
    </>) },
  ];
  return (<>
    <BottomSheet tag={EDIT_TAG} title="Editar iniciativa" onClose={onClose}>
      <QuestionDeck tag={EDIT_TAG} cards={cards} step={step} onGo={go} busy={busy} error={serverError} nextLabel={step === EDIT_LAST ? 'Salvar mudanças' : 'Próxima'} />
    </BottomSheet>
    {reading.card}
  </>);
}
