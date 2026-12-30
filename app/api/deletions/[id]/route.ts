import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { answerDeletion, deletionReview } from '@/lib/privacy/deletion';
import { deletionAnswerSchema } from '@/lib/validation';
import type { DeletionAnswered } from '@/lib/privacy/types';

type Ctx = { params: Promise<{ id: string }> };

// A liderança vê e responde ao pedido de exclusão. Quem não pode responder em nenhum projeto não sabe que o pedido existe.
export async function GET(_req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const review = await deletionReview(u.id, (await params).id);
  return review ? json(review) : fail(404, 'Esse pedido não está aberto para você.');
}

export async function POST(req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  if (!(await deletionReview(u.id, id))) return fail(404, 'Esse pedido não está aberto para você.');
  const b = await parse(req, deletionAnswerSchema);
  if (isResponse(b)) return b;
  const r = await answerDeletion(u, id, b);
  return r.ok ? json(r satisfies DeletionAnswered) : fail(r.status, r.message);
}
