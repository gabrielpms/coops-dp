import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { deletionStatus, requestDeletion, withdrawDeletion } from '@/lib/privacy/deletion';
import { confirmPassword } from '@/lib/privacy/password';
import { destroySession } from '@/lib/session';
import { deletionSchema } from '@/lib/validation';
import type { DeletionRequested } from '@/lib/privacy/types';

// A pessoa pede, acompanha e desiste da exclusão da própria conta. As regras estão em lib/privacy/deletion.ts.
export async function GET() {
  const u = await requireUser();
  if (isResponse(u)) return u;
  return json(await deletionStatus(u.id));
}

export async function POST(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const b = await parse(req, deletionSchema);
  if (isResponse(b)) return b;
  const no = await confirmPassword(u, b.currentPassword, 'pedir a exclusão da conta');
  if (no) return no;
  const r = await requestDeletion(u.id);
  if (!r.ok) return fail(409, 'Antes de pedir, passe adiante os projetos que você criou e em que há outras contas.', { code: 'OWNS_PROJECT', projects: r.projects });
  if (!r.deleted) return json((await deletionStatus(u.id)) satisfies DeletionRequested, 201);
  await destroySession();
  return json({ deleted: true } satisfies DeletionRequested);
}

export async function DELETE() {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const r = await withdrawDeletion(u);
  return r.ok ? json(await deletionStatus(u.id)) : fail(r.status, r.message);
}
