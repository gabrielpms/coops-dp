import type { CSSProperties, KeyboardEvent, MouseEvent, Ref } from 'react';
import { AvatarVivo, type Cena, type Reacao, type Vivo } from '../avatar/AvatarVivo';
import { semMovimento } from '../avatar/vida';
import type { WishRole } from '@/lib/validation';
import type { Gente } from './data';

// Peças pequenas que se repetem entre os blocos da landing. O estilo fica em styles/landing.css.

export { semMovimento };
export type AbreLista = (e: MouseEvent<HTMLElement>, papel?: WishRole | null) => void;
/** Fala com o leitor de tela. Só para trocas pedidas pela pessoa. */
export type Diz = (texto: string) => void;

/** style com variáveis CSS (--r, --cor…). */
export const vars = (v: Record<`--${string}`, string | number> & CSSProperties) => v as CSSProperties;
/** A cor que acende algo (um token): `--cor` e, para quando o navegador recolore a página, o filtro que pinta a mesma cor (components/landing/Filtros.tsx). */
export const acende = (cor: `var(--${string})`): Record<`--${string}`, string> => ({ '--cor': cor, '--f-cor': `url(#f-${cor.slice(6, -1)})` });
/** Texto com quebra de linha escrita à mão, dito em uma linha só. */
export const emLinha = (t: string) => t.replace(/\n/g, ' ');

/** Animação avulsa; com movimento reduzido, nada acontece. */
export const anima = (el: Element | null | undefined, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) => (el && !semMovimento() ? el.animate(quadros, opcoes) : undefined);

/** Para onde a tecla leva em uma fila de `n` itens (undefined = tecla que não é nossa). */
export const setas = (e: KeyboardEvent, i: number, n: number, coluna = 1): number | undefined =>
  ({ ArrowRight: (i + 1) % n, ArrowDown: (i + coluna) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - coluna) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key];

/** Uma das pessoas da página, no círculo da cor dela. */
export function Cara({ p, className = 'cara', cena, reacao, foco, mouseAntes, ref }: { p: Gente; className?: string; cena: Cena; reacao?: Reacao | null; foco?: (() => Element | null | undefined) | null; mouseAntes?: boolean; ref?: Ref<Vivo> }) {
  return <AvatarVivo ref={ref} className={className} style={vars(acende(p.cor))} quem={p.quem} jeito={p.jeito} cena={cena} reacao={reacao} foco={foco} mouseAntes={mouseAntes} />;
}

/** O miolo de uma carta: de quem ou do quê, o tipo ao lado e o registro embaixo. */
export function Registro({ nome, tipo, txt }: { nome: string; tipo: string; txt: string }) {
  return <><span className="cab"><span className="nome">{nome}</span><span className="tipo">{tipo}</span></span><span className="txt">{txt}</span></>;
}
