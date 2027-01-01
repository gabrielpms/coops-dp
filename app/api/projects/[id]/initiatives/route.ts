import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { podeLigar, PRODUCT_CODE, PRODUTO_INDISPONIVEL } from '@/lib/ecosystemData';
import { initiativeSchema } from '@/lib/validation';
import { iniciarEntregas } from '@/lib/initiativeDelivery';
import { NAO_ESTA_NO_PROJETO, pessoasDoProjeto } from '@/lib/initiativeTeam';
import { notifyInitiative, notifyParticipants } from '@/lib/notifications/events';
import { accessibleWhere } from '@/lib/projects';
import { deduceNeed, initialDoubts } from '@/lib/agentStub';

type Ctx = { params: Promise<{ id: string }> };

/** Nova iniciativa: basta ter acesso ao projeto, como IC ou manager. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await requireUser();
  if (isResponse(user)) return user;
  const project = await db.project.findFirst({ where: { id, ...accessibleWhere(user.id) }, select: { id: true } });
  if (!project) return fail(404, 'Projeto não encontrado');
  const body = await parse(req, initiativeSchema);
  if (isResponse(body)) return body;
  // sem o campo, como em uma aba antiga: a pessoa de quem cria, se houver
  const people = body.participants ? await pessoasDoProjeto(id, body.participants)
    : await db.person.findMany({ where: { projectId: id, userId: user.id, deletedAt: null }, take: 1, select: { id: true, userId: true } });
  if (!people) return fail(400, NAO_ESTA_NO_PROJETO);
  // tudo ou nada: sem a entrega em andamento de quem participa, a iniciativa também não nasce
  const i = await db.$transaction(async (tx) => {
    if (!(await podeLigar(tx, id, body.ecoProductId))) return null;
    const nova = await tx.initiative.create({
      data: {
        projectId: id, product: body.product, problem: body.problem || null, need: body.need || null, deducedNeed: deduceNeed(body), createdById: user.id, ecoProductId: body.ecoProductId,
        doubts: { create: initialDoubts(body).map((question, position) => ({ question, position })) },
      },
    });
    await iniciarEntregas(tx, user.id, nova, people.map((p) => p.id));
    return nova;
  }, { maxWait: 5000, timeout: 15000 });
  if (!i) return fail(400, PRODUTO_INDISPONIVEL, { code: PRODUCT_CODE });
  await db.draft.deleteMany({ where: { userId: user.id, scope: 'initiative', entityId: id } });
  const called = people.map((p) => p.userId);
  await notifyParticipants(user, id, i, called);
  await notifyInitiative(user, id, i, called);
  return json({ initiative: { id: i.id } }, 201);
}
