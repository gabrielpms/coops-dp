'use client';
import { AddCard, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { useLayoutEffect, useRef, useState } from 'react';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { AppHeader } from '@/components/ds/AppHeader';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { ECO_META, ECO_PILE, deckFoot, initial, stat, type EcoCycle } from '@/components/ecosystem/meta';
import { SectionHead, columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { ProductDeck } from '@/components/ecosystem/ProductDeck';
import { ECO_DECKS, isEcoDeck, type EcoCardView, type EcoProductView } from '@/lib/ecosystem';
import { consumeReturn, playDeckReturn } from '@/lib/motion/deckMotion';
import { pad2, plural } from '@/lib/format';
import type { EcoUser } from '../access';

export function ProdutoClient({ user, isManager, projectId, product, cycle, unseen }: {
  user: EcoUser; isManager: boolean; projectId: string; product: EcoProductView & { cards: EcoCardView[] }; cycle: EcoCycle; unseen: Record<string, { ids: string[]; latestTitle: string }>;
}) {
  const { go, refresh } = useCoopsRouter();
  const [editAt, setEditAt] = useState<number | null>(null);
  const base = `/p/${projectId}/ecossistema`;
  const off = ECO_DECKS.filter((d) => !product.decks.includes(d));
  const byDeck = (d: string) => product.cards.filter((c) => c.deck === d);
  // "O deck volta para o lugar": o banner do deck voa até a pilha dele, o número rola e aparece "N NOVAS".
  const pilesRef = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  useLayoutEffect(() => {
    if (played.current) return;
    played.current = true;
    const back = consumeReturn();
    const piles = [...(pilesRef.current?.querySelectorAll<HTMLElement>('[data-pile]') ?? [])];
    // no retorno a entrada em escada sai de cena: ela deslocaria a pilha onde o deck vai pousar
    if (back?.squadId === product.id) piles.forEach((p) => { p.style.animation = 'none'; });
    piles.forEach((pileEl) => {
      const deckId = pileEl.dataset.pile ?? '', frontEl = pileEl.querySelector<HTMLElement>('.coops-front');
      if (!isEcoDeck(deckId) || !frontEl) return;
      const u = unseen[deckId];
      playDeckReturn({ pileEl, frontEl, backLayerEl: pileEl.querySelector('.coops-b2'), countEl: pileEl.querySelector<HTMLElement>('[data-count]'), squadId: product.id, deckId, total: byDeck(deckId).length, unseen: u ? { count: u.ids.length, latestTitle: u.latestTitle } : null, back, siblings: piles.filter((x) => x !== pileEl) });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner back={{ href: base, label: 'Ecossistema' }} bg={ECO_PILE[product.color].bg} kicker={`PRODUTO · ${product.stage.toUpperCase()} · CICLO ${cycle.short}`} title={product.name} desc={product.tagline} icon={initial(product.name)}
          stats={[stat(product.cards.length, 'carta', 'cartas'), stat(product.decks.length, 'deck', 'decks')]} cta={isManager ? { label: 'Editar produto', onClick: () => setEditAt(0) } : null} locked="Só o manager edita" />
        <section aria-labelledby="eco-decks" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}>
          <SectionHead id="eco-decks" title="Decks do produto" hint={isManager ? 'Escolha um deck para ver e criar cartas' : 'Escolha um deck para ver as cartas'} />
          <div ref={pilesRef} style={gridStyle}>
            {product.decks.map((id) => { const m = ECO_META[id], cards = byDeck(id), n = cards.length, nw = unseen[id]?.ids.length ?? 0; return (
              <DeckPile key={id} id={id} href={`${base}/${product.id}/${id}`} aria={`Abrir o deck ${m.title}, ${n ? `${n} ${plural(n, 'carta', 'cartas')}` : 'vazio'}${nw ? ` · ${nw} ${plural(nw, 'carta nova', 'cartas novas')}` : ''}`} bg={m.bg} b1={m.b1} b2={m.b2} className={n ? '' : 'eco-empty'}>
                <CardTop big={pad2(n)} bigLabel={n ? plural(n, 'CARTA', 'CARTAS') : 'VAZIO'} icon={<EcoIcon name={id} stroke={n ? undefined : m.bg} />} />
                <CardKicker>{m.title.toUpperCase()}</CardKicker>
                <CardTitle>{m.sub}</CardTitle>
                <CardFoot dashed={!n}>{!n && !isManager ? 'Deck vazio' : deckFoot(id, cards)}</CardFoot>
              </DeckPile>); })}
            {isManager && off.length > 0 && <AddCard inPile title="Ligar deck" sub={`Desligados: ${off.map((d) => ECO_META[d].title).join(', ')}`} onClick={() => setEditAt(2)} />}
          </div>
        </section>
      </div>
      {editAt !== null && <ProductDeck projectId={projectId} editing={product} startAt={editAt} onClose={() => setEditAt(null)} onSaved={() => { setEditAt(null); refresh(); }} onRemoved={() => { setEditAt(null); go(base, { replace: true }); }} />}
    </div>
  );
}
