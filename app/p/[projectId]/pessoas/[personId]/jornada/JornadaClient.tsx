'use client';
import { InlineNotice } from '@/components/alerts/InlineNotice';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BottomSheet } from '@/components/sheet/BottomSheet';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { JourneyCardIcon } from '@/components/person/JourneyCardIcon';
import { BannerJourney } from '@/components/person/BannerIcons';
import { JourneyDeck, type JourneyDraft, type JourneyKind, type JourneyView } from '@/components/person/JourneyDeck';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';
import { cycleLabel, firstName } from '@/lib/format';
import { cycleWeeks } from '@/lib/cycles';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Filter = 'todas' | 'OBJETIVO' | 'FOCO' | 'anteriores';
const FILTERS: [Filter, string][] = [['todas', 'Ciclo atual'], ['OBJETIVO', 'Objetivos'], ['FOCO', 'Focos'], ['anteriores', 'Ciclos anteriores']];
const LS = 'coops.filter.jornada';
const PROG = ['COMEÇANDO', '', '', '', 'SINAL ATINGIDO'];

export function JornadaClient({ user, person, projectId, isOwn, cycle, skills, goals: initial, drafts }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null }; projectId: string; isOwn: boolean; cycle: string; skills: string[];
  goals: JourneyView[]; drafts: Record<JourneyKind, JourneyDraft | null>;
}) {
  const { refresh } = useCoopsRouter();
  const [goals, setGoals] = useState(initial);
  const latest = useRef(initial);
  useEffect(() => { setGoals(initial); latest.current = initial; }, [initial]);
  const [filter, setFilter] = useState<Filter>('todas');
  const [sheet, setSheet] = useState<{ k: 'pick' } | { k: 'new'; kind: JourneyKind } | { k: 'detail'; id: string; rect: DOMRect | null } | { k: 'prog'; rect: DOMRect | null } | null>(null);
  const [dr, setDr] = useState(drafts);
  const [warn, setWarn] = useState<string | null>(null);
  const fn = firstName(person.name);
  const canEdit = isOwn || user.role === 'MANAGER'; // a própria pessoa ou o manager do projeto monta a jornada
  useEffect(() => { try { const v = localStorage.getItem(LS) as Filter | null; if (v && FILTERS.some(([f]) => f === v)) setFilter(v); } catch {} }, []);
  const pick = (f: Filter) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const now = goals.filter((g) => g.cycle === cycle), past = goals.filter((g) => g.cycle !== cycle);
  const objs = now.filter((g) => g.kind === 'OBJETIVO');
  const avg = objs.length ? Math.round((objs.reduce((a, g) => a + g.progress, 0) / (objs.length * 5)) * 100) : 0;
  const shown = filter === 'anteriores' ? [] : now.filter((g) => filter === 'todas' || g.kind === filter);
  const { gridRef, capture } = useDeckEntry(shown.map((g) => g.id), goals.map((g) => g.id));
  const reached = objs.filter((g) => g.progress === 5).length; // objetivos com o sinal atingido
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
  const remove = async () => { if (!cur || !window.confirm('Remover esta carta da jornada?')) return; await fetch(`/api/people/${person.id}/journey/${cur.id}`, { method: 'DELETE' }); setSheet(null); refresh(); };
  const pips = (g: JourneyView, big?: boolean) => (
    <div role="group" aria-label={`Progresso de ${g.title}`} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: big ? 8 : 5 }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n <= g.progress;
          const st = { fontFamily: mono.fontFamily, fontSize: big ? 15 : 13, fontWeight: 700, height: big ? 52 : 44, borderRadius: big ? 12 : 11, background: on ? '#0E0E12' : 'transparent', color: on ? (g.kind === 'OBJETIVO' ? '#FF8A5B' : '#F3D36B') : '#0E0E12', border: '2px solid #0E0E12', padding: 0 } as const;
          return canEdit
            ? <button key={n} type="button" className="jr-pip" aria-label={`${g.title}: progresso ${n} de 5`} aria-pressed={g.progress === n} onClick={(e) => { e.stopPropagation(); void setProgress(g, g.progress === n ? n - 1 : n); }} style={{ ...st, cursor: 'pointer' }}>{n}</button>
            : <span key={n} role="img" aria-label={`Progresso ${n} de 5${g.progress === n ? ' (atual)' : ''}`} style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>;
        })}
      </div>
      <span style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 10 }}><span>COMEÇANDO</span><span>SINAL ATINGIDO</span></span>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="#FF8A5B" icon={<BannerJourney />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} avatarBg="#E06A3C" avatarCrown avatarHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title="Jornada" desc={isOwn ? `Para onde você está indo no ciclo ${cycleLabel(cycle)}: objetivos com sinal, focos de desenvolvimento e os ciclos anteriores.` : `Para onde ${fn} está indo no ciclo ${cycleLabel(cycle)}.`} cta={isOwn ? { label: '+ Carta', onClick: () => setSheet({ k: 'pick' }) } : null} />
        {warn && <InlineNotice>{warn}</InlineNotice>}
        <div role="tablist" aria-label="Filtrar a jornada" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map(([f, text]) => { const on = filter === f; return <button key={f} type="button" role="tab" aria-selected={on} onClick={() => pick(f)} style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 14, color: on ? '#0E0E12' : '#F5F2EC', background: on ? '#F5F2EC' : 'transparent', border: on ? 0 : '1px solid #4A4858', borderRadius: 999, minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{text}</button>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {(filter === 'todas') && objs.length > 0 && (
            <article aria-label="Progresso do ciclo" data-card-id="prog" className="coops-card" onClick={openProg} style={{ cursor: 'pointer', height: 340, boxSizing: 'border-box', borderRadius: 22, background: '#FF8A5B', color: '#0E0E12', border: '2px solid #0E0E12', padding: 20, display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind="prog" /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 44, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{avg}%</span><span style={{ ...mono, fontSize: 11 }}>DO CICLO</span></span></span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>PROGRESSO · {cycleLabel(cycle)}</span>
              <button type="button" className="jr-open" onClick={openProg} aria-label="Abrir progresso do ciclo" style={{ fontFamily: 'inherit', textAlign: 'left', color: '#0E0E12', background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 21, fontWeight: 600, lineHeight: 1.2 }}>{reached} de {objs.length} {objs.length === 1 ? 'sinal atingido' : 'sinais atingidos'}&nbsp;<span aria-hidden="true">›</span></button>
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 13, lineHeight: 1.4, borderTop: '1.5px solid #0E0E12', paddingTop: 10 }}>Média dos objetivos{wk ? ` · semana ${wk.week} de ${wk.total}` : ''}</span>
            </article>
          )}
          {shown.map((g) => (
            <article key={g.id} data-card-id={g.id} className="coops-card" onClick={(e) => { if ((e.target as HTMLElement).closest('button, a, input, textarea')) return; setSheet({ k: 'detail', id: g.id, rect: e.currentTarget.getBoundingClientRect() }); }} style={{ cursor: 'pointer', height: 340, boxSizing: 'border-box', borderRadius: 22, background: g.kind === 'OBJETIVO' ? '#FF8A5B' : '#F3D36B', color: '#0E0E12', border: '2px solid #0E0E12', padding: 20, display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><JourneyCardIcon kind={g.kind === 'OBJETIVO' ? 'goal' : 'foco'} /><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 44, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{g.kind === 'OBJETIVO' ? `${g.progress}/5` : `${g.levelFrom}→${g.levelTo}`}</span><span style={label(11, '0')}>{g.kind === 'OBJETIVO' ? (g.progress >= 5 ? 'ATINGIDO' : 'PROGRESSO') : 'NÍVEL'}</span></span></span>
              <button type="button" className="jr-open" onClick={(e) => setSheet({ k: 'detail', id: g.id, rect: (e.currentTarget.closest('.coops-card') ?? e.currentTarget).getBoundingClientRect() })} aria-label={`Abrir ${g.title}`} style={{ marginTop: 'auto', fontFamily: 'inherit', textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 44 }}>
                <span style={label(11, '0.08em')}>{g.kind === 'OBJETIVO' ? 'OBJETIVO' : 'FOCO DE DESENVOLVIMENTO'} · {cycleLabel(g.cycle)}</span>
                <span style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{g.kind === 'OBJETIVO' ? clip(g.title, CARD_MAX) : g.title}&nbsp;<span aria-hidden="true">›</span></span>
              </button>
              {g.kind === 'OBJETIVO' ? <div style={{ borderTop: '1.5px solid #0E0E12', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>{g.activities.length > 0 && <span style={{ fontSize: 13 }}>{g.activities.length} {g.activities.length === 1 ? 'atividade' : 'atividades'}, cada uma com o seu sinal</span>}{pips(g)}</div> : <span style={{ borderTop: '1.5px solid #0E0E12', paddingTop: 10, fontSize: 13 }}>{g.practice || 'Sem passos ainda'}</span>}
            </article>
          ))}
          {filter === 'anteriores' && pastCycles.map((c) => { const gs = past.filter((g) => g.cycle === c); return (
            <article key={c} className="coops-card" style={{ minHeight: 200, boxSizing: 'border-box', borderRadius: 22, background: '#A3A1AD', color: '#0E0E12', border: '2px solid #0E0E12', padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <JourneyCardIcon kind="past" /><span style={label(11, '0.08em')}>CICLO · {cycleLabel(c)}</span><span style={{ fontSize: 20, fontWeight: 600 }}>{gs.length} {gs.length === 1 ? 'carta' : 'cartas'}</span><span style={{ fontSize: 14, lineHeight: 1.4 }}>{gs.map((g) => g.title).join(' · ')}</span>
            </article>); })}
          {canEdit && filter !== 'anteriores' && <button type="button" onClick={() => setSheet({ k: 'pick' })} className="tw-add" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 22, background: 'transparent', border: '1.5px dashed #4A4858', color: '#F5F2EC', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, cursor: 'pointer', padding: 20 }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid #4A4858', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
            <span style={{ fontSize: 17, fontWeight: 600 }}>{now.length ? 'Nova carta' : 'Montar a jornada do ciclo'}</span><span style={{ fontSize: 13, color: '#A3A1AD', textAlign: 'center' }}>Objetivo com sinal ou foco de desenvolvimento</span>
          </button>}
        </div>
        {filter === 'anteriores' && pastCycles.length === 0 && <p style={{ margin: 0, color: '#A3A1AD' }}>Ainda não há ciclos anteriores.</p>}
        {!isOwn && now.length === 0 && filter !== 'anteriores' && <p style={{ margin: 0, color: '#A3A1AD' }}>{fn} ainda não montou a jornada deste ciclo.</p>}
      </div>

      {sheet?.k === 'pick' && (
        <BottomSheet tag="JORNADA · NOVA CARTA" title="O que você quer adicionar ao ciclo?" onClose={() => setSheet(null)}>
          <p style={{ margin: 0, fontSize: 14, color: '#A3A1AD' }}>Escolha uma carta. Depois vêm as perguntas, uma por carta.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {([['OBJETIVO', 'Objetivo', `O que ${isOwn ? 'você quer' : `${fn} quer`} alcançar no ciclo, com o sinal que vamos acompanhar.`, '#FF8A5B'], ['FOCO', 'Foco de desenvolvimento', 'A skill que vai ser treinada, do nível de hoje até a meta do ciclo.', '#F3D36B']] as [JourneyKind, string, string, string][]).map(([k, t, h, bg]) => (
              <button key={k} type="button" onClick={() => setSheet({ k: 'new', kind: k })} className="coops-card ev-opt" style={{ ['--evs' as string]: '#B85A34', fontFamily: 'inherit', textAlign: 'left', minHeight: 150, borderRadius: 18, background: bg, color: '#0E0E12', border: '2px solid #0E0E12', padding: 16, display: 'flex', flexDirection: 'column', gap: 6, cursor: 'pointer' }}><span style={{ fontSize: 20, fontWeight: 700 }}>{t}</span><span style={{ fontSize: 13, lineHeight: 1.4 }}>{h}</span></button>
            ))}
          </div>
        </BottomSheet>
      )}
      {sheet?.k === 'new' && <JourneyDeck key={sheet.kind} personId={person.id} personName={isOwn ? 'você' : fn} kind={sheet.kind} skills={skills} cycleName={cycleLabel(cycle)} draft={dr[sheet.kind]} onDraftChange={(d) => setDr((x) => ({ ...x, [sheet.kind]: d }))} onChangeType={() => setSheet({ k: 'pick' })} onClose={() => setSheet(null)} onSaved={() => { capture(); if (filter !== 'todas' && filter !== sheet.kind) pick(sheet.kind); setSheet(null); refresh(); }} />}
      {sheet?.k === 'prog' && (
        <FocusCard origin={sheet.rect} bg="#FF8A5B" ariaLabel="Progresso do ciclo" onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ ...mono, fontSize: 12, color: 'rgba(14,14,18,0.68)' }}>JORNADA › PROGRESSO DO CICLO · {cycleLabel(cycle)}</span>
                <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{avg}% dos sinais atingidos</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            {wk && <div style={{ borderRadius: 14, background: '#FF8A5B', border: '2px solid #0E0E12', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>RITMO</span>
              <span style={{ fontSize: 15, lineHeight: 1.45 }}>Semana {wk.week} de {wk.total}, fecha em {wk.lastDay.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}. {avg >= Math.round((wk.week / wk.total) * 100) ? 'No ritmo para esta semana do ciclo.' : `Abaixo do ritmo para a semana ${wk.week}.`}</span>
            </div>}
            {objs.map((g, i) => (
              <div key={g.id} style={{ borderRadius: 14, background: 'rgba(245,242,236,0.55)', border: '1.5px solid #0E0E12', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>OBJETIVO {String(i + 1).padStart(2, '0')} · {g.progress === 5 ? 'SINAL ATINGIDO' : g.progress === 0 ? 'NÃO INICIADO' : 'EM ANDAMENTO'}</span>
                <b style={{ fontSize: 15, lineHeight: 1.35 }}>{g.title}</b>
                {g.activities.length > 0
                  ? g.activities.map((a, k) => <span key={k} style={{ fontSize: 14, lineHeight: 1.4 }}>{k + 1}. {a.title} <span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>SINAL</span> {a.signal}</span>)
                  : g.signal && <span style={{ fontSize: 14, lineHeight: 1.4 }}>Sinal: {g.signal}</span>}
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setSheet(null)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 15, color: '#F5F2EC', background: '#0E0E12', border: 0, borderRadius: 14, minHeight: 48, padding: '0 22px', cursor: 'pointer' }}>Fechar</button>
            </div>
          </div>
        </FocusCard>
      )}
      {sheet?.k === 'detail' && cur && (() => { const bg = cur.kind === 'OBJETIVO' ? '#FF8A5B' : '#F3D36B'; return (
        <FocusCard origin={sheet.rect} bg={bg} ariaLabel={cur.title} onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ ...mono, fontSize: 12, color: 'rgba(14,14,18,0.68)' }}>JORNADA › {cur.kind === 'OBJETIVO' ? 'OBJETIVO' : 'FOCO'}</span>
                <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{cur.title}</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            {cur.kind === 'OBJETIVO' ? <>
              <div style={{ borderRadius: 20, background: 'rgba(245,242,236,0.55)', border: '1.5px solid #0E0E12', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 11 }}><span>PROGRESSO DO OBJETIVO</span><b>{PROG[Math.max(0, cur.progress - 1)] || `${cur.progress} DE 5`}</b></div>
                {pips(cur, true)}
              </div>
              <Row k="POR QUÊ" v={cur.why || 'Sem contexto registrado.'} />{cur.activities.length > 0 ? <ActivityList items={cur.activities} /> : cur.signal ? <Row k="SINAL" v={cur.signal} /> : null}{cur.measure && <Row k="PRAZO OU MEDIDA" v={cur.measure} />}
            </> : <><Row k="NÍVEL" v={`de ${cur.levelFrom} para ${cur.levelTo}`} /><Row k="COMO VAI PRATICAR" v={cur.practice || 'Sem passos ainda.'} /></>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
              {canEdit ? <button type="button" onClick={remove} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 14, color: '#0E0E12', background: 'transparent', border: '1.5px solid #0E0E12', borderRadius: 12, minHeight: 48, padding: '0 16px', cursor: 'pointer' }}>Remover da jornada</button> : <span />}
              <button type="button" onClick={() => setSheet(null)} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 15, color: '#F5F2EC', background: '#0E0E12', border: 0, borderRadius: 14, minHeight: 48, padding: '0 22px', cursor: 'pointer' }}>Fechar</button>
            </div>
          </div>
        </FocusCard>
      ); })()}
    </div>
  );
}
/** O texto do objetivo no card da lista fica em até 360 caracteres; o completo abre no detalhe. */
const CARD_MAX = 360;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
const ActivityList = ({ items }: { items: { title: string; signal: string }[] }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>ATIVIDADES E SINAIS · {items.length}</span>
    {items.map((a, i) => (
      <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderRadius: 14, background: 'rgba(245,242,236,0.55)', border: '1.5px solid #0E0E12', padding: '12px 14px' }}>
        <b style={{ fontSize: 15, lineHeight: 1.35 }}>{i + 1}. {a.title}</b>
        <span style={{ fontSize: 14, lineHeight: 1.45 }}><span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>SINAL </span>{a.signal}</span>
      </div>
    ))}
  </div>
);
const Row = ({ k, v }: { k: string; v: string }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 4, borderRadius: 14, background: 'rgba(245,242,236,0.55)', border: '1.5px solid #0E0E12', padding: '12px 14px' }}><span style={{ ...label(10), color: 'rgba(14,14,18,0.68)' }}>{k}</span><span style={{ fontSize: 15, lineHeight: 1.45 }}>{v}</span></div>;
