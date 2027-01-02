export const WAIT_MS = 20_000; // sem resposta até aqui, o envio conta como falha e a pessoa é avisada

/** Chama `fn` quando o navegador avisa que ficou sem rede. Devolve a função que para de escutar. */
export function onOffline(fn: () => void): () => void {
  globalThis.addEventListener?.('offline', fn);
  return () => globalThis.removeEventListener?.('offline', fn);
}

/**
 * `fetch` para todo envio que trava um botão ou uma folha: sem resposta no limite, ou sem rede, rejeita como uma falha de conexão.
 * O corpo também precisa chegar dentro do limite, por isso a resposta já volta com ele inteiro. `waitMs: null` deixa só o aviso de rede.
 */
export async function request(url: string, init: RequestInit = {}, waitMs: number | null = WAIT_MS): Promise<Response> {
  const stop = new AbortController(), cancel = () => stop.abort();
  const timer = waitMs === null ? undefined : setTimeout(cancel, waitMs);
  const unlisten = onOffline(cancel);
  try {
    const r = await fetch(url, { ...init, signal: stop.signal });
    const body = await r.arrayBuffer();
    return new Response(body.byteLength ? body : null, { status: r.status, statusText: r.statusText, headers: r.headers });
  } finally { clearTimeout(timer); unlisten(); }
}
