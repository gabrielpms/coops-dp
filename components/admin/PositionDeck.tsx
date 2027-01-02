'use client';
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Input, TextArea } from '@/components/ds/Field';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { AddRow, Err, Help, Title } from '../wizard/parts';
import { chipStyle, label } from '../ds/tokens';
import { DEFAULT_LEVELS, POSITION_MAX, POSITION_SUGGESTIONS, SUGGESTED_LEVELS, insertIndex, levelSuggestion, nameKey, type PositionView } from '@/lib/positions';
import { dropLevelsText, removePositionText } from './positionConfirm';
import { request } from '@/components/net/request';

type LevelForm = { id?: string; name: string; responsibilities: string };
export type PositionForm = { name: string; responsibilities: string; levels: LevelForm[] };
export type PositionDraft = Draft<PositionForm>;

const LEVELS_STEP = 2, DESCRIBE_STEP = 3, LAST = 4;
const BG = 'var(--deck-agente)';
const GENERIC_SUGGESTION = 'Descreva as entregas, as decisões e com quem essa posição trabalha no dia a dia.';
const pad = (n: number) => String(n).padStart(2, '0');
const nLevels = (n: number) => `${n} ${n === 1 ? 'NÍVEL' : 'NÍVEIS'}`;
const srOnly: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' };
const wrap: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' };
const linkStyle: CSSProperties = { fontFamily: 'inherit', fontWeight: 600, color: 'var(--ink-900)', background: 'transparent', border: 0, padding: 0, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' };
const ARROW = { up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', remove: 'M6 6l12 12M18 6 6 18' };

/** Setas andam entre os botões de um grupo (sugestões e pills de nível). */
const arrowKeys = (e: KeyboardEvent<HTMLDivElement>) => {
  const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (!dir) return;
  const items = [...e.currentTarget.querySelectorAll('button')];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  items[(i + dir + items.length) % items.length].focus();
};

const SuggestButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="pw-mini" onClick={onClick} style={{ ...chipStyle(false), alignSelf: 'flex-start', borderStyle: 'dashed', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)' }}>
    <svg width="16" height="16" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M32 6l6 18 18 8-18 8-6 18-6-18-18-8 18-8z" /></svg>Usar sugestão
  </button>
);
const RowButton = ({ icon, name, aria, off, onClick }: { icon: keyof typeof ARROW; name?: string; aria: string; off?: boolean; onClick: () => void }) => (
  <button type="button" className="pw-mini" data-act={name} aria-label={aria} aria-disabled={off || undefined} onClick={() => { if (!off) onClick(); }}
    style={{ flex: 'none', width: 44, height: 44, borderRadius: 'var(--r-10)', background: 'transparent', border: 0, color: 'var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: off ? 'default' : 'pointer', padding: 0, opacity: off ? 0.35 : 1 }}>
    <span aria-hidden="true" style={{ width: 36, height: 36, boxSizing: 'border-box', borderRadius: 'var(--r-10)', border: '1.5px solid var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ARROW[icon]} /></svg></span>
  </button>
);
const PreLine = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{children}</span>;

/** Posição do time, com a escada de níveis: criar (com rascunho) ou, a partir do resumo, editar e remover (sem rascunho). */
export function PositionDeck({ projectId, editing, positions, draft, onDraftChange, onClose, onSaved }: {
  projectId: string; editing: PositionView | null; positions: PositionView[]; draft: PositionDraft | null; onDraftChange: (d: PositionDraft | null) => void; onClose: () => void; onSaved: () => void;
}) {
  const d = useDeckDraft<PositionForm>({
    scope: 'position', entityId: projectId, last: LAST, persist: !editing,
    empty: { name: '', responsibilities: '', levels: DEFAULT_LEVELS.map((name) => ({ name, responsibilities: '' })) },
    draft: editing ? { form: { name: editing.name, responsibilities: editing.responsibilities, levels: editing.levels }, step: LAST } : draft,
    // salvar uma edição não pode apagar o rascunho de uma posição nova
    onDraftChange: editing ? undefined : onDraftChange,
  });
  const { form, set } = d;
  const { levels } = form;
  const [err, setErr] = useState<'name' | 'taken' | 'levels' | 'level-dup' | 'level-max' | null>(null);
  const [typed, setTyped] = useState('');
  const [curKey, setCurKey] = useState('');
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const levelRef = useRef<HTMLTextAreaElement>(null);
  const ladderRef = useRef<HTMLOListElement>(null);
  const TAG = editing ? 'POSIÇÃO · EDITAR' : 'POSIÇÃO · NOVA';

  const cur = Math.max(0, levels.findIndex((l) => nameKey(l.name) === curKey));
  const level = levels[cur] as LevelForm | undefined;
  const prev = cur > 0 ? levels[cur - 1] : null;
  const missing = levels.filter((l) => !l.responsibilities.trim()).length;
  const hasLevel = (name: string) => levels.some((l) => nameKey(l.name) === nameKey(name));

  const call = async (method: 'POST' | 'PATCH' | 'DELETE') => {
    setBusy(true); setServerError(null);
    try {
      const body = { name: form.name.trim(), responsibilities: form.responsibilities.trim(), levels: levels.map((l) => ({ ...(l.id ? { id: l.id } : {}), name: l.name, responsibilities: l.responsibilities.trim() })) };
      const r = await request(`/api/projects/${projectId}/positions${editing ? `/${editing.id}` : ''}`, { method, headers: { 'content-type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify(body) }) });
      const data = await r.json().catch(() => ({}));
      if (r.status === 409) { setErr('taken'); d.goTo(0); return; }
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (to: number) => {
    setServerError(null);
    if (to > 0 && !form.name.trim()) { setErr('name'); d.goTo(0); return; }
    if (to > 0 && positions.some((p) => p.id !== editing?.id && nameKey(p.name) === nameKey(form.name))) { setErr('taken'); d.goTo(0); return; }
    if (to > LEVELS_STEP && !levels.length) { setErr('levels'); d.goTo(LEVELS_STEP); return; }
    setErr(null);
    const drop = to > LAST && editing ? dropLevelsText(editing.levels, levels) : null;
    if (drop && !window.confirm(drop)) return;
    if (to > LAST) { void call(editing ? 'PATCH' : 'POST'); return; }
    d.goTo(Math.max(0, to));
  };

  const pickName = (name: string) => {
    // só preenche as responsabilidades se estiverem vazias ou se ainda forem a sugestão da posição escolhida antes
    const free = !form.responsibilities.trim() || form.responsibilities === POSITION_SUGGESTIONS[form.name];
    set({ name, ...(free ? { responsibilities: POSITION_SUGGESTIONS[name] } : {}) });
    setErr(null);
  };
  /** Não troca o que a pessoa escreveu sem perguntar. */
  const canReplace = (text: string, by: string) => !text.trim() || text === by || window.confirm('Trocar o texto que você escreveu pela sugestão?');
  const suggestPosition = () => {
    const known = Object.keys(POSITION_SUGGESTIONS).find((n) => nameKey(n) === nameKey(form.name));
    const text = known ? POSITION_SUGGESTIONS[known] : GENERIC_SUGGESTION;
    if (canReplace(form.responsibilities, text)) set({ responsibilities: text });
    descRef.current?.focus();
  };

  const addLevel = (raw: string) => {
    const name = raw.trim();
    if (!name) return false;
    if (hasLevel(name)) { setErr('level-dup'); return false; }
    if (levels.length >= POSITION_MAX.levels) { setErr('level-max'); return false; }
    const next = [...levels];
    next.splice(insertIndex(levels, name), 0, { name, responsibilities: '' });
    set({ levels: next }); setErr(null);
    return true;
  };
  const removeLevel = (name: string) => { set({ levels: levels.filter((l) => nameKey(l.name) !== nameKey(name)) }); setErr(null); setSaid(`${name} saiu da escada`); };
  const removeRow = (i: number) => {
    removeLevel(levels[i].name);
    requestAnimationFrame(() => { const all = ladderRef.current?.querySelectorAll<HTMLElement>('[data-act="remove"]'); (all?.[Math.min(i, all.length - 1)] ?? ladderRef.current)?.focus(); });
  };
  const move = (i: number, by: 1 | -1) => {
    const next = [...levels];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    set({ levels: next }); setSaid(`${levels[i].name} agora é o nível ${i + by + 1} de ${levels.length}`);
  };
  const setLevelText = (responsibilities: string) => set({ levels: levels.map((l, i) => (i === cur ? { ...l, responsibilities } : l)) });
  const suggestLevel = () => {
    if (!level) return;
    const text = levelSuggestion(level.name);
    if (canReplace(level.responsibilities, text)) setLevelText(text);
    levelRef.current?.focus();
  };
  const describe = (name: string) => { setCurKey(nameKey(name)); go(DESCRIBE_STEP); requestAnimationFrame(() => levelRef.current?.focus({ preventScroll: true })); };

  const cards: DeckCard[] = [
    { id: 'nome', bg: BG, size: 'md', node: (<>
      <Title>Qual é a posição?</Title><Help>O nome da atividade, sem o nível. Ex.: Product Designer, e não Product Designer Sênior.</Help>
      <label htmlFor="pw-nome" style={srOnly}>Nome da posição</label>
      <Input id="pw-nome" type="text" maxLength={POSITION_MAX.name} placeholder="Ex.: Product Designer" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErr(null); }} />
      <Err show={err === 'name'}>Escreva o nome da posição para seguir.</Err>
      <Err show={err === 'taken'}>Já existe uma posição com esse nome.</Err>
      <span style={label()}>SUGESTÕES</span>
      <div role="radiogroup" aria-label="Sugestões de posição" onKeyDown={arrowKeys} style={wrap}>
        {Object.keys(POSITION_SUGGESTIONS).map((s) => <button key={s} type="button" role="radio" aria-checked={form.name === s} className="tw-chip" onClick={() => pickName(s)} style={chipStyle(form.name === s)}>{s}</button>)}
      </div>
    </>) },
    { id: 'desc', bg: BG, size: 'md', node: (<>
      <Title>O que essa posição faz?</Title><Help>As responsabilidades da atividade, que valem para todos os níveis. Uma por linha.</Help>
      <label htmlFor="pw-desc" style={srOnly}>Responsabilidades da posição</label>
      <TextArea ref={descRef} id="pw-desc" rows={6} maxLength={POSITION_MAX.text} placeholder="Ex.: Desenha fluxos e telas a partir de problemas do usuário e do negócio." value={form.responsibilities} onChange={(e) => set({ responsibilities: e.target.value })} style={{ minHeight: 180 }} />
      <SuggestButton onClick={suggestPosition} />
    </>) },
    { id: 'niveis', bg: BG, size: 'md', node: (<>
      <Title>Quais níveis existem?</Title><Help>Toque para ligar ou desligar. A ordem da escada vai do primeiro nível para o mais alto.</Help>
      <div role="group" aria-label="Níveis sugeridos" style={wrap}>
        {SUGGESTED_LEVELS.map((s) => { const on = hasLevel(s); return <button key={s} type="button" aria-pressed={on} className="tw-chip" onClick={() => (on ? removeLevel(s) : addLevel(s))} style={chipStyle(on)}>{s}</button>; })}
      </div>
      <AddRow value={typed} onChange={(v) => { setTyped(v.slice(0, POSITION_MAX.levelName)); setErr(null); }} onAdd={() => { if (addLevel(typed)) setTyped(''); }} placeholder="Outro nível. Ex.: Staff" aria="Outro nível" />
      <Err show={err === 'level-dup'}>Já existe um nível com esse nome.</Err>
      <Err show={err === 'level-max'}>A escada vai até {POSITION_MAX.levels} níveis.</Err>
      <span style={label()}>ESCADA · {nLevels(levels.length)}</span>
      <ol ref={ladderRef} tabIndex={-1} aria-label="Ordem dos níveis" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', outline: 'none' }}>
        {levels.map((l, i) => (
          <li key={nameKey(l.name)} className="pw-row" style={{ '--i': Math.min(i, 3), display: 'flex', alignItems: 'center', borderRadius: 'var(--r-14)', background: 'var(--paper)', border: '1.5px solid var(--ink-900)', padding: '4px 0 4px 10px' } as CSSProperties}>
            <span aria-hidden="true" style={{ ...label(12, '0'), flex: 'none', fontWeight: 700 }}>{pad(i + 1)}</span>
            <span style={{ flex: '1 1 0', minWidth: 0, fontWeight: 600, fontSize: 'var(--fs-15)', overflowWrap: 'anywhere' }}>{l.name}</span>
            <span style={{ flex: 'none', display: 'flex', gap: 0 }}>
              <RowButton icon="up" aria={`Subir ${l.name}`} off={i === 0} onClick={() => move(i, -1)} />
              <RowButton icon="down" aria={`Descer ${l.name}`} off={i === levels.length - 1} onClick={() => move(i, 1)} />
              <RowButton icon="remove" name="remove" aria={`Remover ${l.name}`} onClick={() => removeRow(i)} />
            </span>
          </li>
        ))}
      </ol>
      <span role="status" style={srOnly}>{said}</span>
      <Err show={err === 'levels'}>Escolha pelo menos um nível para seguir.</Err>
    </>) },
    { id: 'entregas', bg: BG, size: 'md', node: (<>
      <Title>O que cada nível entrega?</Title><Help>Escolha o nível e descreva o que muda em relação ao anterior: autonomia, escopo e influência.</Help>
      <div role="tablist" aria-label="Nível" onKeyDown={arrowKeys} style={wrap}>
        {levels.map((l, i) => { const on = i === cur, ink = on ? 'var(--paper)' : 'var(--ink-900)'; return (
          <button key={nameKey(l.name)} type="button" role="tab" id={`pw-tab-${i}`} aria-selected={on} aria-controls="pw-painel" className="pw-seg" onClick={() => setCurKey(nameKey(l.name))}
            style={{ ...chipStyle(on), fontSize: 'var(--fs-14)', borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}>
            {l.name}<span style={srOnly}>{l.responsibilities.trim() ? ', com descrição' : ', sem descrição'}</span>
            <span aria-hidden="true" style={{ flex: 'none', boxSizing: 'border-box', width: 10, height: 10, borderRadius: '50%', border: `1.5px solid ${ink}`, background: l.responsibilities.trim() ? (on ? BG : ink) : 'transparent' }} />
          </button>
        ); })}
      </div>
      <div role="tabpanel" id="pw-painel" aria-labelledby={`pw-tab-${cur}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
        {prev && (
          <div style={{ borderRadius: 'var(--r-14)', border: '1.5px dashed var(--ink-900)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <span style={{ ...label(11), overflowWrap: 'anywhere' }}>NÍVEL ANTERIOR · {prev.name.toUpperCase()}</span><PreLine>{prev.responsibilities.trim() || 'Ainda sem descrição.'}</PreLine>
          </div>
        )}
        <label htmlFor="pw-lv" style={{ fontSize: 'var(--fs-15)', fontWeight: 700, overflowWrap: 'anywhere' }}>Responsabilidades de {level?.name ?? 'o nível'}</label>
        <TextArea ref={levelRef} id="pw-lv" rows={5} maxLength={POSITION_MAX.text} placeholder="Ex.: Conduz uma frente sozinho, do problema ao handoff." value={level?.responsibilities ?? ''} onChange={(e) => setLevelText(e.target.value)} style={{ minHeight: 150 }} />
        <SuggestButton onClick={suggestLevel} />
      </div>
    </>) },
    { id: 'resumo', bg: BG, size: 'md', summary: true, node: (<>
      <Title>Confere a posição?</Title>
      <Help>{missing ? `${missing} ${missing === 1 ? 'nível ainda está' : 'níveis ainda estão'} sem descrição. Dá para salvar e completar depois.` : 'As pessoas veem a descrição do seu nível e do próximo.'}</Help>
      <div style={{ borderRadius: 'var(--r-18)', background: 'var(--paper)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
        <span style={label(11, '0')}>POSIÇÃO · {nLevels(levels.length)}</span>
        <span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, lineHeight: 1.15, overflowWrap: 'anywhere' }}>{form.name.trim() || 'Nome da posição'}</span>
        <PreLine>{form.responsibilities.trim() || 'Sem responsabilidades da atividade ainda.'}</PreLine>
      </div>
      <ol aria-label="Níveis e responsabilidades" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
        {levels.map((l, i) => { const has = !!l.responsibilities.trim(), action = has ? 'Editar' : 'Descrever'; return (
          <li key={nameKey(l.name)} style={{ borderRadius: 'var(--r-14)', background: has ? 'var(--paper)' : 'transparent', border: `1.5px ${has ? 'solid' : 'dashed'} var(--ink-900)`, padding: '0 14px 12px', display: 'flex', flexDirection: 'column' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-8)' }}>
              <span style={{ ...label(), fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>{pad(i + 1)} · {l.name.toUpperCase()}</span>
              <button type="button" className="pw-link" aria-label={`${action} ${l.name}`} onClick={() => describe(l.name)} style={{ ...linkStyle, flex: 'none', fontSize: 'var(--fs-13)', minHeight: 44, minWidth: 44 }}>{action}</button>
            </span>
            <PreLine>{has ? l.responsibilities.trim() : 'Sem descrição ainda.'}</PreLine>
          </li>
        ); })}
      </ol>
      {editing && <button type="button" className="pw-link" disabled={busy} onClick={() => { if (window.confirm(removePositionText(editing))) void call('DELETE'); }} style={{ ...linkStyle, alignSelf: 'flex-start', fontSize: 'var(--fs-14)', minHeight: 44 }}>Remover esta posição</button>}
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={editing ? form.name.trim() || 'Posição' : 'Nova posição'} onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? (editing ? 'Salvar posição' : 'Criar posição') : 'Próxima'} />
    </BottomSheet>
  );
}
