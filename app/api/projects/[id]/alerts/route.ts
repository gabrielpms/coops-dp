import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { dismissedFor, projectAlerts } from '@/lib/alerts/generate';
import { fail, isResponse, json, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };

/** Avisos ativos do projeto + o que esta pessoa já dispensou. */
export async function GET(_: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { id: true } });
  if (!p) return fail(404, 'Projeto não encontrado');
  const [alerts, dismissed] = await Promise.all([projectAlerts(id), dismissedFor(u.id, id)]);
  return json({ alerts, dismissed });
}
