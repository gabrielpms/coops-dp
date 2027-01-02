import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { suggestionSchema } from '@/lib/validation';
import { personAccess } from '@/lib/person';
import { notifySuggestion } from '@/lib/notifications/events';

type Ctx = { params: Promise<{ personId: string }> };

// O manager sugere um conteúdo. Ele só entra no Brain gym quando a pessoa aceita.
export async function POST(req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  if (ctx.isOwn) return fail(403, 'No seu Brain gym, adicione o conteúdo direto.');
  if (!ctx.isManager) return fail(403, 'Só managers sugerem conteúdo.');
  const body = await parse(req, suggestionSchema);
  if (isResponse(body)) return body;
  if (body.skillId && !(await db.skill.findFirst({ where: { id: body.skillId, projectId: ctx.person.projectId } }))) return fail(400, 'Skill não encontrada neste projeto.');
  const s = await db.studySuggestion.create({ data: { personId, type: body.type, title: body.title, url: body.url || null, skillId: body.skillId, total: body.total, reason: body.reason || null, createdById: ctx.user.id } });
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: body.fromSkill ? `study-suggestion:${body.skillId}` : 'study-suggestion', entityId: personId } });
  await notifySuggestion(ctx.user, ctx.person, s);
  return json({ suggestion: { id: s.id } }, 201);
}
