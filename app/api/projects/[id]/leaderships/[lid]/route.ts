import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { usedElsewhere } from '@/lib/accounts';
import { leadershipSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';
import { setLeadershipLinks } from '@/lib/leadership';
import { watchHealthAccess } from '@/lib/notifications/healthChange';

type Ctx = { params: Promise<{ id: string; lid: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id, lid } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const lead = await db.leadership.findFirst({ where: { id: lid, projectId: id, deletedAt: null } });
  if (!lead) return fail(404, 'Liderança não encontrada');
  const body = await parse(req, leadershipSchema);
  if (isResponse(body)) return body;
  const tellHealth = await watchHealthAccess(id);
  try {
    await db.$transaction(async (tx) => {
      const { userId } = await tx.person.findUniqueOrThrow({ where: { id: lead.personId }, select: { userId: true } });
      // conta usada em outro projeto: o avatar é só da pessoa (a própria pessoa muda o dela)
      const avatar = !userId || userId === ctx.user.id || !(await usedElsewhere(tx, id, userId)) ? body.avatar : undefined;
      await tx.person.update({ where: { id: lead.personId }, data: { name: body.name, title: body.title || null, ...(avatar ? { avatar: { ...avatar, crown: true } } : {}) } });
      // O avatar da conta (cabeçalho) acompanha a carta, senão os dois ficam diferentes
      if (avatar && userId) await tx.user.update({ where: { id: userId }, data: { avatar: { ...avatar, crown: true } } });
      await setLeadershipLinks(tx, lid, id, body.squadIds, body.memberIds.filter((m) => m !== lead.personId));
    });
  } catch (e) {
    if ((e as Error).message === 'INVALID_LINKS') return fail(400, 'Algum squad ou pessoa escolhido não faz parte deste projeto.');
    throw e;
  }
  await tellHealth(ctx.user);
  return json({ ok: true });
}

// Remover a liderança tira o papel e as associações; a carta da pessoa continua no Time.
export async function DELETE(_: Request, { params }: Ctx) {
  const { id, lid } = await params;
  const ctx = await requireManagerOfProject(id);
  if (isResponse(ctx)) return ctx;
  const lead = await db.leadership.findFirst({ where: { id: lid, projectId: id, deletedAt: null } });
  if (!lead) return fail(404, 'Liderança não encontrada');
  const tellHealth = await watchHealthAccess(id);
  await db.$transaction([
    db.leadershipSquad.deleteMany({ where: { leadershipId: lid } }),
    db.leadershipMember.deleteMany({ where: { leadershipId: lid } }),
    db.leadership.update({ where: { id: lid }, data: { deletedAt: new Date() } }),
  ]);
  await tellHealth(ctx.user);
  return json({ ok: true });
}
