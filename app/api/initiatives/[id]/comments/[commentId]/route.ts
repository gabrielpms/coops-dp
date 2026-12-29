import { db } from '@/lib/db';
import { fail, isResponse, json } from '@/lib/api/http';
import { openInitiativeAccess } from '@/lib/initiatives';

/** "Apagar": só quem escreveu, manager ou não. */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string; commentId: string }> }) {
  const { id, commentId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const c = await db.initiativeComment.findFirst({ where: { id: commentId, initiativeId: id }, select: { authorId: true } });
  if (!c) return fail(404, 'Comentário não encontrado');
  if (c.authorId !== ctx.user.id) return fail(403, 'Só quem escreveu apaga o comentário.');
  await db.initiativeComment.deleteMany({ where: { id: commentId, initiativeId: id } });
  return json({ ok: true });
}
