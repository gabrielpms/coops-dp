import { z } from 'zod';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { newPasswordSchema } from '@/lib/validation';
import { createSession } from '@/lib/session';
import { acceptInvite, INVITE_GONE, pendingInvite } from '@/lib/invites';

/** Quem já tem conta entra no projeto pelo link do convite. */
export async function POST(req: Request) {
  const u = await requireUser({ provisional: true });
  if (isResponse(u)) return u;
  const b = await parse(req, z.object({ code: z.string().min(1).max(200), newPassword: newPasswordSchema.optional() }));
  if (isResponse(b)) return b;
  const invite = await pendingInvite(b.code);
  if (!invite) return fail(409, INVITE_GONE);
  const r = await acceptInvite(u.id, invite, b.newPassword);
  if (!r.ok) return fail(r.status, r.message);
  if (b.newPassword) await createSession(r.user); // a senha pode ter mudado: esta sessão continua, as outras caem
  return json({ ok: true, next: '/hub' });
}
