import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { podeLigar, PRODUCT_CODE, PRODUTO_INDISPONIVEL } from './ecosystemData';
import { decidir, entregaDe, gravado, lerEntregas, ligadasDe, ligarEntregas, novoImpacto, pararEntregas, retomarEntregas, tirarEntregas, type EntregaDoPerfil, type Gravado, type Linha, type Mudanca } from './initiativeDelivery';
import { NAO_ENCONTRADA } from './initiatives';
import { cancelledGroup, notifyDeliveryDone, notifyDeliveryStopped, notifyEach, notifyInitiativeDelivery } from './notifications/events';
import type { CloseInput, CloseResult } from './validation';

// Encerramento da iniciativa: a entrega de cada participante se completa no perfil, sem repetir e sem passar por cima do que a pessoa escreveu.
// As regras da entrega estão em initiativeDelivery.ts.

export const JA_FINALIZADA = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.';
export const FORA_DO_PROJETO = 'Alguém da lista não está mais no projeto. Confira quem participou.';
export const ESTA_ABERTA = 'Essa iniciativa está aberta. Finalize para contar o resultado.';
export const SEM_RESULTADO = 'Uma iniciativa cancelada não tem resultado.';

type Actor = { id: string; name: string };
type ParaAvisar = { id: string; title: string; personId: string; userId: string | null };
type Resposta = { ok: true } | { ok: false; status: 400 | 404 | 409; error: string; code?: string };
export const TX = { maxWait: 5000, timeout: 15000 };
const recusa = (status: 400 | 404 | 409, error: string, code?: string): Resposta & { ok: false } => ({ ok: false, status, error, code });

/** Trava a iniciativa e devolve como ela está. Quem chega junto espera aqui e encontra o que o primeiro gravou. */
export async function travar(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "Initiative" WHERE "id" = ${id} FOR UPDATE`;
  return tx.initiative.findUnique({ where: { id }, select: { projectId: true, product: true, problem: true, need: true, status: true, closeOutcome: true, closeDelivery: true, closeImpact: true } });
}

/** Tira pessoas da iniciativa, com a entrega dela se está intocada. Quem chama já travou a iniciativa. */
export async function tirarPessoas(tx: Prisma.TransactionClient, id: string, antes: Gravado, linhas: Linha[], lidas?: Map<string, EntregaDoPerfil>) {
  if (!linhas.length) return;
  const entregas = lidas ?? (await lerEntregas(tx, linhas));
  await tirarEntregas(tx, linhas.flatMap((linha) => {
    const d = decidir({ marcada: false, linha, entrega: entregaDe(linha, entregas), temPropria: false, tirada: null }, id, antes, { delivery: '', impact: null, date: new Date() });
    return d.acao === 'DESMARCAR' && d.tirar ? linha.deliveryId! : [];
  }));
  await tx.initiativeParticipant.deleteMany({ where: { initiativeId: id, personId: { in: linhas.map((l) => l.personId) } } });
}

export async function finalizar(actor: Actor, id: string, b: CloseInput): Promise<Resposta> {
  const impact = b.impact || null;
  const r = await db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return recusa(404, NAO_ENCONTRADA);
    if (i.status === 'ENCERRADA') return recusa(409, JA_FINALIZADA);
    const marcadas = await tx.person.findMany({ where: { id: { in: b.participants }, projectId: i.projectId, deletedAt: null }, select: { id: true, userId: true } });
    if (marcadas.length !== b.participants.length) return recusa(400, FORA_DO_PROJETO);
    if (!(await podeLigar(tx, i.projectId, b.ecoProductId))) return recusa(400, PRODUTO_INDISPONIVEL, PRODUCT_CODE);

    // linhas de quem saiu do projeto ficam como estão
    const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, person: { deletedAt: null } }, select: { personId: true, deliveryId: true, deliveryDate: true, person: { select: { userId: true } } } });
    const entregas = await lerEntregas(tx, linhas), ligadas = await ligadasDe(tx, id, marcadas);
    const now = new Date(), antes = gravado(i), agora = { delivery: b.delivery, impact, date: now };
    const novas: ParaAvisar[] = [], concluidas: ParaAvisar[] = [], ligar: Parameters<typeof ligarEntregas>[2] = [];
    // entregas com a mesma mudança vão juntas: com muita gente, uma gravação por pessoa seguraria a trava
    const mudar = new Map<string, { data: Mudanca; ids: string[] }>();

    for (const { id: personId, userId } of marcadas) {
      const linha = linhas.find((l) => l.personId === personId) ?? null, entrega = entregaDe(linha, entregas);
      const d = decidir({ marcada: true, linha, entrega, ...ligadas.get(personId)! }, id, antes, agora);
      if (d.acao === 'CRIAR' || d.acao === 'SO_LINHA') {
        const deliveryId = d.acao === 'CRIAR' ? randomUUID() : d.deliveryId;
        if (d.acao === 'CRIAR') novas.push({ id: deliveryId!, title: b.delivery, personId, userId });
        ligar.push({ personId, deliveryId, temLinha: !!linha });
      } else if (d.acao === 'ATUALIZAR') {
        const { acao: _, ...data } = d, k = JSON.stringify(data);
        mudar.set(k, { data, ids: [...(mudar.get(k)?.ids ?? []), entrega!.id] });
        if (data.status) concluidas.push({ id: entrega!.id, title: data.title ?? entrega!.title, personId, userId });
      }
    }

    if (novas.length) await tx.delivery.createMany({ data: novas.map((n) => ({ id: n.id, personId: n.personId, title: n.title, initiativeId: id, status: 'ENTREGUE', impact, date: now, createdAt: now, createdById: actor.id, updatedById: actor.id })) });
    await ligarEntregas(tx, id, ligar);
    for (const m of mudar.values()) {
      await tx.delivery.updateMany({ where: { id: { in: m.ids } }, data: { ...m.data, updatedById: actor.id } });
      if (m.data.date) await tx.initiativeParticipant.updateMany({ where: { initiativeId: id, deliveryId: { in: m.ids } }, data: { deliveryDate: m.data.date } });
    }
    const paradas = b.outcome === 'CANCELADA' ? await pararEntregas(tx, id, antes, linhas, entregas) : null;
    if (!paradas) await tirarPessoas(tx, id, antes, linhas.filter((l) => !b.participants.includes(l.personId)), entregas);
    await tx.initiative.update({ where: { id }, data: { status: 'ENCERRADA', closeOutcome: b.outcome, closeNote: b.note || null, closeResult: b.result, closeImpact: impact, closeDelivery: b.delivery || null, closedAt: now, ecoProductId: b.ecoProductId } });
    await tx.draft.deleteMany({ where: { userId: actor.id, scope: 'initiative-close', entityId: id } });
    const de = (ids: string[] = []) => linhas.filter((l) => l.deliveryId && ids.includes(l.deliveryId)).map((l) => ({ id: l.personId, projectId: i.projectId, userId: l.person.userId }));
    return { ok: true as const, projectId: i.projectId, product: i.product, novas, concluidas, sairam: de(paradas?.saem), pausaram: de(paradas?.pausam) };
  }, TX);
  if (!r.ok) return r;

  const pessoa = (n: ParaAvisar) => ({ id: n.personId, projectId: r.projectId, userId: n.userId });
  await notifyEach(r.novas, (n) => notifyInitiativeDelivery(actor, pessoa(n), n));
  await notifyEach(r.concluidas, (n) => notifyDeliveryDone(actor, pessoa(n), n));
  await notifyEach(r.sairam, (p) => notifyDeliveryStopped(actor, p, { id, product: r.product }, 'ENTREGA_SAIU'));
  await notifyEach(r.pausaram, (p) => notifyDeliveryStopped(actor, p, { id, product: r.product }, 'ENTREGA_PAUSADA'));
  return { ok: true };
}

/** "Reabrir". O que foi escrito fica, para preencher o deck. Só uma cancelada muda perfis: as entregas voltam a andar. */
export async function reabrir(actor: Actor, id: string): Promise<Resposta> {
  return db.$transaction(async (tx): Promise<Resposta> => {
    const i = await travar(tx, id);
    if (!i) return recusa(404, NAO_ENCONTRADA);
    if (i.status === 'ABERTA') return { ok: true }; // clique duplo, ou outra pessoa reabriu antes
    if (i.closeOutcome === 'CANCELADA') {
      await retomarEntregas(tx, actor.id, { id, product: i.product });
      // a entrega voltou: o aviso ainda não lido de que ela saiu ou pausou não vale mais
      await tx.notification.deleteMany({ where: { targetId: id, groupKey: cancelledGroup(id), readAt: null } });
    }
    await tx.initiative.update({ where: { id }, data: { status: 'ABERTA', closedAt: null } });
    return { ok: true };
  }, TX);
}

/** "Contar o resultado": muda o resultado de uma iniciativa encerrada e leva o impacto às entregas que ainda não têm um próprio. */
export async function contarResultado(actor: Actor, id: string, b: { result: CloseResult; impact: string }): Promise<Resposta> {
  const impact = b.impact || null;
  return db.$transaction(async (tx): Promise<Resposta> => {
    const i = await travar(tx, id);
    if (!i) return recusa(404, NAO_ENCONTRADA);
    if (i.status === 'ABERTA') return recusa(409, ESTA_ABERTA);
    if (i.closeOutcome === 'CANCELADA') return recusa(409, SEM_RESULTADO);
    const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, deliveryId: { not: null }, person: { deletedAt: null } }, select: { deliveryId: true, deliveryDate: true } });
    const entregas = await lerEntregas(tx, linhas);
    const ids = [...entregas.values()].filter((e) => !e.deletedAt && e.initiativeId === id && novoImpacto(e.impact, i.closeImpact, impact) !== undefined).map((e) => e.id);
    if (ids.length) await tx.delivery.updateMany({ where: { id: { in: ids } }, data: { impact, updatedById: actor.id } });
    await tx.initiative.update({ where: { id }, data: { closeResult: b.result, closeImpact: impact } });
    return { ok: true };
  }, TX);
}
