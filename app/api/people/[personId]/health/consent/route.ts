import { db } from '@/lib/db';
import { isResponse, json } from '@/lib/api/http';
import { ownerAccess } from '@/lib/person';
import type { HealthConsent } from '@/lib/privacy/types';

type Ctx = { params: Promise<{ personId: string }> };

// O acordo da saúde vale por projeto, e só a própria pessoa dá ou retira.
export async function POST(_req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await ownerAccess(personId);
  if (isResponse(ctx)) return ctx;
  // já concordou: a data do primeiro acordo continua
  await db.person.updateMany({ where: { id: personId, healthConsentAt: null }, data: { healthConsentAt: new Date() } });
  const p = await db.person.findUniqueOrThrow({ where: { id: personId }, select: { healthConsentAt: true } });
  return json({ consentAt: p.healthConsentAt?.toISOString() ?? null } satisfies HealthConsent);
}

// Retirar apaga as respostas e o rascunho deste projeto.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await ownerAccess(personId);
  if (isResponse(ctx)) return ctx;
  await db.$transaction(async (tx) => {
    // primeiro o acordo: quem estiver respondendo agora espera aqui e é recusado
    await tx.person.update({ where: { id: personId }, data: { healthConsentAt: null } });
    await tx.healthCheckin.deleteMany({ where: { personId } });
    await tx.draft.deleteMany({ where: { scope: 'health', entityId: personId } });
  });
  return json({ consentAt: null } satisfies HealthConsent);
}
