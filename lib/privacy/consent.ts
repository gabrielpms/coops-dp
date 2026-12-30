import type { Prisma } from '@prisma/client';

export const NO_CONSENT_MSG = 'Concorde com o que é guardado para responder ao check-in de saúde.';

/** A pessoa concordou em guardar as respostas de saúde neste projeto. Trava a carta dela, para o acordo não ser retirado no meio da gravação. */
export async function hasHealthConsent(tx: Prisma.TransactionClient, personId: string, userId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<unknown[]>`SELECT "id" FROM "Person" WHERE "id" = ${personId} AND "userId" = ${userId} AND "deletedAt" IS NULL AND "healthConsentAt" IS NOT NULL FOR SHARE`;
  return rows.length > 0;
}
