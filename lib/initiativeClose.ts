import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { notifyEach, notifyInitiativeDelivery } from './notifications/events';
import type { CloseInput, CloseResult } from './validation';

// Encerramento da iniciativa: cada participante ganha a entrega no perfil, sem repetir e sem passar por cima do que a pessoa escreveu.

/** Entrega ligada ao encerramento, com o que é preciso para saber se a pessoa mexeu nela. */
export type EntregaDoPerfil = {
  id: string; initiativeId: string | null; title: string; description: string | null; status: string; role: string | null; impact: string | null;
  date: Date; createdAt: Date; deletedAt: Date | null; links: number;
};
/** O que o encerramento anterior gravou nas entregas. */
export type Gravado = { delivery: string | null; impact: string | null };
export type Situacao = {
  marcada: boolean;
  /** Linha de participante; nulo se ainda não há. Existe desde o começo da iniciativa: `deliveryId` nulo quer dizer sem entrega do encerramento. */
  linha: { deliveryId: string | null } | null;
  /** Entrega criada pelo encerramento (`linha.deliveryId`). */
  entrega: EntregaDoPerfil | null;
  /** Já há entrega ativa ligada à iniciativa, registrada pela própria pessoa. */
  temPropria: boolean;
  /** Entrega desta iniciativa que a própria pessoa tirou do perfil. */
  tirada: string | null;
};
export type Decisao =
  | { acao: 'NADA' }
  | { acao: 'CRIAR' }
  | { acao: 'SO_LINHA'; deliveryId: string | null }
  | { acao: 'ATUALIZAR'; title?: string; impact?: string | null }
  | { acao: 'DESMARCAR'; tirar: boolean };

const dia = (d: Date) => d.toISOString().slice(0, 10);

/** Impacto que a entrega deve ter; `undefined` quando o que está lá é da pessoa ou já é o certo. */
export function novoImpacto(atual: string | null, anterior: string | null, novo: string | null): string | null | undefined {
  return (!atual || atual === anterior) && (atual || null) !== novo ? novo : undefined;
}

/** A pessoa não mexeu na entrega desde o encerramento. A data nasce igual à de criação, então um dia diferente é dela. */
export const intocada = (e: EntregaDoPerfil, initiativeId: string, antes: Gravado) =>
  e.initiativeId === initiativeId && e.title === antes.delivery && (e.impact || null) === (antes.impact || null) && e.status === 'ENTREGUE'
  && !e.description && !e.role && !e.links && dia(e.date) === dia(e.createdAt);

/** A entrega de um encerramento anterior sai do perfil só se está lá e a pessoa não mexeu nela. */
export const saiDoPerfil = (e: EntregaDoPerfil | null, initiativeId: string, antes: Gravado) => !!e && !e.deletedAt && intocada(e, initiativeId, antes);

/** O que fazer com uma pessoa ao finalizar, ou ao sair dos participantes. Pura: não consulta nem grava. */
export function decidir(s: Situacao, initiativeId: string, antes: Gravado, agora: { delivery: string; impact: string | null }): Decisao {
  const { linha, entrega } = s;
  if (!s.marcada) return linha ? { acao: 'DESMARCAR', tirar: saiDoPerfil(entrega, initiativeId, antes) } : { acao: 'NADA' };
  // sem linha, ou participante que ainda não tem entrega do encerramento: a mesma escolha
  if (!linha?.deliveryId) {
    if (s.temPropria) return linha ? { acao: 'NADA' } : { acao: 'SO_LINHA', deliveryId: null };
    return s.tirada ? { acao: 'SO_LINHA', deliveryId: s.tirada } : { acao: 'CRIAR' };
  }
  // tirada do perfil, ou ligada pela pessoa a outra iniciativa: não é mais do encerramento
  if (!entrega || entrega.deletedAt || entrega.initiativeId !== initiativeId) return { acao: 'NADA' };
  const title = entrega.title === antes.delivery && entrega.title !== agora.delivery ? agora.delivery : undefined;
  const impact = novoImpacto(entrega.impact, antes.impact, agora.impact);
  if (title === undefined && impact === undefined) return { acao: 'NADA' };
  return { acao: 'ATUALIZAR', ...(title !== undefined ? { title } : {}), ...(impact !== undefined ? { impact } : {}) };
}

export const JA_FINALIZADA = 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.';
export const FORA_DO_PROJETO = 'Alguém da lista não está mais no projeto. Confira quem participou.';
export const ESTA_ABERTA = 'Essa iniciativa está aberta. Finalize para contar o resultado.';
export const SEM_RESULTADO = 'Uma iniciativa cancelada não tem resultado.';

type Actor = { id: string; name: string };
type Resposta = { ok: true } | { ok: false; status: 400 | 404 | 409; error: string };
const TX = { maxWait: 5000, timeout: 15000 };
const recusa = (status: 400 | 404 | 409, error: string): Resposta & { ok: false } => ({ ok: false, status, error });

/** Trava a iniciativa e devolve como ela está. Quem chega junto espera aqui e encontra o que o primeiro gravou. */
export async function travar(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "Initiative" WHERE "id" = ${id} FOR UPDATE`;
  return tx.initiative.findUnique({ where: { id }, select: { projectId: true, product: true, status: true, closeOutcome: true, closeDelivery: true, closeImpact: true } });
}

/** Trava as entregas antes de ler, para uma edição da pessoa no mesmo instante não ser atropelada. */
async function lerEntregas(tx: Prisma.TransactionClient, ids: string[]): Promise<Map<string, EntregaDoPerfil>> {
  if (!ids.length) return new Map();
  await tx.$queryRaw`SELECT "id" FROM "Delivery" WHERE "id" = ANY(${ids}) ORDER BY "id" FOR UPDATE`;
  const rows = await tx.delivery.findMany({
    where: { id: { in: ids } },
    select: { id: true, initiativeId: true, title: true, description: true, status: true, role: true, impact: true, date: true, createdAt: true, deletedAt: true, _count: { select: { links: true } } },
  });
  return new Map(rows.map(({ _count, ...d }) => [d.id, { ...d, links: _count.links }]));
}

type Linha = { personId: string; deliveryId: string | null };
const entregaDe = (l: Linha | null, entregas: Map<string, EntregaDoPerfil>) => (l?.deliveryId && entregas.get(l.deliveryId)) || null;
/** Tira entregas do perfil. `updatedById` nulo diz que não foi a pessoa: marcada de novo, ela volta a receber. */
const tirarEntregas = async (tx: Prisma.TransactionClient, ids: string[]) => { if (ids.length) await tx.delivery.updateMany({ where: { id: { in: ids } }, data: { deletedAt: new Date(), updatedById: null } }); };

/** Tira pessoas da iniciativa, com a entrega do encerramento anterior se está intocada. Quem chama já travou a iniciativa. */
export async function tirarPessoas(tx: Prisma.TransactionClient, id: string, antes: Gravado, linhas: Linha[], lidas?: Map<string, EntregaDoPerfil>) {
  if (!linhas.length) return;
  const entregas = lidas ?? (await lerEntregas(tx, linhas.flatMap((l) => l.deliveryId ?? [])));
  await tirarEntregas(tx, linhas.flatMap((linha) => {
    const d = decidir({ marcada: false, linha, entrega: entregaDe(linha, entregas), temPropria: false, tirada: null }, id, antes, { delivery: '', impact: null });
    return d.acao === 'DESMARCAR' && d.tirar ? linha.deliveryId! : [];
  }));
  await tx.initiativeParticipant.deleteMany({ where: { initiativeId: id, personId: { in: linhas.map((l) => l.personId) } } });
}

/** Cancelada: ninguém sai da iniciativa. Só a entrega intocada de um encerramento anterior sai do perfil, e a linha fica sem ela. */
async function soltarEntregas(tx: Prisma.TransactionClient, id: string, antes: Gravado, linhas: Linha[], entregas: Map<string, EntregaDoPerfil>) {
  const ids = linhas.filter((l) => saiDoPerfil(entregaDe(l, entregas), id, antes)).map((l) => l.deliveryId!);
  await tirarEntregas(tx, ids);
  if (ids.length) await tx.initiativeParticipant.updateMany({ where: { initiativeId: id, deliveryId: { in: ids } }, data: { deliveryId: null } });
}

export async function finalizar(actor: Actor, id: string, b: CloseInput): Promise<Resposta> {
  const impact = b.impact || null;
  const r = await db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return recusa(404, 'Iniciativa não encontrada');
    if (i.status === 'ENCERRADA') return recusa(409, JA_FINALIZADA);
    const marcadas = await tx.person.findMany({ where: { id: { in: b.participants }, projectId: i.projectId, deletedAt: null }, select: { id: true, userId: true } });
    if (marcadas.length !== b.participants.length) return recusa(400, FORA_DO_PROJETO);

    // linhas de quem saiu do projeto ficam como estão
    const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, person: { deletedAt: null } }, select: { personId: true, deliveryId: true } });
    const entregas = await lerEntregas(tx, linhas.flatMap((l) => l.deliveryId ?? []));
    const ligadas = await tx.delivery.findMany({ where: { initiativeId: id, personId: { in: b.participants } }, select: { id: true, personId: true, deletedAt: true, updatedById: true } });

    const antes = { delivery: i.closeDelivery, impact: i.closeImpact }, agora = { delivery: b.delivery, impact };
    const conta = new Map(marcadas.map((p) => [p.id, p.userId]));
    const now = new Date();
    const novas: { id: string; personId: string; userId: string | null }[] = [];
    const criar: Prisma.InitiativeParticipantCreateManyInput[] = [], ligar: { personId: string; deliveryId: string }[] = [];
    // entregas com a mesma mudança vão juntas: com muita gente, uma gravação por pessoa seguraria a trava
    const mudar = new Map<string, { data: { title?: string; impact?: string | null }; ids: string[] }>();

    for (const personId of b.participants) {
      const linha = linhas.find((l) => l.personId === personId) ?? null, userId = conta.get(personId) ?? null;
      const dela = ligadas.filter((d) => d.personId === personId);
      const d = decidir({
        marcada: true, linha, entrega: entregaDe(linha, entregas),
        temPropria: dela.some((x) => !x.deletedAt),
        // quem tira a própria entrega assina a mudança; o encerramento, ao tirar, deixa `updatedById` nulo
        tirada: dela.find((x) => x.deletedAt && userId && x.updatedById === userId)?.id ?? null,
      }, id, antes, agora);
      if (d.acao === 'CRIAR' || d.acao === 'SO_LINHA') {
        const deliveryId = d.acao === 'CRIAR' ? randomUUID() : d.deliveryId;
        if (d.acao === 'CRIAR') novas.push({ id: deliveryId!, personId, userId });
        if (!linha) criar.push({ initiativeId: id, personId, deliveryId });
        else if (deliveryId) ligar.push({ personId, deliveryId });
      } else if (d.acao === 'ATUALIZAR') {
        const { acao: _, ...data } = d, k = JSON.stringify(data);
        mudar.set(k, { data, ids: [...(mudar.get(k)?.ids ?? []), linha!.deliveryId!] });
      }
    }

    if (novas.length) await tx.delivery.createMany({ data: novas.map((n) => ({ id: n.id, personId: n.personId, title: b.delivery, initiativeId: id, status: 'ENTREGUE', impact, date: now, createdAt: now, createdById: actor.id, updatedById: actor.id })) });
    if (criar.length) await tx.initiativeParticipant.createMany({ data: criar });
    if (ligar.length) await tx.$executeRaw`UPDATE "InitiativeParticipant" AS p SET "deliveryId" = v.d FROM unnest(${ligar.map((l) => l.personId)}::text[], ${ligar.map((l) => l.deliveryId)}::text[]) AS v(p, d) WHERE p."initiativeId" = ${id} AND p."personId" = v.p`;
    for (const m of mudar.values()) await tx.delivery.updateMany({ where: { id: { in: m.ids } }, data: { ...m.data, updatedById: actor.id } });
    if (b.outcome === 'CANCELADA') await soltarEntregas(tx, id, antes, linhas, entregas);
    else await tirarPessoas(tx, id, antes, linhas.filter((l) => !conta.has(l.personId)), entregas);
    await tx.initiative.update({ where: { id }, data: { status: 'ENCERRADA', closeOutcome: b.outcome, closeNote: b.note || null, closeResult: b.result, closeImpact: impact, closeDelivery: b.delivery || null, closedAt: now } });
    await tx.draft.deleteMany({ where: { userId: actor.id, scope: 'initiative-close', entityId: id } });
    return { ok: true as const, projectId: i.projectId, novas };
  }, TX);
  if (!r.ok) return r;

  await notifyEach(r.novas, (n) => notifyInitiativeDelivery(actor, { id: n.personId, projectId: r.projectId, userId: n.userId }, { id: n.id, title: b.delivery }));
  return { ok: true };
}

/** "Contar o resultado": muda o resultado de uma iniciativa encerrada e leva o impacto às entregas que ainda não têm um próprio. */
export async function contarResultado(actor: Actor, id: string, b: { result: CloseResult; impact: string }): Promise<Resposta> {
  const impact = b.impact || null;
  return db.$transaction(async (tx): Promise<Resposta> => {
    const i = await travar(tx, id);
    if (!i) return recusa(404, 'Iniciativa não encontrada');
    if (i.status === 'ABERTA') return recusa(409, ESTA_ABERTA);
    if (i.closeOutcome === 'CANCELADA') return recusa(409, SEM_RESULTADO);
    const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, deliveryId: { not: null }, person: { deletedAt: null } }, select: { deliveryId: true } });
    const entregas = await lerEntregas(tx, linhas.flatMap((l) => l.deliveryId ?? []));
    const ids = [...entregas.values()].filter((e) => !e.deletedAt && e.initiativeId === id && novoImpacto(e.impact, i.closeImpact, impact) !== undefined).map((e) => e.id);
    if (ids.length) await tx.delivery.updateMany({ where: { id: { in: ids } }, data: { impact, updatedById: actor.id } });
    await tx.initiative.update({ where: { id }, data: { closeResult: b.result, closeImpact: impact } });
    return { ok: true };
  }, TX);
}
