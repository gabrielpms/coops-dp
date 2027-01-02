import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { journeyPatchSchema } from '@/lib/validation';
import { goalFraction, goalPercent, legacyLevel, parseActivities } from '@/lib/journeyProgress';
import { personAccess } from '@/lib/person';

type Ctx = { params: Promise<{ personId: string; id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const b = await parse(req, journeyPatchSchema);
  if (isResponse(b)) return b;
  return db.$transaction(async (tx) => {
    // um pedido de cada vez: as atividades ficam numa lista só, e dois pedidos juntos apagariam a mudança um do outro
    const [goal] = await tx.$queryRaw<{ kind: string; activities: unknown }[]>`SELECT "kind"::text AS "kind", "activities" FROM "JourneyGoal" WHERE "id" = ${id} AND "personId" = ${personId} AND "deletedAt" IS NULL FOR UPDATE`;
    if (!goal) return fail(404, 'Carta não encontrada');
    const acts = parseActivities(goal.activities);
    if (b.activity) {
      // o progresso do objetivo vem das atividades: não alcançada 0, parcial 0,5, alcançada 1
      if (goal.kind !== 'OBJETIVO' || b.activity.index >= acts.length) return fail(400, 'Atividade não encontrada.');
      acts[b.activity.index] = { ...acts[b.activity.index], status: b.activity.status };
      const progress = legacyLevel(goalFraction({ progress: 0, activities: acts }));
      await tx.journeyGoal.update({ where: { id }, data: { activities: acts, progress } });
      return json({ ok: true, progress, percent: goalPercent({ progress, activities: acts }) });
    }
    if (acts.length) return fail(400, 'Este objetivo tem atividades: marque o estado de cada uma.');
    await tx.journeyGoal.update({ where: { id }, data: { progress: b.progress ?? 0 } });
    return json({ ok: true });
  }, { maxWait: 5000, timeout: 10000 });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const r = await db.journeyGoal.updateMany({ where: { id, personId, deletedAt: null }, data: { deletedAt: new Date() } });
  return r.count ? json({ ok: true }) : fail(404, 'Carta não encontrada');
}
