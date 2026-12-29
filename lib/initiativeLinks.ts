import { db } from './db';
import { nomesDasContas } from './initiativeTeam';
import { toolById } from './tools';
import type { SessionUser } from './session';
import { CONTEXT_KINDS } from './validation';

/** Quantos contextos estão na mesa: a carta conta com texto, link ou arquivo enviado. */
export const contextCount = (cards: { kind: string }[], uploaded: { kind: string }[]) => CONTEXT_KINDS.filter((k) => [...cards, ...uploaded].some((x) => x.kind === k)).length;

/**
 * O que a mesa mostra além do contexto: os caminhos que foram para ela e as entregas do time ligadas à iniciativa (PRD, "Entregas").
 * Quem chama já conferiu o acesso à iniciativa. Da entrega sai só o que a mesa mostra: impacto, papel e links ficam no perfil da pessoa.
 * Só vêm as entregas que quem está vendo pode abrir (PRD §7): o manager, todas; o IC, as próprias.
 */
export async function tableLinks(initiativeId: string, projectId: string, viewer: Pick<SessionUser, 'id' | 'role'>) {
  const [cards, deliveries] = await Promise.all([
    db.responseCard.findMany({
      where: { decision: 'KEPT', play: { initiativeId } }, orderBy: [{ play: { createdAt: 'asc' } }, { position: 'asc' }],
      select: { id: true, title: true, nextStep: true, note: true, decidedById: true, play: { select: { toolId: true } } },
    }),
    db.delivery.findMany({
      where: { initiativeId, deletedAt: null, person: { projectId, deletedAt: null, ...(viewer.role === 'MANAGER' ? {} : { userId: viewer.id }) } }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, status: true, person: { select: { id: true, name: true } } },
    }),
  ]);
  const names = await nomesDasContas(cards.map((c) => c.decidedById));
  return {
    paths: cards.flatMap((c) => { const t = toolById(c.play.toolId); return t ? [{ toolId: t.id, tool: t.title, id: c.id, title: c.title, nextStep: c.nextStep, note: c.note ?? '', decidedBy: (c.decidedById && names.get(c.decidedById)) || null }] : []; }),
    deliveries: deliveries.map((d) => ({ id: d.id, title: d.title, status: d.status as string, personId: d.person.id, person: d.person.name })),
  };
}
