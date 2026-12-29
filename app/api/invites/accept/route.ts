import { z } from 'zod';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { newPasswordSchema } from '@/lib/validation';
import { createSession } from '@/lib/session';
import { acceptInvite, INVITE_GONE, pendingInvite } from '@/lib/invites';
import { watchHealthAccess } from '@/lib/notifications/healthChange';

/** Quem já tem conta entra no projeto pelo link do convite. */
export async function POST(req: Request) {
  const u = await requireUser({ provisional: true });
  if (isResponse(u)) return u;
  const b = await parse(req, z.object({ code: z.string().min(1).max(200), newPassword: newPasswordSchema.optional() }));
  if (isResponse(b)) return b;
  const invite = await pendingInvite(b.code);
  if (!invite) return fail(410, INVITE_GONE);
  const tellHealth = await watchHealthAccess(invite.projectId); // quem entra pode ser a liderança de alguém
  const r = await acceptInvite(u.id, invite, b.newPassword);
  if (!r.ok) return fail(r.status, r.message);
  await tellHealth(u);
  if (b.newPassword) await createSession(r.user); // a senha pode ter mudado: esta sessão continua, as outras caem
  return json({ ok: true, next: '/hub' });
}
