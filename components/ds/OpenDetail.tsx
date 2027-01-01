import type { ComponentProps, CSSProperties } from 'react';
import { DetailMark } from './icons/DetailMark';

/**
 * Tag ou texto que abre a carta em foco. Informação a mais nunca abre no lugar: use este botão com a FocusCard.
 * Carta que abre inteira, botão de ação e link para outra tela não usam este sinal. A aparência mora em styles/detail.css.
 */
export function OpenDetail({ look, bg, className, style, children, ...rest }: ComponentProps<'button'> & { look: 'tag' | 'text'; /** só na tag: fundo cheio nesta cor */ bg?: string }) {
  const fill = look === 'tag' && bg;
  return (
    <button type="button" aria-haspopup="dialog" {...rest} className={className ? `ds-open ${className}` : 'ds-open'} data-look={look} data-fill={fill ? true : undefined}
      style={fill ? { ['--open' as string]: bg, ...style } as CSSProperties : style}>{children}<DetailMark /></button>
  );
}
