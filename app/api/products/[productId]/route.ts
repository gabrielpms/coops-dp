import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { ecoProductSchema } from '@/lib/validation';
import { PRODUCT_NAME_TAKEN, productAccess, saveProduct } from '@/lib/ecosystemData';

type Ctx = { params: Promise<{ productId: string }> };

/** Edita o produto. Desligar um deck só o tira da lista: as cartas ficam e voltam quando ele é religado. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { productId } = await params;
  const ctx = await productAccess(productId, true);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, ecoProductSchema);
  if (isResponse(body)) return body;
  return (await saveProduct(ctx.product.projectId, body, { productId })) ? json({ ok: true }) : fail(409, PRODUCT_NAME_TAKEN);
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { productId } = await params;
  const ctx = await productAccess(productId, true);
  if (isResponse(ctx)) return ctx;
  await db.ecoProduct.update({ where: { id: productId }, data: { deletedAt: new Date() } });
  return json({ ok: true });
}
