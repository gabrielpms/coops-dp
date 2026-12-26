import type { ComponentProps, CSSProperties } from 'react';
import { CoopsLink } from '../nav/useCoopsRouter';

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

/** Classes do botão, para o que não pode ser <Button> nem <ButtonLink> (ex.: <label> de arquivo). */
export const buttonClass = (variant: ButtonVariant = 'dark', size: ButtonSize = 'lg', className?: string) => ['coops-btn', `coops-btn--${size}`, `coops-btn--${variant}`, className].filter(Boolean).join(' ');

/** `color` troca só o fundo da variante accent, pela cor do deck em que o botão está. */
type Look = { variant?: ButtonVariant; size?: ButtonSize; color?: string };
const tint = (color?: string, style?: CSSProperties) => (color ? { ['--btn' as string]: color, ...style } : style);

/**
 * Botão único da plataforma. A aparência mora em styles/button.css: ajuste lá, não na tela.
 * `style` é para posição e estado na tela (alignSelf, marginTop, opacity), não para cor, borda ou tamanho.
 */
export function Button({ variant, size, color, type = 'button', className, style, ...rest }: Omit<ComponentProps<'button'>, 'color'> & Look) {
  return <button type={type} className={buttonClass(variant, size, className)} style={tint(color, style)} {...rest} />;
}

/** O mesmo botão quando ele leva a outra página. */
export function ButtonLink({ variant, size, color, className, style, ...rest }: Omit<ComponentProps<typeof CoopsLink>, 'color'> & Look) {
  return <CoopsLink className={buttonClass(variant, size, className)} style={tint(color, style)} {...rest} />;
}
