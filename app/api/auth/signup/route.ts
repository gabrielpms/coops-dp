import { db } from '@/lib/db';
import { createSession } from '@/lib/session';
import { fail, json, parse, isResponse } from '@/lib/api/http';
import { INVITE_GONE, joinProject, pendingInvite } from '@/lib/invites';
import { watchHealthAccess } from '@/lib/notifications/healthChange';
import { hashPassword } from '@/lib/password';
import { clientIp, throttled } from '@/lib/throttle';
import { signupSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body = await parse(req, signupSchema);
  if (isResponse(body)) return body;
  const wait = await throttled([['signup', clientIp(req)]]);
  if (wait) return wait;
  // Só o link do convite coloca a pessoa num projeto: ter o mesmo e-mail não basta, porque o e-mail não é verificado.
  const invite = body.invite ? await pendingInvite(body.invite) : null;
  if (body.invite && !invite) return fail(409, INVITE_GONE);
  if (invite && invite.email !== body.email) return fail(400, `Este convite é para ${invite.email}. Use esse e-mail.`);
  const exists = await db.user.findUnique({ where: { email: body.email } });
  if (exists) return fail(409, 'Já existe uma conta com esse e-mail. Use "Entrar".');
  const tellHealth = invite && (await watchHealthAccess(invite.projectId)); // quem entra pode ser a liderança de alguém
  try {
    const user = await db.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { name: body.name, email: body.email, phone: body.phone || null, passwordHash: hashPassword(body.password), role: invite?.position ?? body.role, onboardingStep: invite ? 3 : 2 },
      });
      if (invite) await joinProject(tx, u, invite);
      return u;
    });
    await tellHealth?.(user);
    await createSession(user);
    return json({ ok: true, next: invite ? '/hub' : '/primeiro-acesso' }, 201);
  } catch (e) {
    if ((e as Error).message === 'INVITE_GONE') return fail(409, INVITE_GONE);
    throw e;
  }
}
