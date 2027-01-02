import type { StudyType } from '@prisma/client';
import { db } from './db';
import { lockGroup, suggestionGroup } from './notifications/notify';
import type { NotificationMeta } from './notifications/types';
import { GONE_NAME } from './privacy/erase';

// Conteúdo que um manager sugere para o Brain gym de alguém (docs/iniciativas/sugerir-conteudo/especificacao.md).
// Só `PENDENTE` muda de situação, sempre por um `updateMany` com essa condição: entre duas ações simultâneas, uma ganha.

export type SuggestionView = {
  id: string; type: StudyType; title: string; url: string | null; skillId: string | null; skillName: string | null; total: number; reason: string | null;
  status: 'PENDENTE' | 'RECUSADA'; authorName: string; isMine: boolean; createdAt: string;
};
export type SuggestionViewer = { userId: string; isOwn: boolean; isManager: boolean };

/** Nome de cada conta que ainda existe. */
export async function authorNames(ids: (string | null)[]): Promise<Map<string, string>> {
  const wanted = [...new Set(ids.flatMap((id) => id ?? []))];
  if (!wanted.length) return new Map();
  return new Map((await db.user.findMany({ where: { id: { in: wanted } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
}

/** O motivo de cada sugestão que virou conteúdo desta pessoa. Só para páginas que já conferiram quem está vendo. */
export async function suggestionReasons(personId: string, ids: (string | null)[]): Promise<Map<string, string>> {
  const wanted = ids.flatMap((id) => id ?? []);
  if (!wanted.length) return new Map();
  return new Map((await db.studySuggestion.findMany({ where: { personId, id: { in: wanted } }, select: { id: true, reason: true } })).map((s) => [s.id, s.reason ?? '']));
}

/** A pessoa e os managers veem o que espera resposta. O "Agora não" aparece só para quem sugeriu. */
export async function loadSuggestions(personId: string, viewer: SuggestionViewer): Promise<SuggestionView[]> {
  if (!viewer.isOwn && !viewer.isManager) return [];
  const rows = await db.studySuggestion.findMany({
    where: { personId, ...(viewer.isOwn ? { status: 'PENDENTE' } : { OR: [{ status: 'PENDENTE' }, { status: 'RECUSADA', createdById: viewer.userId }] }) },
    orderBy: { createdAt: 'desc' }, include: { skill: { select: { name: true } } },
  });
  const names = await authorNames(rows.map((s) => s.createdById));
  return rows.map((s) => ({
    id: s.id, type: s.type, title: s.title, url: s.url, skillId: s.skillId, skillName: s.skill?.name ?? null, total: s.total, reason: s.reason,
    status: s.status as SuggestionView['status'], authorName: names.get(s.createdById ?? '') ?? GONE_NAME, isMine: s.createdById === viewer.userId, createdAt: s.createdAt.toISOString(),
  }));
}

/** Responde pela pessoa. Aceitar cria o conteúdo na mesma transação. Nulo: já não esperava resposta. */
export async function answerSuggestion(personId: string, id: string, accept: boolean) {
  return db.$transaction(async (tx) => {
    const won = await tx.studySuggestion.updateMany({ where: { id, personId, status: 'PENDENTE' }, data: { status: accept ? 'ACEITA' : 'RECUSADA', answeredAt: new Date() } });
    if (!won.count) return null;
    const s = await tx.studySuggestion.findUniqueOrThrow({ where: { id } });
    if (!accept) return { suggestion: s, itemId: undefined };
    const item = await tx.studyItem.create({ data: { personId, type: s.type, title: s.title, url: s.url, skillId: s.skillId, total: s.total, suggestionId: s.id, suggestedById: s.createdById } });
    return { suggestion: s, itemId: item.id };
  });
}

/** Retira uma sugestão sem resposta e a tira da novidade não lida. Falso: já não esperava resposta. */
export async function withdrawSuggestion(person: { id: string; userId: string | null }, id: string, authorId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { userId } = person, groupKey = suggestionGroup(person.id);
    // antes de mudar a situação: a novidade que ainda vai entrar espera aqui e depois vê que a sugestão saiu
    if (userId) await lockGroup(tx, userId, groupKey);
    const won = await tx.studySuggestion.updateMany({ where: { id, personId: person.id, createdById: authorId, status: 'PENDENTE' }, data: { status: 'RETIRADA' } });
    if (!won.count) return false;
    const card = userId ? await tx.notification.findFirst({ where: { userId, groupKey, readAt: null }, orderBy: { lastAt: 'desc' } }) : null;
    const meta = (card?.meta ?? {}) as NotificationMeta;
    if (!card || !meta.items?.includes(id)) return true;

    // a carta passa a falar só do que ainda espera resposta
    const left = await tx.studySuggestion.findMany({ where: { id: { in: meta.items }, status: 'PENDENTE' }, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, createdById: true, createdAt: true } });
    const unread = { id: card.id, readAt: null }, last = left[0];
    if (!last) { await tx.notification.deleteMany({ where: unread }); return true; }
    const author = last.createdById ? await tx.user.findUnique({ where: { id: last.createdById }, select: { id: true, name: true } }) : null;
    await tx.notification.updateMany({ where: unread, data: { count: left.length, meta: { ...meta, items: left.map((s) => s.id) }, targetId: last.id, title: last.title, actorId: author?.id ?? null, actorName: author?.name ?? GONE_NAME, lastAt: last.createdAt } });
    return true;
  }, { maxWait: 5000, timeout: 10000 });
}
