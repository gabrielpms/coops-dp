import type { ComponentProps } from 'react';

/** Onde cada tom é usado; a página /ds lista a partir daqui. */
export const FIELD_TONES = {
  card: 'Sobre carta clara',
  desk: 'Sobre fundo escuro',
} as const;
export type FieldTone = keyof typeof FIELD_TONES;

const cls = (tone: FieldTone, ...more: (string | false | undefined)[]) => ['coops-field', `coops-field--${tone}`, ...more].filter(Boolean).join(' ');

/**
 * Campo de uma linha. A aparência mora em styles/field.css: ajuste lá, não na tela.
 * `style` é para posição e altura na tela (flex, minHeight), não para cor, borda ou fonte.
 */
export function Input({ tone = 'card', className, ...rest }: ComponentProps<'input'> & { tone?: FieldTone }) {
  return <input className={cls(tone, className)} {...rest} />;
}

/** Campo de várias linhas. `compact` é a resposta curta dentro de uma carta já aberta. */
export function TextArea({ tone = 'card', compact, className, ...rest }: ComponentProps<'textarea'> & { tone?: FieldTone; compact?: boolean }) {
  return <textarea className={cls(tone, compact && 'coops-field--compact', className)} {...rest} />;
}
