'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { PeoplePicker, toggled, type Pessoa } from './PeoplePicker';

export type InitiativeForm = { product: string; problem: string; need: string; /** ids das pessoas do projeto; um rascunho antigo não tem */ participants?: string[] };
export type InitiativeDraft = { form: InitiativeForm; step: number };
const PEOPLE = 3, LAST = 4;

/** Deck "Nova iniciativa": produto (obrigatório), problema, necessidade e quem participa (opcionais). */
export function InitiativeDeck({ projectId, people, me, draft, onDraftChange, onClose, onSaved, onStale }: {
  projectId: string; /** pessoas ativas do projeto */ people: Pessoa[]; /** a pessoa de quem cria, se ela for uma */ me: string | null; /** alguém saiu do projeto: a página busca a lista atual */ onStale: () => void; draft?: InitiativeDraft | null; onDraftChange?: (d: InitiativeDraft | null) => void; onClose: () => void; onSaved: (id: string) => void;
}) {
  const [form, setForm] = useState<InitiativeForm>({ product: '', problem: '', need: '', ...(draft?.form ?? {}) });
  const chosen = people.filter((p) => (form.participants ?? [me]).includes(p.id));
  const [step, setStep] = useState(Math.min(LAST, draft?.step ?? 0));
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
    { id: 'produto', size: 'md', bg: 'var(--lilac-300)', node: (<>
      <Title>Qual é o produto?</Title><Help>A frente do produto onde a iniciativa acontece. É o nome que aparece na carta.</Help>
      <Input type="text" aria-label="Produto da iniciativa" maxLength={160} placeholder="Ex.: Abertura de conta" value={form.product} onChange={(e) => { set({ product: e.target.value }); setErr(false); }} />
      <Err show={err}>Escreva o produto para seguir.</Err>
    </>) },
    { id: 'problema', size: 'md', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Qual é o problema?</Title><Help>O que está acontecendo hoje. Se ainda não está claro, pode pular: o agente pergunta depois.</Help>
      <TextArea aria-label="Problema" maxLength={1000} placeholder="Ex.: 4 em cada 10 pessoas abandonam o cadastro na etapa de documentos." value={form.problem} onChange={(e) => set({ problem: e.target.value })} style={{ minHeight: 130 }} />
    </>) },
    { id: 'necessidade', size: 'md', bg: 'var(--deck-saude)', optional: true, node: (<>
      <Title>O que o negócio precisa?</Title><Help>A necessidade por trás da iniciativa. Se ficar em branco, o agente deduz e pede a sua confirmação.</Help>
      <TextArea aria-label="Necessidade" maxLength={1000} placeholder="Ex.: Aumentar a conclusão do cadastro sem piorar a segurança." value={form.need} onChange={(e) => set({ need: e.target.value })} style={{ minHeight: 130 }} />
    </>) },
    { id: 'quem', size: 'md', bg: 'var(--deck-agente)', optional: true, node: (<>
      <Title>Quem participa?</Title><Help>Opcional. Quem você marcar é avisado, entra na conversa e ganha esta entrega em andamento no perfil.</Help>
      <PeoplePicker label="Quem participa?" people={people} chosen={chosen.map((p) => p.id)} onToggle={(id) => set({ participants: toggled(chosen.map((p) => p.id), id) })} />
    </>) },
    { id: 'resumo', size: 'md', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a iniciativa?</Title><Help>Em seguida o agente confere se entendeu.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}>
        <SummaryRow k="PRODUTO" v={form.product} />
        <SummaryRow k="PROBLEMA" v={form.problem || 'Ainda não informado'} />
        <SummaryRow k="NECESSIDADE" v={form.need || 'O agente deduz e pede confirmação'} />
        <SummaryRow k="QUEM PARTICIPA" v={chosen.map((p) => p.name).join(', ') || 'Ninguém marcado ainda'} />
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag="INICIATIVA · NOVA" title="Nova iniciativa" onClose={onClose}>
      <QuestionDeck tag="INICIATIVA · NOVA" cards={cards} step={step} onGo={go} busy={busy} busyLabel="Criando iniciativa…" error={serverError} nextLabel={step === LAST ? 'Criar iniciativa' : 'Próxima'} />
    </BottomSheet>
  );
}
