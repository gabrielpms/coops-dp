import type { ComponentProps } from 'react';

/** O que cada variante é e onde usar; a página /ds lista a partir daqui. */
export const BUTTON_VARIANTS = {
  primary: 'Ação principal do deck e da mesa',
  accent: 'Ação em destaque dentro de painel',
  dark: 'Ação sobre carta clara',
  outline: 'Ação secundária sobre carta clara',
  ghost: 'Ação secundária sobre fundo escuro',
} as const;
/** lg 52 px, md 48 px, sm 44 px; compact também tem 44 px, com texto e respiro menores. */
export const BUTTON_SIZES = ['lg', 'md', 'sm', 'compact'] as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;
export type ButtonSize = (typeof BUTTON_SIZES)[number];

/**
 * Botão único da plataforma. A aparência mora em styles/button.css: ajuste lá, não na tela.
 * `style` é para posição e estado na tela (alignSelf, marginTop, opacity), não para cor, borda ou tamanho.
 */
export function Button({ variant = 'dark', size = 'lg', type = 'button', className, ...rest }: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={['coops-btn', `coops-btn--${size}`, `coops-btn--${variant}`, className].filter(Boolean).join(' ')} {...rest} />;
}
