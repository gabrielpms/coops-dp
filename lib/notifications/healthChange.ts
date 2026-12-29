import { healthViewers } from '../healthAccess';
import { askApprovers } from '../privacy/ask';
import { notifyHealthAccess } from './events';

/**
 * Avisa cada pessoa quando muda quem vê as respostas de saúde dela.
 * Chame antes de mexer em lideranças, squads ou contas e use a função devolvida depois que a mudança foi salva.
 * Como as outras novidades, nunca lança. Quem entrou no projeto na mesma ação não recebe: para essa pessoa, nada mudou.
 */
export async function watchHealthAccess(projectId: string): Promise<(actor: { id: string; name: string }) => Promise<void>> {
  const read = () => healthViewers(projectId).catch((e) => { console.error('[novidades] não deu para ver quem acompanha a saúde:', e); return null; });
  const before = await read();
  return async (actor) => {
    const after = before && (await read());
    if (!after) return;
    const changed = [...after].filter(([id, now]) => {
      const old = before.get(id);
      return old && old.userId === now.userId && old.viewer?.id !== now.viewer?.id;
    });
    await Promise.all(changed.map(([id, now]) => notifyHealthAccess(actor, { id, projectId, userId: now.userId }, now.viewer)));
    // quem passou a ser a liderança também passa a responder ao pedido de exclusão que estiver aberto
    if (changed.length) await askApprovers({ userId: { in: changed.map(([, now]) => now.userId) } });
  };
}
