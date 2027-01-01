import { db } from './db';
import { podeLigar, PRODUCT_CODE, PRODUTO_INDISPONIVEL } from './ecosystemData';
import { deduceNeed, PROBLEM_DOUBT, usersDoubt } from './agentStub';
import { travar, TX } from './initiativeClose';
import { renomearEntregas, soltarEntregas } from './initiativeDelivery';
import { contextCount } from './initiativeLinks';
import { NAO_ENCONTRADA } from './initiatives';
import { notifyEach, notifyInitiativeDeleted } from './notifications/events';
import { removeObject, storageConfigured } from './storage';
import type { InitiativePatch } from './validation';

// Editar os três textos e o produto do Ecossistema da iniciativa, e excluir a iniciativa. Quem chama já conferiu o acesso e a permissão.

type Actor = { id: string; name: string };
type Sumiu = { ok: false; status: 404; error: string };
const SUMIU: Sumiu = { ok: false, status: 404, error: NAO_ENCONTRADA };

/** Grava só o que veio e acerta o que depende dos textos: a necessidade deduzida, as dúvidas, as Novidades e as entregas em andamento. */
export async function editarIniciativa(actor: Actor, id: string, b: InitiativePatch): Promise<{ ok: true } | Sumiu | { ok: false; status: 409 } | { ok: false; status: 400; error: string; code: string }> {
  return db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return SUMIU;
    if (i.status === 'ENCERRADA') return { ok: false as const, status: 409 as const };
    if (!(await podeLigar(tx, i.projectId, b.ecoProductId))) return { ok: false as const, status: 400 as const, error: PRODUTO_INDISPONIVEL, code: PRODUCT_CODE };
    const depois = { product: b.product ?? i.product, problem: (b.problem ?? i.problem) || null, need: (b.need ?? i.need) || null };
    await tx.initiative.update({ where: { id }, data: { ...depois, deducedNeed: deduceNeed(depois), ecoProductId: b.ecoProductId } });
    if (depois.product !== i.product) {
      await tx.agentDoubt.updateMany({ where: { initiativeId: id, question: usersDoubt(i.product) }, data: { question: usersDoubt(depois.product) } });
      await tx.notification.updateMany({ where: { targetId: id, type: 'INICIATIVA' }, data: { title: depois.product } });
      await renomearEntregas(tx, id, i.product, depois.product);
    }
    if (depois.problem) await tx.agentDoubt.deleteMany({ where: { initiativeId: id, question: PROBLEM_DOUBT, resolved: false, messages: { none: { role: 'USER' } } } });
    await tx.draft.deleteMany({ where: { userId: actor.id, scope: 'initiative-edit', entityId: id } });
    return { ok: true as const };
  }, TX);
}

/** Apaga a iniciativa e tudo o que é dela. O que está no perfil das pessoas segue `soltarEntregas`. */
export async function excluirIniciativa(actor: Actor, id: string): Promise<{ ok: true } | Sumiu> {
  const r = await db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return null; // outra pessoa excluiu antes
    const tinha = await tx.initiative.findUniqueOrThrow({
      where: { id },
      select: { createdById: true, attachments: { select: { key: true } }, participants: { where: { person: { deletedAt: null } }, select: { person: { select: { userId: true } } } } },
    });
    const sairam = await soltarEntregas(tx, id);
    // 'initiative-close', 'initiative-edit', 'initiative:context'… O da criação ('initiative') é do projeto, e não tem este id
    await tx.draft.deleteMany({ where: { entityId: id, scope: { startsWith: 'initiative' } } });
    await tx.notification.deleteMany({ where: { OR: [{ type: 'INICIATIVA', targetId: id }, { type: 'ENTREGA', targetId: { in: sairam } }] } });
    await tx.initiative.delete({ where: { id } }); // cartas, anexos, dúvidas, caminhos, conversas, participantes e análises vão em cascata
    return { projectId: i.projectId, product: i.product, keys: tinha.attachments.map((a) => a.key), accounts: [tinha.createdById, ...tinha.participants.map((p) => p.person.userId)].filter((x): x is string => !!x) };
  }, TX);
  if (!r) return SUMIU;
  // a iniciativa já saiu: nem o armazenamento nem as Novidades mudam a resposta
  await Promise.all([
    storageConfigured() ? notifyEach(r.keys, async (key) => { try { await removeObject(key); } catch (e) { console.error('[iniciativas] arquivo ficou no armazenamento:', key, e); } }) : null,
    notifyInitiativeDeleted(actor, r.projectId, { id, product: r.product }, r.accounts),
  ]);
  return { ok: true };
}

/** O que a confirmação de excluir conta, além dos comentários. Contextos e caminhos são os que a mesa mostra. */
export async function oQueGuarda(id: string): Promise<{ cards: number; files: number; paths: number; answers: boolean; analysis: boolean }> {
  const [cards, files, paths, answer, done] = await Promise.all([
    db.contextCard.findMany({ where: { initiativeId: id }, select: { kind: true } }),
    db.attachment.findMany({ where: { initiativeId: id, uploaded: true }, select: { kind: true } }),
    db.responseCard.count({ where: { decision: 'KEPT', play: { initiativeId: id } } }),
    db.agentMessage.findFirst({ where: { role: 'USER', doubt: { initiativeId: id } }, select: { id: true } }),
    db.agentRun.findFirst({ where: { initiativeId: id, status: 'DONE' }, select: { id: true } }),
  ]);
  return { cards: contextCount(cards, files), files: files.length, paths, answers: !!answer, analysis: !!done };
}
