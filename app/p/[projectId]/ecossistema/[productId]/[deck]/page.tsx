import { notFound, redirect } from 'next/navigation';
import { ecoUnseen, loadProduct } from '@/lib/ecosystemData';
import { readDraft } from '@/lib/drafts';
import { isEcoDeck } from '@/lib/ecosystem';
import type { EcoCardForm } from '@/components/ecosystem/EcoCardDeck';
import { ecoPage } from '../../access';
import { EcoDeckClient } from './EcoDeckClient';

export const dynamic = 'force-dynamic';

export default async function EcoDeckPage({ params }: { params: Promise<{ projectId: string; productId: string; deck: string }> }) {
  const { projectId, productId, deck } = await params;
  if (!isEcoDeck(deck)) notFound();
  const { user, isManager, cycle } = await ecoPage(projectId);
  const product = await loadProduct(projectId, productId);
  if (!product) notFound();
  if (!product.decks.includes(deck)) redirect(`/p/${projectId}/ecossistema/${productId}`); // deck desligado: volta para o produto
  const [unseen, draft] = await Promise.all([ecoUnseen(user.id, productId), isManager ? readDraft<EcoCardForm>(user.id, `eco:${deck}`, productId) : null]);
  return <EcoDeckClient user={user} isManager={isManager} projectId={projectId} product={{ id: product.id, name: product.name }} deck={deck} cards={product.cards.filter((c) => c.deck === deck)} cycle={cycle} unseenIds={unseen[deck]?.ids ?? []} draft={draft} />;
}
