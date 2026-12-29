import { db } from '@/lib/db';
import { fail, isResponse, json, requireUser } from '@/lib/api/http';
import { closedFail, isClosed, NAO_ENCONTRADA } from '@/lib/initiatives';
import { accessibleWhere } from '@/lib/projects';

/** "Revisar de novo": volta todas as cartas do deck para pendentes (notas e conversas ficam). */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const { id } = await params;
  const play = await db.toolPlay.findFirst({ where: { id, initiative: { project: accessibleWhere(user.id) } }, include: { initiative: { select: { status: true } } } });
  if (!play) return fail(404, NAO_ENCONTRADA); // o deck só some com a iniciativa
  if (isClosed(play.initiative)) return closedFail();
  await db.responseCard.updateMany({ where: { playId: id }, data: { decision: null, decidedById: null } });
  return json({ ok: true });
}
