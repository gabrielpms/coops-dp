import type { ComponentProps, ReactNode } from 'react';
import { CoopsLink } from '@/components/nav/useCoopsRouter';

/** Como o leitor de tela anuncia: aba de um `tablist`, opção de um `radiogroup` ou filtro que liga e desliga. */
type As = 'tab' | 'radio' | 'toggle';
type Shared = { on: boolean; as?: As; className?: string; children: ReactNode };
type Props = Shared & ({ href: string } | ({ href?: undefined } & Omit<ComponentProps<'button'>, 'role' | 'type' | keyof Shared>));

/**
 * Filtro e aba em pílula, sobre fundo escuro. A aparência mora em styles/filter.css: ajuste lá, não na tela.
 * Com `href` vira link (navegação entre decks e ciclos).
 */
export function FilterPill({ on, as = 'tab', className, children, ...rest }: Props) {
  const cls = className ? `coops-filter ${className}` : 'coops-filter';
  if (rest.href !== undefined) return <CoopsLink href={rest.href} role="tab" aria-selected={on} className={cls}>{children}</CoopsLink>;
  const state = as === 'toggle' ? { 'aria-pressed': on } : as === 'radio' ? { role: 'radio', 'aria-checked': on } : { role: 'tab', 'aria-selected': on };
  const { href: _none, ...button } = rest;
  return <button type="button" {...state} className={cls} {...button}>{children}</button>;
}
