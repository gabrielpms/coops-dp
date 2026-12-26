import { loadEcosystem } from '@/lib/ecosystemData';
import { readDraft } from '@/lib/drafts';
import type { ProductForm } from '@/components/ecosystem/ProductDeck';
import { ecoPage } from './access';
import { EcossistemaClient } from './EcossistemaClient';

export const dynamic = 'force-dynamic';

export default async function EcossistemaPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { user, isManager, project, cycle } = await ecoPage(projectId);
  const [{ products }, draft] = await Promise.all([loadEcosystem(projectId), isManager ? readDraft<ProductForm>(user.id, 'eco:product', projectId) : null]);
  return <EcossistemaClient user={user} isManager={isManager} project={project} cycle={cycle} products={products} draft={draft} />;
}
