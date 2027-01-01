'use client';
import { Button, ButtonLink } from '@/components/ds/Button';
import { LearningBody } from '@/components/initiative/LearningBody';
import { useEffect, useRef, type ReactNode } from 'react';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { EcoIcon, ecoCardIcon } from '@/components/ds/icons/EcosystemIcons';
import { LongText } from '@/components/ds/LongText';
import { label } from '@/components/ds/tokens';
import { ECO_RULES, type EcoCardView } from '@/lib/ecosystem';
import { DIRECTION_TEXT, ECO_META, cardFace, cycleLine, goalProgress, type EcoCycle } from './meta';
import { Meter } from './parts';

/** rótulo que o desenho já diz e o leitor de tela precisa ouvir */
const soLeitor = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' } as const;
const Hop = ({ off, onClick, aria, children }: { off: boolean; onClick: () => void; aria: string; children: ReactNode }) => (
  <Button variant="outline" size="md" aria-label={aria} aria-disabled={off} onClick={off ? undefined : onClick} style={{ cursor: off ? 'default' : 'pointer', opacity: off ? 0.35 : 1 }}>{children}</Button>
);

/** Carta em foco: detalhe, ficha e passagem pelas cartas do filtro. As setas do teclado também passam. */
export function EcoFocus({ card, all, order, origin, productName, mesa, cycle, onHop, onEdit, onClose }: {
  card: EcoCardView; /** cartas do deck */ all: EcoCardView[]; /** ids das cartas do filtro */ order: string[]; origin: DOMRect | null; productName: string; /** endereço da mesa, na carta que veio de uma iniciativa */ mesa: string | null; cycle: EcoCycle; onHop: (id: string) => void; onEdit: (() => void) | null; onClose: () => void;
}) {
  const m = ECO_META[card.deck], rule = ECO_RULES[card.deck], face = cardFace(card, cycle);
  const pos = order.indexOf(card.id);
  const hop = (d: number) => { const id = order[pos + d]; if (pos >= 0 && id) onHop(id); };
  const hopRef = useRef(hop); hopRef.current = hop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') hopRef.current(-1); if (e.key === 'ArrowRight') hopRef.current(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  // o Fechar passa pelo overlay do FocusCard, para a carta voltar ao lugar com a animação
  const close = () => { const ov = document.querySelector<HTMLButtonElement>('button.coops-overlay'); if (ov) ov.click(); else onClose(); };
  const now = card.scoreNow ?? 0, target = card.scoreTarget ?? 0, gap = target - now;
  const progress = card.deck === 'indicadores' ? goalProgress(card.value, card.target, card.direction) : null;
  const rows: [string, string][] = [];
  if (m.kL && card.kind) rows.push([m.kL, card.kind]);
  if (rule.direction && card.direction) rows.push(['MELHORA', DIRECTION_TEXT[card.direction]]);
  if (m.xL && card.level) rows.push([m.xL, card.level]);
  if (card.deck === 'features' && card.value) rows.push(['ADOÇÃO OU PRAZO', card.value]);
  if (card.deck === 'experimentos') rows.push(['MÉTRICA', card.value || 'Sem métrica definida']);
  rows.push(['PRODUTO', productName], ['CICLO', cycleLine(card.cycle, cycle)]);
  const pills: [string, boolean][] = [...(card.kind ? [[card.kind.toUpperCase(), true] as [string, boolean]] : []), ...(face.tag ? [[face.tag, false] as [string, boolean]] : [])];
  const count = `${m.title.toUpperCase()} › ${m.noun} ${all.findIndex((c) => c.id === card.id) + 1} DE ${all.length}`;
  return (
    <FocusCard origin={origin} bg={m.bg} ariaLabel={face.title} width={760} extraClass="coops-icdemo" onClose={onClose}>
      {card.origin ? <LearningBody key={card.id} learning={{ ...card.origin, name: card.title, text: card.description }} crumb={count} cycle={cycleLine(card.cycle, cycle)} note="Veio do encerramento da iniciativa. Para mudar o texto, reabra a iniciativa na mesa." onClose={close} /> : <div key={card.id} className="coops-fx-body eco-fx" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <div className="eco-fx-top">
          <EcoIcon name={ecoCardIcon(card.deck, card.kind)} size={44} />
          <span style={{ ...label(12, '0'), flex: 1, minWidth: 0, color: 'color-mix(in srgb, var(--ink-900) 72%, transparent)' }}>{count}</span>
          <FocusClose onClick={close} />
        </div>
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
        <div className="eco-fx-desc">
          <span style={label(11, '0')}>{m.dLabel}</span>
          <div style={{ fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{card.description ? <LongText lines={5} about={face.title}>{card.description}</LongText> : 'Sem descrição ainda.'}</div>
        </div>
        {/* aberta perto do fim, a ficha sobe acima do rodapé preso: o toque sempre mostra algo */}
        <details className="eco-fx-ficha" onToggle={(e) => { if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' }); }}>
          <summary>Ficha da carta<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary>
          <dl style={{ margin: 0 }}>
            {rows.map(([k, v], i) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 'var(--sp-12)', padding: '10px 0', borderTop: i ? '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' : 0 }}><dt style={{ ...label(11, '0'), flex: 'none' }}>{k}</dt><dd style={{ margin: 0, fontSize: 'var(--fs-15)', fontWeight: 600, textAlign: 'right' }}>{v}</dd></div>)}
          </dl>
        </details>
      </div>}
      {/* fora do bloco que troca com a carta: o foco do teclado continua em Anterior/Próxima */}
      <div className="coops-fx-foot" style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', alignItems: 'center', paddingTop: 6 }}>
        <Hop off={pos <= 0} onClick={() => hop(-1)} aria="Carta anterior">← Anterior</Hop>
        <span role="status" style={{ flex: '1 1 auto', textAlign: 'center', ...label(11, '0') }}>{pos + 1} DE {order.length}</span>
        <Hop off={pos >= order.length - 1} onClick={() => hop(1)} aria="Próxima carta">Próxima →</Hop>
        {mesa && <ButtonLink size="md" href={mesa} className="eco-fx-edit">Ver a mesa da iniciativa</ButtonLink>}
        {onEdit && <Button size="md" onClick={onEdit} className="eco-fx-edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>Editar carta</Button>}
      </div>
    </FocusCard>
  );
}
