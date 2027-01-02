import { Prisma } from '@prisma/client';
import { removeObject, storageConfigured } from '../storage';
import { GONE_NAME } from '../format';

type Tx = Prisma.TransactionClient;
export { GONE_NAME };

/** Trava os projetos que a pessoa criou, com convites e cartas, na ordem em que `joinProject` os usa: ninguém entra entre a conferência e a exclusão. */
export async function lockOwned(tx: Tx, userId: string) {
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "ownerId" = ${userId} ORDER BY "id" FOR UPDATE`;
  await tx.$queryRaw`SELECT i."id" FROM "Invite" i JOIN "Project" p ON p."id" = i."projectId" WHERE p."ownerId" = ${userId} ORDER BY i."id" FOR UPDATE OF i`;
  await tx.$queryRaw`SELECT x."id" FROM "Person" x JOIN "Project" p ON p."id" = x."projectId" WHERE p."ownerId" = ${userId} ORDER BY x."id" FOR UPDATE OF x`;
}

/**
 * Apaga a conta e segue a tabela "Na exclusão" (docs/iniciativas/dados-da-pessoa/especificacao.md).
 * Quem chama travou a conta e os projetos dela e já conferiu que nenhum deles tem outra conta.
 * `keepIn`: projetos em que a liderança escolheu guardar registros e entregas. Devolve os arquivos a tirar do armazenamento depois da transação.
 */
export async function eraseAccount(tx: Tx, userId: string, keepIn: Set<string>): Promise<string[]> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, deletion: { select: { id: true } } } });

  // projetos em que só ela tem conta: saem inteiros, em cascata
  const files = await tx.attachment.findMany({ where: { initiative: { project: { ownerId: userId } } }, select: { key: true } });
  await tx.project.deleteMany({ where: { ownerId: userId } });

  const cards = await tx.person.findMany({ where: { userId }, select: { id: true, projectId: true, name: true, email: true, deletedAt: true } });
  const all = cards.map((c) => c.id), keep = cards.filter((c) => !c.deletedAt && keepIn.has(c.projectId)).map((c) => c.id);
  await dropInvites(tx, user, cards);

  // o que é do time ou de outras pessoas fica, sem o nome dela
  const anon = { authorName: GONE_NAME };
  await tx.initiativeComment.updateMany({ where: { authorId: userId }, data: anon });
  await tx.analysisNote.updateMany({ where: { authorId: userId }, data: anon });
  await tx.eventComment.updateMany({ where: { authorId: userId, event: { personId: { notIn: keep } } }, data: anon });
  if (user.deletion) await tx.notification.deleteMany({ where: { type: 'CONTA', targetId: user.deletion.id } });
  await tx.notification.updateMany({ where: { actorId: userId }, data: { actorId: null, actorName: GONE_NAME } });
  await tx.notification.updateMany({ where: { personId: { in: all } }, data: { personId: null, title: null } });
  await tx.notification.updateMany({ where: { type: 'SAUDE', groupKey: { endsWith: `:${userId}` } }, data: { title: GONE_NAME } });
  await tx.deletionAnswer.updateMany({ where: { answeredById: userId }, data: { answeredById: null } });

  await tx.studySuggestion.updateMany({ where: { createdById: userId }, data: { createdById: null } });
  await tx.studyItem.updateMany({ where: { suggestedById: userId }, data: { suggestedById: null } });

  // sem relação com a conta no banco: não sairiam em cascata
  await tx.alertDismissal.deleteMany({ where: { userId } });
  await tx.squadDeckSeen.deleteMany({ where: { userId } });
  await tx.ecoDeckSeen.deleteMany({ where: { userId } });
  await tx.draft.deleteMany({ where: { entityId: { in: [userId, ...all] } } }); // o que outras pessoas começaram a escrever sobre ela

  if (keep.length) {
    const of = { where: { personId: { in: keep } } };
    await tx.healthCheckin.deleteMany(of);
    await tx.journeyGoal.deleteMany(of);
    await tx.skillRating.deleteMany(of);
    await tx.studyItem.deleteMany(of);
    await tx.studySuggestion.deleteMany(of);
    await tx.powerUp.deleteMany(of);
    await tx.initiativeParticipant.deleteMany(of);
    await tx.squadMembership.deleteMany(of);
    await tx.leadershipMember.deleteMany(of);
    await tx.leadership.deleteMany(of);
    await tx.squadCard.updateMany({ where: { championPersonId: { in: keep } }, data: { championPersonId: null } });
    await tx.delivery.deleteMany({ where: { personId: { in: keep }, deletedAt: { not: null } } }); // já tinham saído do perfil
    // só o nome e o cargo continuam; a carta sai do time
    await tx.person.updateMany({ where: { id: { in: keep } }, data: { userId: null, email: null, avatar: Prisma.DbNull, mainSkill: null, joinedAt: null, positionId: null, levelId: null, healthConsentAt: null, deletedAt: new Date() } });
  }
  await tx.person.deleteMany({ where: { id: { in: all.filter((id) => !keep.includes(id)) } } });
  await tx.user.delete({ where: { id: userId } }); // chaves, conexões, rascunhos, novidades recebidas e o pedido vão em cascata
  return files.map((f) => f.key);
}

/** Convites aceitos dela. Quem trocou de e-mail depois de entrar tem o convite com o antigo: vale o nome, se nem o e-mail nem o nome são de mais alguém do projeto. */
async function dropInvites(tx: Tx, user: { name: string; email: string }, cards: { id: string; projectId: string; name: string; email: string | null }[]) {
  const key = (s: string) => s.trim().toLowerCase();
  const emails = new Set([user.email, ...cards.flatMap((c) => c.email ?? [])].map(key)), projectId = { in: [...new Set(cards.map((c) => c.projectId))] };
  const invites = await tx.invite.findMany({ where: { projectId, status: 'ACCEPTED' }, select: { id: true, projectId: true, email: true, name: true } });
  if (!invites.length) return;
  const people = await tx.person.findMany({ where: { projectId, id: { notIn: cards.map((c) => c.id) } }, select: { projectId: true, email: true, name: true } });
  const taken = new Set(people.flatMap((p) => [p.email, p.name].flatMap((v) => (v ? `${p.projectId}|${key(v)}` : []))));
  const hers = invites.filter((i) => emails.has(key(i.email))
    || (!taken.has(`${i.projectId}|${key(i.email)}`) && !taken.has(`${i.projectId}|${key(i.name)}`) && [user.name, ...cards.filter((c) => c.projectId === i.projectId).map((c) => c.name)].some((n) => key(n) === key(i.name))));
  await tx.invite.deleteMany({ where: { id: { in: hers.map((i) => i.id) } } });
}

/** Depois da transação. A conta já saiu: o arquivo que não sair fica no registro do servidor, com o caminho dele. */
export async function dropFiles(keys: string[]): Promise<void> {
  if (!keys.length) return;
  if (!storageConfigured()) { console.error('[exclusão] armazenamento não configurado; arquivos que ficaram:', keys); return; }
  const signal = AbortSignal.timeout(20_000);
  for (let k = 0; k < keys.length; k += 5) {
    await Promise.all(keys.slice(k, k + 5).map(async (key) => { try { await removeObject(key, signal); } catch (e) { console.error('[exclusão] arquivo ficou no armazenamento:', key, e); } }));
  }
}
