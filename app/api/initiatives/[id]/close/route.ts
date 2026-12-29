import { db } from '@/lib/db';
import { isResponse, json, parse } from '@/lib/api/http';
import { closedFail, initiativeAccess } from '@/lib/initiatives';
import { closeSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** "Finalizar e registrar no perfil". */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, closeSchema);
  if (isResponse(body)) return body;
  // a condição vai na própria gravação: se duas pessoas finalizam ao mesmo tempo, vale a primeira
  const r = await db.initiative.updateMany({ where: { id, status: 'ABERTA' }, data: { status: 'ENCERRADA', closeOutcome: body.outcome, closeNote: body.note || null, closedAt: new Date() } });
  if (!r.count) return closedFail();
  return json({ ok: true });
}

/** "Reabrir". */
export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  await db.initiative.update({ where: { id }, data: { status: 'ABERTA', closeOutcome: null, closeNote: null, closedAt: null } });
  return json({ ok: true });
}
