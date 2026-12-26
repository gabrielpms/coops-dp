import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { positionSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { matchLevelIds, nameKey } from '@/lib/positions';

type Ctx = { params: Promise<{ id: string; pid: string }> };

// Os níveis que continuam mantêm o id (o vínculo das pessoas vai depender dele); os que saíram são apagados.
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, pid } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const position = await db.jobPosition.findFirst({ where: { id: pid, projectId: id }, include: { levels: { select: { id: true, name: true } } } });
  if (!position) return fail(404, 'Posição não encontrada');
  const body = await parse(req, positionSchema);
  if (isResponse(body)) return body;
  const levelIds = matchLevelIds(position.levels, body.levels);
  if (!levelIds) return fail(400, 'Algum nível não faz parte desta posição. Recarregue a página e tente de novo.');
  const others = await db.jobPosition.findMany({ where: { projectId: id, id: { not: pid } }, select: { name: true } });
  if (others.some((p) => nameKey(p.name) === nameKey(body.name))) return fail(409, 'Já existe uma posição com esse nome.');
  await db.$transaction(async (tx) => {
    await tx.jobPosition.update({ where: { id: pid }, data: { name: body.name, responsibilities: body.responsibilities } });
    await tx.jobLevel.deleteMany({ where: { positionId: pid, id: { notIn: levelIds.filter((l) => l !== null) } } });
    for (const [order, l] of body.levels.entries()) {
      const levelId = levelIds[order], data = { name: l.name, responsibilities: l.responsibilities, order };
      if (levelId) await tx.jobLevel.update({ where: { id: levelId }, data });
      else await tx.jobLevel.create({ data: { ...data, positionId: pid } });
    }
  });
  return json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id, pid } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const { count } = await db.jobPosition.deleteMany({ where: { id: pid, projectId: id } });
  if (!count) return fail(404, 'Posição não encontrada');
  return json({ ok: true });
}
