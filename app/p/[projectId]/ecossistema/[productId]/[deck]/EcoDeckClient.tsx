'use client';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import { EcoIcon, ecoCardIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { ECO_META, cardFace, kindCounts, stat, type EcoCycle } from '@/components/ecosystem/meta';
import { AddTile, EcoBanner, EcoEmpty, Meter, clamp, columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { EcoCardDeck, type EcoCardDraft } from '@/components/ecosystem/EcoCardDeck';
import { EcoFocus } from '@/components/ecosystem/EcoFocus';
import type { EcoCardView, EcoDeckId } from '@/lib/ecosystem';
import { highlightUnseen, markNew, rememberReturn } from '@/lib/motion/deckMotion';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import type { EcoUser } from '../../access';

const ALL = 'Todas';

export function EcoDeckClient({ user, isManager, projectId, product, deck, cards: initial, cycle, unseenIds, draft: d0 }: {
  user: EcoUser; isManager: boolean; projectId: string; product: { id: string; name: string }; deck: EcoDeckId; cards: EcoCardView[]; cycle: EcoCycle; unseenIds: string[]; draft: EcoCardDraft | null;
}) {
  const m = ECO_META[deck];
  const { refresh } = useCoopsRouter();
  const [cards, setCards] = useState(initial);
  useEffect(() => setCards(initial), [initial]);
  const [filter, setFilter] = useState(ALL);
  const [focus, setFocus] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const [edit, setEdit] = useState<{ card: EcoCardView | null } | null>(null);
  const [draft, setDraft] = useState(d0);
  const [live, setLive] = useState('');
  const kinds = kindCounts(deck, cards);
  const on = kinds.some((k) => k.kind === filter) ? filter : ALL;
  const shown = on === ALL ? cards : cards.filter((c) => c.kind === on);
  const cur = focus ? cards.find((c) => c.id === focus.id) : null;

  // Movimento: a carta nova voa da sheet e pousa; no primeiro cadastro o banner só deixa o estado vazio quando ela pousa.
  const bannerRef = useRef<HTMLElement | null>(null);
  const { gridRef, capture } = useDeckEntry(shown.map((c) => c.id), cards.map((c) => c.id));
  const [holdEmpty, setHoldEmpty] = useState(false);
  const empty = !cards.length || holdEmpty;
  const banner = () => { const b = bannerRef.current; return { icon: b?.querySelector('.coops-dkban-ic'), layer1: b?.querySelector('[data-layer="1"]'), subtitle: b?.querySelector('[data-subtitle]'), stats: b?.querySelectorAll('[data-stat]') }; };
  const cardEl = (id: string) => gridRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`) ?? null;
  const saved = (card: EcoCardView) => {
    if (edit?.card) {
      setCards((l) => l.map((c) => (c.id === card.id ? card : c)));
      setLive(`Carta ${card.title} salva`);
      window.setTimeout(() => markNew(cardEl(card.id), 2500, 'SALVA'), 80);
    } else {
      if (!cards.length) { setHoldEmpty(true); window.setTimeout(() => setHoldEmpty(false), 4000); }
      capture(banner, () => setHoldEmpty(false));
      setCards((l) => [card, ...l]);
      setLive(`Carta ${card.title} criada em ${m.title}`);
    }
    setFilter(ALL); setEdit(null); refresh();
  };
  const removed = (id: string) => { setCards((l) => l.filter((c) => c.id !== id)); setLive('Carta removida'); setEdit(null); refresh(); };

  const seenOnce = useRef(false);
  useEffect(() => {
    if (seenOnce.current) return;
    seenOnce.current = true;
    if (unseenIds.length) window.setTimeout(() => highlightUnseen(gridRef.current, unseenIds), 450);
    fetch(`/api/products/${product.id}/decks/${deck}/seen`, { method: 'POST' }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const add = () => setEdit({ card: null });

  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`/p/${projectId}/ecossistema/${product.id}`} label={product.name} onNavigate={() => rememberReturn({ bannerEl: bannerRef.current, squadId: product.id, deckId: deck })} />
        <EcoBanner bannerRef={bannerRef} bg={m.bg} title={m.title} text={m.sub} icon={<EcoIcon name={deck} size={84} />} layers={empty ? 0 : cards.length >= 3 ? 2 : 1} empty={empty}
          stats={[stat(cards.length, 'carta', 'cartas'), [cycle.short, 'ciclo atual']]} action={isManager ? { label: `+ ${m.add}`, onClick: add } : null} />
        <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{live}</span>
        {kinds.length > 1 && <div role="group" aria-label="Filtrar cartas" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {[{ kind: ALL, n: cards.length }, ...kinds].map(({ kind, n }) => { const sel = kind === on; return <button key={kind} type="button" aria-pressed={sel} onClick={() => setFilter(kind)} style={{ fontFamily: 'inherit', fontWeight: sel ? 600 : 400, fontSize: 'var(--fs-14)', color: sel ? 'var(--ink-900)' : 'var(--paper)', background: sel ? 'var(--paper)' : 'transparent', border: `1px solid ${sel ? 'var(--paper)' : 'var(--ink-400)'}`, borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 16px', cursor: 'pointer' }}>{kind} · {n}</button>; })}
        </div>}
        <div ref={gridRef} style={gridStyle}>
          {shown.map((c) => { const f = cardFace(c, cycle); return (
            <button key={c.id} data-card-id={c.id} type="button" className="coops-card coops-enter" aria-label={`Ver ${m.noun.toLowerCase()}: ${c.title}`} onClick={(e) => setFocus({ id: c.id, rect: e.currentTarget.getBoundingClientRect() })}
              style={{ height: 340, minWidth: 0, fontFamily: 'inherit', textAlign: 'left', boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: m.bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', cursor: 'pointer', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
              <span style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-8)' }}>
                <EcoIcon name={ecoCardIcon(deck, c.kind)} />
                {f.big && <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}><span style={{ fontSize: f.big.length > 14 ? 'var(--fs-16)' : f.big.length > 6 ? 'var(--fs-22)' : 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em', ...clamp(2) }}>{f.big}</span><span style={{ ...label(11, '0'), marginTop: 6, ...clamp(2) }}>{f.bigLabel}</span></span>}
                {f.tag && <span style={{ ...label(10), fontWeight: 700, border: '1.5px dashed var(--ink-900)', borderRadius: f.tag.length > 22 ? 'var(--r-12)' : 'var(--r-pill)', padding: '3px 8px', textAlign: 'right', overflowWrap: 'anywhere' }}>{f.tag}</span>}
              </span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em'), lineHeight: 1.4 }}>{f.kicker}</span>
              <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, flex: 'none', ...clamp(3) }}>{f.title}</span>
              {c.description && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, flex: 'none', ...clamp(c.scoreNow || c.title.length > 60 ? 2 : 3) }}>{c.description}</span>}
              {c.scoreNow !== null && <Meter now={c.scoreNow} target={c.scoreTarget ?? 0} />}
              <span style={{ width: '100%', boxSizing: 'border-box', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4, ...clamp(1) }}>{f.foot}</span></span>
            </button>); })}
          {!cards.length && <EcoEmpty color={m.bg} icon={deck} kicker="DECK VAZIO" title={m.emptyTitle} text={isManager ? m.emptyText : 'Quando o manager do projeto registrar a primeira carta, ela aparece aqui.'} cta={isManager ? { label: m.emptyCta, onClick: add } : null} />}
          {isManager && cards.length > 0 && <AddTile title={m.add} sub={m.addSub} onClick={add} />}
        </div>
      </div>
      {cur && focus && <EcoFocus card={cur} all={cards} order={shown.map((c) => c.id)} origin={focus.rect} productName={product.name} cycle={cycle}
        onHop={(id) => setFocus({ id, rect: cardEl(id)?.getBoundingClientRect() ?? null })} onEdit={isManager ? () => { setFocus(null); setEdit({ card: cur }); } : null} onClose={() => setFocus(null)} />}
      {edit && <EcoCardDeck key={edit.card?.id ?? 'nova'} productId={product.id} deck={deck} editing={edit.card} cycle={cycle} draft={draft} onDraftChange={setDraft} onClose={() => setEdit(null)} onSaved={saved} onRemoved={removed} />}
    </div>
  );
}
