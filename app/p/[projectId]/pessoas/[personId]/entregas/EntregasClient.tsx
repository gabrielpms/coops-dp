'use client';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { DeliveryDeck, type DeliveryDraft, type DeliveryView } from '@/components/person/DeliveryDeck';
import { DiRocket } from '@/components/ds/icons/PersonDeckIcons';
import { BannerDelivery, DeliveryCardIcon } from '@/components/ds/icons/BannerIcons';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label } from '@/components/ds/tokens';
import { MONTHS, STATUS_LABEL, STATUS_LONG, firstName, plural } from '@/lib/format';
import { hostOf } from '@/lib/validation';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Filter = 'todas' | 'ENTREGUE' | 'EM_ANDAMENTO' | 'PAUSADA';
const FILTERS: [Filter, string][] = [['todas', 'Todas'], ['ENTREGUE', 'Entregues'], ['EM_ANDAMENTO', 'Em andamento'], ['PAUSADA', 'Pausadas']];
const LS = 'coops.filter.entregas';

export function EntregasClient({ user, person, projectId, isOwn, initiatives, deliveries, draft: d0 }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null; squad: string };
  projectId: string; isOwn: boolean; initiatives: { id: string; title: string }[]; deliveries: DeliveryView[]; draft: DeliveryDraft | null;
}) {
  const { refresh } = useCoopsRouter();
  const [filter, setFilter] = useState<Filter>('todas');
  const [focus, setFocus] = useState<{ d: DeliveryView; rect: DOMRect | null } | null>(null);
  const [deck, setDeck] = useState<{ editing: DeliveryView | null } | null>(null);
  const [draft, setDraft] = useState(d0);
  const [impOpen, setImpOpen] = useState(false);
  const [impact, setImpact] = useState('');
  const [impactErr, setImpactErr] = useState(false);
  const fn = firstName(person.name);
  const last = useRef<HTMLElement | null>(null);
  useEffect(() => { try { const v = localStorage.getItem(LS) as Filter | null; if (v && FILTERS.some(([f]) => f === v)) setFilter(v); } catch {} }, []);
  const pick = (f: Filter) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const count = (f: Filter) => (f === 'todas' ? deliveries.length : deliveries.filter((d) => d.status === f).length);
  const shown = filter === 'todas' ? deliveries : deliveries.filter((d) => d.status === filter);
  const { gridRef, capture } = useDeckEntry(shown.map((d) => d.id));
  const done = () => { if (!deck?.editing) capture(); setDeck(null); refresh(); };
  const open = (d: DeliveryView, el: HTMLElement) => { last.current = el; setImpOpen(false); setImpact(''); setImpactErr(false); setFocus({ d, rect: el.getBoundingClientRect() }); };
  const saveImpact = async () => {
    if (!focus) return;
    if (!impact.trim()) { setImpactErr(true); return; }
    const r = await fetch(`/api/people/${person.id}/deliveries/${focus.d.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ impact: impact.trim() }) });
    if (r.ok) { setFocus({ ...focus, d: { ...focus.d, impact: impact.trim() } }); setImpOpen(false); refresh(); }
  };
  const cur = focus?.d;
  const [, m, day] = (cur?.date ?? '0000-01-01').split('-');

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-agente)" icon={<BannerDelivery />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} avatarBg="#5FC4A6" avatarCrown avatarHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title={isOwn ? 'Suas entregas' : `Entregas ${fn.endsWith('a') ? 'da' : 'do'} ${fn}`} desc={isOwn ? 'O que você entregou nas iniciativas do squad, com o impacto de cada entrega.' : `O que ${fn} entregou nas iniciativas do squad, com o impacto de cada entrega.`}
          cta={isOwn ? { label: '+ Nova entrega', onClick: () => setDeck({ editing: null }) } : null} />
        <div role="tablist" aria-label="Filtrar entregas" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {FILTERS.map(([f, text]) => { const on = filter === f; return <button key={f} type="button" role="tab" aria-selected={on} onClick={() => pick(f)} style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 'var(--fs-14)', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--paper)' : 'transparent', border: on ? 0 : '1px solid var(--ink-400)', borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{text} · {count(f)}</button>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {shown.map((d) => (
            <button key={d.id} data-card-id={d.id} type="button" className="coops-card" aria-label={`Abrir a entrega ${d.title}`} onClick={(e) => open(d, e.currentTarget)}
              style={{ fontFamily: 'inherit', textAlign: 'left', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'var(--deck-agente)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', cursor: 'pointer', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                <DeliveryCardIcon />
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{d.date.slice(8, 10)}</span><span style={label(11, '0')}>{MONTHS[Number(d.date.slice(5, 7)) - 1]}</span></span>
              </span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>ENTREGA · {STATUS_LABEL[d.status]}</span>
              <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2 }}>{d.title}</span>
              {d.description && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{d.description}</span>}
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--fs-13)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>{d.initiativeTitle ?? 'Sem iniciativa'}</span>
            </button>
          ))}
          {isOwn && <button type="button" onClick={() => setDeck({ editing: null })} className="tw-add" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)' }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
            <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{deliveries.length ? 'Nova entrega' : 'Registrar a primeira entrega'}</span><span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)', textAlign: 'center' }}>Conte o que foi para o ar e o impacto</span>
          </button>}
        </div>
        {!isOwn && deliveries.length === 0 && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-16)' }}>{fn} ainda não registrou nenhuma entrega.</p>}
        {shown.length === 0 && deliveries.length > 0 && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-15)' }}>Nenhuma entrega neste filtro. Veja {plural(1, 'o filtro', 'os filtros')} acima.</p>}
      </div>

      {focus && cur && (
        <FocusCard origin={focus.rect} bg="var(--deck-agente)" ariaLabel={`Entrega ${cur.title}`} onClose={() => { setFocus(null); last.current?.focus?.(); }}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
              <span style={label(11, '0.08em')}>ENTREGAS {isOwn ? 'SUAS' : `DE ${fn.toUpperCase()}`} · {day} {MONTHS[Number(m) - 1]}</span>
              <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{cur.title}</h2>
            </div>
            <FocusClose onClick={() => { setFocus(null); last.current?.focus?.(); }} />
          </div>
          {cur.description && <p className="ent-desc" style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{cur.description}</p>}
          <div style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-8)' }}><span style={label(10)}>IMPACTO</span>{cur.impact && isOwn && !impOpen && <button type="button" onClick={() => { setImpact(cur.impact ?? ''); setImpactErr(false); setImpOpen(true); }} style={{ font: 'inherit', fontSize: 'var(--fs-13)', fontWeight: 600, color: 'var(--ink-900)', background: 'none', border: 0, padding: '4px 0', textDecoration: 'underline', cursor: 'pointer' }}>Editar</button>}</span>
            {cur.impact && !impOpen ? <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.45, fontWeight: 600 }}>{cur.impact}</span> : isOwn && !impOpen ? (
              <button type="button" className="imp-cta" onClick={() => setImpOpen(true)} style={{ fontFamily: 'inherit', textAlign: 'left', color: 'var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 70%, transparent)', border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-12)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', cursor: 'pointer' }}><span style={label(10)}>IMPACTO · PENDENTE</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>Já dá para ver o que mudou? Registre o número ou o sinal concreto.</span><span style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', fontSize: 'var(--fs-14)', fontWeight: 700, background: 'var(--ink-900)', color: 'var(--paper)', borderRadius: 'var(--r-10)', padding: '8px 12px' }}><svg className="imp-ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--paper)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 18l6-6 4 4 6-8" /><path d="M15 8h5v5" /></svg>Inserir impacto</span></button>
            ) : isOwn ? (<>
              <span style={{ fontSize: 'var(--fs-13)', fontWeight: 600 }}>Impacto pendente</span>
              <textarea aria-label="Impacto da entrega" value={impact} onChange={(e) => { setImpact(e.target.value); setImpactErr(false); }} placeholder="O que mudou por causa dessa entrega?" style={{ fontFamily: 'inherit', fontSize: 'var(--fs-15)', borderRadius: 'var(--r-10)', border: '1.5px solid color-mix(in srgb, var(--ink-900) 30%, transparent)', background: 'var(--paper)', padding: '10px 12px', minHeight: 80, resize: 'vertical', boxSizing: 'border-box', width: '100%' }} />
              {impactErr && <span role="alert" style={{ fontSize: 'var(--fs-13)', fontWeight: 600 }}>Escreva o impacto para salvar.</span>}
              <button type="button" onClick={saveImpact} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: 0, borderRadius: 'var(--r-12)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>Salvar impacto</button>{impOpen && <button type="button" onClick={() => { setImpOpen(false); setImpact(''); setImpactErr(false); }} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--ink-900)', background: 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>Cancelar</button>}
            </>) : <span style={{ fontSize: 'var(--fs-14)' }}>Impacto pendente</span>}
          </div>
          <div style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>{isOwn ? 'SEU PAPEL' : `PAPEL ${fn.endsWith('a') ? 'DA' : 'DO'} ${fn.toUpperCase()}`}</span><span style={{ fontSize: 'var(--fs-15)' }}>{cur.role || 'Sem descrição'}</span></div>
          {cur.links.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={label(10)}>LINKS · {cur.links.length}</span>{cur.links.map((l) => <a key={l} href={/^https?:\/\//i.test(l) ? l : `https://${l}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontWeight: 600, fontSize: 'var(--fs-14)', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{hostOf(l)} ↗</a>)}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-12)', fontSize: 'var(--fs-13)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>
            {person.squad && <span><b>Squad </b>{person.squad}</span>}<span><b>Status </b>{STATUS_LONG[cur.status]}</span>
          </div>
          <span style={{ fontSize: 'var(--fs-13)' }}>{cur.initiativeTitle ? `Ligada à iniciativa “${cur.initiativeTitle}”` : 'Sem iniciativa ligada'}</span>
          <div className="coops-fx-foot" style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)', paddingTop: 16 }}>
            {cur.initiativeId ? <CoopsLink href={`/p/${projectId}/iniciativas/${cur.initiativeId}/mesa`} className="mesa-cta" style={{ flex: '1 1 180px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-8)', minHeight: 48, boxSizing: 'border-box', borderRadius: 'var(--r-12)', background: 'var(--ink-900)', color: 'var(--paper)', textDecoration: 'none', fontWeight: 600, fontSize: 'var(--fs-14)', padding: '0 14px' }}><svg className="mesa-cd" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M9 8h6M9 12h6" /></svg>Abrir mesa da iniciativa</CoopsLink> : <span style={{ flex: '1 1 180px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, fontSize: 'var(--fs-13)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>Sem iniciativa vinculada</span>}
            {isOwn && <button type="button" onClick={() => { const e = cur; setFocus(null); setDeck({ editing: e }); }} style={{ flex: '1 1 180px', fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--ink-900)', background: 'transparent', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 48, padding: '0 14px', cursor: 'pointer' }}>Editar entrega</button>}
          </div>
          </div>
        </FocusCard>
      )}
      {deck && <DeliveryDeck key={deck.editing?.id ?? 'new'} personId={person.id} editing={deck.editing} initiatives={initiatives} draft={draft} onDraftChange={setDraft} onClose={() => setDeck(null)} onSaved={done} />}
    </div>
  );
}
