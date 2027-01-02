'use client';
import { CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { ButtonLink } from '@/components/ds/Button';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { InfoTip } from '@/components/ds/InfoTip';
import { BackLink } from '@/components/ds/BackLink';
import { Avatar, type AvatarConfig } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { PowerUpDeck, type PowerUpDraft } from '@/components/person/PowerUpDeck';
import { PositionTag, list, roleText } from '@/components/person/PositionTag';
import { YearTag } from '@/components/person/YearTag';
import type { PersonPosition, PositionView } from '@/lib/positions';
import type { YearLine as Year } from '@/lib/yearLine';
import { EmptyDeckCard } from '@/components/ds/EmptyDeckCard';
import { Crown, Pencil, SkillStar } from '@/components/ds/icons/PersonTagIcons';
import { PiBrain, PiEntregas, PiEventos, PiJornada, PiSaude, PiSkills } from '@/components/ds/icons/ProfileIcons';
import { label } from '@/components/ds/tokens';
import { clip, firstName, plural, tenureTag } from '@/lib/format';
import { PersonSquadDeck } from '@/components/team/PersonSquadDeck';
import type { SquadOpt } from '@/components/team/SquadChoice';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

const MONTHS_UP = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const qOf = (c: string) => c.split('-')[1] ?? c;
type PU = { id: string; type: string; name: string; skill: string; frequency: string; progress: number };
const TYPE_LABEL: Record<string, string> = { MENTORIA: 'MENTORIA', CURSO: 'CURSO', PROJETO: 'PROJETO PARALELO' };
const STUDY_LABEL: Record<string, string> = { CURSO: 'CURSO', LIVRO: 'LIVRO', VIDEO: 'VÍDEO', ARTIGO: 'ARTIGO', PODCAST: 'PODCAST', LINK: 'LINK' };

export function ProfileClient({ user, project, person, champions, isOwn, isManager, powerUps, skillsSummary, studySummary, deliverySummary, journeySummary, healthSummary, healthLocked, healthLeader, eventSummary, squadOptions, year, draft: d0, position: savedPosition, positions, projectHasPositions, today }: {
  /** posição e nível; `positions` só vem para o manager em outro perfil (components/person/PositionTag.tsx) */ position: PersonPosition | null; positions: PositionView[] | null; projectHasPositions: boolean;
  /** hoje em Brasília, dado pelo servidor: os dois lados contam o tempo de empresa até o mesmo dia */ today: string;
  /** os últimos 12 meses; já sem a saúde para quem não pode vê-la */ year: Year;
  /** quem está vendo não é a pessoa nem a liderança direta dela */ healthLocked: boolean; healthLeader: string | null;
  /** squads do projeto (só o manager recebe): alimenta a folha de squad */ squadOptions: SquadOpt[];
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; project: { id: string; name: string; skills: string[] };
  person: { id: string; name: string; title: string; hasAccount: boolean; avatar: AvatarConfig | null; invited: boolean; mainSkill: string; /** dia de entrada na empresa, AAAA-MM-DD */ joinedAt: string | null; squads: { id: string; name: string; color: string; crown: boolean }[] };
  champions: { id: string; title: string; pct: number; squadId: string; squadName: string; /** quem está vendo pode abrir a frente: o manager, ou a pessoa que é do squad */ canOpen: boolean }[];
  isOwn: boolean; isManager: boolean; powerUps: PU[];
  skillsSummary: { cycle: string; total: number; top: { name: string; self: number }[]; avg: number; rated: number };
  studySummary: { /** sugestões à espera de resposta; 0 para quem não é a própria pessoa */ pendingSuggestions: number; total: number; /** em andamento, como no Brain gym */ active: number; /** na fila, com 0% */ queued: number; latest: { title: string; type: string; pct: number } | null };
  deliverySummary: { total: number; delivered: number; ongoing: number; paused: number; latest: { title: string } | null };
  journeySummary: { done: number; focos: string[]; total: number; goals: number; avg: number; first: string | null; /** "2 cartas ficaram do Q4 2026", quando há o que decidir */ carry: string | null }; healthSummary: { avg: number; cycle: string; current: boolean; low: string | null; delta: number | null; prevCycle: string | null } | null;
  eventSummary: { total: number; last: { title: string; type: string; date: string } | null; checkins: number; feedbacks: number };
  draft: PowerUpDraft | null;
}) {
  const { refresh } = useCoopsRouter();
  const [deck, setDeck] = useState(false);
  const { gridRef, capture } = useDeckEntry(powerUps.map((u) => u.id)); // power up novo voa da sheet até a lista
  const [squadDeck, setSquadDeck] = useState(false);
  const [draft, setDraft] = useState(d0);
  // o que o manager salva aparece na hora; o valor do servidor entra quando a página se atualiza
  const [position, setPosition] = useState(savedPosition);
  const [joinedAt, setJoinedAt] = useState(person.joinedAt);
  useEffect(() => setPosition(savedPosition), [savedPosition]);
  useEffect(() => setJoinedAt(person.joinedAt), [person.joinedAt]);
  const tag = useRef<HTMLButtonElement>(null); // a do papel: recebe o foco das folhas que a carta abre
  const [sticky, setSticky] = useState(false);
  const decksRef = useRef<HTMLElement>(null);
  const fn = firstName(person.name);
  const curCycle = skillsSummary.cycle;
  const asManager = isManager && !isOwn;
  const nSkills = skillsSummary.total;
  const cfg = { ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) };
  const base = `/p/${project.id}/pessoas/${person.id}`;

  // Barra fixa: aparece quando a seção de decks passa de 140 px do topo (PRD M6, Coops06/07)
  useEffect(() => {
    const on = () => { const top = decksRef.current?.getBoundingClientRect().top ?? 999; setSticky(top < 140); };
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on);
  }, []);

  // cada carta de power up (e cada espaço vazio) ocupa a metade da linha menos o botão de adicionar, como no protótipo
  const slot = { flex: '1 1 260px', minWidth: 0, maxWidth: 'max(260px, calc((100% - 224px) / 2))' } as const;
  const puCard = { ...slot, borderRadius: 'var(--r-18)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'var(--sp-16)', display: 'flex', gap: 'var(--sp-12)', alignItems: 'center' } as const;
  const puTile = { flex: '0 0 44px', height: 44, borderRadius: 'var(--r-12)', background: 'var(--deck-agente)', display: 'flex', alignItems: 'center', justifyContent: 'center' } as const;
  const puText = { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' } as const;
  const puCount = champions.length + powerUps.length;
  const removePU = async (id: string) => { if (!window.confirm('Remover este power up?')) return; await fetch(`/api/people/${person.id}/powerups/${id}`, { method: 'DELETE' }); refresh(); };
  const mono = (size: number, ls = '0.08em') => ({ fontFamily: "'JetBrains Mono', monospace", fontSize: size, letterSpacing: ls }) as const;
  const pile = (href: string, aria: string, bg: string, layers: { b2?: string; b1?: string }, icon: ReactNode, big: string, bigLabel: string, kids: ReactNode, badge?: string) => (
    <DeckPile href={href} aria={aria} bg={bg} {...layers} badge={badge}><CardTop icon={icon} big={big} bigLabel={bigLabel} />{kids}</DeckPile>
  );
  const waiting = studySummary.pendingSuggestions, waitingText = waiting ? `${waiting} ${plural(waiting, 'sugestão', 'sugestões')}` : '';
  const soFila = !studySummary.active && studySummary.queued > 0; // nada em andamento: o número é o da fila
  const dec = (n: number) => n.toFixed(1).replace('.', ',');
  const squadLine = `${plural(person.squads.length, 'Squad', 'Squads')} ${person.squads.map((q) => q.name).join(' · ')}`; // maiúsculas por CSS
  const role = roleText(person.title, position), tenure = tenureTag(joinedAt, today);
  const chips = [['-156px', '-12px', '-16deg', '0ms', 'var(--deck-saude)', '0ms'], ['-128px', '48px', '-6deg', '50ms', 'var(--deck-skills)', '180ms'], ['-118px', '-72px', '-24deg', '100ms', 'var(--deck-agente)', '360ms'], ['128px', '-52px', '12deg', '150ms', 'var(--deck-brain)', '540ms'], ['126px', '62px', '20deg', '200ms', 'var(--deck-jornada)', '720ms'], ['172px', '22px', '8deg', '250ms', 'var(--lilac-200)', '900ms']];
  const back = isManager && !isOwn ? { href: `/p/${project.id}/time`, text: 'Gestão de time' } : { href: '/hub', text: 'Hub de projetos' };
  // Ação do header fixo: só aparece quando há algo a fazer. Para a própria pessoa, o check-in de saúde do ciclo (se ainda não respondido);
  // para o manager, registrar um novo item (check-in 1:1, feedback…). Os rótulos dizem exatamente o que abre.
  const healthPending = !healthSummary || !healthSummary.current;
  const barCta = isOwn ? (healthPending ? { href: `${base}/saude`, text: `Check-in de saúde · ${qOf(curCycle)}` } : null) : { href: `${base}/eventos`, text: '+ Novo registro' };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 56px' }}>
      <div id="mb-bar" className={sticky ? 'on' : undefined} role="region" aria-label={`Resumo do perfil de ${person.name}`} aria-hidden={!sticky}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', background: 'var(--lilac-300)', color: 'var(--ink-900)', borderBottom: '2px solid var(--ink-900)', padding: '10px max(16px, calc((100% - 1216px) / 2))', boxShadow: '0 14px 34px rgba(0,0,0,0.45)' }}>
          <span className="mb-av" style={{ flex: 'none', width: 48, height: 48, borderRadius: '50%', border: '2px solid var(--ink-900)', background: 'var(--paper)', overflow: 'hidden', lineHeight: 0, boxSizing: 'border-box' }}><Avatar {...cfg} bg="var(--paper)" size={44} label="" /></span>
          <span className="hp-barra">{person.squads.length > 0 && <span style={{ ...mono(11), textTransform: 'uppercase' }}>{squadLine}</span>}<span style={{ fontSize: 'var(--fs-18)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{person.name}</span><span style={{ fontSize: 'var(--fs-12)' }}>{role}{position?.level && ` · ${position.level.name}`}</span></span>
          {person.mainSkill && <span className="hp-info hp-skill mb-hide"><SkillStar /><span className="hp-nome"><span className="hp-rotulo">Skill principal: </span>{person.mainSkill}</span></span>}
          {tenure && <span className="hp-info mb-hide">{tenure}</span>}
          <span aria-hidden="true" style={{ flex: '1 1 auto' }} />
          {barCta && <ButtonLink size="compact" href={barCta.href} className="coops-card mb-btn" style={{ flex: 'none' }}>{barCta.text}</ButtonLink>}
        </div>
      </div>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={back.href} label={back.text} />

        <section className="h06" data-reage={person.invited ? undefined : ''} aria-label={`Perfil de ${person.name}`} style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--r-32)', background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: '44px 28px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--sp-12)' }}>
          <div className="h06-ring" aria-hidden="true" style={{ position: 'absolute', left: -60, top: -60, width: 220, height: 220, borderRadius: '50%', border: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' }} />
          <div className="h06-ring h06-ring2" aria-hidden="true" style={{ position: 'absolute', right: -80, bottom: -90, width: 280, height: 280, borderRadius: '50%', border: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' }} />
          {(asManager || person.squads.length > 0) && <div className="hp-top">{asManager
            // um botão só, com ou sem squad: ao salvar muda o texto, e o foco fica nele
            ? <button type="button" className="hp-muda" data-sem={person.squads.length ? undefined : ''} aria-haspopup="dialog" aria-label={person.squads.length ? `${plural(person.squads.length, 'Squad', 'Squads')} ${list(person.squads.map((q) => q.name))}. Mudar de squad` : '+ Squad. Colocar em um squad'} onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); setSquadDeck(true); }}>{person.squads.length ? <><span className="hp-squad">{squadLine}</span><Pencil /></> : '+ Squad'}</button>
            : <span className="hp-squad">{squadLine}</span>}</div>}
          <div className="h06-stage" style={{ position: 'relative' }}>
            {chips.map(([x, y, r, d, c, ad], i) => <span key={i} className="h06-chip" aria-hidden="true" style={{ '--x': x, '--y': y, '--r': r, '--d': d } as React.CSSProperties}><span className="h06-chipin" style={{ background: c, animationDelay: ad }} /></span>)}
            <div className="h06-av" style={{ position: 'relative', zIndex: 1, borderRadius: '50%', border: '2px solid var(--ink-900)', boxShadow: '8px 8px 0 var(--ink-900)', lineHeight: 0 }}><Avatar {...cfg} bg="var(--paper)" size={168} label={person.name} reage={!person.invited} /></div>
          </div>
          <h1 style={{ position: 'relative', margin: '10px 0 0', fontSize: 'clamp(36px, 6vw, 56px)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, overflowWrap: 'anywhere' }}>{person.name}</h1>
          <div className="hp-tags">
            <PositionTag projectId={project.id} person={person} goals={journeySummary.goals} position={position} positions={positions} projectHasPositions={projectHasPositions} joinedAt={joinedAt} today={today} tag={tag} onPosition={setPosition} onJoined={setJoinedAt} />
            <div className="hp-dupla">
              <YearTag year={year} name={person.name} isOwn={isOwn} leader={healthLeader} base={base} />
              {tenure && <span className="hp-info">{tenure}</span>}
            </div>
          </div>
        </section>

        <section id="power-ups" tabIndex={-1} aria-label="Power ups" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--sp-8)' }}><h2 style={{ margin: 0, fontSize: 'var(--fs-22)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-6)' }}>Power ups<InfoTip label="O que são power ups">Ações para acelerar o desenvolvimento: mentorias, cursos, projetos paralelos e as frentes em que a pessoa é champion. Cursos aqui também entram no Brain gym, com o mesmo progresso.</InfoTip></h2></div>
          <div ref={gridRef} className="hp-lista" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-12)' }}>
            {/* as frentes abertas que a pessoa conduz: vêm do squad, e por aqui só se abrem */}
            {champions.map((c) => {
              const label = `Champion da frente ${c.title}, squad ${c.squadName}, ${c.pct}%`;
              const inside = (<>
                <span className="pu-tile" aria-hidden="true" style={{ ...puTile, color: 'var(--ink-900)' }}><Crown /></span>
                <span style={puText}>
                  <span style={{ ...mono(11), color: 'var(--deck-brain)' }}>CHAMPION · {c.squadName.toUpperCase()}</span>
                  <span style={{ fontWeight: 600 }}>{c.title}</span>
                  <span aria-hidden="true" style={{ height: 6, borderRadius: 'var(--r-3)', background: 'var(--ink-600)' }}><span style={{ display: 'block', width: `${c.pct}%`, height: 6, borderRadius: 'var(--r-3)', background: 'var(--deck-brain)' }} /></span>
                </span>
                <span style={{ ...mono(12, '0') }}>{c.pct}%</span>
                {c.canOpen && <span className="hp-pu-vai" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>}
              </>);
              return c.canOpen ? <CoopsLink key={c.id} href={`/p/${project.id}/squads/${c.squadId}/frentes`} className="coops-pu hp-pu" aria-label={`${label}. Abrir a frente`} style={puCard}>{inside}</CoopsLink>
                : <div key={c.id} role="group" className="hp-pu" aria-label={label} style={puCard}>{inside}</div>; // champion de um squad em que não está: a frente não abre para ela
            })}
            {powerUps.map((u) => (
              <div key={u.id} data-card-id={u.id} className="coops-pu" tabIndex={0} style={puCard}>
                <span className="pu-tile" aria-hidden="true" style={puTile}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path className="pu-spk" d="M3.5 5.5 6 7" /><path className="pu-spk pu-spk2" d="M20.5 3.5 18.5 6" /><path className="pu-spk pu-spk3" d="M21 17.5 18.5 16.5" /><path className="pu-spk pu-spk4" d="M3 18.5 5.5 17" /><path className="pu-bolt" d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>
                </span>
                <div style={puText}>
                  <span style={{ ...mono(11), color: 'var(--deck-agente)' }}>{TYPE_LABEL[u.type] ?? u.type}{u.skill ? ` · ${u.skill.toUpperCase()}` : ''}</span>
                  <span style={{ fontWeight: 600 }}>{u.name}</span>
                  {u.type === 'MENTORIA' ? <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{u.frequency || 'Sem frequência'}</span> : <div aria-hidden="true" style={{ height: 6, borderRadius: 'var(--r-3)', background: 'var(--ink-600)' }}><div style={{ width: `${u.progress}%`, height: 6, borderRadius: 'var(--r-3)', background: 'var(--deck-agente)' }} /></div>}
                </div>
                {u.type !== 'MENTORIA' && <span style={{ ...mono(12, '0') }}>{u.progress}%</span>}
                <button type="button" aria-label={`Remover ${u.name}`} onClick={() => removePU(u.id)} style={{ width: 44, height: 44, margin: '-8px -8px -8px 0', border: 0, background: 'transparent', cursor: 'pointer', color: 'var(--ink-300)', flex: 'none' }}>✕</button>
              </div>
            ))}
            {/* espaços vazios do mesmo tamanho (duas posições por linha, como no protótipo) e o botão de adicionar no fim */}
            {Array.from({ length: puCount === 0 ? 2 : puCount % 2 }, (_, i) => (
              <div key={`ph${i}`} className={puCount === 0 && i === 0 ? undefined : 'hp-vago'} aria-hidden={puCount > 0 || i > 0} style={{ ...slot, minHeight: 76, boxSizing: 'border-box', borderRadius: 'var(--r-18)', border: '1.5px dashed var(--ink-600)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', color: 'var(--ink-300)' }}>
                {puCount === 0 && i === 0 ? (<>
                  <span aria-hidden="true" style={{ flex: '0 0 40px', height: 40, borderRadius: 'var(--r-12)', border: '1.5px dashed var(--deck-agente)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--deck-agente)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg></span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ fontWeight: 600, color: 'var(--paper)' }}>Nenhum power up ainda</span><span style={{ fontSize: 'var(--fs-13)' }}>Cursos e mentorias em andamento aparecem aqui.</span></span>
                </>) : <span aria-hidden="true" style={{ flex: '0 0 40px', height: 40, borderRadius: 'var(--r-12)', border: '1.5px dashed var(--ink-600)' }} />}
              </div>
            ))}
            <button type="button" onClick={() => setDeck(true)} className="tw-add" style={{ fontFamily: 'inherit', flex: '0 1 200px', minHeight: 76, borderRadius: 'var(--r-18)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', fontSize: 'var(--fs-15)', fontWeight: 600, cursor: 'pointer' }}>+ Power up</button>
          </div>
        </section>

        <section id="mb-decks" ref={decksRef} aria-label={`Decks de ${fn}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--sp-8)' }}><h2 style={{ margin: 0, minWidth: 0, fontSize: 'var(--fs-22)', fontWeight: 700 }}>{isOwn ? 'Meus decks' : `Decks de ${fn}`}</h2><span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-12)', flexWrap: 'wrap' }}>Toque num deck para abrir as cartas<CoopsLink href={`${base}/ciclos`} style={{ fontWeight: 600, color: 'var(--lilac-300)', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Histórico de ciclos →</CoopsLink></span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-28)' }}>
            {pile(`${base}/saude`, 'Abrir o deck de Saúde', 'var(--deck-saude)', { b2: '#4F8DB3', b1: '#7FB8DD' }, <PiSaude />, healthSummary ? dec(healthSummary.avg) : '—', 'MÉDIA / 5', <>
              <CardKicker>SAÚDE · CHECK-IN</CardKicker><CardTitle>{healthLocked ? 'Respostas reservadas' : healthSummary ? (healthSummary.low && (asManager || healthSummary.current) ? healthSummary.low : isOwn && !healthSummary.current ? `Check-in do ${qOf(curCycle)} esperando você` : 'Último check-in') : 'Sem check-in ainda'}</CardTitle>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-6)', fontSize: 'var(--fs-13)', lineHeight: 1.45 }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>{isOwn ? (healthLeader ? `Só você e ${healthLeader} veem` : 'Só você vê') : healthLocked ? (healthLeader ? `Só ${fn} e ${healthLeader} veem` : `Só ${fn} vê`) : `Só ${fn} e você veem`}</span>
              <CardFoot>{healthLocked ? 'A liderança direta acompanha' : healthSummary ? `Respondido no ${qOf(healthSummary.cycle)}${healthSummary.delta !== null ? ` · ${healthSummary.delta > 0 ? '+' : healthSummary.delta < 0 ? '−' : ''}${Math.abs(healthSummary.delta).toFixed(1).replace('.', ',')} vs ${qOf(healthSummary.prevCycle!)}` : ''}` : 'Quatro perguntas, uma por dimensão'}</CardFoot>
            </>)}
            {eventSummary.total === 0 ? <EmptyDeckCard kind="eventos" asManager={asManager} skillCount={nSkills} href={`${base}/eventos`} /> : pile(`${base}/eventos`, 'Abrir o deck de Registros', 'var(--lilac-300)', { b2: 'var(--lilac-700)', b1: 'var(--lilac-500)' }, <PiEventos />, eventSummary.last ? eventSummary.last.date.slice(8, 10) : String(eventSummary.total), eventSummary.last ? MONTHS_UP[Number(eventSummary.last.date.slice(5, 7)) - 1] : plural(eventSummary.total, 'CARTA', 'CARTAS'), <>
              <CardKicker>{eventSummary.last ? `REGISTROS · ${eventSummary.last.type.replace('_', ' ')}` : 'REGISTROS'}</CardKicker><CardTitle>{eventSummary.last?.title ?? 'Nenhum registro ainda'}</CardTitle>
              <CardFoot>{`${eventSummary.total} ${plural(eventSummary.total, 'carta', 'cartas')} · ${eventSummary.checkins} ${plural(eventSummary.checkins, 'check-in', 'check-ins')} · ${eventSummary.feedbacks} ${plural(eventSummary.feedbacks, 'feedback', 'feedbacks')}`}</CardFoot>
            </>)}
            {skillsSummary.rated === 0 ? <EmptyDeckCard kind="skills" asManager={asManager} skillCount={nSkills} href={`${base}/skills`} /> : pile(`${base}/skills`, 'Abrir o deck de Skills', 'var(--deck-skills)', { b2: '#B8962F', b1: '#D9B84B' }, <PiSkills />, skillsSummary.rated ? dec(skillsSummary.avg) : '—', 'MÉDIA / 5', <>
              <CardKicker>SKILLS</CardKicker>
              {skillsSummary.top.length > 0 && <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', fontSize: 'var(--fs-14)' }}>{skillsSummary.top.map((sk) => <span key={sk.name} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{sk.name}</span><span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{'●'.repeat(sk.self)}{'○'.repeat(5 - sk.self)}</span></span>)}</div>}
              <CardFoot>{isOwn && skillsSummary.rated < skillsSummary.total ? `Autoavaliação do ${qOf(skillsSummary.cycle)} aberta` : `${skillsSummary.total} ${plural(skillsSummary.total, 'skill do projeto', 'skills do projeto')} · ${isOwn ? 'autoavaliação' : asManager ? 'avaliar' : 'ver notas'}`}</CardFoot>
            </>)}
            {studySummary.total === 0 ? <EmptyDeckCard kind="gym" name={fn} suggestions={waiting} asManager={asManager} skillCount={nSkills} href={`${base}/brain-gym`} /> : pile(`${base}/brain-gym`, `Abrir o deck de Brain gym${waiting ? `, ${waitingText} à espera` : ''}`, 'var(--deck-brain)', { b1: '#D884B6' }, <PiBrain />, String(soFila ? studySummary.queued : studySummary.active), soFila ? 'NA FILA' : 'ESTUDANDO', <>
              <CardKicker>{studySummary.latest ? `BRAIN GYM · ${STUDY_LABEL[studySummary.latest.type] ?? ''}` : 'BRAIN GYM'}</CardKicker><CardTitle>{studySummary.latest?.title ?? 'Nada no deck ainda'}</CardTitle>
              {studySummary.latest && <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 'var(--sp-4)' }}>{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ height: 14, borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', ...(i < Math.round(studySummary.latest!.pct / 10) ? { background: 'var(--ink-900)' } : {}) }} />)}</div>}
              <CardFoot>{studySummary.latest ? `${studySummary.latest.pct}% · ${studySummary.total} ${plural(studySummary.total, 'conteúdo', 'conteúdos')}` : 'Livros, cursos e vídeos ligados às suas skills'}</CardFoot>
            </>, waitingText.toUpperCase())}
            {journeySummary.total === 0 ? <EmptyDeckCard kind="jornada" asManager={asManager} skillCount={nSkills} href={`${base}/jornada${journeySummary.carry ? '?virada=1' : ''}`} carry={journeySummary.carry} /> : pile(`${base}/jornada`, 'Abrir o deck de Jornada', 'var(--deck-jornada)', {}, <PiJornada />, journeySummary.goals ? `${journeySummary.avg}%` : String(journeySummary.total), journeySummary.goals ? 'DO CICLO' : plural(journeySummary.total, 'CARTA', 'CARTAS'), <>
              <CardKicker>JORNADA · OBJETIVOS</CardKicker><CardTitle>{journeySummary.first ? clip(journeySummary.first) : 'Jornada do ciclo vazia'}</CardTitle>
              {journeySummary.goals > 0 && <span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45 }}>{journeySummary.goals} {plural(journeySummary.goals, 'objetivo', 'objetivos')} no ciclo · {journeySummary.done} de {journeySummary.goals} {plural(journeySummary.done, 'atingido', 'atingidos')}</span>}
              <CardFoot>{journeySummary.focos.length ? `${journeySummary.focos.length} ${plural(journeySummary.focos.length, 'foco', 'focos')} · ${journeySummary.focos.join(' e ')}` : `${journeySummary.total} ${plural(journeySummary.total, 'carta', 'cartas')} no ciclo`}</CardFoot>
            </>)}
            {pile(`${base}/entregas`, 'Abrir o deck de Entregas', 'var(--deck-agente)', { b1: '#5FC4A6' }, <PiEntregas />, String(deliverySummary.delivered), plural(deliverySummary.delivered, 'ENTREGUE', 'ENTREGUES'), <>
              <CardKicker>ENTREGAS</CardKicker><CardTitle>{deliverySummary.latest?.title ?? 'Nenhuma entrega ainda'}</CardTitle>
              <CardFoot>{`${deliverySummary.total} ${plural(deliverySummary.total, 'entrega', 'entregas')}${deliverySummary.ongoing ? ` · ${deliverySummary.ongoing} em andamento` : ''}${deliverySummary.paused ? ` · ${deliverySummary.paused} ${plural(deliverySummary.paused, 'pausada', 'pausadas')}` : ''}`}</CardFoot>
            </>)}
          </div>
        </section>
      </div>
      {deck && <PowerUpDeck personId={person.id} personName={person.name} skills={project.skills} draft={draft} onDraftChange={setDraft} onClose={() => setDeck(false)} onSaved={() => { capture(); setDeck(false); refresh(); }} />}
      {squadDeck && asManager && <PersonSquadDeck projectId={project.id} person={{ id: person.id, name: person.name }} squads={squadOptions} currentSquadId={person.squads[0]?.id ?? null} onClose={() => setSquadDeck(false)} onSaved={() => { setSquadDeck(false); refresh(); }} />}
    </div>
  );
}
