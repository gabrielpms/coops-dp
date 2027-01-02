'use client';
import { AddCard, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { TextArea } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Spinner } from '@/components/ds/ScreenLoader';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { EventTypeIcon } from '@/components/ds/icons/EventTypeIcon';
import { CelebrationStage } from '@/components/person/CelebrationStage';
import { BannerEvents } from '@/components/ds/icons/BannerIcons';
import { ESTADO_LABEL, EventDeck, type EventDraft, type EventKind } from '@/components/person/EventDeck';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { label } from '@/components/ds/tokens';
import { EVENT_TYPE_LABEL } from '@/lib/validation';
import type { Retomada, Retomado } from '@/lib/checkin';
import { MONTHS, MONTHS_LONG, firstName } from '@/lib/format';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import { request } from '@/components/net/request';

type Type = EventKind | 'ENTREGA';
export type EventView = { id: string; type: Type; title: string; date: string; data: Record<string, any>; archived: boolean; mine: boolean; /** feedback que a própria pessoa registrou: quem ("você" ou o nome) */ selfRecorded: string | null; author: string; comments: { id: string; authorName: string; text: string; createdAt: string }[] };
const COLOR: Record<Type, string> = { CHECKIN: 'var(--lilac-300)', FEEDBACK: 'var(--paper)', ENTREGA: 'var(--deck-agente)', PROMOCAO: 'var(--deck-promocao)', MERITO: 'var(--deck-brain)', MUDANCA_TIME: 'var(--deck-agente)' };
const HINT: Record<EventKind, string> = { CHECKIN: 'Conversa 1:1 com resumo, pedidos e combinados.', FEEDBACK: 'O que alguém disse sobre o trabalho, com anexos.', PROMOCAO: 'Mudança de cargo ou de nível.', MERITO: 'Reconhecimento por algo que fez diferença.', MUDANCA_TIME: 'Saída de um squad e chegada em outro.' };
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS_LONG[m - 1]} de ${y}`; };
/** Quem registrou vem antes: o autor é texto livre, e a carta corta o que não cabe. */
const feedbackAuthor = (e: EventView) => `${e.selfRecorded ? `Registrado por ${e.selfRecorded} · ` : ''}${e.data.autor || 'Sem autor'}`;
const LS = 'coops.filter.eventos';

export function EventosClient({ user, person, leaderAvatar, projectId, isOwn, isManager, events, drafts, retomada }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null; invited: boolean }; /** avatar do líder da pessoa (sem líder, o dela mesma) */ leaderAvatar: AvatarConfig | null; projectId: string; isOwn: boolean; isManager: boolean; events: EventView[]; drafts: Record<string, EventDraft | null>; /** o que o último check-in deixou em aberto (só para o manager) */ retomada: Retomada | null;
}) {
  const { refresh, pending } = useCoopsRouter();
  const [filter, setFilter] = useState<string>('todos');
  const [sheet, setSheet] = useState<{ k: 'pick' } | { k: 'new'; kind: EventKind } | null>(null);
  const [focus, setFocus] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const [dr, setDr] = useState(drafts);
  const [com, setCom] = useState(''); const [comBusy, setComBusy] = useState(false); const [comErr, setComErr] = useState('');
  const [comOpen, setComOpen] = useState(false);
  const [local, setLocal] = useState<Record<string, EventView['comments']>>({});
  // os comentários publicados aqui ficam até os dados do servidor trazerem cada um deles
  const commentsOf = (e: EventView) => [...e.comments, ...(local[e.id] ?? []).filter((c) => !e.comments.some((x) => x.id === c.id))];
  const lastEl = useRef<HTMLElement | null>(null);
  const fn = firstName(person.name);
  useEffect(() => { try { const v = localStorage.getItem(LS); if (v) setFilter(v); } catch {} }, []);
  const pick = (f: string) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const active = events.filter((e) => !e.archived), archived = events.filter((e) => e.archived);
  const base = filter === 'arquivados' ? archived : filter === 'todos' ? active : active.filter((e) => e.type === filter);
  const { gridRef, capture } = useDeckEntry(base.map((e) => e.id));
  const types: [string, string, number][] = [['todos', 'Todos', active.length], ...(['CHECKIN', 'FEEDBACK', 'ENTREGA', 'PROMOCAO', 'MERITO', 'MUDANCA_TIME'] as Type[]).map((t) => [t, EVENT_TYPE_LABEL[t], active.filter((e) => e.type === t).length] as [string, string, number])];
  if (archived.length) types.push(['arquivados', 'Arquivados', archived.length]);
  const cur = focus ? events.find((e) => e.id === focus.id) : null;
  const canNew = isManager || isOwn;
  const open = () => (isManager ? setSheet({ k: 'pick' }) : setSheet({ k: 'new', kind: 'FEEDBACK' }));
  // o perfil chega com ?novo=1 (escolher o tipo) ou ?novo=checkin (as perguntas); o endereço é limpo para não reabrir ao atualizar
  useEffect(() => {
    const novo = new URLSearchParams(window.location.search).get('novo'); if (novo === null) return;
    window.history.replaceState(null, '', window.location.pathname);
    if (novo === '1' && canNew) open(); else if (novo === 'checkin' && isManager) setSheet({ k: 'new', kind: 'CHECKIN' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const archive = async (e: EventView, archivedFlag: boolean) => { await fetch(`/api/people/${person.id}/events/${e.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ archived: archivedFlag }) }); setFocus(null); refresh(); };
  const publish = async (e: EventView) => {
    if (!com.trim()) { setComErr('Escreva o comentário para publicar.'); return; }
    setComBusy(true); setComErr('');
    try { const r = await request(`/api/people/${person.id}/events/${e.id}/comments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: com.trim() }) }); const d = await r.json(); if (!r.ok) { setComErr(d.error ?? 'Não deu para publicar.'); return; } setLocal((l) => ({ ...l, [e.id]: [...(l[e.id] ?? []), d.comment] })); setCom(''); }
    catch { setComErr('Sem conexão. Tente de novo.'); } finally { setComBusy(false); }
  };
  const list = (title: string, items?: string[]) => items && items.length > 0 ? <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={label(11)}>{title} · {items.length}</span>{items.map((t, i) => <span key={i} style={{ fontSize: 'var(--fs-14)', overflowWrap: 'anywhere' }}>{i + 1}. {t}</span>)}</div> : null;

  const retomados = (itens?: Retomado[]) => itens && itens.length > 0 ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
      <span style={label(11)}>RETOMADO DO ÚLTIMO CHECK-IN · {itens.filter((it) => it.estado === 'FEITO').length} DE {itens.length} FEITOS</span>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        {itens.map((it, i) => <li key={i} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--sp-4)', fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><span style={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>{it.texto}</span><b style={{ flex: 'none', fontSize: 'var(--fs-13)' }}>{ESTADO_LABEL[it.estado]}</b></li>)}
      </ul>
    </div>
  ) : null;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--lilac-300)" icon={<BannerEvents />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} parado={person.invited} tileBg="var(--lilac-500)" tileHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title="Registros" desc={isOwn ? 'Check-ins, feedbacks, entregas, promoções e méritos do seu caminho.' : `O caminho de ${fn}: check-ins, feedbacks, entregas, promoções e méritos.`} cta={canNew ? { label: '+ Registro', onClick: open } : null} />
        <div role="tablist" aria-label="Filtrar registros" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {types.map(([f, t, n]) => { const on = filter === f; return <FilterPill key={f} on={on} onClick={() => pick(f)}>{t} · {n}</FilterPill>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-28)' }}>
          {base.map((e) => (
            <DeckPile key={e.id} cardId={e.id} bg={e.archived ? 'var(--ink-300)' : COLOR[e.type]} frontClass={e.type === 'PROMOCAO' ? 'ev-promo' : ''} aria={`Abrir o registro ${e.title}`} onClick={(ev) => { lastEl.current = ev.currentTarget; setCom(''); setComErr(''); setComOpen(false); setFocus({ id: e.id, rect: ev.currentTarget.getBoundingClientRect() }); }}>
              <CardTop icon={<EventTypeIcon type={e.type} />} big={e.date.slice(8, 10)} bigLabel={MONTHS[Number(e.date.slice(5, 7)) - 1]} />
              <CardKicker>REGISTROS · {EVENT_TYPE_LABEL[e.type].toUpperCase()}{e.archived ? ' · ARQUIVADO' : ''}</CardKicker>
              <CardTitle>{e.title}</CardTitle>
              <CardFoot>{e.type === 'FEEDBACK' ? feedbackAuthor(e) : e.type === 'ENTREGA' ? 'Registrada em Entregas' : `${commentsOf(e).length} comentário(s)`}</CardFoot>
            </DeckPile>
          ))}
          {canNew && filter !== 'arquivados' && <AddCard inPile title={events.length ? 'Novo registro' : 'Fazer o primeiro registro'} sub={isManager ? 'Check-in, feedback, promoção, mérito ou mudança' : 'Registre um feedback que recebeu'} onClick={open} />}
        </div>
        {base.length === 0 && !canNew && <p style={{ margin: 0, color: 'var(--ink-300)' }}>Nenhum registro ainda.</p>}
      </div>

      {sheet?.k === 'pick' && (
        <BottomSheet tag="DECK DE REGISTROS · NOVO REGISTRO" title="Que tipo de registro você quer fazer?" sub={null} onClose={() => setSheet(null)}>
          <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Escolha uma carta. Depois vêm as perguntas, uma por carta.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--sp-12)' }}>
            {(['CHECKIN', 'FEEDBACK', 'PROMOCAO', 'MERITO', 'MUDANCA_TIME'] as EventKind[]).map((k) => <button key={k} type="button" onClick={() => setSheet({ k: 'new', kind: k })} className="coops-card ev-opt" style={{ fontFamily: 'inherit', textAlign: 'left', minHeight: 140, borderRadius: 'var(--r-18)', background: COLOR[k], color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer' }}><EventTypeIcon type={k} /><span style={{ fontSize: 'var(--fs-20)', fontWeight: 700 }}>{EVENT_TYPE_LABEL[k]}</span><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4 }}>{HINT[k]}</span></button>)}
          </div>
        </BottomSheet>
      )}
      {sheet?.k === 'new' && <EventDeck key={sheet.kind} personId={person.id} personName={isOwn ? 'você' : fn} kind={sheet.kind} retomada={retomada} onStale={refresh} refreshing={pending} draft={dr[sheet.kind]} onDraftChange={(d) => setDr((x) => ({ ...x, [sheet.kind]: d }))} onChangeType={() => (isManager ? setSheet({ k: 'pick' }) : setSheet(null))} onClose={() => setSheet(null)} onSaved={() => { capture(); setSheet(null); refresh(); }} />}

      {cur && focus && (
        <FocusCard origin={focus.rect} bg={cur.archived ? 'var(--ink-300)' : COLOR[cur.type]} ariaLabel={cur.title} extraClass={cur.type === 'PROMOCAO' ? 'ev-promo' : undefined} onClose={() => { setFocus(null); lastEl.current?.focus?.(); }}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
            <span style={label(11, '0.08em')}>DECK DE REGISTROS › {EVENT_TYPE_LABEL[cur.type].toUpperCase()} · {cur.date.slice(8, 10)} {MONTHS[Number(cur.date.slice(5, 7)) - 1]}</span>
            <FocusClose onClick={() => { setFocus(null); lastEl.current?.focus?.(); }} />
          </div>
          <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{cur.title}</h2>
          {(cur.type === 'PROMOCAO' || cur.type === 'MERITO') && <CelebrationStage kind={cur.type} person={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} other={{ ...DEFAULT_AVATAR_CFG, ...(leaderAvatar ?? person.avatar ?? {}) }} />}
          <span style={{ fontSize: 'var(--fs-13)' }}>{longDate(cur.date)}</span>
          {cur.data.body && <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{cur.type === 'CHECKIN' ? <><b style={label(11)}>RESUMO DA CONVERSA</b><br /></> : null}{cur.data.body}</p>}
          {(cur.type === 'PROMOCAO' || cur.type === 'MUDANCA_TIME') && (cur.data.de || cur.data.para) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)', fontSize: 'var(--fs-14)' }}><span><b style={label(11)}>DE </b>{cur.data.de || '—'}</span><span><b style={label(11)}>PARA </b>{cur.data.para || '—'}</span></div>}
          {cur.data.msg && <blockquote style={{ margin: 0, borderLeft: '3px solid var(--ink-900)', paddingLeft: 12, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{cur.data.msg}</blockquote>}
          {cur.type === 'FEEDBACK' && <><span style={{ fontSize: 'var(--fs-14)' }}><b style={label(11)}>AUTOR DO FEEDBACK </b>{cur.data.autor || 'Sem autor'}{cur.selfRecorded && ` · registrado por ${cur.selfRecorded}`}</span>{(cur.data.anexos?.length ?? 0) > 0 ? <div style={{ display: 'flex', flexDirection: 'column' }}><span style={label(11)}>ANEXOS · {cur.data.anexos.length}</span>{cur.data.anexos.map((a: string) => /^https?:\/\//i.test(a) || /\./.test(a) ? <a key={a} href={/^https?:\/\//i.test(a) ? a : `https://${a}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontWeight: 600, fontSize: 'var(--fs-14)', minHeight: 44, minWidth: 44, display: 'inline-flex', alignItems: 'center', wordBreak: 'break-all' }}>{a} ↗</a> : <span key={a} style={{ fontSize: 'var(--fs-14)' }}>{a}</span>)}</div> : <span style={{ fontSize: 'var(--fs-13)' }}>Nenhum anexo neste feedback.</span>}</>}
          {cur.type === 'CHECKIN' && <>{retomados(cur.data.retomados)}{list('PEDIDOS', cur.data.pedidos)}{list('NO RADAR', cur.data.radar)}{list('COMBINADOS', cur.data.combinados)}{list('PARA O PRÓXIMO ENCONTRO', cur.data.proximo)}</>}
          {cur.author && !cur.selfRecorded && <div style={{ fontSize: 'var(--fs-13)', borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)', paddingTop: 10 }}><span style={{ color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>Registrado por </span>{cur.author}</div>}
          {cur.type === 'ENTREGA' ? <CoopsLink href={`/p/${projectId}/pessoas/${person.id}/entregas`} style={{ color: 'var(--ink-900)', fontWeight: 600, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Ver no deck de Entregas →</CoopsLink> : (
            <div style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
              <button type="button" className="ev-com-tg" onClick={() => setComOpen((o) => !o)} aria-expanded={comOpen} style={{ fontFamily: 'inherit', color: 'var(--ink-900)', background: 'transparent', border: 0, padding: '4px 0', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-12)', cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-10)' }}><svg className="ev-com-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /><path className="ev-com-dots" d="M9 10.5h.01M12 10.5h.01M15 10.5h.01" /></svg><span style={{ ...label(11, '0.06em') }}>COMENTÁRIOS · {commentsOf(cur).length}</span></span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', fontSize: 'var(--fs-14)', fontWeight: 600, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '6px 12px' }}>{comOpen ? 'Fechar' : 'Comentar'}<svg className="ev-com-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${comOpen ? 180 : 0}deg)`, transition: 'transform 240ms ease' }}><path d="M6 9l6 6 6-6" /></svg></span>
              </button>
              {/* os comentários ficam sempre à vista; só o campo de novo comentário abre e fecha */}
              {commentsOf(cur).length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
  {commentsOf(cur).map((c) => <div key={c.id} style={{ borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '8px 12px' }}><span style={{ fontSize: 'var(--fs-12)' }}><b>{c.authorName}</b> · {longDate(c.createdAt.slice(0, 10))}</span><br /><span style={{ fontSize: 'var(--fs-14)' }}>{c.text}</span></div>)}
              </div>}
              {comOpen && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', animation: 'evComIn 280ms cubic-bezier(.22,1,.36,1) both' }}>
  <TextArea compact aria-label="Adicionar comentário" value={com} onChange={(e) => { setCom(e.target.value); setComErr(''); }} placeholder="Adicionar comentário" style={{ minHeight: 70 }} />
  {comErr && <span role="alert" style={{ fontSize: 'var(--fs-13)', fontWeight: 600 }}>{comErr}</span>}
              </div>}
              <div className="coops-fx-foot" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', paddingTop: 14, paddingBottom: 16 }}>
                {comOpen && <Button variant="dark" size="compact" disabled={comBusy} onClick={() => publish(cur)} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)' }}>{comBusy && <Spinner />}Publicar</Button>}
                {(isManager || cur.mine) && (cur.archived ? <Button variant="outline" size="compact" onClick={() => archive(cur, false)}>Desarquivar</Button> : <Button variant="outline" size="compact" onClick={() => archive(cur, true)}>Arquivar</Button>)}
              </div>
            </div>
          )}
          </div>
        </FocusCard>
      )}
    </div>
  );
}
