const flying = new Set<Promise<unknown>>();

/** Anota uma gravação de rascunho que está a caminho do servidor. */
export function trackDraft<T>(write: Promise<T>): Promise<T> {
  const p: Promise<unknown> = write.then(() => {}, () => {}).then(() => { flying.delete(p); });
  flying.add(p);
  return write;
}
/** Espera as gravações a caminho: quem vai apagar o rascunho no servidor espera antes, senão uma delas chega depois e o recria. */
export const draftsSettled = async () => { while (flying.size) await Promise.all(flying); };
