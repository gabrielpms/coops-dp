import { fail } from '../api/http';
import { verifyPassword } from '../password';
import { clearThrottle, throttled } from '../throttle';

/** Confirma a senha atual, com o limite de tentativas de Meus dados. Devolve a resposta de recusa, ou null se confere. `why` completa "Para …, confirme sua senha atual." */
export async function confirmPassword(user: { id: string; passwordHash: string | null }, password: string | undefined, why: string) {
  const ask = `Para ${why}, confirme sua senha atual.`;
  if (!password) return fail(403, ask);
  const wait = await throttled([['password', user.id]]);
  if (wait) return wait;
  if (!verifyPassword(password, user.passwordHash)) return fail(403, `${ask} A que você escreveu não confere.`);
  await clearThrottle('password', user.id);
  return null;
}
