import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { deliveryImpactSchema, deliverySchema, hostOf } from '@/lib/validation';
import { ownerAccess } from '@/lib/person';

type Ctx = { params: Promise<{ personId: string; id: string }> };

// Edição completa (deck) ou só do impacto (carta em foco): o corpo decide pelo schema.
export async function PATCH(req: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await ownerAccess(personId);
  if (isResponse(ctx)) return ctx;
  // confere de novo ao gravar: a iniciativa pode ser cancelada neste instante, e o texto iria para uma entrega que já saiu do perfil
  const where = { id, personId, deletedAt: null }, sumiu = () => fail(404, 'Entrega não encontrada');
  if (!(await db.delivery.findFirst({ where, select: { id: true } }))) return sumiu();
  const raw = await req.json().catch(() => null);
  if (raw && Object.keys(raw).length === 1 && 'impact' in raw) {
    const p = deliveryImpactSchema.safeParse(raw);
    if (!p.success) return fail(400, p.error.issues[0]?.message ?? 'Dados inválidos');
    const { count } = await db.delivery.updateMany({ where, data: { impact: p.data.impact, updatedById: ctx.user.id } });
    return count ? json({ ok: true }) : sumiu();
  }
  const p = deliverySchema.safeParse(raw);
  if (!p.success) return fail(400, p.error.issues[0]?.message ?? 'Dados inválidos');
  const b = p.data;
  if (b.initiativeId && !(await db.initiative.findFirst({ where: { id: b.initiativeId, projectId: ctx.person.projectId } }))) return fail(400, 'Iniciativa não encontrada neste projeto.');
  const gravou = await db.$transaction(async (tx) => {
    const { count } = await tx.delivery.updateMany({ where, data: { title: b.title, description: b.description || null, initiativeId: b.initiativeId, status: b.status, role: b.role || null, ...(b.impact ? { impact: b.impact } : {}), ...(b.date ? { date: new Date(b.date) } : {}), updatedById: ctx.user.id } });
    if (!count) return false;
    await tx.deliveryLink.deleteMany({ where: { deliveryId: id } });
    if (b.links.length) await tx.deliveryLink.createMany({ data: b.links.map((url) => ({ deliveryId: id, url, host: hostOf(url) })) });
    return true;
  });
  return gravou ? json({ ok: true }) : sumiu();
}

/** "Tirar do perfil": só a própria pessoa. A assinatura dela em `updatedById` impede a iniciativa de devolver a entrega (lib/initiativeDelivery.ts). */
export async function DELETE(_: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await ownerAccess(personId);
  if (isResponse(ctx)) return ctx;
  const { count } = await db.delivery.updateMany({ where: { id, personId, deletedAt: null }, data: { deletedAt: new Date(), updatedById: ctx.user.id } });
  return count ? json({ ok: true }) : fail(404, 'Entrega não encontrada');
}
