import { db } from '@/lib/db';
import { isResponse, json, parse } from '@/lib/api/http';
import { journeySchema } from '@/lib/validation';
import { projectCycle } from '@/lib/projectCycle';
import { personAccess } from '@/lib/person';

type Ctx = { params: Promise<{ personId: string }> };

/** A própria pessoa ou um manager do projeto monta a jornada (o IC só vê/edita a dele; o manager monta a dos outros). */
export async function POST(req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const b = await parse(req, journeySchema);
  if (isResponse(b)) return b;
  const g = await db.journeyGoal.create({ data: { personId, cycle: (await projectCycle(ctx.person.projectId)).cycle, kind: b.kind, title: b.title, why: b.why || null, signal: b.kind === 'OBJETIVO' && !b.activities.length ? b.signal || null : null, activities: b.kind === 'OBJETIVO' ? b.activities : [], measure: b.kind === 'OBJETIVO' ? b.measure || null : null, levelFrom: b.kind === 'FOCO' ? b.levelFrom : null, levelTo: b.kind === 'FOCO' ? b.levelTo : null, practice: b.kind === 'FOCO' ? b.practice || null : null, createdById: ctx.user.id } });
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: `journey:${b.kind}`, entityId: personId } });
  return json({ goal: { id: g.id } }, 201);
}
