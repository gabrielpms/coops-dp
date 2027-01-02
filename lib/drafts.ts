import type { Prisma } from '@prisma/client';
import { db } from './db';
import { accessibleWhere } from './projects';
import type { ProjectDraft } from '@/components/wizard/ProjectDeck';

/** Rascunho de deck de perguntas, lido junto com a página para o deck abrir sem esperar. */
export async function readDraft<T>(userId: string, scope: string, entityId = ''): Promise<{ form: T; step: number } | null> {
  const d = await db.draft.findUnique({ where: { userId_scope_entityId: { userId, scope, entityId } } });
  const p = d?.payload as { form?: T; step?: number } | null | undefined;
  return p?.form ? { form: p.form, step: p.step ?? 0 } : null;
}

export const readProjectDraft = (userId: string, entityId = ''): Promise<ProjectDraft | null> => readDraft(userId, 'project', entityId);

/** Vários rascunhos do mesmo usuário numa única consulta (evita uma ida ao banco por rascunho). */
export async function readDrafts(userId: string, wanted: { scope: string; entityId?: string }[]): Promise<({ form: any; step: number } | null)[]> {
  const rows = await db.draft.findMany({ where: { userId, OR: wanted.map((w) => ({ scope: w.scope, entityId: w.entityId ?? '' })) } });
  return wanted.map((w) => {
    const p = rows.find((r) => r.scope === w.scope && r.entityId === (w.entityId ?? ''))?.payload as { form?: unknown; step?: number } | null | undefined;
    return p?.form ? { form: p.form, step: p.step ?? 0 } : null;
  });
}

/** O rascunho de sugestão de cada skill, pelo id da skill (docs/iniciativas/sugerir-da-skill). */
export async function readSkillSuggestionDrafts(userId: string, personId: string): Promise<Record<string, { form: any; step: number }>> {
  const prefix = 'study-suggestion:';
  const rows = await db.draft.findMany({ where: { userId, entityId: personId, scope: { startsWith: prefix } } });
  return Object.fromEntries(rows.flatMap((r) => {
    const p = r.payload as { form?: unknown; step?: number } | null;
    return p?.form ? [[r.scope.slice(prefix.length), { form: p.form, step: p.step ?? 0 }]] : [];
  }));
}

/** Escopos em que o `entityId` é uma iniciativa: 'initiative-edit', 'initiative-close', 'initiative:doubts', 'initiative:context', 'initiative:comments'. O da criação ('initiative') leva o id do projeto. */
export const ofInitiative = (scope: string) => /^initiative[-:]/.test(scope);

/** Segura a iniciativa do rascunho até o fim da transação. Excluir trava a mesma linha: ou o rascunho entra antes e é apagado junto, ou a iniciativa já saiu e ele não entra. */
export async function holdInitiative(tx: Prisma.TransactionClient, id: string, userId: string): Promise<boolean> {
  await tx.$queryRaw`SELECT "id" FROM "Initiative" WHERE "id" = ${id} FOR KEY SHARE`;
  return !!(await tx.initiative.findFirst({ where: { id, project: accessibleWhere(userId) }, select: { id: true } }));
}
