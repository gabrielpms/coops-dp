'use client';
import { useState, type RefObject } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { LongText } from '@/components/ds/LongText';
import { RadioPills } from '@/components/ds/RadioPills';
import { firstName } from '@/lib/format';
import type { PersonPosition, PositionView } from '@/lib/positions';
import { request } from '@/components/net/request';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';

const TAG = 'PESSOA · POSIÇÃO';
const BG = 'var(--deck-agente)';
const POSITION = 0, LEVEL = 1, LAST = 2;
/** A opção "Sem posição". `null` é quando nada foi escolhido ainda. */
const NONE = '';

/** Manager define, muda ou tira a posição e o nível de outra pessoa. Sem rascunho, como o deck de squad. */
export function PersonPositionDeck({ projectId, person, positions, current, startAt, returnFocus, onClose, onSaved }: {
  projectId: string; person: { id: string; name: string; hasAccount: boolean }; positions: PositionView[]; current: PersonPosition | null; startAt: 0 | 1;
  returnFocus: RefObject<HTMLElement | null>; onClose: () => void; onSaved: (positionId: string | null, levelId: string | null) => void;
}) {
  const [positionId, setPositionId] = useState<string | null>(current?.id ?? null);
  const [levelId, setLevelId] = useState<string | null>(current?.level?.id ?? null);
  const [step, setStep] = useState<number>(startAt);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = firstName(person.name);
  const position = positions.find((p) => p.id === positionId), level = position?.levels.find((l) => l.id === levelId);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await request(`/api/projects/${projectId}/people/${person.id}/position`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ levelId: level?.id ?? null }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      onSaved(position?.id ?? null, level?.id ?? null);
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (to: number) => {
    if (busy || to < 0) return;
    setError(null); setMissing(false);
    if (to > POSITION && positionId !== NONE && !position) { setStep(POSITION); setMissing(true); return; }
    // "Sem posição" não tem nível para escolher: a carta 2 fica fora do caminho, na ida e na volta
    if (to === LEVEL && positionId === NONE) { setStep(step === LAST ? POSITION : LAST); return; }
    if (to > LEVEL && position && !level) { setStep(LEVEL); setMissing(true); return; }
    if (to > LAST) { void submit(); return; }
    setStep(to);
  };
  const pickPosition = (id: string) => { setMissing(false); if (id !== positionId) { setPositionId(id); setLevelId(null); } };

  const help = positionId === NONE ? `${first} fica sem posição e sem nível. Não enviamos aviso.`
    : level && level.id === current?.level?.id ? `${first} já está neste nível. Salvar não envia aviso.`
      : person.hasAccount ? `${first} recebe uma novidade que não diz qual é o nível. Vale conversar antes de salvar.`
        : `${first} ainda não tem conta e não recebe aviso. Vê a posição e o nível ao entrar.`;
  const cards: DeckCard[] = [
    { id: 'posicao', bg: BG, node: (<div className="pos-q">
      <Title>Qual é a posição de {first}?</Title><Help>A atividade no projeto. O nível vem na próxima carta.</Help>
      <RadioPills aria="Posição" value={positionId} onChange={pickPosition} options={[...positions.map((p) => [p.id, p.name] as const), ...(current ? [[NONE, 'Sem posição'] as const] : [])]} />
      <Err show={missing && step === POSITION}>Escolha a posição para seguir.</Err>
    </div>) },
    { id: 'nivel', bg: BG, node: (<div className="pos-q">
      <Title>Em que nível {first} está?</Title>{position && <Help>{position.name}, do primeiro nível para o mais alto.</Help>}
      <RadioPills aria="Nível" value={levelId} onChange={(id) => { setLevelId(id); setMissing(false); }} options={(position?.levels ?? []).map((l, i) => [l.id, `${i + 1}. ${l.name}`] as const)} />
      <Err show={missing && step === LEVEL}>Escolha o nível para seguir.</Err>
      {level && <div className="pos-peek"><span className="pos-kicker">O QUE ESTE NÍVEL ENTREGA</span><Help>{level.responsibilities.trim() ? <LongText key={level.id} lines={4} about={level.name}>{level.responsibilities.trim()}</LongText> : 'Sem descrição ainda.'}</Help></div>}
    </div>) },
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<div className="pos-q">
      <Title>Confere?</Title><Help>{help}</Help>
      <SummaryRow k="PESSOA" v={person.name} /><SummaryRow k="POSIÇÃO" v={position?.name ?? 'Sem posição'} /><SummaryRow k="NÍVEL" v={level?.name ?? 'Sem nível'} />
    </div>) },
  ];
  return (
    <BottomSheet tag={TAG} title={`Posição e nível de ${person.name}`} onClose={onClose} returnFocus={returnFocus}>
      <QuestionDeck tag={TAG} cards={cards} step={step} onGo={go} busy={busy} busyLabel="Salvando…" error={error} nextLabel={step < LAST ? 'Próxima' : positionId === NONE ? 'Tirar posição' : 'Salvar'} />
    </BottomSheet>
  );
}
