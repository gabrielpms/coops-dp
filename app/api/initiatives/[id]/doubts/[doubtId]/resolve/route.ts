import { db } from '@/lib/db';
import { fail, isResponse, json } from '@/lib/api/http';
import { travar, TX } from '@/lib/initiativeClose';
import { closedFail, doubtGone, isClosed, NAO_ENCONTRADA, openInitiativeAccess } from '@/lib/initiatives';
import { understood } from '@/lib/agentStub';

type Ctx = { params: Promise<{ id: string; doubtId: string }> };

/** POST: "Sim, resolver dúvida" (guarda tudo o que a pessoa explicou). DELETE: "Reabrir dúvida". */
export async function POST(_: Request, { params }: Ctx) {
  const { id, doubtId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  return db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return fail(404, NAO_ENCONTRADA);
    if (isClosed(i)) return closedFail();
    const doubt = await tx.agentDoubt.findFirst({ where: { id: doubtId, initiativeId: id }, include: { messages: { where: { role: 'USER' }, orderBy: { createdAt: 'asc' } } } });
    if (!doubt) return doubtGone();
    if (!doubt.messages.length) return fail(400, 'Responda a dúvida antes de resolver.');
    await tx.agentDoubt.update({ where: { id: doubtId }, data: { resolved: true, summary: understood(doubt.messages.map((m) => m.text)) } });
    return json({ ok: true });
  }, TX);
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id, doubtId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  return db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return fail(404, NAO_ENCONTRADA);
    if (isClosed(i)) return closedFail();
    const r = await tx.agentDoubt.updateMany({ where: { id: doubtId, initiativeId: id }, data: { resolved: false, summary: null } });
    if (!r.count) return doubtGone();
    await tx.initiative.update({ where: { id }, data: { tableOpenedAt: null } });
    return json({ ok: true });
  }, TX);
}
