import { createHmac } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db } from './db';

export const COOKIE = 'coops_session';
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET ?? '');

/** Marca da senha atual dentro da sessão: trocar a senha derruba as sessões abertas, sem guardar nada no banco. */
const passwordMark = (hash: string | null) => createHmac('sha256', process.env.SESSION_SECRET ?? '').update(`coops-session:${hash ?? ''}`).digest('base64url').slice(0, 22);

export async function createSession(user: { id: string; passwordHash: string | null }) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET precisa ter 32+ caracteres');
  const token = await new SignJWT({ pw: passwordMark(user.passwordHash) }).setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setIssuedAt().setExpirationTime('30d').sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    const u = await db.user.findUnique({ where: { id: payload.sub } });
    if (!u || u.blockedAt) return null; // conta bloqueada: a sessão deixa de valer
    // sessões abertas antes desta marca existir valem até vencer (30 dias)
    return payload.pw === undefined || payload.pw === passwordMark(u.passwordHash) ? u : null;
  } catch {
    return null;
  }
}
export type SessionUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
