import { redirect } from 'next/navigation';
import { KEYS, rodou } from '@/components/parecer/textos';
import { lerParecer } from '../parecer';
import { CategoriaClient } from './CategoriaClient';

export const dynamic = 'force-dynamic';

export default async function CategoriaPage({ params }: { params: Promise<{ projectId: string; id: string; categoria: string }> }) {
  const { projectId, id, categoria } = await params;
  const p = await lerParecer(projectId, id), k = KEYS.find((x) => x === categoria);
  if (!k || !rodou(p.results, k)) redirect(`${p.base}/analise`); // não existe, ou não rodou nesta análise
  return <CategoriaClient key={p.rean.runId + k} {...p} categoria={k} />;
}
