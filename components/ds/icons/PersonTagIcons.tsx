const traco = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** Estrela do deck de Skills, em traço único: a skill principal no perfil. */
export const SkillStar = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} strokeWidth={2.2} {...traco}><path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2-5.6 3.2 1.3-6.2L3 9.5l6.3-.7z" /></svg>
);

/** Lápis de "Editar carta": o squad que dá para mudar ali mesmo. */
export const Pencil = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} strokeWidth={2} {...traco}><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
);

/** Coroa do champion de uma frente. */
export const Crown = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} strokeWidth={2} {...traco}><path d="M3 18 5 7l5 5 2-7 2 7 5-5 2 11z" /></svg>
);
