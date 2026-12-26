import { notFound } from 'next/navigation';
import { ecoUnseen, loadProduct } from '@/lib/ecosystemData';
import { ecoPage } from '../access';
import { ProdutoClient } from './ProdutoClient';

export const dynamic = 'force-dynamic';

export default async function ProdutoPage({ params }: { params: Promise<{ projectId: string; productId: string }> }) {
  const { projectId, productId } = await params;
  const { user, isManager, cycle } = await ecoPage(projectId);
  const product = await loadProduct(projectId, productId);
  if (!product) notFound();
  const unseen = await ecoUnseen(user.id, productId);
  return <ProdutoClient user={user} isManager={isManager} projectId={projectId} product={product} cycle={cycle} unseen={unseen} />;
}
