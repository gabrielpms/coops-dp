// Ecossistema: regras dos decks e formatos de leitura. Sem acesso ao banco: a tela e o servidor usam este mesmo arquivo.

/** Decks do produto, na ordem em que aparecem. O id é também o endereço do deck. */
export const ECO_DECKS = ['visao', 'desafios', 'apostas', 'features', 'dims', 'indicadores', 'experimentos', 'insights'] as const;
export type EcoDeckId = (typeof ECO_DECKS)[number];
export const isEcoDeck = (v: string): v is EcoDeckId => (ECO_DECKS as readonly string[]).includes(v);

export const ECO_STAGES = ['Descoberta', 'Construção', 'Crescimento', 'Maturidade'] as const;
export type EcoStage = (typeof ECO_STAGES)[number];

export const ECO_COLORS = ['lilas', 'menta', 'rosa', 'amarelo', 'azul', 'laranja', 'verde'] as const;
export type EcoColor = (typeof ECO_COLORS)[number];

export const ECO_LIMITS = { name: 80, tagline: 160, title: 140, description: 2000, value: 60, target: 60 } as const;

/** Para que lado o indicador melhora. `''` é "não informado": os indicadores anteriores a esta pergunta. */
export const ECO_DIRECTIONS = ['sobe', 'cai'] as const;
export type EcoDirection = '' | (typeof ECO_DIRECTIONS)[number];

/** Campos próprios de cada deck, além de título e descrição. O que não está aqui não é do deck e o servidor zera. */
export type EcoRule = { kinds?: string[]; levels?: string[]; value?: true; target?: true; direction?: true; score?: true };
export const ECO_RULES: Record<EcoDeckId, EcoRule> = {
  visao: { kinds: ['Visão', 'Estratégia', 'Proposta de valor', 'Diferencial'] },
  desafios: { kinds: ['Problema', 'Gap'], levels: ['Alto', 'Médio', 'Baixo'] },
  apostas: { kinds: ['Em aberto', 'Validando', 'Ganhamos', 'Perdemos'], levels: ['Alta', 'Média', 'Baixa'] },
  features: { kinds: ['Em uso', 'Em construção', 'Planejado'], value: true },
  dims: { score: true },
  indicadores: { kinds: ['Diário', 'Semanal', 'Mensal'], value: true, target: true, direction: true },
  experimentos: { kinds: ['Planejado', 'Rodando', 'Concluído'], value: true },
  insights: { kinds: ['Pesquisa', 'Dados', 'Experimento', 'Suporte', 'Mercado'] },
};

export type EcoCardView = {
  id: string; deck: EcoDeckId; kind: string; title: string; description: string; level: string; value: string; target: string;
  direction: EcoDirection;
  scoreNow: number | null; scoreTarget: number | null; cycle: string;
};
export type EcoProductView = { id: string; name: string; tagline: string; stage: EcoStage; color: EcoColor; decks: EcoDeckId[] };
