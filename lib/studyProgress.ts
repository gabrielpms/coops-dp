import { db } from './db';

/**
 * Grava progresso e anotações de um conteúdo, com a data em que foi concluído: entra ao chegar ao total, sai se o progresso voltar
 * e não muda se já estava concluído. O power up de origem acompanha, em %. Falso: o conteúdo não existe ou já saiu do deck.
 */
export async function saveStudy(personId: string, id: string, input: { progress?: number; notes?: string }): Promise<boolean> {
  return db.$transaction(async (tx) => {
    // um pedido de cada vez: o segundo espera aqui e já encontra a data que o primeiro gravou
    const [cur] = await tx.$queryRaw<{ progress: number; total: number; powerUpId: string | null }[]>`SELECT "progress", "total", "powerUpId" FROM "StudyItem" WHERE "id" = ${id} AND "personId" = ${personId} AND "deletedAt" IS NULL FOR UPDATE`;
    if (!cur) return false;
    const progress = input.progress === undefined ? undefined : Math.min(input.progress, cur.total);
    const was = cur.progress >= cur.total, is = progress === undefined ? was : progress >= cur.total;
    const completed = was === is ? {} : { completedAt: is ? new Date() : null };
    await tx.studyItem.update({ where: { id }, data: { ...(progress !== undefined ? { progress } : {}), ...(input.notes !== undefined ? { notes: input.notes || null } : {}), ...completed } });
    if (progress !== undefined && cur.powerUpId) await tx.powerUp.updateMany({ where: { id: cur.powerUpId, deletedAt: null }, data: { progress: Math.round((progress / cur.total) * 100), ...completed } });
    return true;
  }, { maxWait: 5000, timeout: 10000 });
}
