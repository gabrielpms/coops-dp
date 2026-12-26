import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { dismissedFor, projectAlerts } from '@/lib/alerts/generate';
import type { AlertPage } from '@/lib/alerts/rules';
import { fail, isResponse, json, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };

/** Avisos ativos do projeto + o que esta pessoa já dispensou. */
export async function GET(req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { id: true } });
  if (!p) return fail(404, 'Projeto não encontrado');
  const page = new URL(req.url).searchParams.get('page');
  const [all, dismissed] = await Promise.all([projectAlerts(id, u), dismissedFor(u.id, id)]);
  // contextual: sem `page` não devolve nada, para nenhuma tela mostrar aviso que não é dela
  const alerts = page ? all.filter((x) => x.pages.includes(page as AlertPage)) : [];
  return json({ alerts, dismissed });
}
