const BASE = 'http://interno.invalid';
/** Destino depois do login: só caminhos internos. O endereço é interpretado como o navegador faria (ele ignora tabulação e quebra de linha), e o que sai do site é descartado. */
export function safeNext(n: unknown): string | undefined {
  if (typeof n !== 'string' || n.length >= 2000 || !n.startsWith('/')) return undefined;
  try {
    const u = new URL(n, BASE);
    const path = u.pathname + u.search + u.hash;
    return u.origin === BASE && !path.startsWith('//') ? path : undefined;
  } catch { return undefined; }
}
