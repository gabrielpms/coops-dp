// Agente "de mentira" do M8.2 (respostas fixas, como no protótipo). O M9 troca estas funções pela chamada real.

export type InitiativeText = { product: string; problem?: string | null; need?: string | null };

/** As dúvidas que dependem dos textos da iniciativa: ao editar, são reconhecidas por serem exatamente estas. */
export const PROBLEM_DOUBT = 'Qual problema essa iniciativa resolve, e para quem?';
export const usersDoubt = (product: string) => `Quem são as pessoas usuárias de "${product}" mais afetadas por isso?`;

/** Até 3 dúvidas, em ordem de importância, conforme o que faltou no deck. */
export function initialDoubts(i: InitiativeText): string[] {
  const d: string[] = [];
  if (!i.problem?.trim()) d.push(PROBLEM_DOUBT);
  d.push(usersDoubt(i.product));
  d.push('Como vamos saber que deu certo? Qual indicador deveria mudar?');
  return d.slice(0, 3);
}

/** Necessidade deduzida (sempre pede confirmação). Não inventa números. */
export function deduceNeed(i: InitiativeText): string {
  if (i.need?.trim()) return i.need.trim();
  if (i.problem?.trim()) return `Resolver o problema em "${i.product}": ${i.problem.trim()} [CONFIRMAR meta e prazo]`;
  return `Melhorar "${i.product}" [CONFIRMAR qual resultado o negócio espera]`;
}

/** O que a pessoa explicou na dúvida: todas as mensagens dela, em ordem e sem corte. É o que vira o resumo da mesa e da análise. */
export const understood = (userTexts: string[]) => userTexts.map((t) => t.trim()).filter(Boolean).map((t) => (/[.!?…]$/.test(t) ? t : `${t}.`)).join('\n\n');

/** Resposta do agente: sempre fecha com "Entendi assim: … Entendi certo?". */
export const agentReply = (userTexts: string[]) => `Entendi assim: ${understood(userTexts)} Entendi certo?`;

/** Até 12/2026 o resumo guardava só 277 caracteres da última resposta. Quando é esse o caso, devolve a mensagem original inteira. */
export function fullSummary(summary: string | null, userTexts: string[]): string {
  const last = userTexts.at(-1) ?? '';
  const flat = last.trim().replace(/\s+/g, ' ');
  return flat.length > 280 && summary === `${flat.slice(0, 277)}….` ? last.trim() : summary ?? '';
}

/** Momento fixo do M8.3 (o M9 troca pela análise real): mais contexto na mesa avança o momento. */
export function identifyMoment(cardCount: number, resolvedDoubts: number): { moment: number; reason: string } {
  const depth = cardCount + resolvedDoubts;
  if (depth < 3) return { moment: 1, reason: 'Ainda há pouco contexto na mesa: o primeiro passo é entender bem o desafio.' };
  if (depth < 5) return { moment: 2, reason: 'O desafio já está claro; falta preparar o terreno com dados e pessoas antes de explorar soluções.' };
  if (depth < 7) return { moment: 3, reason: 'Há contexto suficiente para explorar soluções com segurança.' };
  return { moment: 4, reason: 'O contexto está profundo: vale mitigar riscos antes de decidir.' };
}
