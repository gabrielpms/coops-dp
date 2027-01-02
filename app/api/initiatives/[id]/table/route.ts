import { db } from '@/lib/db';
import { fail, isResponse, json } from '@/lib/api/http';
import { travar, TX } from '@/lib/initiativeClose';
import { closedFail, isClosed, NAO_ENCONTRADA, openInitiativeAccess } from '@/lib/initiatives';

type Ctx = { params: Promise<{ id: string }> };

/** "Isso mesmo, abrir a mesa": só com todas as dúvidas resolvidas. */
export async function POST(_: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  return db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return fail(404, NAO_ENCONTRADA);
    if (isClosed(i)) return closedFail();
    const open = await tx.agentDoubt.count({ where: { initiativeId: id, resolved: false } });
    if (open) return fail(409, `Faltam resolver ${open} ${open === 1 ? 'dúvida' : 'dúvidas'}.`);
    await tx.initiative.update({ where: { id }, data: { tableOpenedAt: new Date() } });
    return json({ ok: true });
  }, TX);
}
