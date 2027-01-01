/** Sugestões de uma skill. As que esperam resposta vêm do servidor, da mais nova para a mais antiga. */
export type Pending = { id: string; title: string; authorName: string; isMine: boolean };
/** Enviada nesta tela e ainda fora dos dados do servidor. */
export type Sent = Pending & { skillId: string };
type WithPending = { id: string; pending: Pending[] };

/** Nota do manager que traz o convite: "Ainda não pratica" e "Pratica com apoio". */
export const isLow = (manager: number) => manager === 1 || manager === 2;

const listed = (server: WithPending[], x: Sent) => server.some((s) => s.pending.some((p) => p.id === x.id));

/** Põe por cima dos dados do servidor o que acabou de ser enviado, sem repetir. `sent` vem da mais nova para a mais antiga. */
export const withSent = <T extends WithPending>(server: T[], sent: Sent[]): T[] => {
  const mine = sent.filter((x) => !listed(server, x));
  return mine.length ? server.map((s) => ({ ...s, pending: [...mine.filter((x) => x.skillId === s.id), ...s.pending] })) : server;
};

/** Chegaram dados novos: o que eles já trazem passa a ser assunto deles, e some quando a pessoa responder. */
export const settleSent = (sent: Sent[], now: WithPending[]): Sent[] => sent.filter((x) => !listed(now, x));
