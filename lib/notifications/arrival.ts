import { db } from '../db';

/** O registro que a novidade abre. `id` é o da novidade: outro valor é outra chegada. `newComments` vem do mais antigo para o mais novo. */
export type Arrival = { id: string; eventId: string; newComments: string[] };

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** De uma novidade para o registro dela. Nulo em qualquer desencontro, sem dizer qual: o endereço pode ter vindo de outra pessoa. */
export async function arrivalOf(userId: string, personId: string, id: string): Promise<Arrival | null> {
  if (!UUID.test(id)) return null; // vem do endereço: o banco recusa com erro o que não é texto comum, como %00
  const n = await db.notification.findFirst({ where: { id, userId, personId, type: { in: ['EVENTO', 'COMENTARIO'] } }, select: { id: true, type: true, targetId: true, count: true, lastAt: true } });
  if (!n?.targetId) return null;
  const event = await db.personEvent.findFirst({ where: { id: n.targetId, personId }, select: { id: true, person: { select: { userId: true } } } });
  if (!event) return null;
  if (n.type === 'EVENTO') return { id: n.id, eventId: event.id, newComments: [] };
  // só o que gera novidade para quem recebe (ver notifyComment): a própria pessoa do perfil é avisada de todos; o manager, só do que ela escreve
  const owner = event.person.userId;
  if (!owner) return { id: n.id, eventId: event.id, newComments: [] };
  // o comentário é gravado antes de a novidade atualizar `lastAt`: o que veio depois é de outra novidade
  const comments = await db.eventComment.findMany({ where: { eventId: event.id, authorId: owner === userId ? { not: userId } : owner, createdAt: { lte: n.lastAt } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: n.count, select: { id: true } });
  return { id: n.id, eventId: event.id, newComments: comments.map((c) => c.id).reverse() };
}
