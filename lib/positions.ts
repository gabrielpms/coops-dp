/** Posições e níveis do projeto. Sem acesso ao banco: usado pelo deck e pelas rotas. */
export type PositionLevelView = { id: string; name: string; responsibilities: string; /** pessoas ativas neste nível; só na Administração */ people?: number };
export type PositionView = { id: string; name: string; responsibilities: string; levels: PositionLevelView[]; /** pessoas ativas nesta posição, com ou sem nível; só na Administração */ people?: number };
/** A posição de uma pessoa. `levels` são todos os da posição, na ordem da escada. `step` começa em 1 e é 0 sem nível; no nível mais alto, `next` é null e `step === total`. */
export type PersonPosition = { id: string; name: string; responsibilities: string; level: PositionLevelView | null; next: PositionLevelView | null; levels: PositionLevelView[]; step: number; total: number };

/** Ordem canônica da escada de carreira. */
export const SUGGESTED_LEVELS = ['Estágio', 'Júnior', 'Pleno', 'Sênior', 'Especialista', 'Principal'] as const;
/** Níveis já ligados em uma posição nova. */
export const DEFAULT_LEVELS = ['Júnior', 'Pleno', 'Sênior'] as const;

export const POSITION_MAX = { name: 80, levelName: 40, text: 2000, levels: 12 } as const;

/** Posição sugerida → responsabilidades da atividade (uma por linha). */
export const POSITION_SUGGESTIONS: Record<string, string> = {
  'Product Designer': 'Desenha fluxos e telas a partir de problemas do usuário e do negócio.\nTesta soluções com usuários antes e depois de lançar.\nTrabalha junto com produto e engenharia, do entendimento à entrega.',
  'UX Researcher': 'Planeja e conduz pesquisas para o time decidir com evidência.\nTransforma achados em recomendações claras.\nMantém o repositório de aprendizados do projeto.',
  'UX Writer': 'Escreve os textos da interface com a voz da marca.\nCuida de clareza, consistência e acessibilidade da linguagem.\nMantém o guia de conteúdo.',
  'Content Designer': 'Estrutura o conteúdo das jornadas para a pessoa entender e agir.\nDefine hierarquia, nomenclatura e mensagens de erro.',
  'Design Ops': 'Organiza ferramentas, rituais e processos do time de design.\nMede a saúde da operação e remove atritos do dia a dia.',
  'Design Lead': 'Lidera um grupo de designers em um ou mais squads.\nGarante qualidade, ritmo e desenvolvimento das pessoas.',
};

/** Nível sugerido → o que ele entrega. */
export const LEVEL_SUGGESTIONS: Record<string, string> = {
  'Estágio': 'Aprende o processo de design acompanhando o time. Executa tarefas pequenas com revisão próxima e documenta o que aprendeu.',
  'Júnior': 'Executa telas e fluxos de uma frente com apoio. Usa o design system, participa de testes com usuários e pede revisão antes de entregar.',
  'Pleno': 'Conduz uma frente sozinho, do problema ao handoff. Propõe soluções, roda testes e negocia escopo com produto e engenharia.',
  'Sênior': 'Lidera problemas ambíguos de ponta a ponta. Influencia o roadmap do squad, é referência de qualidade e apoia quem está chegando.',
  'Especialista': 'Referência no tema para vários squads. Define padrões, eleva a qualidade da disciplina e forma outras pessoas.',
  'Principal': 'Define a direção da disciplina no projeto. Resolve problemas que cruzam produtos e representa design nas decisões de negócio.',
};

/** Compara nomes de posição e de nível: sem espaços nas pontas e sem diferenciar maiúsculas. */
export const nameKey = (name: string) => name.trim().normalize('NFC').toLowerCase();

const canonicalIndex = (name: string) => SUGGESTED_LEVELS.findIndex((l) => nameKey(l) === nameKey(name));

/** Texto sugerido para o nível; os personalizados recebem um texto genérico com o nome. */
export function levelSuggestion(name: string): string {
  const i = canonicalIndex(name);
  return i >= 0 ? LEVEL_SUGGESTIONS[SUGGESTED_LEVELS[i]] : `Descreva o que ${name.trim()} entrega: autonomia, escopo e influência no time.`;
}

/** Onde o nível entra na escada: o sugerido, antes do primeiro sugerido mais alto que ele; o personalizado, no fim. */
export function insertIndex(levels: readonly { name: string }[], name: string): number {
  const rank = canonicalIndex(name);
  if (rank < 0) return levels.length;
  const i = levels.findIndex((l) => canonicalIndex(l.name) > rank);
  return i < 0 ? levels.length : i;
}

/**
 * Casa os níveis enviados com os que a posição já tem, para manter o `id` de quem continua: primeiro por `id`; sem `id`, pelo nome.
 * Devolve, na ordem enviada, o `id` a manter (ou null para criar). Devolve null se algum `id` não é desta posição ou veio repetido.
 */
export function matchLevelIds(existing: readonly { id: string; name: string }[], incoming: readonly { id?: string; name: string }[]): (string | null)[] | null {
  const sent = incoming.flatMap((l) => (l.id ? [l.id] : []));
  if (new Set(sent).size !== sent.length || sent.some((id) => !existing.some((e) => e.id === id))) return null;
  const free = existing.filter((e) => !sent.includes(e.id));
  return incoming.map((l) => l.id ?? free.find((e) => nameKey(e.name) === nameKey(l.name))?.id ?? null);
}

/** O nível atual, o próximo e a escada inteira da posição. Um nível que não é desta posição conta como sem nível. */
export function personPosition(position: PositionView | null, levelId: string | null): PersonPosition | null {
  if (!position) return null;
  const { id, name, responsibilities } = position;
  // campo a campo: quantas pessoas há em cada nível não sai daqui
  const levels = position.levels.map((l) => ({ id: l.id, name: l.name, responsibilities: l.responsibilities }));
  const i = levels.findIndex((l) => l.id === levelId);
  return { id, name, responsibilities, level: levels[i] ?? null, next: i < 0 ? null : levels[i + 1] ?? null, levels, step: i + 1, total: levels.length };
}
