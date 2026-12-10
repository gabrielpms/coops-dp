'use client';
import type { ReactNode } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { CoopsLink } from '../nav/useCoopsRouter';
import { BackLink } from '@/components/ds/BackLink';
import type { AlertPage } from '@/lib/alerts/rules';

/** Banner de deck aberto (`coops-mban`): caixa de ícone, "← voltar", H1, tile de avatar e ação. */
export function OpenDeckBanner({ bg, icon, title, desc, back, avatar, cta, chip, avatarBg, avatarCrown, avatarHref, tile, alertsPage }: {
  alertsPage?: AlertPage;
  bg: string; icon: ReactNode; title: string; desc: string; back: { href: string; label: string }; avatar?: AvatarConfig | null; cta?: { label: string; onClick: () => void } | null;
  tile?: ReactNode; chip?: ReactNode; avatarBg?: string; avatarCrown?: boolean; avatarHref?: string;
}) {
  return (
    <>
    <BackLink href={back.href} label={back.label} alerts={alertsPage} />
    <section className="coops-mban ad-hv" aria-labelledby="ob-title" style={{ position: 'relative', borderRadius: 'var(--r-26)', border: '2px solid var(--ink-900)', background: bg, color: 'var(--ink-900)', padding: '26px 30px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '24px 28px', overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.45)' }}>
      <span aria-hidden="true" className="coops-mban-ring" style={{ position: 'absolute', right: -70, bottom: -110, width: 320, height: 320, borderRadius: '50%', border: '2px solid color-mix(in srgb, var(--ink-900) 18%, transparent)', boxShadow: '0 0 0 44px color-mix(in srgb, var(--ink-900) 4%, transparent)', pointerEvents: 'none' }} />
      <div aria-hidden="true" className="coops-mban-ic" style={{ position: 'relative', flex: 'none', width: 116, height: 116, boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: '2px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
      <div style={{ position: 'relative', flex: '1 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        <h1 id="ob-title" style={{ margin: 0, fontSize: 'clamp(34px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>{title}</h1>
        <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.45, maxWidth: 640 }}>{desc}</p>
        {chip && <div style={{ marginTop: 6 }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-6)', fontSize: 'var(--fs-13)', fontWeight: 600, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '5px 11px', background: 'color-mix(in srgb, var(--paper) 60%, transparent)' }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>{chip}</span></div>}
      </div>
      <div style={{ position: 'relative', flex: '0 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-12)' }}>
        {tile && <span className="coops-mban-me" style={{ width: 112, height: 84, boxSizing: 'border-box', borderRadius: 'var(--r-18)', background: '#7FB8DD', border: '2px solid var(--ink-900)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-4)' }}>{tile}</span>}
        {avatar && (() => { const ab = avatarBg ?? 'var(--paper)'; const st = { width: 112, height: 84, boxSizing: 'border-box', borderRadius: 'var(--r-18)', background: ab, border: '2px solid var(--ink-900)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', lineHeight: 0, textDecoration: 'none' } as const; const av = <Avatar {...avatar} crown={!!avatarCrown} bg={ab} size={82} label="" />; return avatarHref ? <CoopsLink href={avatarHref} aria-label={`Voltar para ${back.label.replace(/^←\s*/, '')}`} className="coops-mban-me" style={st}>{av}</CoopsLink> : <span className="coops-mban-me" style={st}>{av}</span>; })()}
        {cta && <button type="button" onClick={cta.onClick} className="coops-mban-btn" style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 48, padding: '0 18px', cursor: 'pointer' }}>{cta.label}</button>}
      </div>
    </section>
    </>
  );
}
