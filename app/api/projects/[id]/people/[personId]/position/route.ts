import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { LEVEL_GONE, personPositionSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { setPersonLevel } from '@/lib/positionData';
import { notifyPosition } from '@/lib/notifications/events';

type Ctx = { params: Promise<{ id: string; personId: string }> };
const NO_PERSON = 'Pessoa não encontrada neste projeto.';

// Manager define o nível de outra pessoa do projeto (a posição vem do nível) ou tira os dois (`levelId: null`). Ninguém define o próprio.
export async function PUT(req: Request, { params }: Ctx) {
  const { id, personId } = await params;
  const ctx = await requireManagerOfProject(id, 'Só managers definem posição e nível.');
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, personPositionSchema);
  if (isResponse(body)) return body;
  const person = await db.person.findFirst({ where: { id: personId, projectId: id, deletedAt: null }, select: { id: true, projectId: true, userId: true } });
  if (!person) return fail(404, NO_PERSON);
  if (person.userId === ctx.user.id) return fail(403, 'Outro manager define a sua posição e o seu nível.');
  const saved = await setPersonLevel(id, personId, body.levelId);
  if (saved === 'NO_LEVEL') return fail(400, LEVEL_GONE);
  if (saved === 'NO_PERSON') return fail(404, NO_PERSON);
  if (saved.changed) await notifyPosition(ctx.user, person);
  return json({ ok: true });
}
