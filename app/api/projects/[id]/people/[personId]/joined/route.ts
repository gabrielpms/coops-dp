import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { personJoinedSchema } from '@/lib/validation';
import { requireManagerOfProject } from '@/lib/team';

type Ctx = { params: Promise<{ id: string; personId: string }> };
const NO_PERSON = 'Pessoa não encontrada neste projeto.';

// Manager informa, corrige ou tira (`joinedAt: null`) o dia em que outra pessoa do projeto entrou na empresa. Ninguém muda o próprio, e a pessoa não recebe novidade.
export async function PUT(req: Request, { params }: Ctx) {
  const { id, personId } = await params;
  const ctx = await requireManagerOfProject(id, 'Só managers definem a data de entrada na empresa.');
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, personJoinedSchema);
  if (isResponse(body)) return body;
  const person = await db.person.findFirst({ where: { id: personId, projectId: id, deletedAt: null }, select: { userId: true } });
  if (!person) return fail(404, NO_PERSON);
  if (person.userId === ctx.user.id) return fail(403, 'Outro manager define a sua data de entrada na empresa.');
  // Meia-noite em UTC, como no cadastro de pessoa: o dia gravado é o escolhido. O filtro repete para não gravar em quem saiu no meio do caminho.
  const saved = await db.person.updateMany({ where: { id: personId, projectId: id, deletedAt: null }, data: { joinedAt: body.joinedAt ? new Date(`${body.joinedAt}T00:00:00Z`) : null } });
  return saved.count ? json({ ok: true }) : fail(404, NO_PERSON);
}
