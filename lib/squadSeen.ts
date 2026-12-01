import { db } from './db';

export type DeckUnseen = { ids: string[]; latestTitle: string };

/**
 * Cartas criadas depois da última vez que esta pessoa abriu cada deck do squad.
 * Quem nunca abriu o deck não tem referência, então não vê "novas" (evita inundar o primeiro acesso).
 */
export async function unseenByDeck(userId: string, squadId: string): Promise<Record<string, DeckUnseen>> {
  const seen = await db.squadDeckSeen.findMany({ where: { userId, squadId } });
  const out: Record<string, DeckUnseen> = {};
  await Promise.all(seen.map(async (s) => {
    const rows = await db.squadCard.findMany({
      where: { squadId, deck: s.deck, deletedAt: null, createdAt: { gt: s.seenAt } },
      orderBy: { createdAt: 'desc' }, select: { id: true, title: true },
    });
    if (rows.length) out[s.deck] = { ids: rows.map((r) => r.id), latestTitle: rows[0].title };
  }));
  return out;
}

export const markDeckSeen = (userId: string, squadId: string, deck: 'DESAFIO' | 'FRENTE' | 'ESTRATEGIA' | 'INDICADOR' | 'ALAVANCA') =>
  db.squadDeckSeen.upsert({ where: { userId_squadId_deck: { userId, squadId, deck } }, create: { userId, squadId, deck }, update: { seenAt: new Date() } });
