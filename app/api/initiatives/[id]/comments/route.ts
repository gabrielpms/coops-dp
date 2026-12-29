import { fail, isResponse, json, parse } from '@/lib/api/http';
import { closedFail, initiativeAccess, openInitiativeAccess } from '@/lib/initiatives';
import { comentar, comentariosDe, conversaDaIniciativa, OUTRA_CONVERSA } from '@/lib/initiativeTeam';
import { initiativeCommentSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** Uma conversa da iniciativa (`?thread=`), do comentário mais antigo ao mais novo. Vale também na encerrada. */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const thread = new URL(req.url).searchParams.get('thread');
  if (!thread || !(await conversaDaIniciativa(id, thread))) return fail(400, OUTRA_CONVERSA);
  return json({ comments: await comentariosDe(id, thread, ctx.user.id) });
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, initiativeCommentSchema);
  if (isResponse(body)) return body;
  if (!(await conversaDaIniciativa(id, body.thread))) return fail(400, OUTRA_CONVERSA);
  const r = await comentar(ctx.user, ctx.initiative, body);
  if (r.ok) return json({ comment: r.comment }, 201);
  return r.status === 409 ? closedFail() : fail(r.status, r.error);
}
