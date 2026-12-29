import { db } from './db';
import { travar, tirarPessoas } from './initiativeClose';
import { gravado, iniciarEntregas } from './initiativeDelivery';
import { NAO_ENCONTRADA } from './initiatives';
import { lerConversa, type Comentario, type Contagens, type Conversa, type Participante } from './initiativeThreads';
import { notifyInitiativeComment, notifyParticipants } from './notifications/events';

// Quem participa da iniciativa e as conversas dela. Quem chama já conferiu o acesso ao projeto.

type Actor = { id: string; name: string };
type Fechada = { ok: false; status: 409 };
type Sumiu = { ok: false; status: 404; error: string };
const FECHADA: Fechada = { ok: false, status: 409 };
export const NAO_ESTA_NO_PROJETO = 'Alguém da lista não está mais no projeto. Confira quem participa.';
export const OUTRA_CONVERSA = 'Essa conversa não é desta iniciativa.';

/** Participantes por nome, inclusive quem saiu do projeto depois. */
export async function participantesDe(initiativeId: string): Promise<Participante[]> {
  const rows = await db.initiativeParticipant.findMany({ where: { initiativeId }, orderBy: { person: { name: 'asc' } }, select: { person: { select: { id: true, name: true, avatar: true } } } });
  return rows.map(({ person }) => ({ id: person.id, name: person.name, avatar: (person.avatar as Participante['avatar']) ?? null }));
}

export async function contagensDe(initiativeId: string): Promise<Contagens> {
  const rows = await db.initiativeComment.groupBy({ by: ['thread'], where: { initiativeId }, _count: { _all: true } });
  return Object.fromEntries(rows.map((r) => [r.thread, r._count._all]));
}

/** Todos os comentários da iniciativa, de todas as conversas. */
export const totalDe = (c: Contagens) => Object.values(c).reduce((a, n) => a + n, 0);

/** Pessoas ativas do projeto, com a conta de cada uma; nulo se alguma da lista não está nele. */
export async function pessoasDoProjeto(projectId: string, ids: string[], tx: Pick<typeof db, 'person'> = db) {
  if (!ids.length) return [];
  const people = await tx.person.findMany({ where: { id: { in: ids }, projectId, deletedAt: null }, select: { id: true, userId: true } });
  return people.length === ids.length ? people : null;
}

/** "Editar participantes". Quem já está em `add` e quem não está em `remove` são ignorados, então duas edições ao mesmo tempo se somam. */
export async function editarParticipantes(actor: Actor, id: string, b: { add: string[]; remove: string[] }): Promise<{ ok: true } | Fechada | { ok: false; status: 400 | 404; error: string }> {
  const r = await db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return { ok: false as const, status: 404 as const, error: NAO_ENCONTRADA };
    if (i.status === 'ENCERRADA') return FECHADA;
    const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id }, select: { personId: true, deliveryId: true, deliveryDate: true } });
    const entram = await pessoasDoProjeto(i.projectId, b.add.filter((p) => !linhas.some((l) => l.personId === p)), tx);
    if (!entram) return { ok: false as const, status: 400 as const, error: NAO_ESTA_NO_PROJETO };
    await iniciarEntregas(tx, actor.id, { id, product: i.product }, entram.map((p) => p.id));
    await tirarPessoas(tx, id, gravado(i), linhas.filter((l) => b.remove.includes(l.personId)));
    return { ok: true as const, projectId: i.projectId, product: i.product, entram };
  }, { maxWait: 5000, timeout: 15000 });
  if (!r.ok) return r;
  await notifyParticipants(actor, r.projectId, { id, product: r.product }, r.entram.map((p) => p.userId));
  return { ok: true };
}

export type ConversaAberta = Conversa & { /** só em CAMINHO */ toolId?: string; naMesa?: boolean };
/** A conversa, se é desta iniciativa. O caminho precisa ser dela; a carta de contexto vale mesmo fora da mesa. */
export async function conversaDaIniciativa(initiativeId: string, thread: unknown): Promise<ConversaAberta | null> {
  const c = lerConversa(thread);
  if (c?.tipo !== 'CAMINHO') return c;
  const card = await db.responseCard.findFirst({ where: { id: c.cardId, play: { initiativeId } }, select: { decision: true, play: { select: { toolId: true } } } });
  return card && { ...c, toolId: card.play.toolId, naMesa: card.decision === 'KEPT' };
}

type Row = { id: string; authorId: string; authorName: string; text: string; createdAt: Date };
/** Só o que a conversa mostra: o id e o e-mail de quem escreveu não saem. */
const publico = (c: Row, viewerId: string): Comentario => ({ id: c.id, author: c.authorName, mine: c.authorId === viewerId, text: c.text, createdAt: c.createdAt.toISOString() });

export async function comentariosDe(initiativeId: string, thread: string, viewerId: string): Promise<Comentario[]> {
  return (await db.initiativeComment.findMany({ where: { initiativeId, thread }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })).map((c) => publico(c, viewerId));
}

/** Grava o comentário e avisa. A trava faz o comentário entrar antes do encerramento ou não entrar. */
export async function comentar(actor: Actor, i: { id: string; projectId: string; product: string }, b: { thread: string; text: string }): Promise<{ ok: true; comment: Comentario } | Fechada | Sumiu> {
  const c = await db.$transaction(async (tx) => {
    const agora = await travar(tx, i.id);
    if (!agora) return { ok: false as const, status: 404 as const, error: NAO_ENCONTRADA };
    if (agora.status !== 'ABERTA') return FECHADA;
    return { ok: true as const, row: await tx.initiativeComment.create({ data: { initiativeId: i.id, thread: b.thread, authorId: actor.id, authorName: actor.name, text: b.text } }) };
  }, { maxWait: 5000, timeout: 15000 });
  if (!c.ok) return c;
  await notifyInitiativeComment(actor, i.projectId, i, b.thread);
  return { ok: true, comment: publico(c.row, actor.id) };
}

/** Nome das contas que decidiram os caminhos. */
export async function nomesDasContas(ids: (string | null)[]): Promise<Map<string, string>> {
  const known = [...new Set(ids.filter((x): x is string => !!x))];
  return new Map(known.length ? (await db.user.findMany({ where: { id: { in: known } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]) : []);
}
