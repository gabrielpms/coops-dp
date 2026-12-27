import type { Prisma } from '@prisma/client';
import { hashPassword } from './password';

type Client = Pick<Prisma.TransactionClient, 'person' | 'project'>;

/** Trava a conta até o fim da transação: aceitar convite e mudar papel não podem acontecer ao mesmo tempo. */
export const lockUser = (tx: Prisma.TransactionClient, userId: string) => tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;

/** A conta também é usada fora deste projeto: participa de outro ou é dona de algum. */
export async function usedElsewhere(client: Client, projectId: string, userId: string): Promise<boolean> {
  const [others, owned] = await Promise.all([
    client.person.count({ where: { userId, deletedAt: null, projectId: { not: projectId }, project: { deletedAt: null } } }),
    client.project.count({ where: { ownerId: userId, deletedAt: null } }),
  ]);
  return others + owned > 0;
}

export type AccountPatch = { email?: string; password?: string; role?: 'IC' | 'MANAGER'; blocked?: boolean };

/**
 * O que um manager pode mudar na conta de alguém do projeto. A conta vale para a plataforma toda, então:
 * se ela é usada em outro projeto, só a própria pessoa mexe; se foi a pessoa quem criou a conta, e-mail e senha são dela.
 * Devolve a mensagem de recusa, ou null se pode. Valores iguais aos atuais não contam como mudança.
 */
export function deniedAccountChange(user: { email: string; role: string; blockedAt: Date | null; managedLogin: boolean }, elsewhere: boolean, p: AccountPatch): string | null {
  const login = !!p.password || (p.email !== undefined && p.email !== user.email);
  const access = (p.role !== undefined && p.role !== user.role) || (p.blocked !== undefined && p.blocked !== !!user.blockedAt);
  if (elsewhere && (login || access)) return 'Esta conta também é usada em outro projeto. E-mail, senha, papel e bloqueio não podem ser mudados por aqui.';
  if (login && !user.managedLogin) return 'A própria pessoa criou esta conta. Só ela muda o e-mail e a senha.';
  return null;
}

/** Conta criada pela liderança: a senha é provisória, e a pessoa cria a sua no primeiro acesso. */
export const provisionalLogin = (password: string) => ({ passwordHash: hashPassword(password), managedLogin: true, passwordProvisional: true, passwordChangedAt: new Date() });

/** Encerra as conexões do Claude da conta, inclusive uma autorização que ainda não virou conexão. */
export async function dropConnections(tx: Prisma.TransactionClient, userId: string) {
  await tx.oAuthCode.deleteMany({ where: { userId, usedAt: null } });
  await tx.mcpToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}

/** A própria pessoa define a senha dela. As outras sessões e as conexões do Claude caem; quem chama renova a sessão atual. */
export async function changePassword(tx: Prisma.TransactionClient, userId: string, password: string) {
  await dropConnections(tx, userId);
  return tx.user.update({ where: { id: userId }, data: { passwordHash: hashPassword(password), passwordProvisional: false, passwordChangedAt: new Date() } });
}
