'use client';
import { Card, CardFoot, CardKicker, CardTag, CardTitle, CardTop } from '@/components/ds/Card';
import type { MouseEvent, ReactNode } from 'react';
import type { AvatarConfig } from '../avatar/Avatar';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BannerIcon } from '@/components/ds/icons/AdminIcons';

export type BannerView = 'admin' | 'me' | 'lid' | 'hab' | 'dados' | 'usr' | 'int' | 'pos' | 'uso';
export const BANNER_BG: Record<BannerView, string> = { uso: 'var(--paper)', pos: 'var(--deck-agente)', int: 'var(--deck-saude)', usr: 'var(--lilac-300)', admin: 'var(--lilac-300)', me: 'var(--deck-agente)', lid: 'var(--deck-skills)', hab: 'var(--deck-brain)', dados: 'var(--deck-saude)' };

/** Banner da Administração: o OpenDeckBanner com a cor e o ícone de cada área e o avatar de quem está logado. */
export function AdminBanner({ view, title, desc, back, meAvatar, onMe, cta }: {
  view: BannerView; title: string; desc: string; back: { href: string; label: string }; meAvatar: AvatarConfig; onMe?: () => void;
  cta?: { label: string; onClick: () => void } | null;
}) {
  return <OpenDeckBanner bg={BANNER_BG[view]} icon={<BannerIcon kind={view} bg={BANNER_BG[view]} />} title={title} desc={desc} back={back} avatar={{ ...meAvatar, crown: false }} parado onTile={onMe} tileLabel="Ver os seus dados" cta={cta} />;
}

/** Carta do deck aberto (340 px): ícone, número grande, rótulo mono, kicker, título e rodapé. */
export function AdminCard({ bg, icon, big, bigLabel, tag, kicker, title, foot, onClick, aria, cardId }: {
  cardId?: string;
  bg: string; icon: ReactNode; big: string; bigLabel: string; tag?: string; kicker: string; title: string; foot: string; /** sem ação, a carta só informa e não é um botão */ onClick?: (e: MouseEvent<HTMLButtonElement>) => void; aria?: string;
}) {
  return (
    <Card bg={bg} as={onClick ? undefined : 'article'} onClick={onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined} aria-label={aria} data-card-id={cardId} className={onClick ? 'coops-card coops-enter ad-hv' : 'coops-enter ad-hv'}>
      <CardTop icon={icon} big={big} bigLabel={bigLabel} />
      {tag && <CardTag>{tag}</CardTag>}
      <CardKicker>{kicker}</CardKicker>
      <CardTitle>{title}</CardTitle>
      <CardFoot>{foot}</CardFoot>
    </Card>
  );
}
