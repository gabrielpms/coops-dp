import { z } from 'zod';
import { db } from '@/lib/db';
import { accessibleWhere } from '@/lib/projects';
import { projectAlerts } from '@/lib/alerts/generate';
import { saveNotification } from '@/lib/notifications/notify';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';

type Ctx = { params: Promise<{ id: string }> };

/** "Avisar o manager": quem não resolve o aviso pede ao dono do projeto. `to` é o nome dele, que pode não ser a liderança mostrada na tela. */
export async function POST(req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const p = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { ownerId: true, owner: { select: { name: true } } } });
  if (!p) return fail(404, 'Projeto não encontrado');
  const b = await parse(req, z.object({ alertId: z.string().min(1).max(120) }));
  if (isResponse(b)) return b;
  const a = (await projectAlerts(id, u)).find((x) => x.id === b.alertId);
  if (!a) return fail(404, 'Esse aviso já foi resolvido');
  try {
    await saveNotification({ type: 'PEDIDO', projectId: id, actor: { id: u.id, name: u.name }, userId: p.ownerId, targetId: a.id, title: a.title, meta: { action: a.action.key }, item: u.id, groupKey: `pedido:${id}:${a.id}` });
  } catch (e) {
    // aqui avisar é a própria ação: a pessoa precisa saber que não deu
    console.error('[novidades] "Avisar o manager" falhou:', e);
    return fail(500, 'Não deu para avisar agora. Tente de novo.');
  }
  return json({ ok: true, to: p.owner.name });
}
