'use client';
import { useEffect, useState } from 'react';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { AppHeader } from '@/components/ds/AppHeader';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { ECO_META, ECO_PILE, betsInPlay, initial, stat, type EcoCycle } from '@/components/ecosystem/meta';
import { AddTile, EcoEmpty, EcoPile, SectionHead, clamp, columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { ProductDeck, type ProductDraft } from '@/components/ecosystem/ProductDeck';
import type { EcoCardView, EcoProductView } from '@/lib/ecosystem';
import { pad2, plural } from '@/lib/format';
import type { EcoUser } from './access';

export function EcossistemaClient({ user, isManager, project, cycle, products, draft: d0 }: {
  user: EcoUser; isManager: boolean; project: { id: string; name: string }; cycle: EcoCycle; products: (EcoProductView & { cards: EcoCardView[] })[]; draft: ProductDraft | null;
}) {
  const { refresh } = useCoopsRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(d0);
  // Produto novo: cai na lista quando os dados chegam; anel e selo ficam 4 s
  const [born, setBorn] = useState<string | null>(null);
  const [ring, setRing] = useState(true);
  const arrived = !!born && products.some((p) => p.id === born);
  useEffect(() => { if (!arrived) return; setRing(true); const t = window.setTimeout(() => setRing(false), 4000); return () => window.clearTimeout(t); }, [arrived, born]);
  const all = products.flatMap((p) => p.cards);
  const add = () => setOpen(true);
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-saude)" kicker={`${project.name.toUpperCase()} · CICLO ${cycle.short} · SEMANA ${cycle.week} DE ${cycle.total}`} title="Ecossistema" desc="Os produtos do projeto e o que move cada um: visão, desafios, apostas, recursos, indicadores e o que o time aprendeu no ciclo."
          stats={[stat(products.length, 'produto', 'produtos'), stat(all.length, 'carta', 'cartas'), stat(betsInPlay(all), 'aposta em jogo', 'apostas em jogo')]} icon={<EcoIcon name="eco" size={84} />} cta={isManager ? { label: '+ Produto', onClick: add } : null} locked="Só o manager edita" />
        <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{arrived ? `Produto ${products.find((p) => p.id === born)?.name} criado` : ''}</span>
        <section aria-labelledby="eco-prods" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}>
          <SectionHead id="eco-prods" title="Produtos" hint={products.length ? 'Cada produto é uma pilha de decks. Escolha um para abrir.' : 'Cada produto é uma pilha de decks.'} />
          <div style={gridStyle}>
            {products.map((p) => { const n = p.cards.length, isNew = p.id === born; return (
              <EcoPile key={p.id} id={p.id} href={`/p/${project.id}/ecossistema/${p.id}`} aria={`Abrir o produto ${p.name}, ${n} ${plural(n, 'carta', 'cartas')}`} colors={ECO_PILE[p.color]} className={isNew ? `eco-born${ring ? ' coops-ringed' : ''}` : ''} badge={isNew && ring ? 'NOVO PRODUTO' : undefined}
                count={pad2(n)} countLabel={plural(n, 'CARTA', 'CARTAS')} foot={p.tagline || 'Sem frase ainda.'}
                corner={<span aria-hidden="true" style={{ width: 56, height: 56, boxSizing: 'border-box', borderRadius: 'var(--r-18)', border: '2px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.04em' }}>{initial(p.name)}</span>}>
                <span aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 16px)', gap: 'var(--sp-6)', marginTop: 8 }}>{p.decks.map((id) => { const has = p.cards.some((c) => c.deck === id); return <span key={id} className="eco-dot" style={{ width: 16, height: 16, boxSizing: 'border-box', borderRadius: 'var(--r-5)', background: has ? ECO_META[id].bg : 'transparent', border: `1.5px ${has ? 'solid' : 'dashed'} var(--ink-900)` }} />; })}</span>
                <span style={{ ...label(11, '0.08em'), marginTop: 'auto' }}>PRODUTO · {p.stage.toUpperCase()}</span>
                <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, ...clamp(3) }}>{p.name}</span>
              </EcoPile>); })}
            {isManager && products.length > 0 && <AddTile title="Novo produto" sub="Cadastre o produto e escolha os decks que ele vai ter" onClick={add} height={340} marginTop={24} />}
            {!products.length && <EcoEmpty color="var(--deck-saude)" icon="eco" kicker="NENHUM PRODUTO" title="O ecossistema ainda está vazio"
              text={isManager ? 'Cadastre o primeiro produto e escolha os decks que ele vai ter: visão, desafios, apostas, indicadores e o que mais o time acompanha.' : 'Ainda não há produtos neste projeto. Quando o manager cadastrar o primeiro, ele aparece aqui.'}
              cta={isManager ? { label: 'Cadastrar o primeiro produto', onClick: add } : null} />}
          </div>
        </section>
      </div>
      {open && <ProductDeck projectId={project.id} draft={draft} onDraftChange={setDraft} onClose={() => setOpen(false)} onSaved={(id) => { setOpen(false); setBorn(id); refresh(); }} />}
    </div>
  );
}
