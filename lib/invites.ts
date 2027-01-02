import { again } from './privacy/retry';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { changePassword, lockUser } from './accounts';
import { verifyPassword } from './password';

/**
 * Convite por link: o código prova que a pessoa recebeu o link de quem convidou.
 * É derivado do id do convite com o segredo do servidor, então não fica guardado no banco e deixa de valer quando o convite some ou é aceito.
 */
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
function sign(inviteId: string): string {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < 32) throw new Error('SESSION_SECRET precisa ter 32+ caracteres');
  return createHmac('sha256', secret).update(`coops-invite:${inviteId}`).digest('base64url');
}
export const inviteCode = (inviteId: string) => `${inviteId}.${sign(inviteId)}`;
export const invitePath = (inviteId: string) => `/convite/${inviteCode(inviteId)}`;

/** A pessoa foi convidada e ainda não entrou: tem e-mail, mas não tem conta ligada. Para a tela vai só o sim ou não, nunca o e-mail. */
export const invitePending = (p: { userId: string | null; email: string | null }) => !p.userId && !!p.email;

/** O id do convite, se a assinatura confere. */
export function readInviteCode(code: unknown): string | null {
  if (typeof code !== 'string' || code.length > 200) return null;
  const [id, sig, ...rest] = code.split('.');
  if (rest.length || !sig || !UUID.test(id)) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** Convite pendente do código, com o projeto; null se o link não vale mais. */
export async function pendingInvite(code: unknown) {
  const id = readInviteCode(code);
  return id ? db.invite.findFirst({ where: { id, status: 'PENDING', project: { deletedAt: null } }, include: { project: { select: { name: true, owner: { select: { name: true } } } } } }) : null;
}

export const INVITE_GONE = 'Este convite não vale mais. Peça um link novo a quem convidou você.';
type Invite = { id: string; projectId: string; email: string; position: 'IC' | 'MANAGER' };

/** Liga a conta à carta da pessoa no projeto (ou cria a carta) e encerra o convite. Lança INVITE_GONE se outra pessoa chegou antes. */
export async function joinProject(tx: Prisma.TransactionClient, user: { id: string; name: string }, invite: Invite) {
  const claimed = await tx.invite.updateMany({ where: { id: invite.id, status: 'PENDING' }, data: { status: 'ACCEPTED' } });
  if (!claimed.count) throw new Error('INVITE_GONE');
  const linked = await tx.person.updateMany({ where: { projectId: invite.projectId, email: invite.email, userId: null, deletedAt: null }, data: { userId: user.id } });
  if (!linked.count) await tx.person.create({ data: { projectId: invite.projectId, userId: user.id, name: user.name, email: invite.email } });
}

export const ROLE_MISMATCH = 'Sua conta já é usada em outro projeto com um papel diferente do convite. Fale com quem convidou você.';
export const NEEDS_PASSWORD = 'Crie uma senha nova, diferente da que você recebeu, para entrar neste projeto.';

/**
 * Quem já tem conta aceita o convite. O papel ainda é da conta inteira: ele só muda se a conta não participa de nenhum projeto.
 * Se a senha foi criada pela liderança de outro projeto, a pessoa cria a sua antes de entrar neste.
 * Com projetos, o papel do convite precisa ser o mesmo, para ninguém ganhar aqui o acesso que recebeu em outro lugar.
 */
export async function acceptInvite(userId: string, invite: Invite, newPassword?: string): Promise<{ ok: true; user: { id: string; passwordHash: string | null } } | { ok: false; status: number; message: string }> {
  try {
    return await again(() => db.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const u = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, passwordProvisional: true, passwordHash: true } });
      if (u.email !== invite.email) return { ok: false as const, status: 403, message: `Este convite é para ${invite.email}. Entre com a conta desse e-mail.` };
      if (await tx.person.count({ where: { projectId: invite.projectId, userId, deletedAt: null } })) return { ok: false as const, status: 409, message: 'Você já está neste projeto.' };
      const busy = (await tx.person.count({ where: { userId, deletedAt: null, project: { deletedAt: null } } })) + (await tx.project.count({ where: { ownerId: userId, deletedAt: null } }));
      if (busy && u.role !== invite.position) return { ok: false as const, status: 409, message: ROLE_MISMATCH };
      if (u.passwordProvisional && (!newPassword || verifyPassword(newPassword, u.passwordHash))) return { ok: false as const, status: 409, message: NEEDS_PASSWORD };
      await joinProject(tx, u, invite);
      // quem conhecia a senha antiga também perde as conexões do Claude feitas com ela
      if (u.passwordProvisional) await changePassword(tx, userId, newPassword!);
      const user = await tx.user.update({ where: { id: userId }, data: { role: invite.position, onboardingStep: 3, managedLogin: false }, select: { id: true, passwordHash: true } });
      return { ok: true as const, user };
    }));
  } catch (e) {
    if ((e as Error).message === 'INVITE_GONE') return { ok: false, status: 409, message: INVITE_GONE };
    throw e;
  }
}
