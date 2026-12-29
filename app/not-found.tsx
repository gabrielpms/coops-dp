import type { Metadata } from 'next';
import { buttonClass } from '@/components/ds/Button';
import { label } from '@/components/ds/tokens';

export const metadata: Metadata = { title: 'Página não encontrada · Coops' };

/** Endereço que não existe, ou de um projeto a que a pessoa não tem acesso: a tela é a mesma, para não contar qual dos dois. */
export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '64px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-16)', textAlign: 'center' }}>
      <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>ESTA CARTA NÃO ESTÁ NO DECK</span>
      <h1 style={{ margin: 0, fontSize: 'clamp(30px, 5vw, 44px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>Página não encontrada</h1>
      <p style={{ margin: 0, maxWidth: 520, color: 'var(--ink-300)', fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>O endereço pode ter mudado, ou você não tem acesso a esta página. Confira o link com quem o enviou.</p>
      <a href="/hub" className={buttonClass('accent', 'md')}>Ir para o hub</a>
    </main>
  );
}
