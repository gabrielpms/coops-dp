import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { fail, isResponse, json, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };

/** Quantos comentários cada iniciativa do projeto tem, somando todas as conversas. Sem comentários, a iniciativa não aparece. */
export async function GET(_: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { id: true } });
  if (!p) return fail(404, 'Projeto não encontrado');
  const rows = await db.initiativeComment.groupBy({ by: ['initiativeId'], where: { initiative: { projectId: id } }, _count: { _all: true } });
  return json({ counts: Object.fromEntries(rows.map((r) => [r.initiativeId, r._count._all])) });
}
