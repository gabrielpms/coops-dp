import { AnaliseClient } from './AnaliseClient';
import { lerParecer } from './parecer';

export const dynamic = 'force-dynamic';

export default async function AnalisePage({ params }: { params: Promise<{ projectId: string; id: string }> }) {
  const { projectId, id } = await params;
  const p = await lerParecer(projectId, id);
  return <AnaliseClient key={p.rean.runId} {...p} />;
}
