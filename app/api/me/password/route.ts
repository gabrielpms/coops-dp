import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { changePassword } from '@/lib/accounts';
import { verifyPassword } from '@/lib/password';
import { createSession } from '@/lib/session';
import { newPasswordSchema } from '@/lib/validation';

const schema = z.object({ newPassword: newPasswordSchema });

// Primeiro acesso: quem entrou com a senha provisória cria a sua. Depois disso, a troca é em Meus dados e pede a senha atual.
export async function POST(req: Request) {
  const u = await requireUser({ provisional: true });
  if (isResponse(u)) return u;
  if (!u.passwordProvisional) return fail(409, 'Você já criou a sua senha. Para trocar, abra Meus dados.');
  const b = await parse(req, schema);
  if (isResponse(b)) return b;
  if (verifyPassword(b.newPassword, u.passwordHash)) return fail(400, 'Escolha uma senha diferente da que você recebeu.');
  await createSession(await db.$transaction((tx) => changePassword(tx, u.id, b.newPassword)));
  return json({ ok: true, next: '/hub' });
}
