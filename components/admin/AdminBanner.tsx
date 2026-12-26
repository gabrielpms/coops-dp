'use client';
import type { MouseEvent, ReactNode } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { BackLink } from '@/components/ds/BackLink';
import { BannerIcon } from '@/components/ds/icons/AdminIcons';

export type BannerView = 'admin' | 'me' | 'lid' | 'hab' | 'dados' | 'usr' | 'int' | 'pos';
export const BANNER_BG: Record<BannerView, string> = { pos: 'var(--deck-agente)', int: 'var(--deck-saude)', usr: 'var(--lilac-300)', admin: 'var(--lilac-300)', me: 'var(--deck-agente)', lid: 'var(--deck-skills)', hab: 'var(--deck-brain)', dados: 'var(--deck-saude)' };

/** Banner de deck aberto (`coops-mban`): caixa de ícone, link "← voltar", H1, avatar do usuário e ação. */
export function AdminBanner({ view, title, desc, back, meAvatar, onMe, cta }: {
  view: BannerView; title: string; desc: string; back: { href: string; label: string }; meAvatar: AvatarConfig; onMe?: () => void;
  cta?: { label: string; onClick: () => void } | null;
}) {
  const bg = BANNER_BG[view];
  return (
    <>
    <BackLink href={back.href} label={back.label} />
    <section className="coops-mban ad-hv" aria-labelledby="ad-title" style={{ position: 'relative', borderRadius: 'var(--r-26)', border: '2px solid var(--ink-900)', background: bg, color: 'var(--ink-900)', padding: '26px 30px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '24px 28px', overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.45)' }}>
      <span aria-hidden="true" className="coops-mban-ring" style={{ position: 'absolute', right: -70, bottom: -110, width: 320, height: 320, borderRadius: '50%', border: '2px solid color-mix(in srgb, var(--ink-900) 18%, transparent)', boxShadow: '0 0 0 44px color-mix(in srgb, var(--ink-900) 4%, transparent)', pointerEvents: 'none' }} />
      <div aria-hidden="true" className="coops-mban-ic" style={{ position: 'relative', flex: 'none', width: 116, height: 116, boxSizing: 'border-box', borderRadius: 'var(--r-22)', border: '2px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BannerIcon kind={view} bg={bg} /></div>
      <div style={{ position: 'relative', flex: '1 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        <h1 id="ad-title" style={{ margin: 0, fontSize: 'clamp(34px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>{title}</h1>
        <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.45, maxWidth: 640 }}>{desc}</p>
      </div>
      <div style={{ position: 'relative', flex: '0 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-12)' }}>
        <button type="button" onClick={onMe} disabled={!onMe} aria-label="Ver os seus dados" className="coops-mban-me" style={{ flex: 'none', width: 112, height: 84, boxSizing: 'border-box', borderRadius: 'var(--r-18)', background: bg === 'var(--deck-agente)' ? 'var(--paper)' : 'var(--paper)', border: '2px solid var(--ink-900)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', padding: 0, cursor: onMe ? 'pointer' : 'default', lineHeight: 0 }}>
          <Avatar {...meAvatar} crown={false} bg="var(--paper)" size={82} label="Seu avatar" />
        </button>
        {cta && <button type="button" onClick={cta.onClick} className="coops-mban-btn" style={{ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', color: 'var(--paper)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-12)', minHeight: 48, padding: '0 18px', cursor: 'pointer' }}>{cta.label}</button>}
      </div>
    </section>
    </>
  );
}

/** Carta do deck aberto (340 px): ícone, número grande, rótulo mono, kicker, título e rodapé. */
export function AdminCard({ bg, icon, big, bigLabel, tag, kicker, title, foot, onClick, aria, cardId }: {
  cardId?: string;
  bg: string; icon: ReactNode; big: string; bigLabel: string; tag?: string; kicker: string; title: string; foot: string; onClick: (e: MouseEvent<HTMLButtonElement>) => void; aria: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={aria} data-card-id={cardId} className="coops-card coops-enter ad-hv" style={{ fontFamily: 'inherit', textAlign: 'left', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', cursor: 'pointer', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' }}>
      <span style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {icon}
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{big}</span><span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-11)', marginTop: 6 }}>{bigLabel}</span></span>
      </span>
      <span style={{ marginTop: 'auto', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--sp-8)' }}>
        {tag && <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-10)', letterSpacing: '0.06em', border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>{tag}</span>}
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 'var(--fs-11)', letterSpacing: '0.08em' }}>{kicker}</span>
      </span>
      <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{title}</span>
      <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--fs-13)', lineHeight: 1.4, borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }}>{foot}</span>
    </button>
  );
}

/** Carta tracejada "adicionar" no fim do deck. */
export function AddCard({ title, sub, onClick }: { title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="tw-add coops-enter" style={{ fontFamily: 'inherit', height: 340, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'transparent', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', cursor: 'pointer', padding: 'var(--sp-20)' }}>
      <span style={{ width: 52, height: 52, borderRadius: '50%', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
      <span style={{ fontSize: 'var(--fs-16)', fontWeight: 600 }}>{title}</span><span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)', textAlign: 'center' }}>{sub}</span>
    </button>
  );
}
