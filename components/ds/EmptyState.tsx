import type { ReactNode } from 'react';
import { Button } from '@/components/ds/Button';

/** Quadro tracejado para quando ainda não há o que mostrar. `card` ocupa o lugar de uma carta na grade; `line` é uma linha na largura da seção. */
export function EmptyBox({ title, icon, card, line, children }: { title?: string; icon?: ReactNode; card?: boolean; line?: boolean; children?: ReactNode }) {
  return <div className="ds-empty" data-card={card || undefined} data-line={line || undefined}>{icon && <span className="ds-add-plus" aria-hidden="true">{icon}</span>}{title && <b>{title}</b>}{children}</div>;
}

/** Painel vazio com ilustração, explicação e a primeira ação. */
export function EmptyPanel({ kicker, title, text, cta, onClick, visual, className = '' }: { kicker: string; title: string; text: string; cta: string; onClick: () => void; visual: ReactNode; className?: string }) {
  return (
    <div className={`ds-empty-panel ${className}`}>
      <div aria-hidden="true" className="ep-visual">{visual}</div>
      <div>
        <span className="ds-empty-kicker">{kicker}</span>
        <h2>{title}</h2>
        <p>{text}</p>
        <Button variant="accent" size="md" onClick={onClick}>{cta}</Button>
      </div>
    </div>
  );
}
