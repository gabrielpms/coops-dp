import type { ReactNode } from 'react';
import { FocusClose } from '@/components/ds/FocusCard';
import { InitiativeIcon } from '@/components/ds/icons/InitiativeIcon';
import { label } from '@/components/ds/tokens';
import type { EcoLearning } from '@/lib/ecosystem';
import { OUTCOMES, RESULTS } from './outcomes';

const Pill = ({ dark, children }: { dark?: boolean; children: string }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', ...label(11), borderRadius: 'var(--r-pill)', padding: '6px 12px', background: dark ? 'var(--ink-900)' : 'transparent', color: dark ? 'var(--paper)' : 'var(--ink-900)', border: '1.5px solid var(--ink-900)' }}><span aria-hidden="true" style={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />{children}</span>
);
const Part = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="eco-fx-desc"><span style={label(11, '0')}>{k}</span><div style={{ fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{children}</div></div>
);

/** O miolo do aprendizado em foco: o mesmo ao criar a iniciativa e no deck Insights. */
export function LearningBody({ learning: l, crumb, cycle, note, onClose }: { learning: Pick<EcoLearning, 'name' | 'text' | 'outcome' | 'result' | 'impact'>; crumb: string; /** "Q1 · semana 1 de 13" */ cycle: string; note?: string; onClose: () => void }) {
  return (
    <div className="coops-fx-body eco-fx" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
      <div className="eco-fx-top">
        <span style={{ flex: 'none', display: 'flex' }}><InitiativeIcon size={44} /></span>
        <span style={{ ...label(12, '0'), flex: 1, minWidth: 0, color: 'color-mix(in srgb, var(--ink-900) 72%, transparent)' }}>{crumb}</span>
        <FocusClose onClick={onClose} />
      </div>
      <div className="eco-fx-hero"><div className="eco-fx-t">
        <h2 style={{ margin: 0, fontSize: 'clamp(22px, 5vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{l.name}</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}><Pill dark>INICIATIVA</Pill><Pill>{OUTCOMES[l.outcome].toUpperCase()}</Pill></div>
      </div></div>
      <Part k="APRENDIZADO">{l.text}</Part>
      {l.result && <Part k="RESULTADO"><b>{RESULTS[l.result]}</b>{l.impact && `\n${l.impact}`}</Part>}
      <dl style={{ margin: 0, borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 'var(--sp-12)', padding: '10px 0' }}><dt style={{ ...label(11, '0'), flex: 'none' }}>CICLO</dt><dd style={{ margin: 0, fontSize: 'var(--fs-15)', fontWeight: 600, textAlign: 'right' }}>{cycle}</dd></div>
      </dl>
      {note && <span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45 }}>{note}</span>}
    </div>
  );
}
