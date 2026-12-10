'use client';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { AlertCenter } from '@/components/alerts/AlertCenter';
import type { AlertPage } from '@/lib/alerts/rules';

/**
 * Botão "Voltar" único da plataforma. Sempre fica FORA do banner/carta, acima dele e alinhado à esquerda,
 * com seta + texto "Voltar para …" e área de toque de 44 px, para ser achado no mesmo lugar em qualquer tela.
 * `label` é só o destino (sem seta): "Time", "Meu perfil", "Hub de projetos".
 */
export function BackLink({ href, label, alerts, onNavigate }: { href: string; label: string; alerts?: AlertPage; onNavigate?: () => void }) {
  const dest = label.replace(/^←\s*/, '');
  const link = (
    <CoopsLink href={href} onClick={onNavigate} className="coops-back" aria-label={`Voltar para ${dest}`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
      <span>Voltar para <b>{dest}</b></span>
    </CoopsLink>
  );
  // Avisos contextuais: o pill fica na mesma linha do "Voltar", só nas páginas onde o aviso acontece.
  if (!alerts) return link;
  return <div className="coops-backrow">{link}<AlertCenter page={alerts} /></div>;
}
