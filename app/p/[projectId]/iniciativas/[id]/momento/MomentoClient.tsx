'use client';
import { Card } from '@/components/ds/Card';
import { TextArea } from '@/components/ds/Field';
import { Button, ButtonLink } from '@/components/ds/Button';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useCardSaves, type Decision } from '@/components/initiative/useCardSaves';
import { Conversation } from '@/components/initiative/Conversation';
import { useConversations } from '@/components/initiative/useConversations';
import { conversaDoCaminho, type Contagens } from '@/lib/initiativeThreads';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { inAnotherDialog, trapTab } from '@/components/ds/trapTab';
import { TOOL_ICON_PARTS } from '@/components/ds/icons/ToolIcons';
import { label, mono } from '@/components/ds/tokens';
import { MOMENTS, type Tool } from '@/lib/tools';
import { request } from '@/components/net/request';

type RCard = { id: string; title: string; tag: string; description: string; impact: string; effort: string; metric: string; nextStep: string; decision: Decision | null; /** nome de quem decidiu; nulo se pendente ou decidida antes de isso ser gravado */ decidedBy: string | null; note: string };
type Facet = 'how' | 'notes' | 'talk';
type Play = { id: string; toolId: string; cards: RCard[] };

export function MomentoClient({ user, projectId, initiative, tools, plays, initialDeck, counts, initialFacet }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string;
  initiative: { id: string; product: string; moment: number; reason: string; closed: boolean }; tools: Tool[]; plays: Play[];
  /** ferramenta cujo deck já abre na chegada (`?deck=`, vindo da mesa) */ initialDeck: string | null;
  counts: Contagens; /** `talk` com `?aba=conversa`, vindo de uma Novidade */ initialFacet: Facet;
}) {
  const { refresh, go } = useCoopsRouter();
  const path = usePathname();
  const search = useSearchParams(), deckAt = search.get('deck'), fromMesa = search.get('carta'); // o deck e a carta tocados na mesa
  const canPlay = !initiative.closed;
  const [openPlay, setOpenPlay] = useState<string | null>(() => plays.find((p) => p.toolId === initialDeck)?.id ?? null);
  const [grid, setGrid] = useState(false); // leque com todas as cartas
  const [facet, setFacet] = useState<Facet>(initialFacet);
  const keyStyle = { fontFamily: "'JetBrains Mono', monospace", visibility: facet === 'talk' ? 'hidden' : undefined } as const; // na conversa as setas não decidem; a tecla guarda o lugar
  const talks = useConversations(initiative.id, counts);
  const [wait, setWait] = useState(false); // deck sendo montado
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [againError, setAgainError] = useState<string | null>(null); // "Revisar de novo" que não gravou
  const play = plays.find((p) => p.id === openPlay) ?? null;
  const saves = useCardSaves({ cards: plays.flatMap((p) => p.cards), closed: initiative.closed, storageKey: `coops:notas:${initiative.id}:${user.email}`, onClosed: (msg) => { setError(msg); refresh(); } });
  const cards = (play?.cards ?? []).map(saves.view);
  const pending = cards.filter((c) => !c.decision);
  const reviewed = cards.length - pending.length;
  const [openCard, setOpenCard] = useState<string | null>(() => (play?.cards.some((c) => c.id === fromMesa) ? fromMesa : null));
  const current = cards.find((c) => c.id === openCard) ?? pending[0] ?? null;
  // Quem chega para ler a conversa a encontra à vista: as abas no topo, ou o comentário mais novo, se a conversa não cabe entre elas e a faixa das cartas.
  const arriving = useRef(initialFacet === 'talk');
  const showTalk = (root: HTMLElement) => {
    const box = sheet.current;
    if (!arriving.current || !box) return;
    arriving.current = false;
    // pela posição no layout: a folha e a carta ainda estão entrando, e a animação muda o que o getBoundingClientRect diz
    const top = (el: HTMLElement) => { let y = 0; for (let e: HTMLElement | null = el; e && e !== box; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; return y; };
    const gap = 16, room = box.clientHeight - (box.querySelector<HTMLElement>('.s11-dock')?.offsetHeight ?? 0) - gap;
    const last = [...root.querySelectorAll<HTMLElement>('.co-msg')].at(-1) ?? root, end = top(last) + last.offsetHeight;
    if (end <= box.scrollTop + room) return;
    const tabs = top(box.querySelector<HTMLElement>('[aria-label="Aprofundar"]') ?? root) - gap;
    box.scrollTop = end - tabs <= room ? tabs : top(last) - gap;
  };
  // a pessoa já estava nesta tela quando tocou em uma Novidade: o endereço muda, e o deck abre na carta certa.
  // Olha o endereço, e não `initialDeck`: ao fechar, o endereço muda antes de o servidor responder, e o deck que acabou de fechar reabriria.
  useEffect(() => {
    const p = plays.find((x) => x.toolId === deckAt);
    if (!p) return;
    setOpenPlay(p.id); setGrid(false); setFacet(initialFacet); arriving.current = initialFacet === 'talk'; setOpenCard(p.cards.some((c) => c.id === fromMesa) ? fromMesa : null);
  }, [deckAt, fromMesa, initialFacet]); // eslint-disable-line react-hooks/exhaustive-deps
  const api = `/api/initiatives/${initiative.id}`;

  const jogar = async (toolId: string) => {
    const existing = plays.find((p) => p.toolId === toolId);
    setAgainError(null);
    if (existing) { setError(null); setOpenCard(null); setGrid(false); setOpenPlay(existing.id); return; }
    setBusy(true); setError(null);
    try {
      const res = await request(`${api}/plays`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ toolId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? 'Não deu para jogar a carta.'); if (data.code === 'CLOSED') refresh(); return; }
      setOpenCard(null); setGrid(false); setOpenPlay(data.play.id); setWait(true); // abre assim que a página recarregar com o deck novo
      refresh();
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const showing = useRef<string | null>(null);
  showing.current = current?.id ?? null;
  const decide = async (id: string, decision: Decision) => {
    setOpenCard((o) => (o === id ? null : o));
    // se falhar, a pessoa continua na carta em que está: a que voltou a pendente não pode tirar da frente a nota que ela escreve
    if (!(await saves.decide(id, decision))) setOpenCard((o) => o ?? showing.current ?? id);
  };
  // a mesa abre depois de gravar a última decisão, que é otimista: sem esperar, o caminho recém-escolhido faltaria lá
  const [leaving, setLeaving] = useState(false);
  const mesa = `/p/${projectId}/iniciativas/${initiative.id}/mesa`;
  const toMesa = async () => { setLeaving(true); if (await saves.settled()) go(mesa); else setLeaving(false); };
  const again = async () => {
    if (!play || busy) return;
    setBusy(true); setAgainError(null);
    const r = await saves.restart(play.id, play.cards.map((c) => c.id));
    setBusy(false);
    if (r.ok) { setOpenCard(null); refresh(); } else if (!r.closed) setAgainError(r.reason);
  };
  const [backTo, setBackTo] = useState<string | null>(null); // a ferramenta que recebe o foco quando o deck fecha
  const close = () => { talks.flush(); setOpenPlay(null); setOpenCard(null); setGrid(false); setWait(false); if (window.location.search) window.history.replaceState(null, '', path); refresh(); setBackTo(play?.toolId ?? null); }; // o ?deck sai do endereço na hora, sem esperar o servidor: recarregar não reabre
  useEffect(() => { if (!initiative.closed) setError(null); else setAgainError(null); }, [initiative.closed]); // reaberta: o aviso de encerrada sai
  useEffect(() => { if (play) setWait(false); }, [play]);

  // setas ← descartar / → para a mesa
  useEffect(() => {
    if (!play || !current || !canPlay || current.decision) return;
    const onKey = (e: KeyboardEvent) => {
      if (facet === 'talk' || (e.target as HTMLElement | null)?.tagName === 'TEXTAREA') return; // na conversa, ou escrevendo a nota: a seta não decide
      if (e.key === 'ArrowLeft') void decide(current.id, 'DISCARDED'); else if (e.key === 'ArrowRight') void decide(current.id, 'KEPT');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const tool = (id: string) => tools.find((t) => t.id === id);
  const kept = cards.filter((c) => c.decision === 'KEPT');
  const done = play && !pending.length && cards.length > 0;
  const kv = (k: string, v: string) => <span key={k} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={label(11)}>{k}</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.35 }}>{v}</span></span>;

  const KIND: Record<string, string> = { 'DIAGNÓSTICO': 'search', 'PESSOAS': 'people', 'DADOS': 'chart', 'IDEIAS': 'bulb', 'JORNADA': 'path', 'FUTURO': 'future', 'EXPLORAÇÃO': 'branches', 'PROVOCAÇÃO': 'ebulb', 'MERCADO': 'coffee', 'RARA · TENDÊNCIA': 'crystal', 'ANÁLISE': 'search', 'TESTE': 'test', 'MÉTRICAS': 'gauge', 'NARRATIVA': 'bubble', 'DECISÃO': 'sign' };
  const parts = (t: Tool) => TOOL_ICON_PARTS[KIND[t.type.toUpperCase()] ?? 'star'] ?? [];
  const TAGBG: Record<string, string> = { SEGURA: 'var(--deck-agente)', 'MÉDIA': 'var(--deck-skills)', OUSADA: 'var(--deck-jornada)' };
  const lvl = (v: string) => (/alt/i.test(v) ? 3 : /m[eé]d/i.test(v) ? 2 : 1);
  const bars = (v: string) => <span style={{ display: 'flex', gap: 'var(--sp-4)' }}>{[1, 2, 3].map((n) => <span key={n} style={{ flex: 1, height: 11, borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', background: n <= lvl(v) ? 'var(--ink-900)' : 'transparent' }} />)}</span>;
  const kpi = (k: string, body: React.ReactNode) => <div key={k} style={{ background: 'color-mix(in srgb, var(--paper) 70%, transparent)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-14)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', minWidth: 0 }}><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>{k}</span>{body}</div>;
  const rot = ['rotate(-5deg) translateY(10px)', 'rotate(-1.5deg) translateY(-4px)', 'rotate(1.5deg) translateY(-4px)', 'rotate(5deg) translateY(10px)'];
  const lastPlay = plays.length ? plays[plays.length - 1] : null;
  const playTool = play ? tool(play.toolId) : null;
  const toolColor = playTool?.bg ?? 'var(--lilac-300)';
  const view = done && !openCard ? 'end' : grid ? 'deck' : 'finding';
  const n = current ? cards.findIndex((c) => c.id === current.id) + 1 : 0;
  const dialogOpen = !!openPlay;

  // Avisos: a gravação pode falhar depois que a pessoa já passou para outra carta, então cada um diz de qual caminho é.
  const about = (one: string, many: string, ids: string[]) => {
    const at = plays.flatMap((p) => p.cards.map((c, k) => ({ id: c.id, n: k + 1, title: c.title, deck: p.id === openPlay ? '' : ` do deck ${tool(p.toolId)?.title}` }))).filter((c) => ids.includes(c.id));
    if (at.length === 1) return `${one} do caminho ${at[0].n}${at[0].deck}, “${at[0].title}”, não foi salva.`;
    const mixed = at.some((c) => c.deck !== at[0].deck); // o nome do deck vai uma vez só quando é o mesmo para todos
    const names = at.map((c) => `${c.n}${mixed ? c.deck : ''}`);
    return `${many} dos caminhos ${names.slice(0, -1).join(', ')} e ${names.at(-1)}${mixed ? '' : at[0].deck} não foram salvas.`;
  };
  const badNotes = Object.keys(saves.drafts).filter((id) => saves.drafts[id].error !== null);
  const badDecisions = Object.keys(saves.failed);
  const reasons = [...badDecisions.map((id) => saves.failed[id].reason), ...badNotes.map((id) => saves.drafts[id].error), againError].filter(Boolean);
  const warning = [error, badDecisions.length > 0 && about('A decisão', 'As decisões', badDecisions), badNotes.length > 0 && about('A nota', 'As notas', badNotes), againError !== null && 'Não deu para revisar de novo. As decisões continuam como estavam.', ...new Set(reasons)].filter(Boolean).join(' ');
  const savingNotes = badNotes.some((id) => saves.drafts[id].saving);
  const retry = () => { if (error) setError(null); badDecisions.forEach((id) => void decide(id, saves.failed[id].decision)); badNotes.forEach(saves.saveNote); if (againError !== null) void again(); };
  const canRetry = canPlay && (badDecisions.length > 0 || badNotes.length > 0 || againError !== null);
  const notice = warning && <InlineNotice action={canRetry ? { label: savingNotes ? 'Salvando…' : 'Tentar de novo', onClick: retry } : undefined}>{warning}</InlineNotice>;
  const thread = current ? conversaDoCaminho(current.id) : '';
  const decider = current?.decision ? (current.mine ? user.name : current.decidedBy) : null;
  const draft = current ? saves.drafts[current.id] : undefined;
  // o botão que some depois de gravar levava o foco junto: ele volta para a folha, e não para a página atrás dela
  const sheet = useRef<HTMLElement>(null);
  const closeNow = useRef(close);
  closeNow.current = close;
  useEffect(() => {
    if (!dialogOpen) return;
    sheet.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (!sheet.current) return;
      if (e.key === 'Escape' && !inAnotherDialog(sheet.current)) { (document.activeElement as HTMLElement | null)?.blur(); closeNow.current(); } // sair do campo grava a nota
      trapTab(e, sheet.current);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialogOpen]);
  useEffect(() => { if (backTo && !dialogOpen) { document.querySelector<HTMLElement>(`[data-tool="${backTo}"]`)?.focus({ preventScroll: true }); setBackTo(null); } }, [backTo, dialogOpen]);
  useEffect(() => { if (dialogOpen && document.activeElement === document.body) sheet.current?.focus({ preventScroll: true }); }, [dialogOpen, warning, view, draft?.error]);

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`/p/${projectId}/iniciativas/${initiative.id}/mesa`} label="Mesa da iniciativa" alerts="iniciativas" />
        <section style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-20)', alignItems: 'stretch' }}>
          <Card href={`/p/${projectId}/iniciativas/${initiative.id}/mesa`} size="free" bg="var(--lilac-300)" style={{ flex: '0 0 240px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', ...label(11, '0.08em') }}><span>INICIATIVA</span><span>MESA</span></span>
            <span style={{ marginTop: 'auto', fontSize: 'var(--fs-20)', fontWeight: 800, lineHeight: 1.15 }}>{initiative.product}</span>
            <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 8, fontSize: 'var(--fs-13)' }}>← Mesa da iniciativa</span>
          </Card>
          <div style={{ flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)', borderRadius: 'var(--r-32)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'clamp(20px, 4vw, 32px)' }}>
            <div style={{ display: 'flex', gap: 'var(--sp-16)', alignItems: 'flex-start' }}>
              <span className="coops-ichov" aria-hidden="true" style={{ flex: '0 0 72px', height: 72, borderRadius: 'var(--r-18)', border: '2px solid var(--deck-agente)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="44" height="44" viewBox="0 0 64 64" fill="none" stroke="var(--deck-agente)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ overflow: 'visible' }}><path className="ic-bulb" d="M32 8a16 16 0 0 0-10 28c3 3 4 6 4 10h12c0-4 1-7 4-10A16 16 0 0 0 32 8z" /><path d="M26 52h12M28 58h8" /></svg>
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', minWidth: 0 }}>
                <span style={{ ...label(12, '0.1em'), color: 'var(--deck-agente)' }}>AGENTE DE MOMENTO</span>
                <h1 style={{ margin: 0, fontSize: 'clamp(30px, 5vw, 46px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Sua iniciativa está em {MOMENTS[initiative.moment]}</h1>
                {initiative.reason && <p style={{ margin: 0, fontSize: 'var(--fs-16)', color: 'var(--ink-300)', lineHeight: 1.45 }}>{initiative.reason}</p>}
              </div>
            </div>
            <ol aria-label="Os 5 momentos" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', listStyle: 'none', padding: 0, margin: 0 }}>
              {[1, 2, 3, 4, 5].map((m) => <li key={m} aria-current={m === initiative.moment ? 'step' : undefined} style={{ fontSize: 'var(--fs-13)', fontWeight: 600, padding: '8px 14px', borderRadius: 'var(--r-pill)', color: m === initiative.moment ? 'var(--ink-900)' : 'var(--ink-300)', background: m === initiative.moment ? 'var(--lilac-300)' : 'transparent', border: m === initiative.moment ? 0 : '1px solid var(--ink-400)' }}>{m} · {MOMENTS[m]}</li>)}
            </ol>
          </div>
        </section>

        <section aria-label="Deck de ferramentas" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--sp-8)' }}><h2 style={{ margin: 0, fontSize: 'var(--fs-22)', fontWeight: 700 }}>Deck de ferramentas · {MOMENTS[initiative.moment]}</h2><span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Jogue uma carta e o agente devolve um deck de resposta</span></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-20)', justifyContent: 'center', padding: '16px 0 8px' }}>
            {tools.map((t, i) => {
              const p = plays.find((x) => x.toolId === t.id); const total = p?.cards.length ?? 3; const rev = p?.cards.filter((c) => c.decision).length ?? 0;
              const disabled = busy || (!p && !canPlay);
              return (
                <Card key={t.id} data-tool={t.id} disabled={disabled} onClick={() => jogar(t.id)} aria-pressed={!!p} aria-label={`${p ? 'Abrir' : 'Jogar'} ${t.title}`} bg={t.bg} style={{ flex: '0 0 210px', height: 290, padding: 'var(--sp-16)', outline: p ? '3px solid var(--paper)' : '0 solid transparent', outlineOffset: 4, transform: p ? 'translateY(-24px)' : rot[i % 4], ...(disabled ? { cursor: 'default' } : {}) }}>
                  <span style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <svg width="52" height="52" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}>{parts(t).map(([c, st, d], k) => <path key={k} className={c || undefined} style={st ? Object.fromEntries(st.split(';').filter(Boolean).map((x) => { const [a, b] = x.split(':'); return [a.trim().startsWith('--') ? a.trim() : a.trim().replace(/-(\w)/g, (_, ch) => ch.toUpperCase()), b.trim()]; })) as CSSProperties : undefined} d={d} />)}</svg>
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-38)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{String(total).padStart(2, '0')}</span><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>CARTAS</span></span>
                  </span>
                  <span style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 'var(--sp-6)', flexWrap: 'wrap', ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.06em' }}>{t.type.toUpperCase()}{p && <span style={{ fontWeight: 700, color: 'var(--paper)', background: 'var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>JOGADA</span>}</span>
                  <span style={{ fontSize: 'var(--fs-18)', fontWeight: 700, lineHeight: 1.15 }}>{t.title}</span>
                  <span style={{ fontSize: 'var(--fs-12)', lineHeight: 1.4 }}>{p ? `${rev} de ${total} revisadas` : t.desc}</span>
                </Card>
              );
            })}
          </div>
        </section>
        {lastPlay && !dialogOpen && (() => { const lt = tool(lastPlay.toolId); return (
          <section aria-label="Última resposta do agente" style={{ borderRadius: 'var(--r-22)', border: '1.5px dashed var(--ink-400)', padding: '18px 20px', display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-12)', alignItems: 'center' }}>
            <span aria-hidden="true" style={{ flex: '0 0 44px', height: 56, borderRadius: 'var(--r-10)', background: lt?.bg ?? 'var(--lilac-300)', border: '2px solid var(--ink-900)', boxShadow: '4px 4px 0 var(--ink-600)' }} />
            <span style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ fontWeight: 600 }}>Deck de resposta · {lt?.title}</span><span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{lastPlay.cards.filter((c) => c.decision === 'KEPT').length} na mesa · {lastPlay.cards.filter((c) => c.decision === 'DISCARDED').length} descartadas · {lastPlay.cards.filter((c) => !c.decision).length} pendentes</span></span>
            <Button variant="ghost" size="md" onClick={() => jogar(lastPlay.toolId)}>Reabrir deck</Button>
          </section>); })()}
        {!dialogOpen && notice}
        <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>As cartas de resposta são modelos prontos. Adapte ao seu caso antes de levar para a mesa.</p>
      </div>

      {dialogOpen && (
        <>
          <button type="button" aria-label="Fechar deck de resposta" onClick={close} className="coops-overlay" style={{ position: 'fixed', inset: 0, zIndex: 90, border: 0, padding: 0, background: 'color-mix(in srgb, var(--ink-900) 72%, transparent)', backdropFilter: 'blur(3px)', cursor: 'pointer' }} />
          <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, top: 72, zIndex: 100, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', pointerEvents: 'none' }}>
            <section ref={sheet} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="resp-title" style={{ outline: 'none', scrollPadding: '96px 0 160px', animation: 'coopsSheetIn 560ms cubic-bezier(.22,1,.36,1) both', pointerEvents: 'auto', height: '100%', maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', background: 'var(--ink-900)', borderRadius: '32px 32px 0 0', borderTop: `3px solid ${toolColor}`, padding: '12px clamp(16px, 4vw, 40px) 40px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)', boxShadow: '0 -30px 80px rgba(0,0,0,0.6)' }}>
              <div aria-hidden="true" style={{ width: 56, height: 5, borderRadius: 'var(--r-3)', background: 'var(--ink-400)', margin: '0 auto -6px', flex: '0 0 auto' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-20)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', minWidth: 0 }}>
                  <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.08em', color: toolColor }}>DECK DE RESPOSTA</span>
                  <h2 id="resp-title" style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{playTool?.title ?? 'Deck de resposta'}</h2>
                  <div className="s11-goal" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-10)', marginTop: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-10)', background: '#1C1C24', border: '1.5px solid var(--ink-600)', borderRadius: 'var(--r-pill)', padding: '6px 14px 6px 6px', fontSize: 'var(--fs-14)' }}><span style={{ background: toolColor, color: 'var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '4px 10px', fontWeight: 700, fontSize: 'var(--fs-12)' }}>Objetivo</span>Escolha quais caminhos vão para a mesa da iniciativa</span>
                    {play && <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.06em', color: 'var(--ink-300)' }}>{reviewed} DE {cards.length} REVISADAS</span>}
                  </div>
                </div>
                <button type="button" aria-label="Fechar deck de resposta" onClick={close} className="coops-x" style={{ flex: '0 0 48px', width: 48, height: 48, borderRadius: 'var(--r-14)', background: 'var(--ink-700)', border: '1.5px solid var(--ink-500)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
              </div>

              {notice && <div style={{ position: 'sticky', top: 0, zIndex: 6, overflowWrap: 'anywhere' }}>{notice}</div>}

              {!play && (
                <div style={{ minHeight: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-20)' }}>
                  <div aria-hidden="true" style={{ position: 'relative', width: 260, height: 230 }}>
                    <div style={{ position: 'absolute', left: 70, top: 10, width: 150, height: 200, borderRadius: 'var(--r-18)', border: '2px dashed var(--ink-400)', transform: 'rotate(10deg)' }} />
                    <div style={{ position: 'absolute', left: 50, top: 14, width: 150, height: 200, borderRadius: 'var(--r-18)', border: '2px dashed #6E6C7A', transform: 'rotate(3deg)' }} />
                    <div style={{ position: 'absolute', left: 30, top: 20, width: 150, height: 200, borderRadius: 'var(--r-18)', border: `2px dashed ${toolColor}`, transform: 'rotate(-5deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="52" height="52" viewBox="0 0 64 64" fill="none" stroke={toolColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M32 8c2.4 14 7.6 19.2 21.6 21.6C39.6 32 34.4 37.2 32 51.2 29.6 37.2 24.4 32 10.4 29.6 24.4 27.2 29.6 22 32 8z" /></svg></div>
                  </div>
                  <span role="status" style={{ fontSize: 'var(--fs-16)' }}>O agente está montando o deck com o contexto da sua mesa…</span>
                </div>
              )}

              {play && (
                <div className="s11-table">
                  {view === 'deck' && (
                    <div className="s11-deck">
                      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-10)', padding: '4px 16px 0' }}>
                        <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.08em', color: toolColor }}>{cards.length} CARTAS · {reviewed} REVISADAS</span>
                        <h3 style={{ margin: 0, fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.12, maxWidth: 720 }}>Escolha uma carta para abrir</h3>
                      </div>
                      <div className="s11-fanwrap" role="list" aria-label="Cartas do deck">
                        {cards.map((c, i) => { const off = i - (cards.length - 1) / 2; return (
                          <button key={c.id} type="button" role="listitem" onClick={() => { setOpenCard(c.id); setGrid(false); }} className="s11-fan" aria-label={`Abrir carta ${i + 1}: ${c.title}`} style={{ ['--o' as string]: off, ['--a' as string]: Math.abs(off), background: c.decision === 'DISCARDED' ? 'var(--ink-300)' : 'var(--paper)', opacity: c.decision === 'DISCARDED' ? 0.6 : 1, animationDelay: `${i * 60}ms` } as CSSProperties}>
                            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 800, lineHeight: 1 }}>{i + 1}</span>{c.decision && <span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, background: c.decision === 'KEPT' ? 'var(--deck-agente)' : 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '3px 8px' }}>{c.decision === 'KEPT' ? 'NA MESA' : 'DESCARTADA'}</span>}</span>
                            <span style={{ display: 'flex', gap: 'var(--sp-6)', alignItems: 'center', flexWrap: 'wrap' }}><span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, color: 'var(--ink-900)', background: TAGBG[c.tag] ?? 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', padding: '2px 7px' }}>{c.tag}</span></span>
                            <span style={{ marginTop: 'auto', fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15 }}>{c.title}</span>
                            <span className="s11-fanbody" style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45, color: '#2A2833' }}>{c.description}</span>
                            <span style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-12-5)', fontWeight: 600 }}><span>{c.decision ? 'Rever' : 'Abrir'}</span><span aria-hidden="true">↑</span></span>
                          </button>); })}
                      </div>
                    </div>
                  )}

                  {view === 'finding' && current && (
                    <div className="s11-stage">
                      <button type="button" disabled={!canPlay} onClick={() => decide(current.id, 'DISCARDED')} aria-pressed={current.decision === 'DISCARDED'} className="s11-side s11-side-x" style={{ borderStyle: current.decision === 'DISCARDED' ? 'solid' : undefined }}>
                        <svg className="s11-ico" width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 20h36l-3 34H17z" /><path d="M10 20h44M26 20v-6h12v6M26 30v16M38 30v16" /></svg>
                        <b>← Descartar</b><span className="s11-sidetx">Sai do deck. Dá para rever depois.</span><span className="s11-key" style={keyStyle}>←</span>
                      </button>
                      <article id="s11-focus" className="s11-focus" aria-labelledby="s11-ftitle" style={{ background: playTool?.bg ?? 'var(--paper)', boxShadow: `0 0 0 3px var(--ink-900), 0 0 0 6px ${toolColor}, 0 30px 70px rgba(0,0,0,0.55)` }}>
                        <header style={{ padding: '22px 26px 18px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
                            <span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, color: 'var(--ink-900)', background: TAGBG[current.tag] ?? 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', padding: '2px 7px' }}>{current.tag}</span>
                            <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.06em' }}>CAMINHO {n} DE {cards.length}</span>
                            <span style={{ flex: 1 }} />
                            {current.decision && <span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, background: current.decision === 'KEPT' ? 'var(--deck-agente)' : 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '3px 8px' }}>{current.decision === 'KEPT' ? 'NA MESA' : 'DESCARTADA'}</span>}
                            {decider && <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.06em', minWidth: 0, overflowWrap: 'anywhere' }}>{current.decision === 'KEPT' ? 'ESCOLHIDO' : 'DESCARTADO'} POR {decider.toUpperCase()}</span>}
                            <button type="button" onClick={() => (done ? setOpenCard(null) : setGrid(true))} className="s11-btn" style={{ fontFamily: 'inherit', fontSize: 'var(--fs-12-5)', fontWeight: 600, color: 'var(--ink-900)', background: 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', minHeight: 44, padding: '6px 12px', cursor: 'pointer' }}>{done ? 'Voltar ao resumo' : 'Ver todas as cartas'}</button>
                          </div>
                          <h3 id="s11-ftitle" style={{ margin: 0, fontSize: 'clamp(24px, 3.5vw, 32px)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.08 }}>{current.title}</h3>
                          <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5, maxWidth: 620 }}>{current.description}</p>
                          <div className="s11-kpis">
                            {kpi(`IMPACTO · ${current.impact.toUpperCase()}`, bars(current.impact))}
                            {kpi(`ESFORÇO · ${current.effort.toUpperCase()}`, bars(current.effort))}
                            {kpi('MÉTRICA AFETADA', <b style={{ fontSize: 'var(--fs-15)', lineHeight: 1.25 }}>{current.metric}</b>)}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', flexWrap: 'wrap', background: 'var(--paper)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-14)', padding: '12px 14px' }}><span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', flex: '1 1 240px' }}><span style={{ ...mono, fontSize: 'var(--fs-11)', color: 'var(--lilac-700)' }}>SE FOR PARA A MESA, O PRÓXIMO PASSO É</span><b style={{ fontSize: 'var(--fs-16)' }}>{current.nextStep}</b></span></div>
                        </header>
                        <div role="tablist" aria-label="Aprofundar" style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap', padding: '0 26px 14px' }}>
                          {([['how', 'Como seguir'], ['notes', 'Suas notas'], ['talk', `Conversa${talks.count(thread) ? ` · ${talks.count(thread)}` : ''}`]] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={facet === k} onClick={() => setFacet(k)} className="s11-facet">{t}</button>)}
                        </div>
                        <div id="s11-fbody" role="tabpanel" style={{ borderTop: '1.5px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 45%, transparent)', padding: '20px 26px 24px', minHeight: 140 }}>
                          {facet === 'how' ? <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.65 }}>{current.description} Se for para a mesa: <b>{current.nextStep}</b></p> : facet === 'talk' ? <Conversation key={thread} tone="card" initiativeId={initiative.id} thread={thread} closed={initiative.closed} talks={talks} onClosed={refresh} onReady={showTalk} /> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
                              <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>SUAS NOTAS{draft && draft.error !== null && ' · NÃO SALVA'}</span>
                                <TextArea key={current.id} aria-label="Nota sobre este caminho" aria-invalid={(draft && draft.error !== null) || undefined} maxLength={1000} readOnly={!canPlay} placeholder="Anote o que levar para o squad" value={current.note} onChange={(e) => saves.typeNote(current.id, e.target.value)} onBlur={() => { if (canPlay || draft?.error === null) saves.saveNote(current.id); }} style={{ minHeight: 90 }} /></label>
                              {draft && draft.error !== null ? canPlay && <Button variant="outline" size="compact" onClick={() => saves.saveNote(current.id)} style={{ alignSelf: 'flex-start' }}>{draft.saving ? 'Salvando…' : 'Tentar de novo'}</Button>
                                : <span role="status" style={{ ...mono, fontSize: 'var(--fs-11)', minHeight: 14 }}>{draft?.saving ? 'SALVANDO…' : !draft && current.id in saves.noted ? 'NOTA SALVA' : ''}</span>}
                            </div>
                          )}
                        </div>
                      </article>
                      <button type="button" disabled={!canPlay} onClick={() => decide(current.id, 'KEPT')} aria-pressed={current.decision === 'KEPT'} className="s11-side s11-side-k">
                        <svg className="s11-ico" width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="10" y="30" width="44" height="22" rx="4" /><path d="M32 8v24M22 20l10 12 10-12" /></svg>
                        <b>Para a mesa →</b><span className="s11-sidetx">O squad vai discutir este caminho.</span><span className="s11-key" style={keyStyle}>→</span>
                      </button>
                    </div>
                  )}

                  {view === 'end' && (
                    <div className="s11-end" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--sp-12)', padding: '12px 0 8px' }}>
                      <span style={{ ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.08em', color: toolColor }}>DECK REVISADO · {reviewed} DE {cards.length}</span>
                      <h3 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em' }}>{kept.length ? 'Caminhos que foram para a mesa' : 'Nenhum caminho foi para a mesa'}</h3>
                      <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-15)' }}>{kept.length} {kept.length === 1 ? 'caminho' : 'caminhos'} na mesa · {cards.length - kept.length} {cards.length - kept.length === 1 ? 'descartado' : 'descartados'}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--sp-16)', margin: '14px 0 8px' }}>
                        {kept.map((c) => <div key={c.id} style={{ width: 210, minHeight: 250, boxSizing: 'border-box', borderRadius: 'var(--r-18)', border: '2px solid var(--ink-900)', background: playTool?.bg ?? 'var(--paper)', color: 'var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', textAlign: 'left', boxShadow: '0 14px 30px rgba(0,0,0,0.45)' }}><span><span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, background: TAGBG[c.tag] ?? 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', padding: '2px 7px' }}>{c.tag}</span></span><b style={{ marginTop: 'auto', fontSize: 'var(--fs-18)', lineHeight: 1.15 }}>{c.title}</b><span style={{ ...mono, fontSize: 'var(--fs-11)', marginTop: 6 }}>PRÓXIMO PASSO</span><span style={{ fontSize: 'var(--fs-13)', fontWeight: 600, lineHeight: 1.35 }}>{c.nextStep}</span>{c.note && <span style={{ fontSize: 'var(--fs-12)', lineHeight: 1.35, overflowWrap: 'anywhere' }}>“{c.note}”{saves.drafts[c.id] && saves.drafts[c.id].error !== null && <b> · não salva</b>}</span>}</div>)}
                      </div>
                      <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--sp-10)' }}>
                        {canPlay && <Button variant="ghost" size="md" onClick={again} aria-disabled={busy} className="s11-btn">{busy ? 'Salvando…' : 'Revisar de novo'}</Button>}
                        <ButtonLink variant="accent" color="var(--paper)" size="md" href={mesa} aria-disabled={leaving || undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (!leaving) void toMesa(); }} className="s11-btn">{leaving ? 'Salvando…' : 'Ver na mesa da iniciativa →'}</ButtonLink>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {play && (
                <div className="s11-dock" aria-label="Cartas do deck">
                  <div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ ...mono, fontSize: 'var(--fs-11)', color: 'var(--ink-300)' }}>DESCARTADAS</span><b style={{ fontSize: 'var(--fs-22)' }}>{cards.filter((c) => c.decision === 'DISCARDED').length}</b></div>
                  <div role="tablist" aria-label="Cartas do deck" className="s11-minis">
                    {cards.map((c, i) => <button key={c.id} type="button" role="tab" aria-selected={current?.id === c.id && view === 'finding'} onClick={() => { setGrid(false); setOpenCard(c.id); }} title={c.title} aria-label={`Caminho ${i + 1}: ${c.decision === 'KEPT' ? 'na mesa' : c.decision === 'DISCARDED' ? 'descartado' : 'pendente'}`} className="s11-mini" style={{ background: c.decision === 'DISCARDED' ? 'var(--ink-300)' : c.decision === 'KEPT' ? 'var(--deck-agente)' : 'var(--paper)', opacity: c.decision === 'DISCARDED' ? 0.6 : 1 }}>{i + 1}</button>)}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ ...mono, fontSize: 'var(--fs-11)', color: 'var(--ink-300)' }}>NA MESA</span><b style={{ fontSize: 'var(--fs-22)' }}>{kept.length}</b></div>
                </div>
              )}
              <Button variant="ghost" size="md" onClick={close} style={{ alignSelf: 'flex-start', marginTop: 28 }}>Fechar e continuar depois</Button>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
