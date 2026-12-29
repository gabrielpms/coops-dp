import { db } from './db';
import { removeObject } from './storage';

const STALE_MS = 24 * 60 * 60_000;
const BATCH = 50, WAIT_MS = 5000;

/** Tira do projeto os envios que ninguém confirmou em 24 h, linha e objeto. Nunca lança: se o objeto não sai, a linha fica para a próxima vez. */
export async function dropStaleUploads(projectId: string): Promise<void> {
  try {
    const stale = await db.attachment.findMany({ where: { uploaded: false, createdAt: { lt: new Date(Date.now() - STALE_MS) }, initiative: { projectId } }, orderBy: { createdAt: 'asc' }, take: BATCH, select: { id: true, key: true } });
    if (!stale.length) return;
    const signal = AbortSignal.timeout(WAIT_MS); // quem pediu o envio não espera um armazenamento parado
    const gone = (await Promise.all(stale.map((a) => removeObject(a.key, signal).then(() => a.id, () => null)))).filter((id): id is string => !!id);
    if (gone.length < stale.length) console.error(`[anexos] ${stale.length - gone.length} envio(s) não confirmado(s) continuam no armazenamento`);
    if (gone.length) await db.attachment.deleteMany({ where: { id: { in: gone }, uploaded: false } });
  } catch (e) {
    console.error('[anexos] não deu para limpar os envios não confirmados:', e);
  }
}
