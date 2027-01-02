import { onOffline } from '@/components/net/request';

export const DRAFT_WAIT_MS = 8000; // passado o limite, o envio que esperava não acontece, e a pessoa é avisada
const OFFLINE_MS = 1000; // já sem rede: só o tempo de uma gravação que estava terminando

const flying = new Map<Promise<unknown>, (() => void) | undefined>();

/** Anota uma gravação de rascunho que está a caminho do servidor. `cancel` a aborta, se ela parar. */
export function trackDraft<T>(write: Promise<T>, cancel?: () => void): Promise<T> {
  const p: Promise<unknown> = write.then(() => {}, () => {}).then(() => { flying.delete(p); });
  flying.set(p, cancel);
  return write;
}

/** Espera `work` terminar, bem ou mal. `false` quando o limite passou ou a rede caiu: aí chama `cancel`. */
export function inTime(work: Promise<unknown>, cancel: () => void, waitMs = DRAFT_WAIT_MS): Promise<boolean> {
  return new Promise((resolve) => {
    const end = (ok: boolean) => { clearTimeout(timer); unlisten(); resolve(ok); };
    const giveUp = () => { cancel(); end(false); };
    const timer = setTimeout(giveUp, globalThis.navigator?.onLine === false ? Math.min(OFFLINE_MS, waitMs) : waitMs);
    const unlisten = onOffline(giveUp);
    work.then(() => end(true), () => end(true));
  });
}

const landed = async () => { while (flying.size) await Promise.all(flying.keys()); };
const cancelAll = () => { const stuck = [...flying.values()]; flying.clear(); stuck.forEach((cancel) => cancel?.()); };
/**
 * Espera as gravações a caminho: quem vai apagar o rascunho no servidor espera antes, senão uma delas chega depois e o recria.
 * `false` quando alguma não respondeu a tempo: ela é cancelada e sai da espera, para a próxima tentativa não parar nela.
 */
export const draftsSettled = (): Promise<boolean> => (flying.size ? inTime(landed(), cancelAll) : Promise.resolve(true));
