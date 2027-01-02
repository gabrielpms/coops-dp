/**
 * Grava um valor por vez em cada chave, para toques rápidos não chegarem ao servidor fora de ordem.
 * `send` precisa usar `keepalive`: ao recarregar, o navegador derruba o pedido em curso, e o seguinte sai com a página já fechando.
 * Um toque durante a gravação espera a vez e substitui o que ainda não foi; outra chave não espera.
 */
export function latestSave<V>(send: (key: string, value: V) => Promise<boolean>, failed: (key: string, confirmed: V) => void) {
  const going = new Map<string, { value: V; next?: { value: V } }>();
  let touched = new Map<string, V>();
  return {
    /** `before` é o que estava na tela antes do toque: sem gravação em curso, é o que o servidor confirmou. */
    async save(key: string, value: V, before: V): Promise<void> {
      touched.set(key, value);
      const busy = going.get(key);
      if (busy) { busy.next = { value }; return; }
      const turn: { value: V; next?: { value: V } } = { value };
      going.set(key, turn);
      for (let confirmed = before; ;) {
        const ok = await send(key, turn.value).catch(() => false);
        if (ok) confirmed = turn.value;
        if (turn.next) { const { value: next } = turn.next; turn.next = undefined; if (next !== confirmed || !ok) { turn.value = next; continue; } }
        going.delete(key);
        if (!ok) { touched.set(key, confirmed); failed(key, confirmed); }
        return;
      }
    },
    /** Ao pedir a lista de novo: o que já foi confirmado vem nela; o que ainda está a caminho, não. */
    refreshing() { touched = new Map([...touched].filter(([key]) => going.has(key))); },
    /** O que a tela mostra por cima da lista que chegou, porque ela pode ser de antes do toque. */
    kept: (key: string): V | undefined => touched.get(key),
    /** Ao sair da página: o que esperava a vez vai agora. */
    leave() { going.forEach((turn, key) => { if (turn.next) void send(key, turn.next.value).catch(() => false); }); },
  };
}
