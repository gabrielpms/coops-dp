'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { cardInput, chipStyle, label } from '../ds/tokens';

export type JourneyKind = 'OBJETIVO' | 'FOCO';
export type JourneyActivity = { title: string; signal: string; status?: 'NAO' | 'PARCIAL' | 'ATINGIDA' };
export type JourneyForm = { title: string; why: string; signal: string; measure: string; levelFrom: number; levelTo: number; practice: string; activities: JourneyActivity[] };
export type JourneyDraft = Draft<JourneyForm>;
export type JourneyView = { id: string; kind: JourneyKind; cycle: string; title: string; why: string; signal: string; activities: JourneyActivity[]; measure: string; levelFrom: number; levelTo: number; practice: string; progress: number; outcome: string | null; continuedFromId: string | null };
const empty: JourneyForm = { title: '', why: '', signal: '', measure: '', levelFrom: 0, levelTo: 0, practice: '', activities: [] };

export function JourneyDeck({ personId, personName, kind, skills, skillLevels = {}, selfAssess = false, cycleName, draft, onDraftChange, onChangeType, onClose, onSaved }: {
  personId: string; personName: string; kind: JourneyKind; skills: string[]; skillLevels?: Record<string, number>; selfAssess?: boolean; cycleName: string; draft: JourneyDraft | null; onDraftChange: (d: JourneyDraft | null) => void; onChangeType: () => void; onClose: () => void; onSaved: () => void;
}) {
  const isGoal = kind === 'OBJETIVO';
  const LAST = isGoal ? 4 : 3; // objetivo: título, por quê, atividades, sinais, resumo
  const d = useDeckDraft<JourneyForm>({ scope: `journey:${kind}`, entityId: personId, empty, draft, last: LAST, onDraftChange });
  const { form, set } = d;
  const [errs, setErrs] = useState<{ title?: boolean; level?: boolean; signal?: boolean; acts?: boolean }>({});
  const [newAct, setNewAct] = useState('');
  const acts = form.activities ?? [];
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const label0 = isGoal ? 'OBJETIVO' : 'FOCO DE DESENVOLVIMENTO';
  const TAG = `JORNADA · NOVA CARTA`;

  const validate = (to: number) => {
    if (to > 0 && !form.title.trim()) return { at: 0, flags: { title: true } };
    if (!isGoal && to > 1 && !(form.levelFrom > 0 && form.levelTo > form.levelFrom)) return { at: 1, flags: { level: true } };
    if (isGoal && to > 2 && !acts.length) return { at: 2, flags: { acts: true } };
    if (isGoal && to > 3 && acts.some((a) => !a.signal.trim())) return { at: 3, flags: { signal: true } };
    return null;
  };
  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const r = await fetch(`/api/people/${personId}/journey`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, activities: isGoal ? acts.map((a) => ({ title: a.title.trim(), signal: a.signal.trim() })) : [], title: form.title.trim(), why: form.why.trim(), signal: form.signal.trim(), measure: form.measure.trim(), practice: form.practice.trim(), ...(isGoal ? {} : { levelFrom: form.levelFrom, levelTo: form.levelTo }) }) });
      const data = await r.json();
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    const e = validate(to > LAST ? 99 : to);
    if (e) { setErrs(e.flags); d.goTo(e.at); return; }
    setErrs({});
    if (to > LAST) { void submit(); return; }
    d.goTo(to);
  };
  const scale = (key: 'levelFrom' | 'levelTo', aria: string) => (
    <div role="radiogroup" aria-label={aria} style={{ display: 'flex', gap: 'var(--sp-6)' }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={form[key] === n} onClick={() => { set({ [key]: n } as Partial<JourneyForm>); setErrs({}); }} style={{ ...chipStyle(form[key] === n), minWidth: 52, minHeight: 44, textAlign: 'center' }}>{n}</button>)}</div>
  );
  const kk = `${label0} · ${cycleName}`;
  void kk;

  const addAct = () => { const t = newAct.trim(); if (!t) return; set({ activities: [...acts, { title: t, signal: '' }] }); setNewAct(''); setErrs({}); };
  const cards: DeckCard[] = [
    { id: 'q1', bg: 'var(--deck-jornada)', node: isGoal ? (<>
      <Title>Qual é o objetivo?</Title><Help>Vira o título da carta. Escreva como um resultado que {personName} quer alcançar.</Help>
      <textarea aria-label="Objetivo" value={form.title} onChange={(e) => { set({ title: e.target.value }); setErrs({}); }} style={{ ...cardInput, minHeight: 130, resize: 'vertical' }} />
      <Err show={errs.title}>Escreva o objetivo para seguir.</Err>
    </>) : (<>
      <Title>Qual skill {personName} vai treinar?</Title><Help>Escolha uma das skills do time ou escreva outra.</Help>
      <input type="text" aria-label="Skill" value={form.title} onChange={(e) => { set({ title: e.target.value }); setErrs({}); }} style={cardInput} />
      <div role="group" aria-label="Skills do projeto" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{skills.map((s) => <button key={s} type="button" aria-pressed={form.title === s} className="tw-chip" onClick={() => { set({ title: s, ...(selfAssess && skillLevels[s] ? { levelFrom: skillLevels[s] } : {}) }); setErrs({}); }} style={chipStyle(form.title === s)}>{s}</button>)}</div>
      <Err show={errs.title}>Escolha ou escreva uma skill para seguir.</Err>
    </>) },
    { id: 'q2', bg: 'var(--paper)', optional: isGoal, node: isGoal ? (<>
      <Title>Por que esse objetivo agora?</Title><Help>Opcional. O contexto ajuda a lembrar o combinado no fim do ciclo.</Help>
      <textarea aria-label="Por quê" value={form.why} onChange={(e) => set({ why: e.target.value })} style={{ ...cardInput, minHeight: 130, resize: 'vertical' }} />
    </>) : (<>
      <Title>Onde está e aonde quer chegar?</Title><Help>O nível de hoje e a meta para o fim do ciclo, na mesma escala das skills.{selfAssess && skills.some((x) => x.toLowerCase() === form.title.trim().toLowerCase()) ? ' O nível de hoje também atualiza a sua autoavaliação em Skills.' : ''}</Help>
      <span style={label()}>NÍVEL HOJE</span>{scale('levelFrom', 'Nível hoje')}
      <span style={label()}>META NO FIM DO CICLO</span>{scale('levelTo', 'Meta no fim do ciclo')}
      <Err show={errs.level}>A meta precisa ser maior que o nível de hoje.</Err>
    </>) },
    { id: 'q3', bg: 'var(--deck-skills)', optional: !isGoal, node: isGoal ? (<>
      <Title>Quais atividades vão ser realizadas?</Title><Help>Liste o que {personName} vai fazer para chegar no objetivo. No próximo passo, cada atividade ganha o seu sinal.</Help>
      <div style={{ display: 'flex', gap: 'var(--sp-8)' }}>
        <input type="text" aria-label="Nova atividade" value={newAct} placeholder="Ex.: Conduzir 5 entrevistas com usuários" onChange={(e) => { setNewAct(e.target.value); setErrs({}); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addAct(); } }} style={{ ...cardInput, flex: 1 }} />
        <button type="button" onClick={addAct} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: 0, borderRadius: 'var(--r-12)', minHeight: 48, padding: '0 16px', cursor: 'pointer' }}>Adicionar</button>
      </div>
      <Err show={errs.acts}>Adicione ao menos uma atividade para seguir.</Err>
      <ol aria-label="Atividades do objetivo" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        {acts.map((a, i) => (
          <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', padding: '6px 8px 6px 12px', fontSize: 'var(--fs-14)' }}>
            <span style={{ flex: 1, lineHeight: 1.35 }}>{a.title}</span>
            <button type="button" aria-label={`Remover a atividade ${a.title}`} onClick={() => set({ activities: acts.filter((_, j) => j !== i) })} style={{ width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer', fontSize: 'var(--fs-18)', color: 'var(--ink-900)' }}>×</button>
          </li>
        ))}
      </ol>
    </>) : (<>
      <Title>Como vai praticar?</Title><Help>Situações reais do dia a dia em que a skill vai ser treinada.</Help>
      <label htmlFor="jw-pratica" style={label()}>PRÓXIMOS PASSOS · OPCIONAL</label>
      <textarea id="jw-pratica" value={form.practice} onChange={(e) => set({ practice: e.target.value })} style={{ ...cardInput, minHeight: 150, resize: 'vertical' }} />
    </>) },
    ...(isGoal ? [{ id: 'q4', bg: 'var(--deck-alavancas)', node: (<>
      <Title>Qual o sinal de cada atividade?</Title><Help>O que precisa acontecer para a gente saber que a atividade foi cumprida.</Help>
      <Err show={errs.signal}>Escreva o sinal de todas as atividades para seguir.</Err>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
        {acts.map((a, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <label htmlFor={`jw-sinal-${i}`} style={label()}>{`ATIVIDADE ${i + 1} · ${a.title}`.slice(0, 80).toUpperCase()}</label>
            <textarea id={`jw-sinal-${i}`} aria-label={`Sinal da atividade ${a.title}`} value={a.signal} onChange={(e) => { set({ activities: acts.map((x, j) => (j === i ? { ...x, signal: e.target.value } : x)) }); setErrs({}); }} style={{ ...cardInput, minHeight: 70, resize: 'vertical' }} />
          </div>
        ))}
      </div>
      <label htmlFor="jw-medida" style={label()}>PRAZO OU MEDIDA · OPCIONAL</label>
      <input id="jw-medida" type="text" value={form.measure} onChange={(e) => set({ measure: e.target.value })} style={cardInput} />
    </>) }] : []),
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a carta?</Title><Help>Ela entra na jornada do ciclo {cycleName}.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
        <SummaryRow k={label0} v={form.title || '—'} />
        {isGoal ? <><SummaryRow k="ATIVIDADES E SINAIS" v={acts.map((a, i) => `${i + 1}. ${a.title} → ${a.signal || 'sem sinal'}`).join('\n') || '—'} /><SummaryRow k="PRAZO OU MEDIDA" v={form.measure || 'Sem prazo'} /></> : <><SummaryRow k="NÍVEL" v={form.levelFrom && form.levelTo ? `de ${form.levelFrom} para ${form.levelTo}` : '—'} /><SummaryRow k="PRÁTICA" v={form.practice || 'Sem passos ainda'} /></>}
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={isGoal ? 'Novo objetivo' : 'Novo foco de desenvolvimento'} onClose={onClose}>
      <button type="button" onClick={onChangeType} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 'var(--fs-14)', color: 'var(--lilac-300)', background: 'none', border: 0, minHeight: 44, cursor: 'pointer', padding: 0 }}>Trocar o tipo</button>
      <QuestionDeck tag={`${TAG} · ${cycleName}`} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Criando carta…" error={serverError} nextLabel={d.step === LAST ? 'Criar carta' : 'Próxima'} />
    </BottomSheet>
  );
}
