'use client';
import type { ReactNode } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '../avatar/AvatarEditor';
import { CoopsLink } from '../nav/useCoopsRouter';
import { label } from '../ds/tokens';
import { Lock } from '../ds/OpenDeckBanner';
import { SIGNAL_ICONS } from '../ds/icons/SignalIcons';
import { signalNote, signalText, type Signal } from '@/lib/signals';

export type PersonCardData = { id: string; name: string; title: string; avatar: AvatarConfig | null; mainSkill: string; invited?: boolean };

/** Carta de pessoa do Time (Coops05): faixa colorida com o avatar, nome, cargo e skill. Vira link ou botão de escolha. */
export function PersonCard({ person, top, topRight, href, onSelect, selected, ariaLabel, cardId, signals = [] }: {
  person: PersonCardData; top: string; topRight: string; href?: string; onSelect?: () => void; selected?: boolean; ariaLabel: string; cardId?: string; /** só em Time: por que a pessoa precisa de atenção */ signals?: Signal[];
}) {
  const cfg = { ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) };
  const style = { color: 'var(--paper)', textDecoration: 'none', fontFamily: 'inherit', textAlign: 'inherit', padding: 0, borderRadius: 'var(--r-22)', background: 'var(--ink-800)', border: selected ? '2px solid var(--lilac-300)' : '1.5px solid var(--ink-600)', boxShadow: selected ? '6px 6px 0 var(--lilac-700)' : undefined, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 360, cursor: 'pointer', width: '100%' } as const;
  const body: ReactNode = (<>
    <div style={{ background: cfg.bg, padding: '16px 16px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-6)', borderBottom: '1.5px solid var(--ink-900)' }}>
      <span style={{ alignSelf: 'stretch', display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-8)', ...label(11, '0'), color: 'var(--ink-900)' }}><span>{top}</span><span>{topRight}</span></span>
      <span className="coops-av"><Avatar {...cfg} size={150} label={person.name} /></span>
    </div>
    <div style={{ flex: 1, padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--sp-4)' }}>
      <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15 }}>{person.name}</span>
      <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{person.title || 'Sem cargo ainda'}</span>
      {person.mainSkill && <span style={{ marginTop: 10, fontSize: 'var(--fs-12)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--deck-skills)', borderRadius: 'var(--r-pill)', padding: '5px 10px' }}>{person.mainSkill}</span>}
      {person.invited && <span style={{ marginTop: 8, ...label(10, '0.06em'), color: '#FFC2A6', border: '1.5px dashed #FFC2A6', borderRadius: 'var(--r-pill)', padding: '4px 8px' }}>CONVITE PENDENTE</span>}
      {signals.map((s) => (
        <span key={s.kind} style={{ marginTop: 'var(--sp-8)', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 'var(--fs-13)', lineHeight: 1.3, color: s.kind === 'SAUDE' ? 'var(--deck-saude)' : 'var(--lilac-300)' }}>
          <span style={{ fontWeight: 600, textWrap: 'balance' }}>{SIGNAL_ICONS[s.kind]}{signalText(s)}</span>
          {s.kind === 'SAUDE' && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-4)', fontSize: 'var(--fs-12)' }}><Lock size={11} />{signalNote(s)}</span>}
        </span>
      ))}
      <span role="img" aria-label="4 decks" style={{ marginTop: 'auto', paddingTop: 14, display: 'flex', gap: 'var(--sp-4)' }}>{['var(--lilac-300)', 'var(--deck-skills)', 'var(--deck-brain)', 'var(--deck-jornada)'].map((c) => <span key={c} style={{ width: 10, height: 14, borderRadius: 'var(--r-3)', background: c }} />)}</span>
    </div>
  </>);
  if (href) return <CoopsLink className="coops-m coops-enter" data-card-id={cardId} href={href} aria-label={ariaLabel} style={style}>{body}</CoopsLink>;
  return <button type="button" className="coops-m coops-enter" data-card-id={cardId} onClick={onSelect} aria-pressed={!!selected} aria-label={ariaLabel} style={style}>{body}</button>;
}
