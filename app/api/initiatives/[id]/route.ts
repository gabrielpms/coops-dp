import { fail, isResponse, json, parse } from '@/lib/api/http';
import { editarIniciativa, excluirIniciativa } from '@/lib/initiativeEdit';
import { canDelete, closedFail, initiativeAccess, openInitiativeAccess } from '@/lib/initiatives';
import { initiativePatchSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** "Salvar mudanças": manda só os textos e o produto do Ecossistema que a pessoa mudou. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, initiativePatchSchema);
  if (isResponse(body)) return body;
  const r = await editarIniciativa(ctx.user, id, body);
  if (r.ok) return json({ ok: true });
  return r.status === 409 ? closedFail() : fail(r.status, r.error, 'code' in r ? { code: r.code } : undefined);
}

/** "Excluir iniciativa": vale também na encerrada. */
export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  if (!canDelete(ctx.user, ctx.initiative)) return fail(403, 'Só quem abriu a iniciativa ou um manager pode excluir.');
  const r = await excluirIniciativa(ctx.user, id);
  return r.ok ? json({ ok: true }) : fail(r.status, r.error);
}
