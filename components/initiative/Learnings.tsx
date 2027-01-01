'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@/components/ds/Button';
import { FocusCard } from '@/components/ds/FocusCard';
import { label } from '@/components/ds/tokens';
import { cycleLine, type EcoCycle } from '@/components/ecosystem/meta';
import { cycleOf, cycleRange } from '@/lib/cycles';
import type { EcoChoice } from '@/lib/ecosystem';
import { plural } from '@/lib/format';
import { LearningBody } from './LearningBody';
import { OUTCOMES } from './outcomes';

type Open = (i: number, from: DOMRect) => void;

/** Os aprendizados mais recentes do produto, na pergunta do problema: dois, ou um em tela estreita (.ini-learn em styles/motion.css). */
export function Learnings({ product, onOpen }: { product: EcoChoice; onOpen: Open }) {
  const l = product.learnings, n = l.length;
  if (!n) return null;
  return (
    <div className="ini-learn">
      <span style={{ ...label(), lineHeight: 1.4, overflowWrap: 'anywhere' }}>{n} {plural(n, 'APRENDIZADO', 'APRENDIZADOS')} EM {product.name.toUpperCase()}</span>
      {l.slice(0, 2).map((x, i) => (
        <button key={x.initiativeId} type="button" aria-haspopup="dialog" className="ini-learn-item" onClick={(e) => onOpen(i, e.currentTarget.getBoundingClientRect())}>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
            <span className="ds-clamp" style={{ ['--lines' as string]: 2, fontSize: 'var(--fs-14)', lineHeight: 1.4 } as CSSProperties}>{x.text}</span>
            <span style={{ ...label(11, '0.04em'), lineHeight: 1.4, overflowWrap: 'anywhere' }}>{x.name.toUpperCase()} · {OUTCOMES[x.outcome].toUpperCase()}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M7 17 17 7M9 7h8v8" /></svg>
        </button>
      ))}
      {n > 1 && <Button variant="outline" size="sm" aria-haspopup="dialog" className={n === 2 ? 'ini-learn-both' : undefined} onClick={(e) => onOpen(0, e.currentTarget.getBoundingClientRect())} style={{ alignSelf: 'flex-start' }}>{n === 2 ? 'Ler os dois' : `Ler todos os ${n}`}</Button>}
    </div>
  );
}

/** Um aprendizado em foco, por cima da folha de criar ou editar. Fica fora dela: as cartas do deck têm `transform`. */
function LearningFocus({ product, start, origin, cycle, onClose }: { product: EcoChoice; start: number; origin: DOMRect; cycle: EcoCycle; onClose: () => void }) {
  const [i, setI] = useState(start);
  const l = product.learnings, x = l[i];
  const box = useRef<HTMLDivElement>(null);
  const hop = (d: number) => { if (l[i + d]) setI(i + d); };
  const hopRef = useRef(hop); hopRef.current = hop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') hopRef.current(-1); if (e.key === 'ArrowRight') hopRef.current(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  // ao passar, o seguinte abre do topo, como nas cartas do Ecossistema
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = box.current?.querySelector<HTMLElement>('.coops-focus');
    if (!el) return;
    el.scrollTop = 0;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [i]);
  if (!x) return null;
  // o ciclo sai da data em UTC, como no servidor, para ser o mesmo da carta em Insights
  const at = cycleOf(new Date(x.closedAt.slice(0, 19)), cycleRange(cycle.id)?.months);
  const side = (d: -1 | 1, text: string, aria: string) => { const off = !l[i + d]; return <Button variant="outline" size="md" aria-label={aria} aria-disabled={off} onClick={() => hop(d)} style={{ cursor: off ? 'default' : 'pointer', opacity: off ? 0.35 : 1 }}>{text}</Button>; };
  return (
    <div ref={box} style={{ position: 'relative', zIndex: 110 }}>
      <FocusCard origin={origin} bg="var(--paper)" ariaLabel={x.name} width={760} extraClass="coops-icdemo" onClose={onClose}>
        {/* o Fechar passa pelo fundo desta carta, para ela voltar ao lugar com a animação */}
        <LearningBody key={x.initiativeId} learning={x} crumb={`${product.name.toUpperCase()} › APRENDIZADO`} cycle={cycleLine(at, cycle)} onClose={() => box.current?.querySelector<HTMLButtonElement>('button.coops-overlay')?.click()} />
        {l.length > 1 && (
          <div className="coops-fx-foot" style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', alignItems: 'center', paddingTop: 6 }}>
            {side(-1, '← Anterior', 'Aprendizado anterior')}
            <span role="status" style={{ flex: '1 1 auto', textAlign: 'center', ...label(11, '0') }}>{i + 1} DE {l.length}</span>
            {side(1, 'Próxima →', 'Próximo aprendizado')}
          </div>
        )}
      </FocusCard>
    </div>
  );
}

/** O aprendizado aberto: `open` vai nos gatilhos, `card` vai ao lado da folha. */
export function useLearningFocus(product: EcoChoice | null, cycle: EcoCycle) {
  const [at, setAt] = useState<{ i: number; from: DOMRect } | null>(null);
  const open: Open = (i, from) => setAt({ i, from });
  return { open, card: at && product ? <LearningFocus product={product} start={at.i} origin={at.from} cycle={cycle} onClose={() => setAt(null)} /> : null };
}
