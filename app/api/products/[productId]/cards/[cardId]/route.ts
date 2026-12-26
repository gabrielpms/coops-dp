import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { ecoCardSchema } from '@/lib/validation';
import { productAccess } from '@/lib/ecosystemData';

type Ctx = { params: Promise<{ productId: string; cardId: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { productId, cardId } = await params;
  const ctx = await productAccess(productId, true);
  if (isResponse(ctx)) return ctx;
  const cur = await db.ecoCard.findFirst({ where: { id: cardId, productId, deletedAt: null }, select: { deck: true } });
  if (!cur) return fail(404, 'Carta não encontrada');
  const body = await parse(req, ecoCardSchema);
  if (isResponse(body)) return body;
  if (body.deck !== cur.deck) return fail(400, 'A carta não pode mudar de deck.');
  await db.ecoCard.update({ where: { id: cardId }, data: { ...body, updatedById: ctx.user.id } });
  return json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { productId, cardId } = await params;
  const ctx = await productAccess(productId, true);
  if (isResponse(ctx)) return ctx;
  const r = await db.ecoCard.updateMany({ where: { id: cardId, productId, deletedAt: null }, data: { deletedAt: new Date(), updatedById: ctx.user.id } });
  return r.count ? json({ ok: true }) : fail(404, 'Carta não encontrada');
}
