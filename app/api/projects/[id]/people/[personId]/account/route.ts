import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { adminAccountSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { provisionalLogin } from '@/lib/accounts';
import { placeInSquad, squadInProject } from '@/lib/squadMembership';
import { watchHealthAccess } from '@/lib/notifications/healthChange';

type Ctx = { params: Promise<{ id: string; personId: string }> };

async function pending(projectId: string, personId: string) {
  return db.person.findFirst({ where: { id: personId, projectId, userId: null, deletedAt: null }, select: { id: true, email: true } });
}

// Cria o acesso (conta + senha) de uma pessoa do projeto que ainda não tinha conta.
export async function POST(req: Request, { params }: Ctx) {
  const { id, personId } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const card = await pending(id, personId);
  if (!card) return fail(404, 'Pessoa não encontrada ou já tem acesso.');
  const body = await parse(req, adminAccountSchema);
  if (isResponse(body)) return body;
  if (await db.user.findUnique({ where: { email: body.email } })) return fail(409, 'Esse e-mail já tem uma conta no Coops.');
  if (await db.person.findFirst({ where: { projectId: id, email: body.email, deletedAt: null, NOT: { id: personId } } })) return fail(409, 'Já existe uma pessoa com esse e-mail neste projeto.');
  if (body.squadId && !(await squadInProject(id, body.squadId))) return fail(400, 'Esse squad não existe neste projeto.');
  const tellHealth = await watchHealthAccess(id);
  await db.$transaction(async (tx) => {
    const u = await tx.user.create({ data: { name: body.name, email: body.email, ...provisionalLogin(body.password), role: body.role, onboardingStep: 3, title: body.title || null, avatar: body.avatar ?? undefined } });
    await tx.person.update({ where: { id: personId }, data: { userId: u.id, name: body.name, title: body.title || null, email: body.email, avatar: body.avatar ?? undefined } });
    // o acesso já foi criado aqui: o link do convite deixa de valer
    if (card.email) await tx.invite.updateMany({ where: { projectId: id, email: card.email, status: 'PENDING' }, data: { status: 'ACCEPTED' } });
    if (body.squadId !== undefined) await placeInSquad(tx, id, personId, body.squadId);
  });
  await tellHealth(ctx.user);
  return json({ ok: true });
}

// Exclui do projeto uma pessoa que ainda não tem conta.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, personId } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const card = await pending(id, personId);
  if (!card) return fail(404, 'Pessoa não encontrada.');
  const tellHealth = await watchHealthAccess(id);
  await db.$transaction([
    // sem isso, o link do convite ainda colocaria a pessoa no projeto
    ...(card.email ? [db.invite.deleteMany({ where: { projectId: id, email: card.email, status: 'PENDING' } })] : []),
    db.leadership.updateMany({ where: { personId }, data: { deletedAt: new Date() } }),
    db.person.update({ where: { id: personId }, data: { deletedAt: new Date() } }),
  ]);
  await tellHealth(ctx.user);
  return json({ ok: true });
}
