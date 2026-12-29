import type { ComponentProps, ReactNode } from 'react';
import { CoopsLink } from '@/components/nav/useCoopsRouter';

/** Como o leitor de tela anuncia: aba de um `tablist`, opção de um `radiogroup`, caixa de marcar ou filtro que liga e desliga. */
type As = 'tab' | 'radio' | 'checkbox' | 'toggle';
/** desk: sobre fundo escuro. card: sobre carta clara, com um ✓ na opção escolhida. */
type Tone = 'desk' | 'card';
type Shared = { on: boolean; as?: As; tone?: Tone; className?: string; children: ReactNode };
type Props = Shared & ({ href: string } | ({ href?: undefined } & Omit<ComponentProps<'button'>, 'role' | 'type' | keyof Shared>));

/**
 * Filtro, aba e opção em pílula. A aparência mora em styles/filter.css: ajuste lá, não na tela.
 * Com `href` vira link (navegação entre decks e ciclos).
 */
export function FilterPill({ on, as = 'tab', tone = 'desk', className, children, ...rest }: Props) {
  const cls = ['coops-filter', tone === 'card' && 'coops-filter--card', className].filter(Boolean).join(' ');
  if (rest.href !== undefined) return <CoopsLink href={rest.href} role="tab" aria-selected={on} className={cls}>{children}</CoopsLink>;
  const state = as === 'toggle' ? { 'aria-pressed': on } : as === 'radio' || as === 'checkbox' ? { role: as, 'aria-checked': on } : { role: 'tab', 'aria-selected': on };
  const { href: _none, ...button } = rest;
  return <button type="button" {...state} className={cls} {...button}>{children}</button>;
}
