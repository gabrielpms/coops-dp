/** Destino depois do login: só caminhos internos (nada de //outro-site, \outro ou esquemas). */
export const safeNext = (n: string | undefined) => (n && /^\/(?![/\\])/.test(n) && n.length < 2000 ? n : undefined);
