'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { Input, TextArea } from '@/components/ds/Field';
import { RadioPills } from '@/components/ds/RadioPills';
import { label } from '@/components/ds/tokens';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import type { EcoChoice } from '@/lib/ecosystem';
import { OUTCOMES, RESULTS } from './outcomes';
import { PeoplePicker, toggled, type Pessoa } from './PeoplePicker';
import { ProductField, choiceOf, destinyPhrase, destinyShort, goneText, isGone } from './ProductField';

type Outcome = keyof typeof OUTCOMES;
type Result = keyof typeof RESULTS;
/** O último encerramento, como está gravado; continua valendo depois de reabrir. `participants` é quem está na mesa hoje. */
export type Closing = { outcome: string | null; note: string; result: string | null; impact: string; delivery: string; participants: Pessoa[] };
export type CloseForm = { outcome: Outcome; note: string; participants: string[]; /** quem vinha marcado quando o rascunho foi gravado */ start?: string[]; result: Result | null; impact: string; delivery: string; /** de qual encerramento o rascunho partiu */ base: string; /** só quando a pessoa mudou o produto; sem ele, a ligação fica como está */ ecoProductId?: string | null };
export type CloseDraft = Draft<CloseForm>;

const TAG = 'INICIATIVA · FINALIZAR';
const entries = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][];
/** Quem vem marcado mudou desde o rascunho: entra quem entrou, sai quem saiu, e fica o que a pessoa marcou ou desmarcou por conta própria. */
export const mergePeople = (now: string[], start: string[], chosen: string[]) => [...now.filter((id) => chosen.includes(id) || !start.includes(id)), ...chosen.filter((id) => !now.includes(id) && !start.includes(id))];
const baseOf = ({ outcome, note, result, impact, delivery }: Closing) => JSON.stringify([outcome, note, result, impact, delivery]);

async function send(url: string, method: 'POST' | 'PATCH', body: object): Promise<{ status: number; error?: string; code?: string }> {
  try {
    const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) return { status: r.status };
    const data = await r.json().catch(() => ({}));
    return { status: r.status, error: data.error ?? 'Não deu para salvar. Tente de novo.', code: data.code };
  } catch { return { status: 0, error: 'Sem conexão. Tente de novo.' }; }
}

/** "O resultado veio?": a mesma pergunta no deck e, depois, na mesa. */
function ResultQuestion({ result, impact, error, onChange }: { result: Result | null; impact: string; error: boolean; onChange: (p: { result?: Result; impact?: string }) => void }) {
  return (<>
    <Title>O resultado veio?</Title><Help>Se ainda não dá para saber, você conta depois, na mesa.</Help>
    <RadioPills aria="O resultado veio?" options={entries(RESULTS)} value={result} onChange={(v) => onChange({ result: v })} />
    <Err show={error}>Escolha uma opção para seguir.</Err>
    <label htmlFor="cd-impacto" style={label()}>O QUE MUDOU? · OPCIONAL</label>
    <TextArea id="cd-impacto" maxLength={1000} placeholder="Um número ou um sinal concreto." value={impact} onChange={(e) => onChange({ impact: e.target.value })} style={{ minHeight: 120 }} />
  </>);
}

/** Deck "Finalizar iniciativa": como terminou, quem participou, o resultado e o que vai para o perfil. */
export function CloseDeck({ initiativeId, product, products, linkedId, people, suggested, closing, draft, onDraftChange, onClose, onSaved, onStale }: {
  initiativeId: string; product: string; /** produtos do Ecossistema */ products: EcoChoice[]; /** o produto ligado hoje */ linkedId: string | null; people: Pessoa[]; suggested: string[]; closing: Closing; draft: CloseDraft | null; onDraftChange: (d: CloseDraft | null) => void;
  onClose: () => void; onSaved: () => void; /** alguém saiu do projeto, o produto foi removido ou a iniciativa já foi encerrada: a página busca a situação atual */ onStale: () => void;
}) {
  const base = baseOf(closing);
  // com alguém na mesa, vem quem está nela e mais ninguém; sem ninguém, ou só com quem já saiu do projeto, quem abriu e quem finaliza, a não ser que o último encerramento já tenha ficado sem ninguém
  const suggestion = closing.result ? [] : suggested;
  const active = closing.participants.filter((p) => people.some((x) => x.id === p.id));
  const now = active.length ? active.map((p) => p.id) : closing.participants.length ? suggested : suggestion;
  const empty: CloseForm = {
    outcome: (closing.outcome as Outcome | null) ?? 'ENTREGUE', note: closing.note, result: closing.result as Result | null, impact: closing.impact, delivery: closing.delivery || product, base, participants: now, start: now,
  };
  // um rascunho começado antes do último encerramento não passa por cima dele
  const other = (id: string | null) => (id === linkedId ? undefined : id);
  const [lost] = useState(() => draft?.form.base === base && isGone(products, draft.form.ecoProductId)); // o produto do rascunho foi removido: volta a valer o que está ligado
  const [start] = useState(() => {
    if (draft?.form.base !== base) return null;
    return { ...draft, step: lost ? 0 : draft.step, form: { ...draft.form, ecoProductId: lost ? undefined : draft.form.ecoProductId, participants: mergePeople(now, draft.form.start ?? suggestion, draft.form.participants), start: now } };
  });
  const d = useDeckDraft<CloseForm>({ scope: 'initiative-close', entityId: initiativeId, empty, draft: start, last: 3, onDraftChange });
  const { form, set } = d;
  // alguém entrou ou saiu da mesa com o deck aberto
  const inNow = now.join();
  useEffect(() => { if (form.base === base && inNow !== (form.start ?? []).join()) set({ participants: mergePeople(now, form.start ?? [], form.participants), start: now }); }, [inNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const [err, setErr] = useState<'result' | 'delivery' | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [gone, setGone] = useState(lost);
  const eco = choiceOf(products, form.ecoProductId === undefined ? linkedId : form.ecoProductId);
  const cancelled = form.outcome === 'CANCELADA';
  const chosen = people.filter((p) => form.participants.includes(p.id));
  const toProfile = !cancelled && chosen.length > 0;
  const last = cancelled ? 1 : 3;
  const step = Math.min(d.step, last);

  const submit = async () => {
    setBusy(true); setServerError(null);
    await d.hold(); // o último texto digitado ainda ia para o rascunho, que o encerramento apaga
    const { status, error, code } = await send(`/api/initiatives/${initiativeId}/close`, 'POST', {
      outcome: form.outcome, note: form.note.trim(), participants: cancelled ? [] : chosen.map((p) => p.id), delivery: form.delivery.trim(), result: cancelled ? null : form.result, impact: form.impact.trim(), ecoProductId: form.ecoProductId === linkedId ? undefined : form.ecoProductId,
    });
    setBusy(false);
    if (!error) { d.done(); onSaved(); return; }
    d.release();
    if (code === 'PRODUCT') { set({ ecoProductId: undefined }); setGone(true); d.goTo(0); onStale(); return; }
    setServerError(error);
    if (status === 400 && toProfile) { d.goTo(1); onStale(); }
    if (status === 409) onStale(); // o que foi escrito fica no deck, com o aviso
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    setServerError(null);
    if (!cancelled && to > 2 && !form.result) { setErr('result'); d.goTo(2); return; }
    if (to > last && toProfile && !form.delivery.trim()) { setErr('delivery'); return; }
    setErr(null);
    if (to > last) { void submit(); return; }
    d.goTo(to);
  };
  const toggle = (id: string) => set({ participants: toggled(form.participants, id) });

  const cards: DeckCard[] = [
    { id: 'fim', size: 'md', bg: 'var(--lilac-300)', node: (<>
      <Title>Como essa iniciativa terminou?</Title>
      <RadioPills aria="Como essa iniciativa terminou?" options={entries(OUTCOMES)} value={form.outcome} onChange={(outcome) => set({ outcome })} />
      <TextArea aria-label="O que ficou de aprendizado" maxLength={1000} placeholder="O que ficou de aprendizado? (opcional)" value={form.note} onChange={(e) => set({ note: e.target.value })} style={{ minHeight: 130 }} />
      <ProductField products={products} value={eco?.id ?? null} first={linkedId} phrase={destinyPhrase(eco, form.note, cancelled)} error={gone ? goneText(choiceOf(products, linkedId)) : null} onPick={(id) => { setGone(false); set({ ecoProductId: other(id) }); }} />
    </>) },
    ...(cancelled ? [] : [
      { id: 'quem', size: 'md', bg: 'var(--deck-agente)', node: (<>
        <Title>Quem participou?</Title><Help>A entrega de cada pessoa marcada é concluída no perfil. Ela pode ajustar ou tirar.</Help>
        <PeoplePicker label="Quem participou?" people={people} chosen={form.participants} onToggle={toggle} />
      </>) },
      { id: 'resultado', size: 'md', bg: 'var(--deck-skills)', node: <ResultQuestion result={form.result} impact={form.impact} error={err === 'result'} onChange={(p) => { set(p); if (p.result) setErr(null); }} /> },
    ] satisfies DeckCard[]),
    { id: 'resumo', size: 'md', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>{toProfile ? 'O que vai para o perfil?' : 'Confere o encerramento?'}</Title>
      {toProfile ? (<>
        <label htmlFor="cd-entrega" style={label()}>NOME DA ENTREGA</label>
        <Input id="cd-entrega" type="text" maxLength={160} value={form.delivery} aria-invalid={err === 'delivery'} onChange={(e) => { set({ delivery: e.target.value }); setErr(null); }} />
        <Err show={err === 'delivery'}>Dê um nome à entrega para seguir.</Err>
      </>) : cancelled ? (<>
        <Help>Nada vai para o perfil de ninguém. As entregas em andamento saem, e a que a pessoa já completou fica pausada.</Help>
        <Help>Se isso mudar o perfil de outra pessoa com conta na Coops, ela recebe uma novidade.</Help>
      </>) : <Help>Nada vai para o perfil de ninguém. As entregas em andamento saem, e a que a pessoa já completou fica como está.</Help>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}>
        {toProfile && <SummaryRow k="QUEM RECEBE" v={chosen.map((p) => p.name).join(', ')} />}
        <SummaryRow k="COMO TERMINOU" v={OUTCOMES[form.outcome]} />
        {!cancelled && <SummaryRow k="RESULTADO" v={form.result ? RESULTS[form.result] : '—'} />}
        {products.length > 0 && form.note.trim() && <SummaryRow k="ONDE O APRENDIZADO APARECE" v={destinyShort(eco)} />}
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title="Finalizar iniciativa" onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={step} onGo={go} busy={busy} busyLabel="Finalizando…" error={serverError} nextLabel={step < last ? 'Próxima' : toProfile ? 'Finalizar e registrar no perfil' : 'Finalizar'} />
    </BottomSheet>
  );
}

/** Folha "Contar o resultado": só a pergunta do resultado, com a iniciativa já encerrada. */
function ResultSheet({ initiativeId, title, value, onChange, onClose, onSaved }: {
  initiativeId: string; title: string; value: { result: Result | null; impact: string }; onChange: (p: { result?: Result; impact?: string }) => void; onClose: () => void; onSaved: () => void;
}) {
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const save = async () => {
    if (!value.result) { setErr(true); return; }
    setBusy(true); setServerError(null);
    const { error } = await send(`/api/initiatives/${initiativeId}/close`, 'PATCH', { result: value.result, impact: value.impact.trim() });
    setBusy(false);
    if (error) setServerError(error); else onSaved();
  };
  return (
    <BottomSheet tag="INICIATIVA · RESULTADO" title={title} onClose={onClose}>
      <div className="coops-wz-card" style={{ boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: 'var(--deck-skills)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-28)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
        <ResultQuestion result={value.result} impact={value.impact} error={err} onChange={(p) => { onChange(p); if (p.result) setErr(false); }} />
      </div>
      {serverError && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{serverError}</span>}
      <Button variant="primary" size="md" disabled={busy} onClick={save} style={{ alignSelf: 'flex-end', cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Salvando…' : 'Salvar resultado'}</Button>
    </BottomSheet>
  );
}

const Line = ({ k, children }: { k: string; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
    <dt style={{ ...label(11, '0.08em'), color: 'var(--ink-300)' }}>{k}</dt>
    <dd style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.45, overflowWrap: 'anywhere', whiteSpace: 'pre-line' }}>{children}</dd>
  </div>
);

/** A mesa encerrada: como terminou, o resultado e o aprendizado. Quem participou está na faixa (InitiativeTeam). As encerradas antes dessas perguntas mostram só a primeira linha. */
export function ClosedSummary({ initiativeId, closing, onSaved }: { initiativeId: string; closing: Closing; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  // o que foi escrito e não salvo volta ao reabrir a folha
  const [typed, setTyped] = useState<{ result?: Result; impact?: string }>({});
  const { outcome, note, impact } = closing;
  const result = closing.result as Result | null;
  const pending = result === 'CEDO', action = pending ? 'Contar o resultado' : 'Mudar o resultado';
  return (<>
    <span style={{ ...label(12, '0.08em'), color: 'var(--deck-skills)' }}>ENCERRADA · {OUTCOMES[outcome as Outcome]?.toUpperCase()}{!result && note ? ` · ${note}` : ''}</span>
    {result && <>
      <dl style={{ margin: '8px 0 0', maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
        <Line k="RESULTADO"><b>{RESULTS[result]}</b>{impact && `\n${impact}`}</Line>
        {note && <Line k="APRENDIZADO">{note}</Line>}
      </dl>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} style={{ alignSelf: 'flex-start' }}>{action}</Button>
    </>}
    {open && <ResultSheet initiativeId={initiativeId} title={action} value={{ result: pending ? null : result, impact, ...typed }} onChange={(p) => setTyped((t) => ({ ...t, ...p }))} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); setTyped({}); onSaved(); }} />}
  </>);
}
