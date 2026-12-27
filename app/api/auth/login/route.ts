import { db } from '@/lib/db';
import { createSession } from '@/lib/session';
import { verifyPassword } from '@/lib/password';
import { fail, json, parse, isResponse } from '@/lib/api/http';
import { clearThrottle, clientIp, throttled } from '@/lib/throttle';
import { loginSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const body = await parse(req, loginSchema);
  if (isResponse(body)) return body;
  const ip = clientIp(req), pair = `${body.email}|${ip ?? ''}`;
  const wait = await throttled([['loginPair', pair], ['loginIp', ip], ['loginEmail', body.email]]);
  if (wait) return wait;
  const user = await db.user.findUnique({ where: { email: body.email } });
  // Mesma resposta (e mesmo custo de tempo) para e-mail inexistente e senha errada.
  const ok = verifyPassword(body.password, user?.passwordHash);
  if (!user || !ok) return fail(401, 'E-mail ou senha incorretos.');
  if (user.blockedAt) return fail(403, 'Seu acesso está bloqueado. Fale com a liderança do projeto.');
  await clearThrottle('loginPair', pair);
  await createSession(user);
  return json(user.passwordProvisional ? { ok: true, next: '/nova-senha', provisional: true } : { ok: true, next: '/hub' });
}
