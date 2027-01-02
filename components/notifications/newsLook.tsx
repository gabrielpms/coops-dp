import type { ReactNode } from 'react';
import type { NotificationType } from '@/lib/notifications/types';
import { DiFlag, DiHeart, DiPeople, DiRocket, DiStar } from '../ds/icons/PersonDeckIcons';
import { PiBrain } from '../ds/icons/ProfileIcons';
import { IconRank } from '../ds/icons/AdminIcons';
import { EventTypeIcon } from '../ds/icons/EventTypeIcon';
import { AccessKey, AccountCard, HelpBuoy } from '../ds/icons/NewsIcons';
import { TOOL_ICON_PARTS } from '../ds/icons/ToolIcons';

const Bubble = () => <svg className="di" width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TOOL_ICON_PARTS.bubble.map(([c, , d]) => <path key={d} className={c || undefined} d={d} />)}</svg>;

/** Aparência de cada tipo de novidade. */
export const NEWS_LOOK: Record<NotificationType, { kicker: string; color: string; icon: ReactNode }> = {
  EVENTO: { kicker: 'EVENTOS', color: 'var(--lilac-300)', icon: <DiPeople /> },
  COMENTARIO: { kicker: 'COMENTÁRIO', color: 'var(--lilac-300)', icon: <Bubble /> },
  NOTA_SKILL: { kicker: 'SKILLS', color: 'var(--deck-skills)', icon: <DiStar /> },
  JORNADA: { kicker: 'JORNADA', color: 'var(--deck-jornada)', icon: <DiFlag /> },
  INICIATIVA: { kicker: 'INICIATIVA', color: 'var(--lilac-300)', icon: <DiRocket /> },
  ENTREGA: { kicker: 'ENTREGAS', color: 'var(--deck-agente)', icon: <EventTypeIcon type="ENTREGA" /> },
  PEDIDO: { kicker: 'PEDIDO', color: 'var(--lilac-100)', icon: <HelpBuoy /> },
  SAUDE: { kicker: 'SAÚDE', color: 'var(--deck-saude)', icon: <DiHeart /> },
  ACESSO: { kicker: 'ACESSO', color: 'var(--lilac-100)', icon: <AccessKey /> },
  CONTA: { kicker: 'CONTA', color: 'var(--deck-agente)', icon: <AccountCard /> },
  SUGESTAO: { kicker: 'BRAIN GYM', color: 'var(--deck-brain)', icon: <PiBrain /> },
  POSICAO: { kicker: 'POSIÇÃO', color: 'var(--deck-agente)', icon: <IconRank bg="var(--deck-agente)" /> },
};
