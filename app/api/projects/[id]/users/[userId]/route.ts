import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { adminUserPatchSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { deniedAccountChange, dropConnections, lockUser, provisionalLogin, usedElsewhere } from '@/lib/accounts';
import { placeInSquad, squadInProject } from '@/lib/squadMembership';
import { notifyProvisionalPassword } from '@/lib/notifications/events';
import { hasOpenRequest } from '@/lib/privacy/deletion';
import { watchHealthAccess } from '@/lib/notifications/healthChange';

type Ctx = { params: Promise<{ id: string; userId: string }> };

const GONE = 'Usuário não encontrado neste projeto.';

/** Quem pode ser gerida: pessoa com conta neste projeto, que não seja a própria pessoa logada nem a dona do projeto. */
async function target(projectId: string, userId: string, meId: string) {
  const person = await db.person.findFirst({ where: { projectId, userId, deletedAt: null }, include: { user: true, project: { select: { ownerId: true } } } });
  if (!person || !person.user) return { error: fail(404, GONE) } as const;
  if (userId === meId) return { error: fail(400, 'Edite os seus próprios dados pelo seu avatar.') } as const;
  if (person.project.ownerId === userId) return { error: fail(403, 'A conta de quem criou o projeto não pode ser alterada por aqui.') } as const;
  return { person, user: person.user } as const;
}

// Manager edita um usuário do projeto. O que ele pode mudar na conta (e-mail, senha, papel e bloqueio) está em lib/accounts.ts.
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, userId } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const t = await target(id, userId, ctx.user.id);
  if ('error' in t) return t.error;
  const body = await parse(req, adminUserPatchSchema);
  if (isResponse(body)) return body;
  if (body.email && body.email !== t.user.email && (await db.user.findUnique({ where: { email: body.email } }))) return fail(409, 'Esse e-mail já tem uma conta no Coops.');
  if (body.email && body.email !== t.person.email && (await db.person.findFirst({ where: { projectId: id, email: body.email, deletedAt: null, NOT: { id: t.person.id } } }))) return fail(409, 'Já existe uma pessoa com esse e-mail neste projeto.');
  if (body.squadId && !(await squadInProject(id, body.squadId))) return fail(400, 'Esse squad não existe neste projeto.');
  const denied = await db.$transaction(async (tx) => {
    // com a conta travada, ninguém entra em outro projeto entre a conferência e a mudança
    await lockUser(tx, userId);
    const now = await tx.user.findUnique({ where: { id: userId }, select: { email: true, role: true, blockedAt: true, managedLogin: true } });
    if (!now) return GONE; // excluiu a conta enquanto isso
    const elsewhere = await usedElsewhere(tx, id, userId);
    const no = deniedAccountChange(now, elsewhere, body);
    if (no) return no;
    // conta usada em outro projeto: aqui só muda a carta da pessoa
    if (!elsewhere) {
      if (body.password) await dropConnections(tx, userId);
      await tx.user.update({ where: { id: userId }, data: {
        ...(body.name !== undefined ? { name: body.name } : {}), ...(body.title !== undefined ? { title: body.title || null } : {}), ...(body.phone !== undefined ? { phone: body.phone || null } : {}),
        ...(body.email ? { email: body.email } : {}), ...(body.role ? { role: body.role } : {}), ...(body.avatar ? { avatar: body.avatar } : {}),
        ...(body.password ? provisionalLogin(body.password) : {}), ...(body.blocked !== undefined ? { blockedAt: body.blocked ? new Date() : null } : {}),
      } });
    }
    // a carta da pessoa neste projeto acompanha
    await tx.person.update({ where: { id: t.person.id }, data: { ...(body.name !== undefined ? { name: body.name } : {}), ...(body.title !== undefined ? { title: body.title || null } : {}), ...(body.email ? { email: body.email } : {}), ...(body.avatar && !elsewhere ? { avatar: body.avatar } : {}) } });
    return null;
  });
  if (denied) return denied === GONE ? fail(404, GONE) : fail(403, denied);
  if (body.password) await notifyProvisionalPassword(ctx.user, t.person);
  if (body.squadId !== undefined) {
    const tellHealth = await watchHealthAccess(id);
    await db.$transaction((tx) => placeInSquad(tx, id, t.person.id, body.squadId ?? null));
    await tellHealth(ctx.user);
  }
  return json({ ok: true });
}

// Tira o usuário do projeto. A conta só some junto se foi criada pela liderança e não é usada em outro lugar.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, userId } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const t = await target(id, userId, ctx.user.id);
  if ('error' in t) return t.error;
  const tellHealth = await watchHealthAccess(id);
  const accountDeleted = await db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const elsewhere = await usedElsewhere(tx, id, userId);
    const account = await tx.user.findUnique({ where: { id: userId }, select: { managedLogin: true } });
    if (!account) return null; // excluiu a conta enquanto isso
    await tx.leadership.updateMany({ where: { personId: t.person.id }, data: { deletedAt: new Date() } });
    await tx.person.update({ where: { id: t.person.id }, data: { deletedAt: new Date() } });
    // o convite antigo sai junto: se a pessoa for convidada de novo, ganha um link novo
    if (t.person.email) await tx.invite.deleteMany({ where: { projectId: id, email: t.person.email } });
    // com um pedido de exclusão aberto, sair do projeto não apaga nada: quem conclui a exclusão é a própria pessoa
    if (!elsewhere && account.managedLogin && !(await hasOpenRequest(tx, userId))) { await tx.user.delete({ where: { id: userId } }); return true; }
    // a conta segue sem este projeto: a liderança de outro não herda o poder de redefinir a senha
    // e, sem outro projeto, ninguém mais poderia desbloquear a conta
    await tx.user.update({ where: { id: userId }, data: { managedLogin: false, ...(elsewhere ? {} : { blockedAt: null }) } });
    return false;
  });
  if (accountDeleted === null) return fail(404, GONE);
  await tellHealth(ctx.user);
  return json({ ok: true, accountDeleted });
}
