'use client';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { CoopsLink } from '../nav/useCoopsRouter';
import { ago } from '@/lib/format';

export type NewsCardProps = {
  href: string;
  /** Rótulo em maiúsculas, ao lado da placa. */
  kicker: string;
  icon: ReactNode;
  /** Cor da placa do ícone. A carta não muda de cor: nos Avisos, a carta inteira colorida indica gravidade. */
  color: string;
  /** Data em ISO; a carta mostra o tempo relativo. */
  at: string;
  title: string;
  detail?: string | null;
  footer: string;
  read?: boolean;
  /** Posição na lista, para a entrada em escada. */
  index?: number;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
};

/** Carta de histórico: a carta inteira é o link. Clara com o selo "NOVA" enquanto não foi lida; escura depois. */
export function NewsCard({ href, kicker, icon, color, at, title, detail, footer, read = false, index = 0, onClick }: NewsCardProps) {
  return (
    <CoopsLink href={href} prefetch={false} onClick={onClick} className="coops-card coops-nvc" data-read={read} style={{ '--deck': color, '--ed': `${120 + Math.min(index, 8) * 70}ms` } as CSSProperties}>
      <span className="coops-nvc__hd">
        <span className="coops-nvc__ic">{icon}</span>
        <span className="coops-nvc__k"><span>{kicker}</span><time dateTime={at} suppressHydrationWarning>{ago(at)}</time></span>
        {!read && <span className="coops-nvc__new">NOVA</span>}
      </span>
      <span className="coops-nvc__t">{title}</span>
      {detail && <span className="coops-nvc__d">{detail}</span>}
      <span className="coops-nvc__ft"><span>{footer}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </CoopsLink>
  );
}
