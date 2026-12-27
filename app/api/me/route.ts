import { db } from '@/lib/db';
import { userPatchSchema } from '@/lib/validation';
import { changePassword } from '@/lib/accounts';
import { clearThrottle, throttled } from '@/lib/throttle';
import { verifyPassword } from '@/lib/password';
import { createSession } from '@/lib/session';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';

export async function GET() {
  const u = await requireUser();
  if (isResponse(u)) return u;
  return json({ id: u.id, name: u.name, email: u.email, phone: u.phone, title: u.title, role: u.role, avatar: u.avatar, onboardingStep: u.onboardingStep });
}

// Dados do usuário (M4). Trocar o e-mail ou a senha muda o login, então exige a senha atual.
export async function PATCH(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const body = await parse(req, userPatchSchema);
  if (isResponse(body)) return body;
  const { currentPassword, newPassword, email, ...rest } = body;
  const data: Record<string, unknown> = { ...rest };
  const newEmail = !!email && email !== u.email;
  if (newEmail || newPassword) {
    const what = newPassword ? 'a senha' : 'o e-mail';
    if (!currentPassword) return fail(403, `Para trocar ${what}, confirme sua senha atual.`);
    const wait = await throttled([['password', u.id]]);
    if (wait) return wait;
    if (!verifyPassword(currentPassword, u.passwordHash)) return fail(403, `Para trocar ${what}, confirme sua senha atual. A que você escreveu não confere.`);
    await clearThrottle('password', u.id);
    if (newPassword && newPassword === currentPassword) return fail(400, 'A nova senha é igual à atual. Escolha outra.');
  }
  if (newEmail) {
    if (await db.user.findUnique({ where: { email } })) return fail(409, 'Esse e-mail já está em uso por outra conta.');
    data.email = email;
  }
  const next = await db.$transaction(async (tx) => {
    if (newPassword) await changePassword(tx, u.id, newPassword);
    const n = await tx.user.update({ where: { id: u.id }, data });
    // "As mudanças aparecem em todos os projetos": cartas ligadas a esta conta acompanham
    await tx.person.updateMany({ where: { userId: u.id }, data: { ...(body.name ? { name: body.name } : {}), ...(body.title !== undefined ? { title: body.title || null } : {}), ...(data.email ? { email: data.email as string } : {}) } });
    if (body.avatar) {
      // Cartas de liderança mantêm a coroa; as demais recebem o avatar como veio
      const leaders = await tx.person.findMany({ where: { userId: u.id, deletedAt: null, leads: { is: { deletedAt: null } } }, select: { id: true } });
      const ids = leaders.map((l) => l.id);
      await tx.person.updateMany({ where: { userId: u.id, id: { notIn: ids } }, data: { avatar: body.avatar } });
      if (ids.length) await tx.person.updateMany({ where: { id: { in: ids } }, data: { avatar: { ...body.avatar, crown: true } } });
    }
    return n;
  });
  if (newPassword) await createSession(next); // as outras sessões caem; esta continua
  return json({ id: next.id, name: next.name, title: next.title, email: next.email, avatar: next.avatar });
}
