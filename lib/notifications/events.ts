import { notify } from './notify';
import { isActiveManager, managerUserOf } from './recipients';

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

export const notifyInitiative = (actor: Actor, projectId: string, i: { id: string; product: string }) => notify(async () => ({
  type: 'INICIATIVA', projectId, actor: { id: actor.id, name: actor.name }, userId: await managerUserOf(projectId, { userId: actor.id }), targetId: i.id, title: i.product, groupKey: `iniciativa:${i.id}`,
}));

/** Mudou quem vê a saúde da pessoa. `viewer` nulo: só ela. Uma carta por quem passou a ver, para nenhuma mudança sumir. As respostas nunca entram na novidade. */
export const notifyHealthAccess = (actor: Actor, person: Person, viewer: { id: string; name: string } | null) => notify(() => ({
  ...base(person, actor), type: 'SAUDE', userId: person.userId, title: viewer?.name ?? null, groupKey: `saude:${person.id}:${viewer?.id ?? 'ninguem'}`,
}));
