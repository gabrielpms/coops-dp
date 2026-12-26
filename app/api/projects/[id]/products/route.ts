import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { ecoProductSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { PRODUCT_NAME_TAKEN, saveProduct } from '@/lib/ecosystemData';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await requireManagerOfProject(id, 'Só o manager edita o ecossistema');
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, ecoProductSchema);
  if (isResponse(body)) return body;
  const productId = await saveProduct(id, body, { createdById: ctx.user.id });
  if (!productId) return fail(409, PRODUCT_NAME_TAKEN);
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: 'eco:product', entityId: id } });
  return json({ product: { id: productId } }, 201);
}
