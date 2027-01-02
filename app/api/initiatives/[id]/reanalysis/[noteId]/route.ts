import { fail, isResponse, json, parse } from '@/lib/api/http';
import { openInitiativeAccess } from '@/lib/initiatives';
import { apagarContexto, editarContexto, reanaliseDe } from '@/lib/reanalysisData';
import { analysisNotePatchSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string; noteId: string }> };
const responde = async (r: Awaited<ReturnType<typeof editarContexto>>, userId: string) => (r.ok ? json({ review: await reanaliseDe(r.run, userId, false) }) : fail(r.status, r.error, { code: r.code }));

/** Editar: só quem escreveu, antes de a reanálise começar ou depois de ela não terminar. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, noteId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, analysisNotePatchSchema);
  if (isResponse(body)) return body;
  return responde(await editarContexto(ctx.user.id, id, noteId, body.text), ctx.user.id);
}

/** Apagar: as mesmas regras de editar. */
export async function DELETE(_: Request, { params }: Ctx) {
  const { id, noteId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  return responde(await apagarContexto(ctx.user.id, id, noteId), ctx.user.id);
}
