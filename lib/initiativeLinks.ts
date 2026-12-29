import { db } from './db';
import { toolById } from './tools';
import type { SessionUser } from './session';

/**
 * O que a mesa mostra além do contexto: os caminhos que foram para ela e as entregas do time ligadas à iniciativa (PRD, "Entregas").
 * Quem chama já conferiu o acesso à iniciativa. Da entrega sai só o que a mesa mostra: impacto, papel e links ficam no perfil da pessoa.
 * `canOpen` segue o PRD §7: o deck de Entregas abre para manager e para a própria pessoa.
 */
export async function tableLinks(initiativeId: string, projectId: string, viewer: Pick<SessionUser, 'id' | 'role'>) {
  const [cards, deliveries] = await Promise.all([
    db.responseCard.findMany({
      where: { decision: 'KEPT', play: { initiativeId } }, orderBy: [{ play: { createdAt: 'asc' } }, { position: 'asc' }],
      select: { id: true, title: true, nextStep: true, note: true, play: { select: { toolId: true } } },
    }),
    db.delivery.findMany({
      where: { initiativeId, deletedAt: null, person: { projectId, deletedAt: null } }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, status: true, person: { select: { id: true, name: true, userId: true } } },
    }),
  ]);
  return {
    paths: cards.flatMap((c) => { const t = toolById(c.play.toolId); return t ? [{ toolId: t.id, tool: t.title, id: c.id, title: c.title, nextStep: c.nextStep, note: c.note ?? '' }] : []; }),
    deliveries: deliveries.map((d) => ({ id: d.id, title: d.title, status: d.status as string, personId: d.person.id, person: d.person.name, canOpen: viewer.role === 'MANAGER' || d.person.userId === viewer.id })),
  };
}
