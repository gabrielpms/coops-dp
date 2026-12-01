import { fail, isResponse, json } from '@/lib/api/http';
import { squadAccess } from '@/lib/squad';
import { markDeckSeen } from '@/lib/squadSeen';
import { SLUG_TO_DECK } from '@/components/squad/types';

type Ctx = { params: Promise<{ squadId: string; deck: string }> };

/** A pessoa abriu o deck: zera o "N novas" dele na lista de decks. */
export async function POST(_: Request, { params }: Ctx) {
  const { squadId, deck: slug } = await params;
  const ctx = await squadAccess(squadId);
  if (isResponse(ctx)) return ctx;
  const deck = SLUG_TO_DECK[slug];
  if (!deck) return fail(404, 'Deck não encontrado');
  await markDeckSeen(ctx.user.id, squadId, deck);
  return json({ ok: true });
}
