import type { EcoCard, EcoProduct } from '@prisma/client';
import type { NextResponse } from 'next/server';
import { db } from './db';
import { accessibleWhere } from './projects';
import { fail, isResponse, requireUser } from './api/http';
import { ECO_DECKS, type EcoCardView, type EcoColor, type EcoDeckId, type EcoDirection, type EcoProductView, type EcoStage } from './ecosystem';
import type { SessionUser } from './session';

export type EcoProductWithCards = EcoProductView & { cards: EcoCardView[] };
export type EcoUnseen = Record<string, { ids: string[]; latestTitle: string }>;

const productView = (p: EcoProduct): EcoProductView => ({
  id: p.id, name: p.name, tagline: p.tagline, stage: p.stage as EcoStage, color: p.color as EcoColor, decks: ECO_DECKS.filter((d) => p.decks.includes(d)),
});
const cardView = (c: EcoCard): EcoCardView => ({
  id: c.id, deck: c.deck as EcoDeckId, kind: c.kind, title: c.title, description: c.description, level: c.level, value: c.value, target: c.target,
  direction: c.direction as EcoDirection,
  scoreNow: c.scoreNow, scoreTarget: c.scoreTarget, cycle: c.cycle,
});
/** Só entram as cartas de decks ligados: assim os totais batem em todas as telas. As dos desligados continuam guardadas no banco. */
const withCards = (p: EcoProduct & { cards: EcoCard[] }): EcoProductWithCards => ({ ...productView(p), cards: p.cards.filter((c) => p.decks.includes(c.deck)).map(cardView) });

const include = { cards: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' as const } } };

/** Produtos do projeto com as cartas, do mais novo ao mais antigo. Quem chama já conferiu o acesso ao projeto. */
export async function loadEcosystem(projectId: string): Promise<{ products: EcoProductWithCards[] }> {
  const rows = await db.ecoProduct.findMany({ where: { projectId, deletedAt: null }, include, orderBy: { createdAt: 'desc' } });
  return { products: rows.map(withCards) };
}

export async function loadProduct(projectId: string, productId: string): Promise<EcoProductWithCards | null> {
  const p = await db.ecoProduct.findFirst({ where: { id: productId, projectId, deletedAt: null }, include });
  return p && withCards(p);
}

/** Cartas criadas depois da última vez que a pessoa abriu cada deck. Quem nunca abriu o deck não vê "novas" (igual ao squad). */
export async function ecoUnseen(userId: string, productId: string): Promise<EcoUnseen> {
  const seen = await db.ecoDeckSeen.findMany({ where: { userId, productId } });
  const out: EcoUnseen = {};
  await Promise.all(seen.map(async (s) => {
    const rows = await db.ecoCard.findMany({ where: { productId, deck: s.deck, deletedAt: null, createdAt: { gt: s.seenAt } }, orderBy: { createdAt: 'desc' }, select: { id: true, title: true } });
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
