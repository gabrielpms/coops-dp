'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { TextArea } from '@/components/ds/Field';
import { RadioPills } from '@/components/ds/RadioPills';
import { QuestionDeck, type DeckCard } from '@/components/wizard/QuestionDeck';
import { Err, Help, SummaryRow, Title } from '@/components/wizard/parts';
import { firstName } from '@/lib/format';
import type { DeletionAnswerInput, DeletionAnswered } from '@/lib/privacy/types';
import { request } from '@/components/net/request';

export type AnswerForm = { answer: 'aprovar' | 'recusar' | null; records: 'guardar' | 'apagar' | null; reason: string };
export const EMPTY_ANSWER: AnswerForm = { answer: null, records: null, reason: '' };
export type Answered = 'deleted' | 'approved' | 'refused';
const TAG = 'EXCLUSÃO DE CONTA', LAST = 2;

/** Resposta da liderança a um pedido, em um projeto. O que foi escrito mora na página: fechar e abrir de novo não perde nada. */
export function DeletionAnswerDeck({ id, person, project, form, onForm, onClose, onAnswered }: {
  id: string; person: string; project: { projectId: string; projectName: string }; form: AnswerForm; onForm: (f: AnswerForm) => void; onClose: () => void; onAnswered: (how: Answered) => void;
}) {
  const [step, setStep] = useState(0);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fn = firstName(person), refusing = form.answer === 'recusar', reason = form.reason.trim();
  const set = (patch: Partial<AnswerForm>) => { setMissing(false); setError(null); onForm({ ...form, ...patch }); };
  const send = async () => {
    setBusy(true); setError(null);
    const body: DeletionAnswerInput = refusing ? { projectId: project.projectId, approve: false, reason } : { projectId: project.projectId, approve: true, keepRecords: form.records === 'guardar' };
    try {
      const r = await request(`/api/deletions/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, 60_000);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? 'Não deu para responder. Tente de novo.'); return; }
      onAnswered(refusing ? 'refused' : (d as DeletionAnswered).deleted ? 'deleted' : 'approved');
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    if (busy) return;
    if (k > 0 && !form.answer) { setStep(0); setMissing(true); return; }
    if (k > 1 && (refusing ? !reason : !form.records)) { setStep(1); setMissing(true); return; }
    setMissing(false); setError(null);
    if (k > LAST) void send(); else setStep(k);
  };
  const cards: DeckCard[] = [
    { id: 'resposta', size: 'sm', bg: 'var(--deck-skills)', node: (<>
      <Title>{fn} pode excluir a conta?</Title><Help>Você responde pelo projeto {project.projectName}. Se recusar, o pedido termina e {fn} lê o seu motivo.</Help>
      <RadioPills aria="Resposta" options={[['aprovar', 'Aprovar'], ['recusar', 'Recusar']] as const} value={form.answer} onChange={(answer) => set({ answer })} />
      <Err show={missing && step === 0}>Escolha uma resposta para seguir.</Err>
    </>) },
    { id: 'detalhe', size: 'sm', bg: 'var(--deck-agente)', node: refusing ? (<>
      <Title>Por que recusar?</Title><Help>{fn} vai ler este texto e pode pedir de novo.</Help>
      <TextArea aria-label="Motivo da recusa" rows={5} maxLength={1000} value={form.reason} onChange={(e) => set({ reason: e.target.value })} placeholder="Ex.: vamos conversar antes sobre a passagem das entregas" />
      <Err show={missing && step === 1}>Escreva o motivo para recusar.</Err>
    </>) : (<>
      <Title>O que fazer com os registros e as entregas?</Title><Help>Registros são os check-ins, feedbacks, promoções, méritos e mudanças, com os comentários neles.</Help>
      <RadioPills aria="Registros e entregas" options={[['guardar', 'Guardar'], ['apagar', 'Apagar tudo']] as const} value={form.records} onChange={(records) => set({ records })} />
      <Help>Se guardar, ficam só o nome e o cargo de {fn}, sem e-mail nem avatar. Por enquanto, não há uma tela para ver o que foi guardado.</Help>
      <Err show={missing && step === 1}>Escolha o que fazer para seguir.</Err>
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>{refusing ? 'Recusar o pedido?' : 'Aprovar a exclusão?'}</Title>
      <Help>{refusing ? 'O pedido termina em todos os projetos. Nada é excluído.' : <strong>Aprovar não tem volta. Se for a última aprovação que falta, a conta é excluída na hora.</strong>}</Help>
      <SummaryRow k="PESSOA" v={person} /><SummaryRow k="PROJETO" v={project.projectName} />
      {refusing ? <SummaryRow k="MOTIVO" v={reason || '—'} /> : <SummaryRow k="REGISTROS E ENTREGAS" v={form.records === 'guardar' ? 'Guardar com o nome e o cargo' : 'Apagar tudo'} />}
      {!refusing && <Help>Saúde, jornada, notas de skill, estudos e power ups são apagados nos dois casos. As iniciativas ficam com o time.</Help>}
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={`Pedido de ${person}`} onClose={() => { if (!busy) onClose(); }}>
      <QuestionDeck tag={TAG} cards={cards} step={step} onGo={go} busy={busy} busyLabel="Enviando…" error={error} nextLabel={step < LAST ? 'Próxima' : refusing ? 'Recusar' : 'Aprovar'} />
    </BottomSheet>
  );
}
