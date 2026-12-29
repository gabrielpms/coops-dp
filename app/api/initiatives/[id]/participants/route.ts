import { fail, isResponse, json, parse } from '@/lib/api/http';
import { closedFail, openInitiativeAccess } from '@/lib/initiatives';
import { editarParticipantes } from '@/lib/initiativeTeam';
import { participantsPatchSchema } from '@/lib/validation';

/** "Editar participantes": manda só quem entrou e quem saiu. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, participantsPatchSchema);
  if (isResponse(body)) return body;
  const r = await editarParticipantes(ctx.user, id, body);
  if (r.ok) return json({ ok: true });
  return r.status === 409 ? closedFail() : fail(r.status, r.error);
}
