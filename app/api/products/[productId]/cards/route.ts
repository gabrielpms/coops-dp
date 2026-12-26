import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { ecoCardSchema } from '@/lib/validation';
import { productAccess } from '@/lib/ecosystemData';
import { projectCycle } from '@/lib/projectCycle';

type Ctx = { params: Promise<{ productId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { productId } = await params;
  const ctx = await productAccess(productId, true);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, ecoCardSchema);
  if (isResponse(body)) return body;
  if (!ctx.product.decks.includes(body.deck)) return fail(400, 'Este deck está desligado neste produto. Ligue o deck para criar cartas.');
  const { cycle } = await projectCycle(ctx.product.projectId);
  const c = await db.ecoCard.create({ data: { ...body, productId, cycle, createdById: ctx.user.id, updatedById: ctx.user.id } });
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: `eco:${body.deck}`, entityId: productId } });
  return json({ card: { id: c.id } }, 201);
}
