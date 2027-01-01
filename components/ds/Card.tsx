import { createElement, type CSSProperties, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { CoopsLink } from '@/components/nav/useCoopsRouter';

/** low: 260 px. free: cresce a partir de 200 px. grow: cresce a partir de 340 px. Sem size: 340 px fixos. */
type Size = 'low' | 'free' | 'grow';
type Data = { [k: `data-${string}`]: string | boolean | undefined };
type CardProps = HTMLAttributes<HTMLElement> & Data & { bg: string; size?: Size; href?: string; as?: 'article' | 'div'; disabled?: boolean };

/** A carta de todas as telas: com `href` é link, com `as` é um bloco, senão é botão. A aparência mora em styles/card.css. */
export function Card({ bg, size, href, as, className = 'coops-card', style, ...rest }: CardProps) {
  const props = { ...rest, className: `ds-card ${className}`, 'data-size': size, style: { ['--card' as string]: bg, ...style } as CSSProperties };
  if (href) return <CoopsLink href={href} {...props} />;
  return as ? createElement(as, props) : <button type="button" {...props} />;
}

const clampStyle = (lines: number) => ({ ['--lines' as string]: lines }) as CSSProperties;

/** Topo da carta: ícone à esquerda, número grande à direita. Textos longos no lugar do número encolhem. */
export function CardTop({ icon, big, bigLabel, children }: { icon: ReactNode; big?: string; bigLabel?: ReactNode; children?: ReactNode }) {
  return (
    <span className="ds-card-top">
      {icon}
      {big && <span className="ds-card-num"><b data-count data-len={big.length > 14 ? 'long' : big.length > 6 ? 'mid' : undefined}>{big}</b>{bigLabel && <span>{bigLabel}</span>}</span>}
      {children}
    </span>
  );
}
export const CardKicker = ({ children }: { children: ReactNode }) => <span className="ds-card-kicker">{children}</span>;
export const CardTag = ({ children }: { children: ReactNode }) => <span className="ds-card-tag">{children}</span>;
export const CardTitle = ({ lines = 3, children }: { lines?: number; children: ReactNode }) => <span className="ds-card-title ds-clamp" style={clampStyle(lines)}>{children}</span>;
/** Rodapé com o fio em cima. `lines={0}` quando o conteúdo não é um texto corrido. */
export function CardFoot({ lines = 2, dashed, children }: { lines?: number; dashed?: boolean; children: ReactNode }) {
  return <span className="ds-card-foot" data-dashed={dashed || undefined}>{lines ? <span className="ds-clamp" style={clampStyle(lines)}>{children}</span> : children}</span>;
}

/** Pilha de cartas: a da frente é a carta de verdade; `b1` e `b2` são as cores das camadas de trás. */
export function DeckPile({ id, cardId, href, onClick, aria, bg, b1, b2, className = '', frontClass = '', badge, children }: {
  id?: string; cardId?: string; href?: string; onClick?: (e: MouseEvent<HTMLElement>) => void; aria: string; bg: string; b1?: string; b2?: string; className?: string; frontClass?: string; badge?: string; children: ReactNode;
}) {
  const layer = (n: 1 | 2, color: string) => <div className={`ds-pile-layer coops-b${n}`} data-layer={n} aria-hidden="true" style={{ ['--layer' as string]: color } as CSSProperties} />;
  return (
    <div data-pile={id} data-card-id={cardId} className={`ds-pile coops-pile coops-enter ${className}`} style={{ ['--dc' as string]: bg } as CSSProperties}>
      {b2 && layer(2, b2)}{b1 && layer(1, b1)}
      <Card bg={bg} href={href} onClick={onClick} aria-label={aria} data-card-face={cardId ? true : undefined} className={`coops-front ${frontClass}`}>{children}</Card>
      {badge && <span className="coops-nbadge" aria-hidden="true"><i />{badge}</span>}
    </div>
  );
}

/** Carta tracejada que cria a próxima. `inPile` alinha com a frente das pilhas ao lado; `cta` entra no lugar do apoio quando o deck está vazio. */
export function AddCard({ title, sub, cta, onClick, size, inPile, aria, style }: { title: string; sub?: string; cta?: string; onClick: () => void; size?: Size; inPile?: boolean; aria?: string; style?: CSSProperties }) {
  return (
    <button type="button" onClick={onClick} aria-label={aria} className="ds-add coops-enter" data-size={size} data-in-pile={inPile || undefined} style={style}>
      <span className="ds-add-plus"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
      <span className="ds-add-title">{title}</span>
      {sub && <span className="ds-add-sub">{sub}</span>}
      {cta && <span className="ds-add-cta">{cta}</span>}
    </button>
  );
}
