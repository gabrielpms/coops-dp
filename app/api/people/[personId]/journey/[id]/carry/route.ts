import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { journeyCarrySchema } from '@/lib/validation';
import { carryReached, pendingCarry } from '@/lib/journeyCarry';
import { parseActivities } from '@/lib/journeyProgress';
import { projectCycle } from '@/lib/projectCycle';
import { personAccess } from '@/lib/person';

type Ctx = { params: Promise<{ personId: string; id: string }> };
const DECIDED = 'Essa carta já foi decidida.';

/** Virada do ciclo: a própria pessoa ou um manager decide se a carta continua no ciclo atual ou se encerra. */
export async function POST(req: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const b = await parse(req, journeyCarrySchema);
  if (isResponse(b)) return b;

  const rows = await db.journeyGoal.findMany({ where: { personId, deletedAt: null }, select: { id: true, kind: true, cycle: true, progress: true, activities: true, outcome: true, continuedFromId: true } });
  const goals = rows.map((g) => ({ ...g, activities: parseActivities(g.activities) }));
  const goal = goals.find((g) => g.id === id);
  if (!goal) return fail(404, 'Carta não encontrada');

  if (b.action === 'DESFAZER') {
    const r = await db.journeyGoal.updateMany({ where: { id, personId, deletedAt: null, outcome: 'ENCERRADA' }, data: { outcome: null } });
    if (r.count) return json({ ok: true });
    return goal.outcome === 'CONTINUADA' ? fail(409, DECIDED) : fail(400, 'Essa carta não está encerrada.');
  }

  const { cycle } = await projectCycle(ctx.person.projectId);
  if (goal.cycle === cycle) return fail(400, 'Essa carta já é do ciclo atual.');
  if (goal.outcome) return fail(409, DECIDED);
  if (carryReached(goal)) return fail(400, 'Esse objetivo já foi atingido.');
  if (!pendingCarry(goals, cycle).goals.some((g) => g.id === id)) return fail(400, 'Essa carta não está entre as pendências deste ciclo.');

  // `outcome: null` na condição: com clique duplo ou duas pessoas, só a primeira decisão altera a linha.
  const undecided = { id, personId, deletedAt: null, outcome: null };
  if (b.action === 'ENCERRAR') {
    const r = await db.journeyGoal.updateMany({ where: undecided, data: { outcome: 'ENCERRADA' } });
    return r.count ? json({ ok: true }) : fail(409, DECIDED);
  }

  const copy = await db.$transaction(async (tx) => {
    const r = await tx.journeyGoal.updateMany({ where: undecided, data: { outcome: 'CONTINUADA' } });
    if (!r.count) return null;
    // lida depois da decisão, para a cópia levar o progresso mais recente
    const o = await tx.journeyGoal.findUniqueOrThrow({ where: { id } });
    const measure = o.kind === 'OBJETIVO' && b.measure !== undefined ? b.measure || null : o.measure;
    return tx.journeyGoal.create({
      data: { personId, cycle, kind: o.kind, title: o.title, why: o.why, signal: o.signal, activities: o.activities as Prisma.InputJsonValue, measure, levelFrom: o.levelFrom, levelTo: o.levelTo, practice: o.practice, progress: o.progress, continuedFromId: o.id, createdById: ctx.user.id },
      select: { id: true },
    });
  });
  return copy ? json({ goal: copy }, 201) : fail(409, DECIDED);
}
