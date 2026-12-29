import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { closedFail, isClosed, NAO_ENCONTRADA } from '@/lib/initiatives';
import { accessibleWhere } from '@/lib/projects';

const schema = z.object({ decision: z.enum(['KEPT', 'DISCARDED'], 'Escolha entre levar para a mesa e descartar.').nullable().optional(), note: z.string().trim().max(1000, 'A nota pode ter até 1.000 caracteres.').optional() });

/** Salva a decisão ("Para a mesa" / "Descartar") e as notas na hora: fechar no meio mantém o progresso. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const { id } = await params;
  const card = await db.responseCard.findFirst({ where: { id, play: { initiative: { project: accessibleWhere(user.id) } } }, include: { play: { select: { initiative: { select: { status: true } } } } } });
  if (!card) return fail(404, NAO_ENCONTRADA); // a carta só some com a iniciativa
  if (isClosed(card.play.initiative)) return closedFail();
  const body = await parse(req, schema);
  if (isResponse(body)) return body;
  await db.responseCard.update({ where: { id }, data: { ...(body.decision !== undefined && { decision: body.decision, decidedById: body.decision ? user.id : null }), ...(body.note !== undefined && { note: body.note || null }) } });
  return json({ ok: true });
}
