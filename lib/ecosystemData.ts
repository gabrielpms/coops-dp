import type { EcoCard, EcoProduct, Initiative, Prisma } from '@prisma/client';
import type { NextResponse } from 'next/server';
import { db } from './db';
import { accessibleWhere } from './projects';
import { fail, isResponse, requireUser } from './api/http';
import { asCycleMonths, cycleOf } from './cycles';
import { ECO_DECKS, LEARNING_KIND, type EcoCardView, type EcoChoice, type EcoColor, type EcoDeckId, type EcoDirection, type EcoLearning, type EcoOrigin, type EcoProductView, type EcoStage } from './ecosystem';
import type { SessionUser } from './session';

export type EcoProductWithCards = EcoProductView & { cards: EcoCardView[] };
export type EcoUnseen = Record<string, { ids: string[]; latestTitle: string }>;

const productView = (p: EcoProduct): EcoProductView => ({
  id: p.id, name: p.name, tagline: p.tagline, stage: p.stage as EcoStage, color: p.color as EcoColor, decks: ECO_DECKS.filter((d) => p.decks.includes(d)),
});
const cardView = (c: EcoCard): EcoCardView => ({
  id: c.id, deck: c.deck as EcoDeckId, kind: c.kind, title: c.title, description: c.description, level: c.level, value: c.value, target: c.target,
  direction: c.direction as EcoDirection,
  scoreNow: c.scoreNow, scoreTarget: c.scoreTarget, cycle: c.cycle, origin: null,
});

// ---------- Aprendizado das iniciativas ----------
// A carta não é gravada: é lida da iniciativa encerrada. Por isso reabrir, excluir, trocar o produto e contar o resultado valem na hora.
const LEARNING_DECK: EcoDeckId = 'insights';
const learningSelect = { id: true, product: true, closeNote: true, closeOutcome: true, closeResult: true, closeImpact: true, closedAt: true } as const;
type Closed = Pick<Initiative, keyof typeof learningSelect>;
/** Vale como aprendizado: encerrada e com o campo escrito (`gt: ''` deixa de fora o nulo e o vazio). O produto é de quem consulta. */
const learned = { status: 'ENCERRADA', closeNote: { gt: '' }, closedAt: { not: null } } satisfies Prisma.InitiativeWhereInput;
const learningsOf = { where: learned, orderBy: { closedAt: 'desc' as const }, select: learningSelect };
const learningId = (initiativeId: string) => `iniciativa-${initiativeId}`;
const learningView = (i: Closed): EcoLearning => ({
  initiativeId: i.id, name: i.product, text: i.closeNote ?? '', outcome: i.closeOutcome as EcoOrigin['outcome'], result: i.closeResult as EcoOrigin['result'], impact: i.closeImpact ?? '', closedAt: i.closedAt!.toISOString(),
});
const learningCard = (i: Closed, cycleMonths: number): EcoCardView => {
  const { name, text, ...origin } = learningView(i);
  return {
    id: learningId(i.id), deck: LEARNING_DECK, kind: LEARNING_KIND, title: name, description: text, level: '', value: '', target: '', direction: '',
    scoreNow: null, scoreTarget: null, cycle: cycleOf(i.closedAt!, asCycleMonths(cycleMonths)), origin,
  };
};
const newest = <T extends { at: Date }>(l: T[]) => l.sort((a, b) => b.at.getTime() - a.at.getTime());

/** Só entram as cartas de decks ligados: assim os totais batem em todas as telas. As dos desligados continuam guardadas no banco. */
const withCards = (p: EcoProduct & { cards: EcoCard[]; initiatives: Closed[]; project: { cycleMonths: number } }): EcoProductWithCards => ({
  ...productView(p),
  cards: newest([
    ...p.cards.map((c) => ({ at: c.createdAt, card: cardView(c) })),
    ...p.initiatives.map((i) => ({ at: i.closedAt!, card: learningCard(i, p.project.cycleMonths) })),
  ]).map((x) => x.card).filter((c) => p.decks.includes(c.deck)),
});

const include = { cards: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' as const } }, initiatives: learningsOf, project: { select: { cycleMonths: true } } };

/** Produtos do projeto com as cartas, do mais novo ao mais antigo. Quem chama já conferiu o acesso ao projeto. */
export async function loadEcosystem(projectId: string): Promise<{ products: EcoProductWithCards[] }> {
  const rows = await db.ecoProduct.findMany({ where: { projectId, deletedAt: null }, include, orderBy: { createdAt: 'desc' } });
  return { products: rows.map(withCards) };
}

export async function loadProduct(projectId: string, productId: string): Promise<EcoProductWithCards | null> {
  const p = await db.ecoProduct.findFirst({ where: { id: productId, projectId, deletedAt: null }, include });
  return p && withCards(p);
}

const byName = new Intl.Collator('pt-BR', { numeric: true });
/** Os produtos do projeto como opção de escolha, por nome. O deck Insights desligado não esconde o aprendizado aqui. Quem chama já conferiu o acesso ao projeto. */
export async function ecoChoices(projectId: string): Promise<EcoChoice[]> {
  const rows = await db.ecoProduct.findMany({ where: { projectId, deletedAt: null }, select: { id: true, name: true, color: true, decks: true, initiatives: learningsOf } });
  return rows.map((p) => ({ id: p.id, name: p.name, color: p.color as EcoColor, insights: p.decks.includes(LEARNING_DECK), learnings: p.initiatives.map(learningView) })).sort((a, b) => byName.compare(a.name, b.name));
}

export const PRODUTO_INDISPONIVEL = 'Esse produto não está mais no Ecossistema. Escolha outro ou siga sem produto.';
/** O código que acompanha o 400, para a tela voltar à escolha do produto. */
export const PRODUCT_CODE = 'PRODUCT';
/** A iniciativa pode ser ligada a este produto? Ausente (não muda) e null (sem produto) sempre podem. Chame dentro da transação que grava, antes de gravar. */
export async function podeLigar(tx: Prisma.TransactionClient, projectId: string, ecoProductId: string | null | undefined): Promise<boolean> {
  return !ecoProductId || !!(await tx.ecoProduct.findFirst({ where: { id: ecoProductId, projectId, deletedAt: null }, select: { id: true } }));
}

/** Cartas criadas, e iniciativas finalizadas com aprendizado, depois da última vez que a pessoa abriu cada deck. Quem nunca abriu o deck não vê "novas" (igual ao squad). */
export async function ecoUnseen(userId: string, productId: string): Promise<EcoUnseen> {
  const seen = await db.ecoDeckSeen.findMany({ where: { userId, productId } });
  const out: EcoUnseen = {};
  await Promise.all(seen.map(async (s) => {
    const [cards, closed] = await Promise.all([
      db.ecoCard.findMany({ where: { productId, deck: s.deck, deletedAt: null, createdAt: { gt: s.seenAt } }, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, createdAt: true } }),
      s.deck === LEARNING_DECK ? db.initiative.findMany({ where: { ...learned, ecoProductId: productId, closedAt: { gt: s.seenAt } }, select: { id: true, product: true, closedAt: true } }) : [],
    ]);
    const rows = newest([...cards.map((c) => ({ id: c.id, title: c.title, at: c.createdAt })), ...closed.map((i) => ({ id: learningId(i.id), title: i.product, at: i.closedAt! }))]);
    if (rows.length) out[s.deck] = { ids: rows.map((r) => r.id), latestTitle: rows[0].title };
  }));
  return out;
}

export const markEcoDeckSeen = (userId: string, productId: string, deck: EcoDeckId) =>
  db.ecoDeckSeen.upsert({ where: { userId_productId_deck: { userId, productId, deck } }, create: { userId, productId, deck }, update: { seenAt: new Date() } });

/** Quem vê: qualquer pessoa com acesso ao projeto do produto. Com `write`, só o manager. Produto de outro projeto responde 404. */
export async function productAccess(productId: string, write = false): Promise<{ user: SessionUser; product: { id: string; projectId: string; decks: string[] } } | NextResponse> {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const product = await db.ecoProduct.findFirst({ where: { id: productId, deletedAt: null, project: accessibleWhere(user.id) }, select: { id: true, projectId: true, decks: true } });
  if (!product) return fail(404, 'Produto não encontrado');
  if (write && user.role !== 'MANAGER') return fail(403, 'Só o manager edita o ecossistema');
  return { user, product };
}

const nameKey = (s: string) => s.normalize('NFC').toLocaleLowerCase('pt-BR');

/**
 * Grava o produto se o nome estiver livre no projeto (sem diferenciar maiúsculas); devolve null se já existir.
 * Trava a linha do projeto para dois envios ao mesmo tempo não criarem o mesmo nome.
 */
export async function saveProduct(projectId: string, input: Omit<EcoProductView, 'id'>, who: { createdById: string } | { productId: string }): Promise<string | null> {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR UPDATE`;
    const productId = 'productId' in who ? who.productId : undefined;
    const others = await tx.ecoProduct.findMany({ where: { projectId, deletedAt: null, id: productId ? { not: productId } : undefined }, select: { name: true } });
    if (others.some((o) => nameKey(o.name) === nameKey(input.name))) return null;
    if (productId) await tx.ecoProduct.update({ where: { id: productId }, data: input });
    else return (await tx.ecoProduct.create({ data: { ...input, projectId, createdById: (who as { createdById: string }).createdById } })).id;
    return productId;
  });
}
export const PRODUCT_NAME_TAKEN = 'Já existe um produto com esse nome.';
