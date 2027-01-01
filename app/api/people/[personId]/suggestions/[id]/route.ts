import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { suggestionAnswerSchema } from '@/lib/validation';
import { personAccess } from '@/lib/person';
import { notifySuggestionAccepted } from '@/lib/notifications/events';
import { answerSuggestion, withdrawSuggestion } from '@/lib/suggestions';

type Ctx = { params: Promise<{ personId: string; id: string }> };
const find = (personId: string, id: string) => db.studySuggestion.findFirst({ where: { id, personId }, select: { createdById: true, status: true } });

// "Pôr na fila" e "Agora não": só a própria pessoa responde.
export async function PATCH(req: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  if (!ctx.isOwn) return fail(403, 'Só a própria pessoa responde a esta sugestão.');
  const body = await parse(req, suggestionAnswerSchema);
  if (isResponse(body)) return body;
  if (!(await find(personId, id))) return fail(404, 'Sugestão não encontrada');
  const done = await answerSuggestion(personId, id, body.answer === 'ACEITAR');
  if (!done) return fail(409, (await find(personId, id))?.status === 'RETIRADA' ? 'Esta sugestão foi retirada por quem a enviou.' : 'Você já respondeu a esta sugestão.');
  if (done.itemId) await notifySuggestionAccepted(ctx.user, ctx.person, done.suggestion);
  return json({ ok: true, itemId: done.itemId });
}

// Retirar: só quem sugeriu, e só enquanto espera resposta.
export async function DELETE(_: Request, { params }: Ctx) {
  const { personId, id } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const cur = await find(personId, id);
  // o 403 vem antes da situação: outro manager não descobre por aqui que a pessoa recusou
  if (ctx.isManager && !cur) return fail(404, 'Sugestão não encontrada');
  if (cur?.createdById !== ctx.user.id) return fail(403, 'Só quem sugeriu pode retirar a sugestão.');
  if (!(await withdrawSuggestion(ctx.person, id, ctx.user.id))) return fail(409, (await find(personId, id))?.status === 'RETIRADA' ? 'Esta sugestão já foi retirada.' : 'Esta sugestão já foi respondida. Recarregue a página para ver.');
  return json({ ok: true });
}
