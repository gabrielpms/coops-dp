'use client';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { ICP } from '@/components/ds/icons/SquadDeckIcons';
import { FocusCard } from '@/components/ds/FocusCard';
import { Avatar, type AvatarConfig } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { SquadCardDeck, formOf, type CardDraft } from '@/components/squad/SquadCardDeck';
import { DECK_META, type Action, type SquadCardView, type SquadDeckId, type SquadPerson } from '@/components/squad/types';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label } from '@/components/ds/tokens';
import { MONTHS } from '@/lib/format';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import { highlightUnseen, rememberReturn } from '@/lib/motion/deckMotion';

const TREND = { sobe: '▲ SOBE', desce: '▼ DESCE', estavel: '● ESTÁVEL' } as const;
type Filter = 'ABERTA' | 'ENCERRADA';

export function SquadDeckClient({ user, projectId, squad, deck, isManager, cards: initial, people, challenges, draft: d0, deckCounts, unseenIds }: { deckCounts: Record<string, number>; unseenIds: string[];
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string; squad: { id: string; name: string }; deck: SquadDeckId; isManager: boolean;
  cards: SquadCardView[]; people: SquadPerson[]; challenges: { id: string; title: string }[]; draft: CardDraft | null;
}) {
  const meta = DECK_META[deck];
  const fem = meta.one === 'frente' || meta.one === 'alavanca';
  const { refresh } = useCoopsRouter();
  const [cards, setCards] = useState(initial);
  const latest = useRef(initial);
  useEffect(() => { setCards(initial); latest.current = initial; }, [initial]);
  const [filter, setFilter] = useState<Filter>('ABERTA');
  const [focus, setFocus] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const [edit, setEdit] = useState<{ card: SquadCardView | null } | null>(null);
  const [draft, setDraft] = useState(d0);
  const [warn, setWarn] = useState<string | null>(null);
  const lastEl = useRef<HTMLElement | null>(null);
  const LS = `coops.filter.squad.${deck}`;
  useEffect(() => { try { const v = localStorage.getItem(LS) as Filter | null; if (v === 'ABERTA' || v === 'ENCERRADA') setFilter(v); } catch {} }, [LS]);
  const pick = (f: Filter) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const open = cards.filter((c) => c.status === 'ABERTA'), closed = cards.filter((c) => c.status === 'ENCERRADA');
  const shown = filter === 'ABERTA' ? open : closed;
  const cur = focus ? cards.find((c) => c.id === focus.id) : null;
  const personOf = (id: string | null) => people.find((p) => p.id === id) ?? null;
  // Movimento (pacote coops-motion-deck): carta nova voa da sheet e pousa; ao abrir, as não vistas ganham anel + NOVA.
  const bannerRef = useRef<HTMLElement | null>(null);
  const { gridRef, capture } = useDeckEntry(shown.map((c) => c.id));
  // "O deck nasce": enquanto a primeira carta voa, o banner segue no estado vazio (contorno tracejado, sem camadas, sem subtítulo)
  const [holdEmpty, setHoldEmpty] = useState(false);
  const empty = cards.length === 0 || holdEmpty;
  const layers = empty ? 0 : cards.length >= 3 ? 2 : 1; // pilha atrás do ícone: 1 camada com 1+ cartas, 2 com 3+
  const banner = () => ({ icon: bannerRef.current?.querySelector('.coops-dkban-ic'), layer1: bannerRef.current?.querySelector('[data-layer="1"]'), subtitle: bannerRef.current?.querySelector('[data-subtitle]'), stats: bannerRef.current?.querySelectorAll('[data-stat]') });
  const [live, setLive] = useState('');
  const done = () => { if (!edit?.card) { if (cards.length === 0) { setHoldEmpty(true); window.setTimeout(() => setHoldEmpty(false), 4000); } capture(banner, () => setHoldEmpty(false)); setLive(`${fem ? 'Nova' : 'Novo'} ${meta.one} criad${fem ? 'a' : 'o'} em ${meta.title}`); } setEdit(null); refresh(); };
  const seenOnce = useRef(false);
  useEffect(() => {
    if (seenOnce.current) return;
    seenOnce.current = true;
    if (unseenIds.length) afterPaintHighlight(gridRef.current, unseenIds);
    fetch(`/api/squads/${squad.id}/decks/${meta.slug}/seen`, { method: 'POST' }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rememberBack = () => rememberReturn({ bannerEl: bannerRef.current, squadId: squad.id, deckId: deck });

  const call = async (c: SquadCardView, body: unknown, optimistic: (x: SquadCardView) => SquadCardView) => {
    const prev = latest.current; latest.current = prev.map((x) => (x.id === c.id ? optimistic(x) : x)); setCards(latest.current); setWarn(null);
    try { const r = await fetch(`/api/squads/${squad.id}/cards/${c.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(); refresh(); }
    catch { latest.current = prev; setCards(prev); setWarn('Não deu para salvar a mudança.'); }
  };
  const setStatus = (c: SquadCardView, status: 'ABERTA' | 'ENCERRADA') => call(c, { status }, (x) => ({ ...x, status, closedAt: status === 'ENCERRADA' ? new Date().toISOString() : null }));
  const toggleAction = (c: SquadCardView, i: number) => {
    const acoes: Action[] = (latest.current.find((x) => x.id === c.id)?.data.acoes ?? c.data.acoes).map((a: Action, j: number) => (j === i ? { ...a, done: !a.done } : a));
    return call(c, { ...formOf(c), deck, title: c.title, acoes }, (x) => ({ ...x, data: { ...x.data, acoes } }));
  };
  const remove = async (c: SquadCardView) => { if (!window.confirm(`Remover ${meta.one === 'frente' ? 'esta' : 'este'} ${meta.one}?`)) return; await fetch(`/api/squads/${squad.id}/cards/${c.id}`, { method: 'DELETE' }); setFocus(null); refresh(); };
  const doneOf = (c: SquadCardView) => { const a: Action[] = c.data.acoes ?? []; return [a.filter((x) => x.done).length, a.length]; };

  const face = (c: SquadCardView) => {
    const [d, n] = doneOf(c), champ = personOf(c.championPersonId);
    const big = c.deck === 'DESAFIO' ? `${d}/${n}` : c.deck === 'FRENTE' ? `${c.level ?? 1}/5` : c.deck === 'INDICADOR' ? (c.data.progresso ? `${c.data.progresso}%` : c.data.valor || '—') : String(cards.indexOf(c) + 1).padStart(2, '0');
    const bigLabel = c.deck === 'DESAFIO' ? 'AÇÕES' : c.deck === 'FRENTE' ? 'PROGRESSO' : c.deck === 'INDICADOR' ? (c.data.progresso ? 'DA META' : TREND[(c.data.variacao as keyof typeof TREND) ?? 'estavel']) : c.deck === 'ALAVANCA' ? (ALV[c.data.status as string] ?? 'COMEÇANDO').toUpperCase() : '';
    const foot = c.deck === 'DESAFIO' ? c.data.cenario : c.deck === 'FRENTE' ? c.data.oque : c.deck === 'ESTRATEGIA' ? c.data.texto : c.deck === 'INDICADOR' ? (challenges.find((x) => x.id === c.data.challengeId)?.title ? `Ligado a ${challenges.find((x) => x.id === c.data.challengeId)?.title}` : 'Sem desafio ligado') : c.data.descricao;
    return { big, bigLabel, foot: foot || 'Sem descrição', champ };
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`/p/${projectId}/squads/${squad.id}`} label={squad.name} onNavigate={rememberBack} />
        <section ref={bannerRef} className="coops-icdemo coops-dkban" aria-labelledby="dk-title" style={{ position: 'relative', borderRadius: 'var(--r-26)', border: '2px solid var(--ink-900)', background: meta.color, color: 'var(--ink-900)', padding: '26px 30px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '24px 28px', overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.45)' }}>
          <span aria-hidden="true" className="coops-dkban-ring" style={{ position: 'absolute', right: -70, bottom: -110, width: 320, height: 320, borderRadius: '50%', border: '2px solid color-mix(in srgb, var(--ink-900) 18%, transparent)', boxShadow: '0 0 0 44px color-mix(in srgb, var(--ink-900) 4%, transparent)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'relative', flex: 'none', width: 116, height: 116 }}>
          {layers >= 2 && <span className="coops-dkly" data-layer="2" style={{ background: 'color-mix(in srgb, var(--paper) 25%, transparent)', transform: 'rotate(-4deg) translate(-4px,-5px)' }} />}
          {layers >= 1 && <span className="coops-dkly" data-layer="1" style={{ background: 'color-mix(in srgb, var(--paper) 40%, transparent)', transform: 'rotate(3deg) translate(3px,-3px)' }} />}
          <div className="coops-dkban-ic" style={{ position: 'relative', width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: empty ? '2px dashed var(--ink-900)' : '2px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="84" height="84" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ overflow: 'visible' }}>{(ICP[meta.slug] ?? []).map(([c, d], i) => <path key={i} className={c || undefined} d={d} />)}</svg>
          </div>
          </div>
          <div style={{ position: 'relative', flex: '1 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
            <h1 id="dk-title" style={{ margin: 0, fontSize: 'clamp(34px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>{meta.title}</h1>
            {!empty && <p data-subtitle style={{ margin: '0 0 8px', fontSize: 'var(--fs-16)', lineHeight: 1.4 }}>{meta.desc}</p>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
              {[[open.length, open.length === 1 ? 'ativa' : 'ativas'], [closed.length, closed.length === 1 ? 'encerrada' : 'encerradas']].map(([n, t]) => <span key={String(t)} data-stat style={{ display: 'inline-flex', alignItems: 'baseline', gap: 'var(--sp-6)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '6px 12px', fontSize: 'var(--fs-13)', fontWeight: 600, background: 'color-mix(in srgb, var(--paper) 55%, transparent)' }}><span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{n}</span>{t}</span>)}
            </div>
          </div>
          <div style={{ position: 'relative', flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-12)' }}>
            <CoopsLink href={`/p/${projectId}/squads/${squad.id}`} onClick={rememberBack} aria-label={`Voltar para a mesa do ${squad.name}`} className="coops-mban-me" style={{ flex: 'none', width: 112, height: 84, boxSizing: 'border-box', borderRadius: 'var(--r-18)', background: 'var(--lilac-300)', border: '2px solid var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', textDecoration: 'none' }}>
              <div aria-hidden="true" style={{ position: 'relative', width: 80, height: 78, flex: 'none' }}>
                <span style={{ position: 'absolute', left: 10, top: 17, width: 60, height: 60, boxSizing: 'border-box', borderRadius: '50%', background: 'var(--lilac-500)', border: '1.5px solid var(--ink-900)' }} />
                <span style={{ position: 'absolute', left: 10, top: 14, width: 60, height: 60, boxSizing: 'border-box', borderRadius: '50%', background: 'var(--paper)', border: '1.5px solid var(--ink-900)' }} />
                {people.slice(0, 3).map((p, i) => { const pos = [{ left: 2, top: 16, size: 20 }, { left: 28, top: 0, size: 23 }, { left: 58, top: 16, size: 20 }][people.length >= 3 ? i : i === 0 ? 1 : 2]; return <div key={p.id} style={{ position: 'absolute', left: pos.left, top: pos.top, zIndex: 2, lineHeight: 0, borderRadius: '50%', border: '1.5px solid var(--ink-900)', boxShadow: '0 2px 0 var(--lilac-700)' }}><Avatar {...DEFAULT_AVATAR_CFG} {...(p.avatar ?? {})} size={pos.size} label="" /></div>; })}
              </div>
            </CoopsLink>
            {isManager
              ? <button type="button" className="coops-dkban-add" onClick={() => setEdit({ card: null })} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-15)', color: 'var(--paper)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-14)', minHeight: 48, padding: '0 20px', cursor: 'pointer' }}>{meta.addLabel}</button>
              : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', minHeight: 48, padding: '0 14px', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', fontSize: 'var(--fs-13)' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>Só o manager cadastra {meta.one}s</span>}
          </div>
        </section>
        <div role="tablist" aria-label="Decks do squad" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {([...(Object.keys(DECK_META) as (keyof typeof DECK_META)[]).map((k) => ({ k: k as string, slug: DECK_META[k].slug, label: DECK_META[k].title, color: DECK_META[k].color, n: deckCounts[k] ?? 0 })), { k: 'SAUDE', slug: 'saude', label: 'Saúde do time', color: 'var(--deck-saude)', n: null as number | null }]).map((t) => { const on = t.slug === meta.slug; return (
            <CoopsLink key={t.k} href={`/p/${projectId}/squads/${squad.id}/${t.slug}`} role="tab" aria-selected={on} className="coops-dktab" style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 'var(--fs-14)', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--paper)' : 'transparent', border: `1px solid ${on ? 'var(--paper)' : 'var(--ink-500)'}`, borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 14px 0 10px', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', textDecoration: 'none' }}><span aria-hidden="true" style={{ width: 14, height: 14, boxSizing: 'border-box', borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', background: t.color }} />{t.label}{t.n !== null && <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-12)', color: on ? 'var(--ink-900)' : 'var(--ink-300)' }}>{t.n}</span>}</CoopsLink>); })}
        </div>
        {!isManager && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>Você está vendo como time. Só o manager edita este deck.</p>}
        <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{live}</span>
        {warn && <InlineNotice>{warn}</InlineNotice>}
        <div role="tablist" aria-label="Filtrar cartas" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {([['ABERTA', 'Ativas', open.length], ['ENCERRADA', 'Encerradas', closed.length]] as const).map(([f, t, n]) => { const on = filter === f; return <button key={f} type="button" role="tab" aria-selected={on} onClick={() => pick(f)} style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 'var(--fs-14)', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--paper)' : 'transparent', border: on ? 0 : '1px solid var(--ink-400)', borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{t} · {n}</button>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {shown.map((c) => { const f = face(c); const closedCard = c.status === 'ENCERRADA'; return (
            <button key={c.id} data-card-id={c.id} type="button" className="coops-card coops-enter" aria-label={`Abrir ${c.title}`} onClick={(e) => { lastEl.current = e.currentTarget; setFocus({ id: c.id, rect: e.currentTarget.getBoundingClientRect() }); }}
              style={{ fontFamily: 'inherit', textAlign: 'left', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: closedCard ? 'var(--ink-300)' : meta.color, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', cursor: 'pointer', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                {f.champ ? <span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)', background: 'var(--paper)' }}><Avatar {...DEFAULT_AVATAR_CFG} {...(f.champ.avatar ?? {})} crown size={52} label={`Champion ${f.champ.name}`} /></span> : <svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(ICP[meta.slug] ?? []).map(([c, d], i) => <path key={i} className={c || undefined} d={d} />)}</svg>}
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{f.big}</span><span style={label(11, '0')}>{f.bigLabel}</span></span>
              </span>
              <span style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', alignItems: 'flex-start' }}>
                {closedCard && <span style={{ ...label(10, '0.06em'), border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>DESCONTINUADA EM {MONTHS[new Date(c.closedAt ?? Date.now()).getMonth()]}</span>}
                <span style={label(11, '0.08em')}>{meta.kicker}{c.deck === 'FRENTE' && f.champ ? ` · CHAMPION ${f.champ.name.split(' ')[0].toUpperCase()}` : ''}</span>
              </span>
              <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.title}</span>
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--fs-13)', lineHeight: 1.4, borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{f.foot}</span>
            </button>); })}
          {isManager && filter === 'ABERTA' && <button type="button" onClick={() => setEdit({ card: null })} className="tw-add" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)' }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
            {cards.length === 0 ? <><span style={{ fontSize: 'var(--fs-16)', fontWeight: 600, textAlign: 'center' }}>Este deck ainda não tem cartas</span><span style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--lilac-300)', borderRadius: 'var(--r-12)', padding: '10px 16px' }}>Cadastrar a primeira carta</span></> : <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{open.length ? `${fem ? 'Nova' : 'Novo'} ${meta.one}` : `Criar ${fem ? 'a primeira' : 'o primeiro'} ${meta.one}`}</span>}
          </button>}
        </div>
        {shown.length === 0 && (!isManager || filter === 'ENCERRADA') && <p style={{ margin: 0, color: 'var(--ink-300)' }}>{filter === 'ENCERRADA' ? 'Nenhuma carta encerrada.' : cards.length === 0 ? 'Este deck ainda não tem cartas.' : meta.empty + '.'}</p>}
      </div>

      {cur && focus && (
        <FocusCard origin={focus.rect} bg={cur.status === 'ENCERRADA' ? 'var(--ink-300)' : meta.color} ariaLabel={cur.title} onClose={() => { setFocus(null); lastEl.current?.focus?.(); }}>
          <span style={label(11, '0.08em')}>{meta.title.toUpperCase()}{cur.status === 'ENCERRADA' ? ' · ENCERRADA' : ''}</span>
          <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{cur.title}</h2>
          {cur.deck === 'DESAFIO' && <Block k="CENÁRIO ATUAL" v={cur.data.cenario} />}
          {cur.deck === 'FRENTE' && <>{personOf(cur.championPersonId) ? <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-10)' }}><span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)' }}><Avatar {...DEFAULT_AVATAR_CFG} {...(personOf(cur.championPersonId)!.avatar ?? {})} crown size={44} label="" /></span><span><span style={label(10)}>CHAMPION DA FRENTE</span><br /><b>{personOf(cur.championPersonId)!.name}</b></span></div> : <span style={{ fontSize: 'var(--fs-14)' }}>Sem champion por agora</span>}<Block k="O QUE ELA FAZ" v={cur.data.oque} /><Block k="IMPACTO DESEJADO" v={cur.data.impacto} /></>}
          {cur.deck === 'ESTRATEGIA' && <><Block k="DECLARAÇÃO DA ESTRATÉGIA" v={cur.data.texto} /><Block k="COMO O TIME SE PARECE AGORA" v={cur.data.agora} /><Block k="COMO VAI SE PARECER NO FUTURO" v={cur.data.futuro} />{[cur.data.h1, cur.data.h2, cur.data.h3].some(Boolean) && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>HORIZONTES · O QUE FAREMOS EM CADA ETAPA</span>{[cur.data.h1, cur.data.h2, cur.data.h3].map((h, i) => h ? <div key={i} style={{ display: 'flex', gap: 'var(--sp-10)', alignItems: 'baseline', fontSize: 'var(--fs-14)' }}><span style={{ ...label(10), border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>H{i + 1}</span>{h}</div> : null)}</div>}</>}
          {cur.deck === 'INDICADOR' && <><Block k="POR QUE ESCOLHEMOS ESSE INDICADOR" v={cur.data.porque} /><div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)' }}>{cur.data.meta && <Block k="META" v={cur.data.meta} />}{cur.data.valor && <Block k={`ATUAL · ${TREND[(cur.data.variacao as keyof typeof TREND) ?? 'estavel']}`} v={cur.data.valor} />}</div><div><span style={label(10)}>PROGRESSO DA META · {cur.data.progresso ?? 0}%</span><div aria-hidden="true" style={{ height: 12, borderRadius: 'var(--r-10)', border: '1.5px solid var(--ink-900)', marginTop: 6, overflow: 'hidden' }}><div style={{ width: `${cur.data.progresso ?? 0}%`, height: '100%', background: 'var(--ink-900)' }} /></div></div></>}
          {cur.deck === 'ALAVANCA' && <><Block k="OBJETIVO" v={cur.data.objetivo} /><Block k="COMO ELA FUNCIONA" v={cur.data.descricao} /><Block k="STATUS" v={ALV[cur.data.status as string] ?? 'Começando'} /><Block k="RESULTADOS ATÉ AQUI" v={cur.data.resultados} /></>}
          {(cur.deck === 'DESAFIO' || cur.deck === 'FRENTE') && <div><span style={label(10)}>{cur.deck === 'DESAFIO' ? 'NÍVEL DE COMPLEXIDADE' : 'NÍVEL DE PROGRESSO'} · {cur.level ?? 1} DE 5</span><div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--sp-4)', marginTop: 6 }}>{[1, 2, 3, 4, 5].map((n) => <span key={n} style={{ height: 14, borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', background: n <= (cur.level ?? 1) ? 'var(--ink-900)' : 'transparent' }} />)}</div></div>}
          {(cur.data.evidencias?.length ?? 0) > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>EVIDÊNCIAS · {cur.data.evidencias.length}</span>{cur.data.evidencias.map((e: any, i: number) => <div key={i} style={{ display: 'flex', gap: 'var(--sp-8)', alignItems: 'baseline', fontSize: 'var(--fs-14)' }}><span style={{ ...label(10), border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>{String(e.tipo).toUpperCase()}</span>{e.texto}</div>)}</div>}
          {cur.deck === 'DESAFIO' && cur.data.abordagem && <Block k="COMO VAMOS ATACAR" v={cur.data.abordagem} />}
          {(cur.data.acoes?.length ?? 0) > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>LISTA DE AÇÕES · {doneOf(cur)[0]} DE {doneOf(cur)[1]}</span>
            {cur.data.acoes.map((a: Action, i: number) => <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-10)', minHeight: 44, cursor: isManager ? 'pointer' : 'default', fontSize: 'var(--fs-14)' }}><input type="checkbox" checked={a.done} disabled={!isManager} onChange={() => toggleAction(cur, i)} style={{ width: 20, height: 20, accentColor: 'var(--ink-900)' }} /><span style={{ flex: 1, textDecoration: a.done ? 'line-through' : 'none' }}>{a.texto}<br /><span style={{ fontSize: 'var(--fs-12)' }}>{[a.dono, a.prazo].filter(Boolean).join(' · ')}</span></span></label>)}</div>}
          {isManager ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 12 }}>
            <Btn onClick={() => { const c = cur; setFocus(null); setEdit({ card: c }); }}>Editar {meta.one}</Btn>
            {cur.status === 'ABERTA' ? <Btn onClick={() => setStatus(cur, 'ENCERRADA')}>Encerrar</Btn> : <Btn onClick={() => setStatus(cur, 'ABERTA')}>Reabrir</Btn>}
            <Btn onClick={() => remove(cur)}>Remover</Btn>
          </div> : <span style={{ fontSize: 'var(--fs-13)' }}>Você está vendo como time. Só o manager edita.</span>}
        </FocusCard>
      )}
      {edit && <SquadCardDeck key={edit.card?.id ?? 'new'} squadId={squad.id} deck={deck} editing={edit.card} people={people} challenges={challenges} draft={draft} onDraftChange={setDraft} onClose={() => setEdit(null)} onSaved={done} />}
    </div>
  );
}
const afterPaintHighlight = (grid: Element | null, ids: string[]) => setTimeout(() => highlightUnseen(grid, ids), 450);
const ALV: Record<string, string> = { COMECANDO: 'Começando', EM_TESTE: 'Em teste', EM_USO: 'Em uso', CONCLUIDA: 'Concluída' };
const Block = ({ k, v }: { k: string; v: string }) => v ? <div style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>{k}</span><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>{v}</span></div> : null;
const Btn = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => <button type="button" onClick={onClick} style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--ink-900)', background: 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{children}</button>;
