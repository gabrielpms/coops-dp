import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import type { WishRole } from '@/lib/validation';

// Peças pequenas que se repetem entre os blocos da landing. O estilo fica em styles/landing.css.

export type AbreLista = (e: MouseEvent<HTMLElement>, papel?: WishRole) => void;

/** style com variáveis CSS (--r, --cor…). */
export const vars = (v: Record<`--${string}`, string | number> & CSSProperties) => v as CSSProperties;

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const telaEstreita = () => matchMedia('(max-width:820px)').matches;

/** Para onde a tecla leva em uma fila de `n` itens (undefined = tecla que não é nossa). */
export const setas = (e: KeyboardEvent, i: number, n: number, coluna = 1): number | undefined =>
  ({ ArrowRight: (i + 1) % n, ArrowDown: (i + coluna) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - coluna) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key];

export function Dedo() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.75 1.75 0 0 1 3.5 0V10l5 1.2c1.3.3 2 1.3 1.9 2.6l-.5 4.2c-.2 1.7-1.4 3-3.1 3h-3.3c-1.1 0-2-.4-2.7-1.3L5.6 15c-.9-1.3.7-2.9 2-1.9L9 14.2z" /></svg>;
}

/** Pista: ícone de toque e uma frase curta. Uma por bloco, sempre igual, para ensinar que dá para mexer. */
export function Pista({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <span className="pista" style={style}><Dedo />{children}</span>;
}

export function Ico({ d, chapa, className = '' }: { d: string; chapa?: string; className?: string }) {
  return (
    <svg className={`ico ${className}`} width="24" height="24" viewBox="0 0 64 64" aria-hidden="true">
      <path d={d} />{chapa && <path className="chapa" d={chapa} fill="color-mix(in srgb,var(--ink-900) 16%,transparent)" />}
    </svg>
  );
}

/** Avatar que ocupa todo o espaço que o bloco der. Só decorativo: o nome da pessoa vem do texto ao lado. */
export function Boneco({ quem }: { quem: AvatarConfig }) {
  return <span className="boneco" aria-hidden="true"><Avatar {...quem} size={300} label="" /></span>;
}

/** Casas preenchidas até `n`. */
export function Casas({ n, de }: { n: number; de: number }) {
  return <>{Array.from({ length: de }, (_, i) => <i key={i} className={i < n ? 'on' : undefined} />)}</>;
}
