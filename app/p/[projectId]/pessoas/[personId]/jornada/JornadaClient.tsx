'use client';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { JourneyCardIcon } from '@/components/ds/icons/JourneyCardIcon';
import { BannerJourney } from '@/components/ds/icons/BannerIcons';
import { SegBar } from '@/components/ds/SegBar';
import { OUTCOME_LABEL } from '@/components/person/outcome';
import { CarrySheet, goalBig, type CarryDraft } from '@/components/person/CarrySheet';
import { JourneyDeck, type JourneyDraft, type JourneyKind, type JourneyView } from '@/components/person/JourneyDeck';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';
import { clip, cycleLabel, firstName } from '@/lib/format';
import { cycleWeeks } from '@/lib/cycles';
import { ACTIVITY_STATUSES, STATUS_LABEL, cycleProgress, goalFraction, goalPercent, goalReached, statusOf, type ActivityStatus } from '@/lib/journeyProgress';
import { carryTitle, pendingCarry } from '@/lib/journeyCarry';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Filter = 'todas' | 'OBJETIVO' | 'FOCO' | 'anteriores';
const FILTERS: [Filter, string][] = [['todas', 'Ciclo atual'], ['OBJETIVO', 'Objetivos'], ['FOCO', 'Focos'], ['anteriores', 'Ciclos anteriores']];
const LS = 'coops.filter.jornada';
const PROG = ['COMEÇANDO', '', '', '', 'SINAL ATINGIDO'];

export function JornadaClient({ user, person, projectId, isOwn, cycle, skills, skillLevels, goals: initial, drafts, carryDraft }: {
  /** autoavaliação atual de cada skill do projeto (nome → 1-5) */ skillLevels: Record<string, number>;
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null }; projectId: string; isOwn: boolean; cycle: string; skills: string[];
  goals: JourneyView[]; drafts: Record<JourneyKind, JourneyDraft | null>; carryDraft: CarryDraft | null;
}) {
  const { refresh } = useCoopsRouter();
  const [goals, setGoals] = useState(initial);
  const latest = useRef(initial);
  useEffect(() => { setGoals(initial); latest.current = initial; }, [initial]);
  const [filter, setFilter] = useState<Filter>('todas');
  const [sheet, setSheet] = useState<{ k: 'pick' } | { k: 'carry' } | { k: 'new'; kind: JourneyKind } | { k: 'detail'; id: string; rect: DOMRect | null } | { k: 'prog'; rect: DOMRect | null } | null>(null);
  const [dr, setDr] = useState(drafts);
  const [warn, setWarn] = useState<string | null>(null);
  // Virada do ciclo: o que ficou do ciclo anterior e a última decisão (vale dentro e fora do sheet)
  const [carryDr, setCarryDr] = useState(carryDraft);
  const [note, setNote] = useState<{ n: number; text: string; bad?: boolean; undo?: JourneyView } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const deciding = useRef(false);
  const noteRef = useRef<HTMLDivElement>(null);
  const focusCarry = useRef(false);
  const fn = firstName(person.name);
  const canEdit = isOwn || user.role === 'MANAGER'; // a própria pessoa ou o manager do projeto monta a jornada
  useEffect(() => { try { if (new URLSearchParams(window.location.search).has('virada')) return; /* veio do perfil decidir o que continua: a carta de aviso fica em Ciclo atual */ const v = localStorage.getItem(LS) as Filter | null; if (v && FILTERS.some(([f]) => f === v)) setFilter(v); } catch {} }, []);
  const pick = (f: Filter) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const now = goals.filter((g) => g.cycle === cycle), past = goals.filter((g) => g.cycle !== cycle);
  const objs = now.filter((g) => g.kind === 'OBJETIVO');
  const { percent: avg, reached } = cycleProgress(objs); // média do ciclo e objetivos com todas as atividades alcançadas
  const shown = filter === 'anteriores' ? [] : now.filter((g) => filter === 'todas' || g.kind === filter);
  const { gridRef, capture } = useDeckEntry(shown.map((g) => g.id), goals.map((g) => g.id));
  const pending = canEdit ? pendingCarry(goals, cycle) : { cycle: null, goals: [] };
  const nPending = pending.goals.length;
  const wk = cycleWeeks(cycle);
  const openProg = (e: React.MouseEvent<HTMLElement>) => {
    if (e.currentTarget.tagName === 'ARTICLE' && (e.target as HTMLElement).closest('button, a')) return; // o botão do título cuida do próprio clique
    setSheet({ k: 'prog', rect: (e.currentTarget.closest('.coops-card') ?? e.currentTarget).getBoundingClientRect() });
  };
  const cur = sheet?.k === 'detail' ? goals.find((g) => g.id === sheet.id) : null;
  const pastCycles = [...new Set(past.map((g) => g.cycle))];

  const setProgress = async (g: JourneyView, n: number) => {
    const prev = latest.current; latest.current = prev.map((x) => (x.id === g.id ? { ...x, progress: n } : x)); setGoals(latest.current); setWarn(null);
    try { const r = await fetch(`/api/people/${person.id}/journey/${g.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: n }) }); if (!r.ok) throw new Error(); }
    catch { latest.current = prev; setGoals(prev); setWarn('Não deu para salvar o progresso.'); }
  };
  // O estado de cada atividade define o progresso do objetivo: não alcançada 0, parcial 0,5, alcançada 1.
  const setActivityStatus = async (g: JourneyView, index: number, status: ActivityStatus) => {
    const prev = latest.current;
    latest.current = prev.map((x) => (x.id === g.id ? { ...x, activities: x.activities.map((a, i) => (i === index ? { ...a, status } : a)) } : x));
    setGoals(latest.current); setWarn(null);
    try { const r = await fetch(`/api/people/${person.id}/journey/${g.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ activity: { index, status } }) }); if (!r.ok) throw new Error(); }
    catch { latest.current = prev; setGoals(prev); setWarn('Não deu para salvar o estado da atividade.'); }
  };
  const say = (text: string, more?: { bad?: boolean; undo?: JourneyView }) => setNote((x) => ({ n: (x?.n ?? 0) + 1, text, ...more }));
  /** Decide uma carta do ciclo anterior. Devolve a mensagem quando ela continua no sheet por erro. */
  const decide = async (g: JourneyView, action: 'CONTINUAR' | 'ENCERRAR' | 'DESFAZER', measure?: string): Promise<string | null> => {
    if (deciding.current) return null;
    deciding.current = true; setBusyId(g.id);
    const previous = note; // se esta decisão falhar, a anterior ainda pode ser desfeita
    if (action !== 'DESFAZER') setNote(null);
    const name = clip(g.title, 80);
    const failed = (text: string) => { if (action !== 'DESFAZER') { setNote(previous); return text; } say(text, { bad: true, undo: g }); return null; };
    try {
      const r = await fetch(`/api/people/${person.id}/journey/${g.id}/carry`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...(measure === undefined ? {} : { measure }) }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        const text = data.error ?? 'Não deu para salvar. Tente de novo.';
        if (![400, 404, 409].includes(r.status)) return failed(text);
        say(text, { bad: true }); refresh(); // a carta mudou no servidor: conta o motivo e traz a lista atual
        return null;
      }
      const next = latest.current.map((x) => (x.id === g.id ? { ...x, outcome: action === 'CONTINUAR' ? 'CONTINUADA' : action === 'ENCERRAR' ? 'ENCERRADA' : null } : x));
      if (action === 'CONTINUAR') next.push({ ...g, id: data.goal.id, cycle, measure: measure ?? g.measure, outcome: null, continuedFromId: g.id });
      const last = action !== 'DESFAZER' && !pendingCarry(next, cycle).goals.length;
      if (last && action === 'CONTINUAR') { capture(); if (filter !== 'todas' && filter !== g.kind) pick('todas'); }
      if (action === 'DESFAZER') focusCarry.current = sheet?.k !== 'carry';
      latest.current = next; setGoals(next);
      say(action === 'CONTINUAR' ? `A carta “${name}” continua no ${cycleLabel(cycle)}.` : action === 'ENCERRAR' ? `A carta “${name}” foi encerrada e fica no histórico.` : `A carta “${name}” voltou para as pendências.`, action === 'ENCERRAR' ? { undo: g } : undefined);
      if (last || sheet?.k !== 'carry') refresh(); // com o sheet aberto, o estado local basta; ao fechar, vem o do servidor
      return null;
    } catch { return failed('Sem conexão. Tente de novo.'); } finally { deciding.current = false; setBusyId(null); }
  };
  const carryOpen = sheet?.k === 'carry';
  // Decidida a última carta, o sheet fecha e o foco vai para o aviso, que diz o resultado e oferece o Desfazer.
  const landed = useRef(false);
  useEffect(() => {
    if (carryOpen) { if (!nPending) { landed.current = true; setSheet(null); } return; }
    if (!landed.current) return;
    landed.current = false;
    noteRef.current?.focus({ preventScroll: true });
    if (noteRef.current?.querySelector('button')) noteRef.current.scrollIntoView({ block: 'nearest' });
  }, [carryOpen, nPending]);
  // Desfeita fora do sheet, a carta de aviso volta e recebe o foco.
  useEffect(() => { if (focusCarry.current && nPending) { focusCarry.current = false; gridRef.current?.querySelector<HTMLElement>('[data-carry]')?.focus(); } }, [nPending, gridRef]);
  const noteBox = note && <InlineNotice key={note.n} severity={note.bad ? 'block' : 'info'} action={note.undo && { label: busyId === note.undo.id ? 'Desfazendo…' : 'Desfazer', onClick: () => void decide(note.undo!, 'DESFAZER') }}>{note.text}</InlineNotice>;
  const origin = (g: JourneyView) => { const o = goals.find((x) => x.id === g.continuedFromId); return o ? `VEIO DO ${cycleLabel(o.cycle)}` : 'VEIO DE UM CICLO ANTERIOR'; };
  const remove = async () => { if (!cur || !window.confirm('Remover esta carta da jornada?')) return; await fetch(`/api/people/${person.id}/journey/${cur.id}`, { method: 'DELETE' }); setSheet(null); refresh(); };
  const pips = (g: JourneyView, big?: boolean) => (
    <div role="group" aria-label={`Progresso de ${g.title}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: big ? 8 : 5 }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n <= g.progress;
          const st = { fontFamily: mono.fontFamily, fontSize: big ? 15 : 13, fontWeight: 700, height: big ? 52 : 44, borderRadius: big ? 12 : 11, background: on ? 'var(--ink-900)' : 'transparent', color: on ? (g.kind === 'OBJETIVO' ? 'var(--deck-jornada)' : 'var(--deck-skills)') : 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 0 } as const;
          return canEdit
            ? <button key={n} type="button" className="jr-pip" aria-label={`${g.title}: progresso ${n} de 5`} aria-pressed={g.progress === n} onClick={(e) => { e.stopPropagation(); void setProgress(g, g.progress === n ? n - 1 : n); }} style={{ ...st, cursor: 'pointer' }}>{n}</button>
            : <span key={n} role="img" aria-label={`Progresso ${n} de 5${g.progress === n ? ' (atual)' : ''}`} style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>;
        })}
      </div>
      <span style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 'var(--fs-10)' }}><span>COMEÇANDO</span><span>SINAL ATINGIDO</span></span>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-jornada)" icon={<BannerJourney />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} avatarBg="#E06A3C" avatarCrown avatarHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title="Jornada" desc={isOwn ? `Para onde você está indo no ciclo ${cycleLabel(cycle)}: objetivos com sinal, focos de desenvolvimento e os ciclos anteriores.` : `Para onde ${fn} está indo no ciclo ${cycleLabel(cycle)}.`} cta={isOwn ? { label: '+ Carta', onClick: () => setSheet({ k: 'pick' }) } : null} />
        {warn && <InlineNotice>{warn}</InlineNotice>}
        {noteBox && !carryOpen && <div ref={noteRef} tabIndex={-1} style={{ outline: 0, scrollMargin: 'var(--sp-20)' }}>{noteBox}</div>}
        <div role="tablist" aria-label="Filtrar a jornada" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {FILTERS.map(([f, text]) => { const on = filter === f; return <button key={f} type="button" role="tab" aria-selected={on} onClick={() => pick(f)} style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 'var(--fs-14)', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--paper)' : 'transparent', border: on ? 0 : '1px solid var(--ink-400)', borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{text}</button>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {filter !== 'anteriores' && nPending > 0 && pending.cycle && (
            <article data-card-id="virada" className="coops-card" onClick={() => setSheet({ k: 'carry' })} style={{ cursor: 'pointer', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind="past" /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{nPending}</span><span style={label(11, '0')}>{nPending === 1 ? 'CARTA' : 'CARTAS'}</span></span></span>
              <button type="button" data-carry className="jr-open" aria-haspopup="dialog" onClick={(e) => { e.stopPropagation(); setSheet({ k: 'carry' }); }} style={{ marginTop: 'auto', fontFamily: 'inherit', textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
                <span style={label(11, '0.08em')}>JORNADA · FICOU DO {cycleLabel(pending.cycle)}</span>
                <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2 }}>{carryTitle(nPending, pending.cycle)}</span>
                <span style={{ width: '100%', boxSizing: 'border-box', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-14)', fontWeight: 600 }}>Decidir o que continua&nbsp;<span aria-hidden="true">›</span></span>
              </button>
            </article>
          )}
          {(filter === 'todas') && objs.length > 0 && (
            <article aria-label="Progresso do ciclo" data-card-id="prog" className="coops-card" onClick={openProg} style={{ cursor: 'pointer', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'var(--deck-jornada)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind="prog" /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{avg}%</span><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>DO CICLO</span></span></span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>PROGRESSO · {cycleLabel(cycle)}</span>
              <button type="button" className="jr-open" onClick={openProg} aria-label="Abrir progresso do ciclo" style={{ fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink-900)', background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2 }}>{reached} de {objs.length} {objs.length === 1 ? 'sinal atingido' : 'sinais atingidos'}&nbsp;<span aria-hidden="true">›</span></button>
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--fs-13)', lineHeight: 1.4, borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>Média dos objetivos{wk ? ` · semana ${wk.week} de ${wk.total}` : ''}</span>
            </article>
          )}
          {shown.map((g) => (
            <article key={g.id} data-card-id={g.id} className="coops-card" onClick={(e) => { if ((e.target as HTMLElement).closest('button, a, input, textarea')) return; setSheet({ k: 'detail', id: g.id, rect: e.currentTarget.getBoundingClientRect() }); }} style={{ cursor: 'pointer', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: g.kind === 'OBJETIVO' ? 'var(--deck-jornada)' : 'var(--deck-skills)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind={g.kind === 'OBJETIVO' ? 'goal' : 'foco'} /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{g.kind === 'OBJETIVO' ? (g.activities.length > 0 ? `${goalPercent(g)}%` : `${g.progress}/5`) : `${g.levelFrom}→${g.levelTo}`}</span><span style={label(11, '0')}>{g.kind === 'OBJETIVO' ? (goalReached(g) ? 'ATINGIDO' : 'PROGRESSO') : 'NÍVEL'}</span></span></span>
              <button type="button" className="jr-open" onClick={(e) => setSheet({ k: 'detail', id: g.id, rect: (e.currentTarget.closest('.coops-card') ?? e.currentTarget).getBoundingClientRect() })} aria-label={`Abrir ${g.title}`} style={{ marginTop: 'auto', fontFamily: 'inherit', textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', minHeight: 44 }}>
                <span style={label(11, '0.08em')}>{g.kind === 'OBJETIVO' ? 'OBJETIVO' : 'FOCO DE DESENVOLVIMENTO'} · {cycleLabel(g.cycle)}</span>
                <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{g.kind === 'OBJETIVO' ? clip(g.title) : g.title}&nbsp;<span aria-hidden="true">›</span></span>
              </button>
              {g.kind === 'OBJETIVO' ? <div style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>{g.activities.length > 0 ? <><span style={{ fontSize: 'var(--fs-13)' }}>{goalPercent(g)}% · {g.activities.filter((a) => statusOf(a) === 'ATINGIDA').length} de {g.activities.length} {g.activities.length === 1 ? 'atividade alcançada' : 'atividades alcançadas'}</span><SegBar goal={g} /></> : pips(g)}</div> : <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-13)' }}>{g.practice || 'Sem passos ainda'}</span>}
            </article>
          ))}
          {filter === 'anteriores' && pastCycles.map((c) => { const gs = past.filter((g) => g.cycle === c); return (
            <article key={c} className="coops-card" style={{ minHeight: 200, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'var(--ink-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
              <JourneyCardIcon kind="past" /><span style={label(11, '0.08em')}>CICLO · {cycleLabel(c)}</span><span style={{ fontSize: 'var(--fs-20)', fontWeight: 600 }}>{gs.length} {gs.length === 1 ? 'carta' : 'cartas'}</span>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>{gs.map((g) => (
                <li key={g.id} style={{ borderTop: '1.5px solid var(--ink-900)', padding: '8px 0', display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-12)', fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>
                  <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{g.title}{g.outcome && <span style={{ display: 'block', fontSize: 'var(--fs-13)', fontWeight: 600 }}>{OUTCOME_LABEL[g.outcome]}</span>}</span><b style={{ flex: 'none' }}>{goalBig(g)}</b>
                </li>))}</ul>
            </article>); })}
          {canEdit && filter !== 'anteriores' && <button type="button" onClick={() => setSheet({ k: 'pick' })} className="tw-add" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)' }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
            <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{now.length ? 'Nova carta' : 'Montar a jornada do ciclo'}</span><span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)', textAlign: 'center' }}>Objetivo com sinal ou foco de desenvolvimento</span>
          </button>}
        </div>
        {filter === 'anteriores' && pastCycles.length === 0 && <p style={{ margin: 0, color: 'var(--ink-300)' }}>Ainda não há ciclos anteriores.</p>}
        {!isOwn && now.length === 0 && filter !== 'anteriores' && <p style={{ margin: 0, color: 'var(--ink-300)' }}>{fn} ainda não montou a jornada deste ciclo.</p>}
      </div>

      {sheet?.k === 'pick' && (
        <BottomSheet tag="JORNADA · NOVA CARTA" title="O que você quer adicionar ao ciclo?" onClose={() => setSheet(null)}>
          <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Escolha uma carta. Depois vêm as perguntas, uma por carta.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--sp-12)' }}>
            {([['OBJETIVO', 'Objetivo', `O que ${isOwn ? 'você quer' : `${fn} quer`} alcançar no ciclo, com o sinal que vamos acompanhar.`, 'var(--deck-jornada)'], ['FOCO', 'Foco de desenvolvimento', 'A skill que vai ser treinada, do nível de hoje até a meta do ciclo.', 'var(--deck-skills)']] as [JourneyKind, string, string, string][]).map(([k, t, h, bg]) => (
              <button key={k} type="button" onClick={() => setSheet({ k: 'new', kind: k })} className="coops-card ev-opt" style={{ ['--evs' as string]: '#B85A34', fontFamily: 'inherit', textAlign: 'left', minHeight: 150, borderRadius: 'var(--r-18)', background: bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer' }}><span style={{ fontSize: 'var(--fs-20)', fontWeight: 700 }}>{t}</span><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4 }}>{h}</span></button>
            ))}
          </div>
        </BottomSheet>
      )}
      {carryOpen && nPending > 0 && <CarrySheet personId={person.id} goals={pending.goals} cycleName={cycleLabel(cycle)} draft={carryDr} onDraftChange={setCarryDr} busyId={busyId} notice={noteBox} onDecide={decide} onClose={() => { setSheet(null); refresh(); }} />}
      {sheet?.k === 'new' && <JourneyDeck key={sheet.kind} personId={person.id} personName={isOwn ? 'você' : fn} kind={sheet.kind} skills={skills} skillLevels={skillLevels} selfAssess={isOwn} cycleName={cycleLabel(cycle)} draft={dr[sheet.kind]} onDraftChange={(d) => setDr((x) => ({ ...x, [sheet.kind]: d }))} onChangeType={() => setSheet({ k: 'pick' })} onClose={() => setSheet(null)} onSaved={() => { capture(); if (filter !== 'todas' && filter !== sheet.kind) pick(sheet.kind); setSheet(null); refresh(); }} />}
      {sheet?.k === 'prog' && (
        <FocusCard origin={sheet.rect} bg="var(--deck-jornada)" ariaLabel="Progresso do ciclo" onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span style={{ ...mono, fontSize: 'var(--fs-12)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>JORNADA › PROGRESSO DO CICLO · {cycleLabel(cycle)}</span>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{avg}% dos sinais atingidos</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            {wk && <div style={{ borderRadius: 'var(--r-14)', background: 'var(--deck-jornada)', border: '2px solid var(--ink-900)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>RITMO</span>
              <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>Semana {wk.week} de {wk.total}, fecha em {wk.lastDay.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}. {avg >= Math.round((wk.week / wk.total) * 100) ? 'No ritmo para esta semana do ciclo.' : `Abaixo do ritmo para a semana ${wk.week}.`}</span>
            </div>}
            {objs.map((g, i) => (
              <div key={g.id} style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>OBJETIVO {String(i + 1).padStart(2, '0')} · {goalPercent(g)}% · {goalReached(g) ? 'ATINGIDO' : goalFraction(g) === 0 ? 'NÃO INICIADO' : 'EM ANDAMENTO'}</span>
                <b style={{ fontSize: 'var(--fs-15)', lineHeight: 1.35 }}>{g.title}</b>
                {g.activities.length > 0
                  ? g.activities.map((a, k) => <span key={k} style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>{k + 1}. {a.title} <span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>SINAL</span> {a.signal}</span>)
                  : g.signal && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>Sinal: {g.signal}</span>}
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setSheet(null)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'var(--ink-900)', border: 0, borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 22px', cursor: 'pointer' }}>Fechar</button>
            </div>
          </div>
        </FocusCard>
      )}
      {sheet?.k === 'detail' && cur && (() => { const bg = cur.kind === 'OBJETIVO' ? 'var(--deck-jornada)' : 'var(--deck-skills)'; return (
        <FocusCard origin={sheet.rect} bg={bg} ariaLabel={cur.title} onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span style={{ ...mono, fontSize: 'var(--fs-12)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>JORNADA › {cur.kind === 'OBJETIVO' ? 'OBJETIVO' : 'FOCO'}{cur.continuedFromId && ` · ${origin(cur)}`}</span>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{cur.title}</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            {cur.kind === 'OBJETIVO' ? <>
              <div style={{ borderRadius: 'var(--r-18)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 'var(--fs-11)' }}><span>PROGRESSO DO OBJETIVO</span><b>{cur.activities.length > 0 ? `${goalPercent(cur)}% · ${goalReached(cur) ? 'ATINGIDO' : goalFraction(cur) === 0 ? 'NÃO INICIADO' : 'EM ANDAMENTO'}` : (PROG[Math.max(0, cur.progress - 1)] || `${cur.progress} DE 5`)}</b></div>
                {cur.activities.length > 0 ? <SegBar goal={cur} big /> : pips(cur, true)}
              </div>
              <Row k="POR QUÊ" v={cur.why || 'Sem contexto registrado.'} />{cur.activities.length > 0 ? <ActivityList items={cur.activities} canEdit={canEdit} onStatus={(i, st) => void setActivityStatus(cur, i, st)} /> : cur.signal ? <Row k="SINAL" v={cur.signal} /> : null}{cur.measure && <Row k="PRAZO OU MEDIDA" v={cur.measure} />}
            </> : <><Row k="NÍVEL" v={`de ${cur.levelFrom} para ${cur.levelTo}`} /><Row k="COMO VAI PRATICAR" v={cur.practice || 'Sem passos ainda.'} /></>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)', justifyContent: 'space-between' }}>
              {canEdit ? <button type="button" onClick={remove} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--ink-900)', background: 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 48, padding: '0 16px', cursor: 'pointer' }}>Remover da jornada</button> : <span />}
              <button type="button" onClick={() => setSheet(null)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'var(--ink-900)', border: 0, borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 22px', cursor: 'pointer' }}>Fechar</button>
            </div>
          </div>
        </FocusCard>
      ); })()}
    </div>
  );
}
/** Atividades do objetivo, cada uma com o sinal e o estado (a pessoa e o manager marcam). */
const ActivityList = ({ items, canEdit, onStatus }: { items: { title: string; signal: string; status?: ActivityStatus }[]; canEdit: boolean; onStatus: (i: number, s: ActivityStatus) => void }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
    <span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>ATIVIDADES E SINAIS · {items.length}</span>
    {items.map((a, i) => {
      const cur = statusOf(a);
      return (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: '12px 14px' }}>
          <b style={{ fontSize: 'var(--fs-15)', lineHeight: 1.35 }}>{i + 1}. {a.title}</b>
          <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}><span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>SINAL </span>{a.signal}</span>
          <div role="radiogroup" aria-label={`Estado da atividade ${a.title}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
            {ACTIVITY_STATUSES.map((st) => {
              const on = cur === st;
              const style = { fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-13)', minHeight: 44, padding: '0 14px', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: on ? 'var(--ink-900)' : 'transparent', color: on ? 'var(--paper)' : 'var(--ink-900)' } as const;
              return canEdit
                ? <button key={st} type="button" role="radio" aria-checked={on} className="jr-pip" onClick={() => onStatus(i, st)} style={{ ...style, cursor: 'pointer' }}>{STATUS_LABEL[st]}</button>
                : on ? <span key={st} style={{ ...style, display: 'inline-flex', alignItems: 'center' }}>{STATUS_LABEL[st]}</span> : null;
            })}
          </div>
        </div>
      );
    })}
  </div>
);
const Row = ({ k, v }: { k: string; v: string }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: '12px 14px' }}><span style={{ ...label(10), color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>{k}</span><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>{v}</span></div>;
