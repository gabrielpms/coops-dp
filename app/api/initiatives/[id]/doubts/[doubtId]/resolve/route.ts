import { db } from '@/lib/db';
import { fail, isResponse, json } from '@/lib/api/http';
import { openInitiativeAccess } from '@/lib/initiatives';
import { understood } from '@/lib/agentStub';

type Ctx = { params: Promise<{ id: string; doubtId: string }> };

/** POST: "Sim, resolver dúvida" (guarda tudo o que a pessoa explicou). DELETE: "Reabrir dúvida". */
export async function POST(_: Request, { params }: Ctx) {
  const { id, doubtId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const messages = await db.agentMessage.findMany({ where: { doubtId, role: 'USER', doubt: { initiativeId: id } }, orderBy: { createdAt: 'asc' } });
  if (!messages.length) return fail(400, 'Responda a dúvida antes de resolver.');
  await db.agentDoubt.update({ where: { id: doubtId }, data: { resolved: true, summary: understood(messages.map((m) => m.text)) } });
  return json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id, doubtId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const r = await db.agentDoubt.updateMany({ where: { id: doubtId, initiativeId: id }, data: { resolved: false, summary: null } });
  if (!r.count) return fail(404, 'Dúvida não encontrada');
  await db.initiative.update({ where: { id }, data: { tableOpenedAt: null } });
  return json({ ok: true });
}
