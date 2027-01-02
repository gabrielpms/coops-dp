'use client';
import { Fragment } from 'react';
import { Button } from '@/components/ds/Button';
import { FocusCard } from '@/components/ds/FocusCard';
import { FocusBar, FocusNav, useFocusNav } from '@/components/ds/FocusNav';
import { EcoIcon, ecoCardIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { ECO_RULES, type EcoCardView } from '@/lib/ecosystem';
import { DIRECTION_TEXT, ECO_META, cardFace, cycleName, goalProgress, type EcoCycle } from './meta';
import { Meter } from './parts';

/** rótulo que o desenho já diz e o leitor de tela precisa ouvir */
const soLeitor = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' } as const;

/** Carta em foco: valor, dados e descrição, tudo à vista (nada expande aqui dentro), e passagem pelas cartas do filtro (FocusNav). */
export function EcoFocus({ card, order, origin, productName, cycle, onHop, onEdit, onClose }: {
  card: EcoCardView; /** ids das cartas do filtro */ order: string[]; origin: DOMRect | null; productName: string; cycle: EcoCycle; onHop: (id: string) => void; onEdit: (() => void) | null; onClose: () => void;
}) {
  const m = ECO_META[card.deck], rule = ECO_RULES[card.deck], face = cardFace(card, cycle);
  const { pos, hop } = useFocusNav(card.id, order, onHop);
  const now = card.scoreNow ?? 0, target = card.scoreTarget ?? 0, gap = target - now;
  const progress = card.deck === 'indicadores' ? goalProgress(card.value, card.target, card.direction) : null;
  // o que a pílula já diz (tipo, frequência, status, adoção) não se repete aqui
  const rows: [string, string][] = [];
  if (card.deck === 'experimentos') rows.push(['Métrica', card.value || 'Sem métrica definida']);
  if (rule.direction && card.direction) rows.push(['Melhora', DIRECTION_TEXT[card.direction]]);
  rows.push(['Produto', productName], ['Ciclo', card.cycle === cycle.id ? `${cycle.short} · semana ${cycle.week} de ${cycle.total}` : cycleName(card.cycle, cycle)]);
  const pills: [string, boolean][] = [...(card.kind ? [[card.kind.toUpperCase(), true] as [string, boolean]] : []), ...(face.tag ? [[face.tag, false] as [string, boolean]] : [])];
  return (
    <FocusCard origin={origin} bg={m.bg} ariaLabel={face.title} width={760} extraClass="coops-icdemo" onClose={onClose}>
      <div className="coops-fx-body eco-fx" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <FocusNav icon={<EcoIcon name={ecoCardIcon(card.deck, card.kind)} size={44} />} name={m.noun} count={order.length > 1 ? `${pos + 1} DE ${order.length}` : undefined} hop={hop} onClose={onClose} />
        <Fragment key={card.id}>
        <div className="eco-fx-hero">
          <div className="eco-fx-t">
            <h2 style={{ margin: 0, fontSize: 'clamp(22px, 5vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{face.title}</h2>
            {pills.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>{pills.map(([t, dark]) => <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', ...label(11), borderRadius: 'var(--r-pill)', padding: '6px 12px', background: dark ? 'var(--ink-900)' : 'color-mix(in srgb, var(--paper) 60%, transparent)', color: dark ? 'var(--paper)' : 'var(--ink-900)', border: '1.5px solid var(--ink-900)' }}><span aria-hidden="true" style={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />{t}</span>)}</div>}
          </div>
          {face.big && (
            <div className="eco-fx-v">
              <span style={soLeitor}>VALOR DE HOJE</span>
              <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--sp-8)' }}><span style={{ fontSize: face.big.length > 8 ? 'var(--fs-28)' : 'var(--fs-48)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1 }}>{face.big}</span><span style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{card.target ? `meta ${card.target}` : 'sem meta'}</span></span>
              {progress && progress.pct !== null && <span aria-hidden="true" style={{ display: 'block', height: 14, boxSizing: 'border-box', borderRadius: 'var(--r-pill)', border: '1.5px solid var(--ink-900)', overflow: 'hidden', background: 'color-mix(in srgb, var(--ink-900) 6%, transparent)' }}><span className="eco-prog" style={{ display: 'block', height: '100%', width: `${progress.pct}%`, background: 'var(--ink-900)', borderRadius: 'var(--r-pill)' }} /></span>}
              {progress?.text && <span style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{progress.text}</span>}
              {progress?.note && <span style={{ fontSize: 'var(--fs-13)' }}>{progress.note}</span>}
              {rule.direction && !card.direction && card.target && onEdit && <span style={{ fontSize: 'var(--fs-13)' }}>Diga se ele melhora subindo ou caindo em Editar carta.</span>}
            </div>
          )}
          {rule.score && <div className="eco-fx-v"><span style={soLeitor}>HOJE E ALVO · DE 1 A 5</span><Meter big now={now} target={target} /><span style={{ fontSize: 'var(--fs-14)' }}>Hoje {now} · alvo {target}{gap > 0 ? ` · ${gap > 1 ? `faltam ${gap} pontos` : 'falta 1 ponto'}` : ''}</span></div>}
        </div>
        <dl className="eco-fx-dados">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="eco-fx-desc">
          <span style={label(11, '0')}>{m.dLabel}</span>
          <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{card.description || 'Sem descrição ainda.'}</p>
        </div>
        </Fragment>
      </div>
      {onEdit && <FocusBar><Button size="md" onClick={onEdit} className="eco-fx-edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>Editar carta</Button></FocusBar>}
    </FocusCard>
  );
}
