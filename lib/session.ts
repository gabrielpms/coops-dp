import { createHmac, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';
import { hashToken } from './tokens';

export const COOKIE = 'coops_session';
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET ?? '');

/** Marca da senha atual dentro da sessão: trocar a senha derruba as sessões abertas, sem guardar nada no banco. */
const passwordMark = (hash: string | null) => createHmac('sha256', process.env.SESSION_SECRET ?? '').update(`coops-session:${hash ?? ''}`).digest('base64url').slice(0, 22);

export async function createSession(user: { id: string; passwordHash: string | null }) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET precisa ter 32+ caracteres');
  const token = await new SignJWT({ pw: passwordMark(user.passwordHash) }).setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setJti(randomUUID()).setIssuedAt().setExpirationTime('30d').sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
}

/** Sair encerra a sessão no servidor: uma cópia do cookie também deixa de valer. */
export async function destroySession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  jar.delete(COOKIE);
  if (!token) return;
  const claims = await jwtVerify(token, key()).catch(() => null);
  if (!claims?.payload.exp) return;
  const tokenHash = hashToken(token), expiresAt = new Date(claims.payload.exp * 1000);
  await db.revokedSession.createMany({ data: { tokenHash, expiresAt }, skipDuplicates: true }); // sair duas vezes ao mesmo tempo dá no mesmo
  await db.revokedSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

/** A conta da sessão, mesmo com a senha ainda provisória. Use só onde isso faz sentido: criar a senha, sair, convite. */
export async function sessionUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    const [u, revoked] = await Promise.all([db.user.findUnique({ where: { id: payload.sub } }), db.revokedSession.findUnique({ where: { tokenHash: hashToken(token) } })]);
    if (!u || revoked || u.blockedAt) return null; // conta bloqueada: a sessão deixa de valer
    // sessões abertas antes desta marca existir valem até a próxima troca de senha
    if (payload.pw === undefined) return u.passwordChangedAt && (payload.iat ?? 0) * 1000 < u.passwordChangedAt.getTime() ? null : u;
    return payload.pw === passwordMark(u.passwordHash) ? u : null;
  } catch {
    return null;
  }
}

/** A conta logada, para as páginas. Com a senha provisória, leva para a tela que cria a senha. */
export async function currentUser() {
  const u = await sessionUser();
  if (u?.passwordProvisional) redirect('/nova-senha');
  return u;
}
export type SessionUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
