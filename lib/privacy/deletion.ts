import type { Prisma } from '@prisma/client';
import { lockUser } from '../accounts';
import { db } from '../db';
import { daysSince, deletionApprovers } from '../healthAccess';
import { notifyDeletion, notifyDeletionRefused, notifyEach } from '../notifications/events';
import { watchHealthAccess } from '../notifications/healthChange';
import { askApprovers, OPEN } from './ask';
import { dropFiles, eraseAccount, GONE_NAME, lockOwned } from './erase';
import { ownedWithOthers } from './owner';
import { again } from './retry';
import type { DeletionAnswerInput, DeletionReview, DeletionStatus, OwnedProject } from './types';

// Pedido de exclusão da conta. Pedir, responder e desistir travam a conta de quem pediu: um de cada vez, com um só resultado.

type Tx = Prisma.TransactionClient;
type Actor = { id: string; name: string };
type No = { ok: false; status: 403 | 404 | 409; message: string };
const TX = { maxWait: 5000, timeout: 20_000 };
const no = (status: No['status'], message: string): No => ({ ok: false, status, message });
const GONE = 'Esse pedido não está mais aberto.';

/** Trava a conta. Falso se ela já foi excluída. */
const lock = async (tx: Tx, userId: string) => ((await lockUser(tx, userId)) as unknown[]).length > 0;

export async function deletionStatus(userId: string): Promise<DeletionStatus> {
  const r = await db.deletionRequest.findUnique({ where: { userId }, include: { answers: true } });
  const [rows, ownsProjects] = await Promise.all([deletionApprovers(db, userId, r?.createdAt ?? new Date()), ownedWithOthers(db, userId)]);
  const wait = rows.filter((p) => p.approvers.length), refusal = r?.answers.find((a) => !a.approved);
  const project = refusal && (await db.project.findUnique({ where: { id: refusal.projectId }, select: { name: true } }));
  return {
    ownsProjects, waits: wait.length > 0,
    deletion: r && {
      id: r.id, createdAt: r.createdAt.toISOString(),
      projects: wait.map((p) => ({ projectId: p.projectId, projectName: p.projectName, approvers: p.approvers.map((a) => a.name), answered: r.answers.some((a) => a.projectId === p.projectId) })),
      refused: refusal ? { projectName: project?.name ?? '', reason: refusal.reason ?? '', at: refusal.answeredAt.toISOString() } : null,
    },
  };
}

export const hasOpenRequest = async (tx: Pick<Tx, 'deletionRequest'>, userId: string) => (await tx.deletionRequest.count({ where: { userId, ...OPEN } })) > 0;

/** Apaga a conta se não falta nenhuma resposta. Null: ainda falta, ou a pessoa é dona de um projeto com outras contas. */
async function eraseIfReady(tx: Tx, userId: string): Promise<string[] | null> {
  const r = await tx.deletionRequest.findFirst({ where: { userId, ...OPEN }, include: { answers: true } });
  if (!r) return null;
  await lockOwned(tx, userId);
  if ((await ownedWithOthers(tx, userId)).length) return null;
  const missing = (await deletionApprovers(tx, userId, r.createdAt)).some((p) => p.approvers.length && !r.answers.some((a) => a.projectId === p.projectId));
  return missing ? null : eraseAccount(tx, userId, new Set(r.answers.filter((a) => a.keepRecords).map((a) => a.projectId)));
}

/** Chame antes da exclusão. A função devolvida avisa quem passou a ter outra pessoa vendo a saúde. */
async function watchProjects(userId: string) {
  const cards = await db.person.findMany({ where: { userId, deletedAt: null, project: { deletedAt: null } }, distinct: ['projectId'], select: { projectId: true } });
  const tell = await Promise.all(cards.map((c) => watchHealthAccess(c.projectId)));
  return async () => { for (const t of tell) await t({ id: userId, name: GONE_NAME }); };
}

/** O que vem depois de a conta sair do banco: nada aqui desfaz a exclusão. */
async function afterErase(files: string[], tellHealth: () => Promise<void>) {
  await Promise.all([dropFiles(files), tellHealth()]);
}

export async function requestDeletion(userId: string): Promise<{ ok: true; deleted: boolean } | { ok: false; projects: OwnedProject[] }> {
  const tellHealth = await watchProjects(userId);
  const r = await again(() => db.$transaction(async (tx) => {
    if (!(await lock(tx, userId))) return { files: [] };
    await lockOwned(tx, userId); // ninguém entra em um projeto dela entre esta conferência e o fim do pedido
    const projects = await ownedWithOthers(tx, userId);
    if (projects.length) return { projects };
    if (!(await hasOpenRequest(tx, userId))) {
      await tx.deletionRequest.deleteMany({ where: { userId } }); // o recusado dá lugar ao novo
      await tx.deletionRequest.create({ data: { userId } });
    }
    return { files: await eraseIfReady(tx, userId) };
  }, TX));
  if (r.projects) return { ok: false, projects: r.projects };
  if (r.files) { await afterErase(r.files, tellHealth); return { ok: true, deleted: true }; }
  await askApprovers({ userId });
  return { ok: true, deleted: false };
}

export async function withdrawDeletion(user: Actor): Promise<{ ok: true } | No> {
  const r = await again(() => db.$transaction(async (tx) => {
    if (!(await lock(tx, user.id))) return no(409, 'A última aprovação chegou antes, e a conta já foi excluída.');
    const req = await tx.deletionRequest.findUnique({ where: { userId: user.id }, select: { id: true, answers: { where: { approved: false }, select: { id: true } } } });
    if (!req) return no(404, 'Você não tem um pedido aberto.');
    if (req.answers.length) return no(409, 'O pedido já foi recusado. Sua conta continua como está.');
    await tx.deletionRequest.delete({ where: { id: req.id } });
    return { ok: true as const, id: req.id, told: await tx.notification.findMany({ where: { type: 'CONTA', targetId: req.id }, distinct: ['userId'], select: { userId: true, projectId: true } }) };
  }, TX));
  if (!r.ok) return r;
  await notifyEach(r.told, (to) => notifyDeletion('DESISTENCIA', user, r.id, to));
  // o pedido já lido não abre mais nada
  await db.notification.deleteMany({ where: { type: 'CONTA', targetId: r.id, meta: { path: ['kind'], equals: 'PEDIDO' } } });
  return { ok: true };
}

/** O pedido, só com os projetos em que `viewerId` pode responder. Null se não há nenhum. */
export async function deletionReview(viewerId: string, id: string): Promise<DeletionReview | null> {
  const r = await db.deletionRequest.findFirst({ where: { id, ...OPEN }, include: { answers: { select: { projectId: true } }, user: { select: { name: true } } } });
  if (!r) return null;
  const mine = (await deletionApprovers(db, r.userId, r.createdAt)).filter((p) => p.approvers.some((a) => a.id === viewerId));
  if (!mine.length) return null;
  return {
    id: r.id, person: { name: r.user.name }, createdAt: r.createdAt.toISOString(), days: daysSince(r.createdAt),
    projects: mine.map((p) => ({ projectId: p.projectId, projectName: p.projectName, answered: r.answers.some((a) => a.projectId === p.projectId) })),
  };
}

export async function answerDeletion(actor: Actor, id: string, b: DeletionAnswerInput): Promise<{ ok: true; deleted: boolean } | No> {
  const found = await db.deletionRequest.findUnique({ where: { id }, select: { userId: true } });
  if (!found) return no(404, GONE);
  const { userId } = found, tellHealth = b.approve ? await watchProjects(userId) : null;
  const r = await again(() => db.$transaction(async (tx) => {
    if (!(await lock(tx, userId))) return no(404, GONE);
    const req = await tx.deletionRequest.findFirst({ where: { id, ...OPEN }, include: { answers: { select: { projectId: true } } } });
    if (!req) return no(404, GONE);
    // quem aprova é quem lidera agora, e não quem liderava quando o pedido foi feito
    const p = (await deletionApprovers(tx, userId, req.createdAt)).find((x) => x.projectId === b.projectId);
    if (!p?.approvers.some((a) => a.id === actor.id)) return no(403, 'Só a liderança da pessoa neste projeto responde a este pedido.');
    if (req.answers.some((a) => a.projectId === b.projectId)) return no(409, 'O pedido já foi respondido neste projeto.');
    await tx.deletionAnswer.create({ data: { requestId: id, projectId: b.projectId, answeredById: actor.id, approved: b.approve, ...(b.approve ? { keepRecords: b.keepRecords } : { reason: b.reason }) } });
    if (b.approve) return { ok: true as const, files: await eraseIfReady(tx, userId) };
    await tx.notification.deleteMany({ where: { type: 'CONTA', targetId: id } }); // o pedido terminou: ninguém mais precisa responder
    return { ok: true as const, files: null };
  }, TX));
  if (!r.ok) return r;
  if (r.files) await afterErase(r.files, tellHealth!);
  else if (!b.approve) await notifyDeletionRefused(actor, { userId, projectId: b.projectId }, id);
  return { ok: true, deleted: !!r.files };
}
