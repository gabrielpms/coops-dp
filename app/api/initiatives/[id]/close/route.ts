import { fail, isResponse, json, parse } from '@/lib/api/http';
import { closedFail, initiativeAccess } from '@/lib/initiatives';
import { contarResultado, finalizar, reabrir } from '@/lib/initiativeClose';
import { closeResultSchema, closeSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** "Finalizar e registrar no perfil". */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, closeSchema);
  if (isResponse(body)) return body;
  const r = await finalizar(ctx.user, id, body);
  if (r.ok) return json({ ok: true });
  return r.status === 409 ? closedFail() : fail(r.status, r.error, r.code ? { code: r.code } : undefined); // 409: outra pessoa finalizou antes, mesma recusa das outras rotas
}

/** "Contar o resultado" (ou mudar), com a iniciativa já encerrada. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, closeResultSchema);
  if (isResponse(body)) return body;
  const r = await contarResultado(ctx.user, id, body);
  return r.ok ? json({ ok: true }) : fail(r.status, r.error);
}

/** "Reabrir". */
export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const r = await reabrir(ctx.user, id);
  return r.ok ? json({ ok: true }) : fail(r.status, r.error);
}
