import { z } from 'zod';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectAlerts } from '@/lib/alerts/generate';
import { sendMail } from '@/lib/mail';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };

/** "Avisar o manager": quem não resolve o aviso pede ao dono do projeto. */
export async function POST(req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { name: true, owner: { select: { email: true } } } });
  if (!p) return fail(404, 'Projeto não encontrado');
  const b = await parse(req, z.object({ alertId: z.string().min(1).max(120) }));
  if (isResponse(b)) return b;
  const a = (await projectAlerts(id, u)).find((x) => x.id === b.alertId);
  if (!a) return fail(404, 'Esse aviso já foi resolvido');
  await sendMail(p.owner.email, `Aviso no projeto ${p.name}: ${a.title}`, `${u.name} pediu para você resolver:\n\n${a.title}\n${a.body}\n`);
  return json({ ok: true });
}
