import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { healthSchema } from '@/lib/validation';
import { projectCycle } from '@/lib/projectCycle';
import { ownerAccess } from '@/lib/person';
import { hasHealthConsent, NO_CONSENT_MSG } from '@/lib/privacy/consent';

type Ctx = { params: Promise<{ personId: string }> };

// Check-in de saúde: só a própria pessoa responde; ela e a liderança direta veem (lib/healthAccess.ts).
export async function POST(req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await ownerAccess(personId);
  if (isResponse(ctx)) return ctx;
  const b = await parse(req, healthSchema);
  if (isResponse(b)) return b;
  const { cycle } = await projectCycle(ctx.person.projectId);
  // com a carta travada, a resposta não entra depois de a pessoa retirar o acordo
  const c = await db.$transaction(async (tx) => ((await hasHealthConsent(tx, personId, ctx.user.id)) ? tx.healthCheckin.create({ data: { personId, cycle, saude: b.saude, design: b.design, produto: b.produto, negocio: b.negocio, note: b.note || null } }) : null));
  if (!c) return fail(409, NO_CONSENT_MSG, { code: 'NO_CONSENT' });
  return json({ checkin: { id: c.id } }, 201);
}
