import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { initiativeSchema } from '@/lib/validation';
import { notifyInitiative } from '@/lib/notifications/events';
import { accessibleWhere } from '@/lib/projects';
import { deduceNeed, initialDoubts } from '@/lib/agentStub';

type Ctx = { params: Promise<{ id: string }> };

/** Nova iniciativa: basta ter acesso ao projeto, como IC ou manager. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await requireUser();
  if (isResponse(user)) return user;
  const project = await db.project.findFirst({ where: { id, ...accessibleWhere(user.id) }, select: { id: true } });
  if (!project) return fail(404, 'Projeto não encontrado');
  const body = await parse(req, initiativeSchema);
  if (isResponse(body)) return body;
  const i = await db.initiative.create({
    data: {
      projectId: id, product: body.product, problem: body.problem || null, need: body.need || null, deducedNeed: deduceNeed(body), createdById: user.id,
      doubts: { create: initialDoubts(body).map((question, position) => ({ question, position })) },
    },
  });
  await db.draft.deleteMany({ where: { userId: user.id, scope: 'initiative', entityId: id } });
  await notifyInitiative(user, id, i);
  return json({ initiative: { id: i.id } }, 201);
}
