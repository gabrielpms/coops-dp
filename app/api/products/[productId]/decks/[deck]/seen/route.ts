import { fail, isResponse, json } from '@/lib/api/http';
import { isEcoDeck } from '@/lib/ecosystem';
import { markEcoDeckSeen, productAccess } from '@/lib/ecosystemData';

type Ctx = { params: Promise<{ productId: string; deck: string }> };

/** A pessoa abriu o deck: zera o "N novas" dele. Vale para manager e IC. */
export async function POST(_: Request, { params }: Ctx) {
  const { productId, deck } = await params;
  const ctx = await productAccess(productId);
  if (isResponse(ctx)) return ctx;
  if (!isEcoDeck(deck)) return fail(404, 'Deck não encontrado');
  await markEcoDeckSeen(ctx.user.id, productId, deck);
  return json({ ok: true });
}
