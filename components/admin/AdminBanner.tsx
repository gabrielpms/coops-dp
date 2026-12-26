'use client';
import type { MouseEvent, ReactNode } from 'react';
import type { AvatarConfig } from '../avatar/Avatar';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BannerIcon } from '@/components/ds/icons/AdminIcons';

export type BannerView = 'admin' | 'me' | 'lid' | 'hab' | 'dados' | 'usr' | 'int' | 'pos';
export const BANNER_BG: Record<BannerView, string> = { pos: 'var(--deck-agente)', int: 'var(--deck-saude)', usr: 'var(--lilac-300)', admin: 'var(--lilac-300)', me: 'var(--deck-agente)', lid: 'var(--deck-skills)', hab: 'var(--deck-brain)', dados: 'var(--deck-saude)' };

/** Banner da Administração: o OpenDeckBanner com a cor e o ícone de cada área e o avatar de quem está logado. */
export function AdminBanner({ view, title, desc, back, meAvatar, onMe, cta }: {
  view: BannerView; title: string; desc: string; back: { href: string; label: string }; meAvatar: AvatarConfig; onMe?: () => void;
  cta?: { label: string; onClick: () => void } | null;
}) {
  return <OpenDeckBanner bg={BANNER_BG[view]} icon={<BannerIcon kind={view} bg={BANNER_BG[view]} />} title={title} desc={desc} back={back} avatar={{ ...meAvatar, crown: false }} onTile={onMe} tileLabel="Ver os seus dados" cta={cta} />;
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
