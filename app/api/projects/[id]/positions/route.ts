import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { positionSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { nameKey } from '@/lib/positions';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, positionSchema);
  if (isResponse(body)) return body;
  const others = await db.jobPosition.findMany({ where: { projectId: id }, select: { name: true } });
  if (others.some((p) => nameKey(p.name) === nameKey(body.name))) return fail(409, 'Já existe uma posição com esse nome.');
  const position = await db.jobPosition.create({
    data: {
      projectId: id, name: body.name, responsibilities: body.responsibilities,
      levels: { create: body.levels.map((l, order) => ({ name: l.name, responsibilities: l.responsibilities, order })) },
    },
  });
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: 'position', entityId: id } });
  return json({ position: { id: position.id } }, 201);
}
