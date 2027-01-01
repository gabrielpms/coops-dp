import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';

// A entrega de cada participante no perfil: nasce em andamento com a iniciativa e se completa no encerramento.
// Primeiro as decisões, puras; depois as gravações, que recebem a transação de quem já travou a iniciativa.
// O que a pessoa escreveu fica: só muda o que ainda é o que a Coops gravou.

type Tx = Prisma.TransactionClient;

/** Entrega do perfil, com o que é preciso para saber se a pessoa mexeu nela. */
export type EntregaDoPerfil = {
  id: string; initiativeId: string | null; title: string; description: string | null; status: string; role: string | null; impact: string | null;
  date: Date; createdAt: Date; deletedAt: Date | null; links: number;
};
/** De onde saem os textos que a Coops grava: o nome da iniciativa e, se já foi finalizada, o nome e o impacto do encerramento. */
export type Gravado = { product: string; delivery: string | null; impact: string | null };
/**
 * Linha de participante. `deliveryId` nulo: não tem entrega da iniciativa. `deliveryDate` é a última data que a Coops gravou nela e conta a origem:
 * igual à criação, nasceu em andamento e não foi concluída com a data do encerramento; outra data, foi; nula, nasceu já entregue, no encerramento.
 */
export type Vinculo = { deliveryId: string | null; deliveryDate: Date | null };
export type Linha = Vinculo & { personId: string };

export type Situacao = {
  marcada: boolean;
  /** Nulo se a pessoa ainda não participa. */
  linha: Vinculo | null;
  /** Entrega da iniciativa (`linha.deliveryId`). */
  entrega: EntregaDoPerfil | null;
  /** Já há entrega ativa ligada à iniciativa, registrada pela própria pessoa. */
  temPropria: boolean;
  /** Entrega desta iniciativa que a própria pessoa tirou do perfil. */
  tirada: string | null;
};
type Escolha = { acao: 'NADA' } | { acao: 'CRIAR' } | { acao: 'SO_LINHA'; deliveryId: string | null };
export type Mudanca = { title?: string; impact?: string | null; status?: 'ENTREGUE'; date?: Date };
export type Decisao = Escolha | ({ acao: 'ATUALIZAR' } & Mudanca) | { acao: 'DESMARCAR'; tirar: boolean };

const dia = (d: Date) => d.toISOString().slice(0, 10);
/** Título da entrega em andamento: o nome da iniciativa, no limite do campo da entrega. */
export const tituloDe = (product: string) => product.slice(0, 160);
export const gravado = (i: { product: string; closeDelivery: string | null; closeImpact: string | null }): Gravado => ({ product: i.product, delivery: i.closeDelivery, impact: i.closeImpact });

const nasceuEmAndamento = (e: EntregaDoPerfil, deliveryDate: Date | null) => deliveryDate?.getTime() === e.createdAt.getTime();
const mesmaData = (e: EntregaDoPerfil, deliveryDate: Date | null) => dia(e.date) === dia(deliveryDate ?? e.createdAt);

/** Impacto que a entrega deve ter; `undefined` quando o que está lá é da pessoa ou já é o certo. */
export function novoImpacto(atual: string | null, anterior: string | null, novo: string | null): string | null | undefined {
  return (!atual || atual === anterior) && (atual || null) !== novo ? novo : undefined;
}

/** A pessoa não mexeu na entrega desde a última gravação da Coops. */
export function intocada(e: EntregaDoPerfil, initiativeId: string, antes: Gravado, deliveryDate: Date | null) {
  const coops = nasceuEmAndamento(e, deliveryDate) ? { status: 'EM_ANDAMENTO', title: tituloDe(antes.product), impact: null } : { status: 'ENTREGUE', title: antes.delivery, impact: antes.impact };
  return e.initiativeId === initiativeId && e.status === coops.status && e.title === coops.title && (e.impact || null) === (coops.impact || null)
    && !e.description && !e.role && !e.links && mesmaData(e, deliveryDate);
}

/** Está no perfil e ainda é desta iniciativa: a pessoa não a tirou nem a ligou a outra. */
const daIniciativa = (e: EntregaDoPerfil | null, initiativeId: string): e is EntregaDoPerfil => !!e && !e.deletedAt && e.initiativeId === initiativeId;

/** Quem ainda não tem entrega da iniciativa: a mesma escolha ao entrar, ao reabrir e ao finalizar. */
export function escolher(s: Pick<Situacao, 'linha' | 'temPropria' | 'tirada'>): Escolha {
  if (s.linha?.deliveryId) return { acao: 'NADA' };
  if (s.temPropria) return s.linha ? { acao: 'NADA' } : { acao: 'SO_LINHA', deliveryId: null };
  return s.tirada ? { acao: 'SO_LINHA', deliveryId: s.tirada } : { acao: 'CRIAR' };
}

/** O que fazer com uma pessoa ao finalizar, ou ao sair dos participantes. */
export function decidir(s: Situacao, initiativeId: string, antes: Gravado, agora: { delivery: string; impact: string | null; date: Date }): Decisao {
  const { linha, entrega: e } = s;
  if (!s.marcada) return linha ? { acao: 'DESMARCAR', tirar: daIniciativa(e, initiativeId) && intocada(e, initiativeId, antes, linha.deliveryDate) } : { acao: 'NADA' };
  if (!linha?.deliveryId) return escolher(s);
  if (!daIniciativa(e, initiativeId)) return { acao: 'NADA' };
  // a que nasceu em andamento pode ter o nome do encerramento, se a pessoa já a tinha pausado ou entregue naquele dia
  const daCoops = e.title === antes.delivery || (nasceuEmAndamento(e, linha.deliveryDate) && e.title === tituloDe(antes.product));
  const m: Mudanca = {}, impact = novoImpacto(e.impact, antes.impact, agora.impact);
  if (daCoops && e.title !== agora.delivery) m.title = agora.delivery;
  if (impact !== undefined) m.impact = impact;
  if (e.status === 'EM_ANDAMENTO') { m.status = 'ENTREGUE'; if (mesmaData(e, linha.deliveryDate)) m.date = agora.date; }
  return Object.keys(m).length ? { acao: 'ATUALIZAR', ...m } : { acao: 'NADA' };
}

/** A entrega quando a iniciativa é cancelada ou excluída: a intocada sai, a que a pessoa completou e está em andamento pausa, o resto fica. */
export function aoParar(e: EntregaDoPerfil | null, linha: Vinculo, initiativeId: string, antes: Gravado): 'SAI' | 'PAUSA' | 'FICA' {
  if (!daIniciativa(e, initiativeId)) return 'FICA';
  return intocada(e, initiativeId, antes, linha.deliveryDate) ? 'SAI' : e.status === 'EM_ANDAMENTO' ? 'PAUSA' : 'FICA';
}

// ---------- gravações ----------

/** Trava as entregas antes de ler, para uma edição da pessoa no mesmo instante não ser atropelada. */
export async function lerEntregas(tx: Tx, linhas: Vinculo[]): Promise<Map<string, EntregaDoPerfil>> {
  const ids = linhas.flatMap((l) => l.deliveryId ?? []);
  if (!ids.length) return new Map();
  await tx.$queryRaw`SELECT "id" FROM "Delivery" WHERE "id" = ANY(${ids}) ORDER BY "id" FOR UPDATE`;
  const rows = await tx.delivery.findMany({
    where: { id: { in: ids } },
    select: { id: true, initiativeId: true, title: true, description: true, status: true, role: true, impact: true, date: true, createdAt: true, deletedAt: true, _count: { select: { links: true } } },
  });
  return new Map(rows.map(({ _count, ...d }) => [d.id, { ...d, links: _count.links }]));
}
export const entregaDe = (l: Vinculo | null, entregas: Map<string, EntregaDoPerfil>) => (l?.deliveryId && entregas.get(l.deliveryId)) || null;

/** O que cada pessoa já tem ligado à iniciativa. Quem tira a própria entrega assina a mudança; a Coops, ao tirar, deixa `updatedById` nulo. */
export async function ligadasDe(tx: Tx, id: string, pessoas: { id: string; userId: string | null }[]): Promise<Map<string, Pick<Situacao, 'temPropria' | 'tirada'>>> {
  const rows = await tx.delivery.findMany({ where: { initiativeId: id, personId: { in: pessoas.map((p) => p.id) } }, select: { id: true, personId: true, deletedAt: true, updatedById: true } });
  return new Map(pessoas.map((p) => {
    const dela = rows.filter((d) => d.personId === p.id);
    return [p.id, { temPropria: dela.some((d) => !d.deletedAt), tirada: dela.find((d) => d.deletedAt && p.userId && d.updatedById === p.userId)?.id ?? null }];
  }));
}

type Nova = { personId: string; deliveryId: string | null; temLinha: boolean };
/** Grava o que `escolher` decidiu: liga a entrega a quem já tem linha e cria a linha de quem não tem. Uma gravação só, qualquer que seja o tamanho do time. */
export async function ligarEntregas(tx: Tx, id: string, novas: Nova[]) {
  const criar = novas.filter((n) => !n.temLinha), ligar = novas.filter((n) => n.temLinha && n.deliveryId);
  if (criar.length) await tx.initiativeParticipant.createMany({ data: criar.map((n) => ({ initiativeId: id, personId: n.personId, deliveryId: n.deliveryId })) });
  if (ligar.length) await tx.$executeRaw`UPDATE "InitiativeParticipant" AS p SET "deliveryId" = v.d, "deliveryDate" = NULL FROM unnest(${ligar.map((n) => n.personId)}::text[], ${ligar.map((n) => n.deliveryId)}::text[]) AS v(p, d) WHERE p."initiativeId" = ${id} AND p."personId" = v.p`;
}

/** Tira entregas do perfil. `updatedById` nulo diz que não foi a pessoa: marcada de novo, ela volta a receber. */
export async function tirarEntregas(tx: Tx, ids: string[]) {
  if (ids.length) await tx.delivery.updateMany({ where: { id: { in: ids } }, data: { deletedAt: new Date(), updatedById: null } });
}

/** Cria a entrega em andamento e a linha de quem ainda não tem. Serve ao POST, ao PATCH de participantes e ao reabrir. */
export async function iniciarEntregas(tx: Tx, actorId: string, i: { id: string; product: string }, personIds: string[]): Promise<void> {
  if (!personIds.length) return;
  const pessoas = await tx.person.findMany({ where: { id: { in: personIds }, deletedAt: null }, select: { id: true, userId: true } });
  const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: i.id, personId: { in: personIds } }, select: { personId: true, deliveryId: true, deliveryDate: true } });
  const ligadas = await ligadasDe(tx, i.id, pessoas), now = new Date(), criadas: { id: string; personId: string }[] = [], novas: Nova[] = [];
  for (const p of pessoas) {
    const linha = linhas.find((l) => l.personId === p.id) ?? null, d = escolher({ linha, ...ligadas.get(p.id)! });
    if (d.acao === 'NADA') continue;
    const deliveryId = d.acao === 'CRIAR' ? randomUUID() : d.deliveryId;
    if (d.acao === 'CRIAR') criadas.push({ id: deliveryId!, personId: p.id });
    novas.push({ personId: p.id, deliveryId, temLinha: !!linha });
  }
  if (criadas.length) await tx.delivery.createMany({ data: criadas.map((c) => ({ ...c, title: tituloDe(i.product), initiativeId: i.id, status: 'EM_ANDAMENTO' as const, date: now, createdAt: now, createdById: actorId, updatedById: actorId })) });
  await ligarEntregas(tx, i.id, novas);
  // a mesma data da criação marca que a entrega nasceu em andamento
  if (criadas.length) await tx.initiativeParticipant.updateMany({ where: { initiativeId: i.id, deliveryId: { in: criadas.map((c) => c.id) } }, data: { deliveryDate: now } });
}

/** Título novo só onde ainda é o antigo, nas entregas em andamento criadas pela iniciativa. */
export async function renomearEntregas(tx: Tx, id: string, de: string, para: string): Promise<void> {
  const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, deliveryId: { not: null } }, select: { deliveryId: true } });
  if (linhas.length) await tx.delivery.updateMany({ where: { id: { in: linhas.map((l) => l.deliveryId!) }, initiativeId: id, status: 'EM_ANDAMENTO', deletedAt: null, title: tituloDe(de) }, data: { title: tituloDe(para) } });
}

/** Tira e pausa o que `aoParar` diz. Ninguém sai da iniciativa: a linha só fica sem a entrega que saiu. Devolve os ids das que saíram e das que pausaram. */
export async function pararEntregas(tx: Tx, id: string, antes: Gravado, linhas: Linha[], entregas: Map<string, EntregaDoPerfil>): Promise<{ saem: string[]; pausam: string[] }> {
  const com = (r: 'SAI' | 'PAUSA') => linhas.filter((l) => aoParar(entregaDe(l, entregas), l, id, antes) === r).map((l) => l.deliveryId!);
  const saem = com('SAI'), pausam = com('PAUSA');
  await tirarEntregas(tx, saem);
  if (saem.length) await tx.initiativeParticipant.updateMany({ where: { initiativeId: id, deliveryId: { in: saem } }, data: { deliveryId: null, deliveryDate: null } });
  // a marca fica na linha, e não na entrega, para valer mesmo se a pessoa editar a entrega pausada: só as marcadas voltam ao reabrir
  if (pausam.length) {
    await tx.delivery.updateMany({ where: { id: { in: pausam } }, data: { status: 'PAUSADA', updatedById: null } });
    await tx.initiativeParticipant.updateMany({ where: { initiativeId: id, deliveryId: { in: pausam } }, data: { deliveryPaused: true } });
  }
  return { saem, pausam };
}

/** Ao reabrir uma cancelada: volta a andar o que a Coops pausou, e quem ficou sem entrega ganha a sua. */
export async function retomarEntregas(tx: Tx, actorId: string, i: { id: string; product: string }): Promise<void> {
  const pausadas = await tx.initiativeParticipant.findMany({ where: { initiativeId: i.id, deliveryPaused: true }, select: { deliveryId: true } });
  if (pausadas.length) {
    await tx.delivery.updateMany({ where: { id: { in: pausadas.flatMap((l) => l.deliveryId ?? []) }, initiativeId: i.id, status: 'PAUSADA', deletedAt: null }, data: { status: 'EM_ANDAMENTO', updatedById: actorId } });
    await tx.initiativeParticipant.updateMany({ where: { initiativeId: i.id, deliveryPaused: true }, data: { deliveryPaused: false } });
  }
  const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: i.id, person: { deletedAt: null } }, select: { personId: true } });
  await iniciarEntregas(tx, actorId, i, linhas.map((l) => l.personId));
}

/**
 * Antes de excluir a iniciativa. Intocada em andamento sai; completada em andamento vira Pausada; concluída fica.
 * Devolve os ids das que saíram do perfil, para apagar as Novidades delas.
 */
export async function soltarEntregas(tx: Tx, id: string): Promise<string[]> {
  const i = await tx.initiative.findUnique({ where: { id }, select: { product: true, closeDelivery: true, closeImpact: true } });
  if (!i) return [];
  const linhas = await tx.initiativeParticipant.findMany({ where: { initiativeId: id, deliveryId: { not: null } }, select: { personId: true, deliveryId: true, deliveryDate: true } });
  const entregas = await lerEntregas(tx, linhas);
  return (await pararEntregas(tx, id, gravado(i), linhas.filter((l) => entregaDe(l, entregas)?.status === 'EM_ANDAMENTO'), entregas)).saem;
}
