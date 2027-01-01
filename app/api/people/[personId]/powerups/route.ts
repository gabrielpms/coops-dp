import { db } from '@/lib/db';
import { isResponse, json, parse } from '@/lib/api/http';
import { powerUpSchema } from '@/lib/validation';
import { personAccess } from '@/lib/person';

type Ctx = { params: Promise<{ personId: string }> };

// Power up: a pessoa e o manager veem o resultado; os dois podem cadastrar.
export async function POST(req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, powerUpSchema);
  if (isResponse(body)) return body;
  // Curso de power up também vira conteúdo do Brain gym (tipo Curso), para os dois mostrarem o mesmo andamento. Os dois nascem juntos ou nenhum.
  const skill = body.type === 'CURSO' && body.skill ? await db.skill.findFirst({ where: { projectId: ctx.person.projectId, name: body.skill }, select: { id: true } }) : null;
  const progress = body.type === 'MENTORIA' ? 0 : body.progress, completedAt = progress >= 100 ? new Date() : null;
  const p = await db.$transaction(async (tx) => {
    const pu = await tx.powerUp.create({ data: { personId, type: body.type, name: body.name, skill: body.skill || null, frequency: body.type === 'MENTORIA' ? body.frequency || null : null, progress, completedAt, createdById: ctx.user.id } });
    // só 100% vira 10 de 10: sem isso, um curso em 95% nasceria concluído no Brain gym
    if (body.type === 'CURSO') await tx.studyItem.create({ data: { personId, type: 'CURSO', title: body.name, skillId: skill?.id ?? null, total: 10, progress: progress >= 100 ? 10 : Math.min(9, Math.round(progress / 10)), completedAt, powerUpId: pu.id } });
    return pu;
  });
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: 'powerup', entityId: personId } });
  return json({ powerUp: { id: p.id } }, 201);
}
