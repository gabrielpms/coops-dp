/** Ícones dos oito decks de um produto no Ecossistema (design aprovado, telas 22, 22b e 22c do canvas "Forja"). Grade 64×64. `chapa` é a forma preenchida. */
export const ECOSYSTEM_ICONS = {
  visao: { d: 'M32 8l5 17 17 7-17 7-5 17-5-17-17-7 17-7zM52 6v8M48 10h8M12 46v6M9 49h6' },
  desafios: { d: 'M8 50 26 16l10 18 6-8 14 24zM26 16V8l8 3-8 3' },
  apostas: { d: 'M10 32a22 22 0 1 0 44 0a22 22 0 1 0-44 0zM20 32a12 12 0 1 0 24 0a12 12 0 1 0-24 0zM29 32a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM32 32 56 8M50 6l6 2 2 6M46 10l4 4' },
  features: { d: 'M8 42a10 10 0 1 0 20 0a10 10 0 1 0-20 0zM25 35 52 8M44 16l7 7M37 23l6 6' },
  dimensoes: { d: 'M32 6 55 19v26L32 58 9 45V19zM32 6v52M9 19l46 26M55 19 9 45', chapa: 'M32 16 47 26 42 44 23 46 17 25z' },
  indicadores: { d: 'M8 56h48M14 48V36M26 48V28M38 48V32M50 48V20M12 26l14-10 12 6 16-14' },
  experimentos: { d: 'M24 6h16M28 6v16L13 50a4 4 0 0 0 4 6h30a4 4 0 0 0 4-6L36 22V6M18 42h28M27 50h.01M36 48h.01M31 44h.01' },
  insights: { d: 'M32 12a14 14 0 0 0-8 25c2 2 3 4 3 7h10c0-3 1-5 3-7a14 14 0 0 0-8-25zM27 50h10M29 56h6M32 2v4M14 10l3 3M50 10l-3 3M6 26h4M54 26h4' },
} satisfies Record<string, { d: string; chapa?: string }>;
