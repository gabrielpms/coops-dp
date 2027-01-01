import { notify, suggestionGroup } from './notify';
import { activeAccounts, commentAudience, isActiveManager, managerUserOf } from './recipients';

type Actor = { id: string; name: string };
type Person = { id: string; projectId: string; userId: string | null };
type PersonEvent = { id: string; type: string; title: string; createdById?: string | null };

/** Promoção e mérito são conversa para ter ao vivo: a novidade não guarda nem o tipo nem o título. */
const isReserved = (type: string) => type === 'PROMOCAO' || type === 'MERITO';
const about = (e: PersonEvent) => (isReserved(e.type) ? { meta: { reserved: true } } : { title: e.title, meta: { eventType: e.type } });
const base = (person: Person, actor: Actor) => ({ projectId: person.projectId, personId: person.id, actor: { id: actor.id, name: actor.name } });

export const notifyEvent = (actor: Actor, person: Person, e: PersonEvent) => notify(() => ({
  ...base(person, actor), type: 'EVENTO', userId: person.userId, targetId: e.id, groupKey: `evento:${e.id}`, ...about(e),
}));

/** Manager comentou: a pessoa. A pessoa comentou: quem registrou, se ainda acompanha o projeto; senão, o manager dela. */
export const notifyComment = (actor: Actor, person: Person, e: PersonEvent) => notify(async () => {
  const author = e.createdById;
  const userId = person.userId !== actor.id ? person.userId
    : author && author !== actor.id && (await isActiveManager(person.projectId, author)) ? author
    : await managerUserOf(person.projectId, { personId: person.id });
  return { ...base(person, actor), type: 'COMENTARIO', userId, targetId: e.id, groupKey: `comentario:${e.id}`, ...about(e) };
});

export const notifyRating = (actor: Actor, person: Person, skill: { id: string; name: string }) => notify(() => ({
  ...base(person, actor), type: 'NOTA_SKILL', userId: person.userId, targetId: skill.id, title: skill.name, item: skill.id, groupKey: `nota:${person.id}`,
}));

export const notifyJourney = (actor: Actor, person: Person, goal: { id: string; title: string; kind: string }) => notify(() => ({
  ...base(person, actor), type: 'JORNADA', userId: person.userId, targetId: goal.id, title: goal.title, meta: { kind: goal.kind }, groupKey: `jornada:${person.id}`,
}));

export const notifyDelivery = (actor: Actor, person: Person, d: { id: string; title: string }) => notify(async () => ({
  ...base(person, actor), type: 'ENTREGA', userId: await managerUserOf(person.projectId, { personId: person.id }), targetId: d.id, title: d.title, groupKey: `entrega:${d.id}`,
}));

/** O encerramento de uma iniciativa colocou a entrega no perfil da pessoa: avisa a própria pessoa, que pode ajustar ou tirar. */
export const notifyInitiativeDelivery = (actor: Actor, person: Person, d: { id: string; title: string }) => notify(() => ({
  ...base(person, actor), type: 'ENTREGA', userId: person.userId, targetId: d.id, title: d.title, meta: { kind: 'INICIATIVA' }, groupKey: `entrega:${d.id}`,
}));

/** O encerramento concluiu a entrega em andamento da pessoa: avisa a própria pessoa. */
export const notifyDeliveryDone = (actor: Actor, person: Person, d: { id: string; title: string }) => notify(() => ({
  ...base(person, actor), type: 'ENTREGA', userId: person.userId, targetId: d.id, title: d.title, meta: { kind: 'CONCLUIDA' }, groupKey: `entrega:${d.id}`,
}));

type Suggestion = { id: string; title: string };

/** O manager sugeriu um conteúdo: a própria pessoa. O motivo não entra na novidade. */
export const notifySuggestion = (actor: Actor, person: Person, s: Suggestion) => notify(() => ({
  ...base(person, actor), type: 'SUGESTAO', userId: person.userId, targetId: s.id, title: s.title, item: s.id, groupKey: suggestionGroup(person.id),
}));

/** A pessoa pôs a sugestão na fila: quem sugeriu, se ainda acompanha o projeto. */
export const notifySuggestionAccepted = (actor: Actor, person: Person, s: Suggestion & { createdById: string | null }) => notify(async () => {
  if (!s.createdById || !(await isActiveManager(person.projectId, s.createdById))) return null;
  return { ...base(person, actor), type: 'SUGESTAO', userId: s.createdById, targetId: s.id, title: s.title, meta: { kind: 'ACEITA' }, item: s.id, groupKey: `sugestao-aceita:${person.id}` };
});

/** Avisa várias pessoas em grupos de 5: cada novidade abre uma transação, e em produção há uma conexão por função. */
export async function notifyEach<T>(list: T[], send: (x: T) => Promise<void>) {
  for (let k = 0; k < list.length; k += 5) await Promise.all(list.slice(k, k + 5).map(send));
}

const mesa = (actor: Actor, projectId: string, i: { id: string; product: string }) => ({ type: 'INICIATIVA' as const, projectId, actor: { id: actor.id, name: actor.name }, targetId: i.id, title: i.product });

/** Abriu uma iniciativa: o manager de quem abriu, menos se ele já foi chamado para ela (`called`), que é o aviso mais útil. */
export const notifyInitiative = (actor: Actor, projectId: string, i: { id: string; product: string }, called: (string | null)[] = []) => notify(async () => {
  const userId = await managerUserOf(projectId, { userId: actor.id });
  return called.includes(userId) ? null : { ...mesa(actor, projectId, i), userId, groupKey: `iniciativa:${i.id}` };
});

/** Chamou para a iniciativa: cada pessoa que entrou. Quem chama não se avisa, e pessoa sem conta não recebe. */
export const notifyParticipants = (actor: Actor, projectId: string, i: { id: string; product: string }, userIds: (string | null)[]) => notifyEach(userIds, (userId) => notify(() => ({
  ...mesa(actor, projectId, i), userId, meta: { kind: 'PARTICIPANTE' }, groupKey: `mesa:${i.id}`,
})));

/** As novidades de um cancelamento, que saem da caixa se a iniciativa é reaberta (lib/initiativeClose.ts, `reabrir`). */
export const cancelledGroup = (initiativeId: string) => `iniciativa-cancelada:${initiativeId}`;

/** Cancelou, e a entrega em andamento da pessoa saiu do perfil ou ficou pausada: avisa a própria pessoa. */
export const notifyDeliveryStopped = (actor: Actor, person: Person, i: { id: string; product: string }, kind: 'ENTREGA_SAIU' | 'ENTREGA_PAUSADA') => notify(() => ({
  ...mesa(actor, person.projectId, i), personId: person.id, userId: person.userId, meta: { kind }, groupKey: cancelledGroup(i.id),
}));

/** Comentou: participantes, quem abriu sem ser uma pessoa do projeto e quem já comentou na mesma conversa. O texto do comentário nunca entra na novidade. */
export async function notifyInitiativeComment(actor: Actor, projectId: string, i: { id: string; product: string }, thread: string) {
  let userIds: string[] = [];
  try { userIds = await commentAudience(projectId, i.id, thread); } catch (e) { console.error('[novidades] não deu para ver quem recebe o comentário:', e); }
  await notifyEach(userIds, (userId) => notify(() => ({ ...mesa(actor, projectId, i), userId, meta: { kind: 'COMENTARIO', thread }, groupKey: `comentario-iniciativa:${i.id}` })));
}

/** Excluiu: quem participava e quem abriu. Sem `targetId`, porque a iniciativa não existe mais: a carta abre a lista. */
export async function notifyInitiativeDeleted(actor: Actor, projectId: string, i: { id: string; product: string }, accounts: string[]) {
  let userIds: string[] = [];
  try { userIds = await activeAccounts(projectId, accounts); } catch (e) { console.error('[novidades] não deu para ver quem recebe a exclusão:', e); }
  const { targetId: _, ...carta } = mesa(actor, projectId, i);
  await notifyEach(userIds, (userId) => notify(() => ({ ...carta, userId, meta: { kind: 'EXCLUIDA' }, groupKey: `iniciativa-excluida:${i.id}` })));
}

/** Mudou quem vê a saúde da pessoa. `viewer` nulo: só ela. Uma carta por quem passou a ver, para nenhuma mudança sumir. As respostas nunca entram na novidade. */
export const notifyHealthAccess = (actor: Actor, person: Person, viewer: { id: string; name: string } | null) => notify(() => ({
  ...base(person, actor), type: 'SAUDE', userId: person.userId, title: viewer?.name ?? null, groupKey: `saude:${person.id}:${viewer?.id ?? 'ninguem'}`,
}));

/** Alguém definiu ou mudou o nível da pessoa. Pode ser uma promoção, que é conversa para ter ao vivo: a novidade não guarda a posição nem o nível. */
export const notifyPosition = (actor: Actor, person: Person) => notify(() => ({
  ...base(person, actor), type: 'POSICAO', userId: person.userId, groupKey: `posicao:${person.id}`,
}));

/** Pedido de exclusão da conta: quem pode aprovar. A desistência usa a mesma chave, então toma o lugar do pedido ainda não lido. */
export const notifyDeletion = (kind: 'PEDIDO' | 'DESISTENCIA', person: Actor, requestId: string, to: { userId: string; projectId: string }) => notify(() => ({
  type: 'CONTA', actor: { id: person.id, name: person.name }, ...to, targetId: requestId, meta: { kind }, groupKey: `conta:${requestId}`,
}));

/** A liderança recusou: a própria pessoa. O motivo não entra na novidade. */
export const notifyDeletionRefused = (actor: Actor, to: { userId: string; projectId: string }, requestId: string) => notify(() => ({
  type: 'CONTA', actor: { id: actor.id, name: actor.name }, ...to, targetId: requestId, meta: { kind: 'RECUSA' }, groupKey: `conta-recusa:${requestId}`,
}));

/** A liderança criou uma senha provisória para a pessoa. A senha nunca entra na novidade. */
export const notifyProvisionalPassword = (actor: Actor, person: Person) => notify(() => ({
  ...base(person, actor), type: 'ACESSO', userId: person.userId, groupKey: `acesso:${person.id}`,
}));
