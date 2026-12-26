import { z } from 'zod';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectAlerts } from '@/lib/alerts/generate';
import { SEVERITY } from '@/lib/alerts/rules';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ alertIds: z.array(z.string().min(1).max(120)).min(1).max(50) });

async function guard(params: Ctx['params']) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { id: true } });
  return p ? { u, id } : fail(404, 'Projeto não encontrado');
}

/** Dispensar (por pessoa). Bloqueio nunca é dispensado: o servidor recusa. */
export async function POST(req: Request, { params }: Ctx) {
  const g = await guard(params);
  if (isResponse(g)) return g;
  const b = await parse(req, body);
  if (isResponse(b)) return b;
  const active = await projectAlerts(g.id, g.u);
  const ok = b.alertIds.filter((aid) => { const a = active.find((x) => x.id === aid); return a && SEVERITY[a.severity].dismissible; });
  if (!ok.length) return fail(400, 'Esse aviso não pode ser dispensado');
  const now = new Date();
  await db.$transaction(ok.map((alertId) => db.alertDismissal.upsert({
    where: { userId_projectId_alertId: { userId: g.u.id, projectId: g.id, alertId } },
    create: { userId: g.u.id, projectId: g.id, alertId, dismissedAt: now }, update: { dismissedAt: now },
  })));
  return json({ ok: true });
}

/** Regra 04 · a pessoa tentou uma ação afetada: o aviso dispensado volta. */
export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guard(params);
  if (isResponse(g)) return g;
  const b = await parse(req, body);
  if (isResponse(b)) return b;
  await db.alertDismissal.deleteMany({ where: { userId: g.u.id, projectId: g.id, alertId: { in: b.alertIds } } });
  return json({ ok: true });
}
