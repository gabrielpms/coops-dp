// Um filtro por cor da landing escura. Ele troca a cor do que recebe e mantém a forma: é assim que styles/landing-filtro.css pinta quando o navegador recolore a página.
// Vêm no HTML, e não de um script, para a primeira pintura já sair certa; sem ninguém usando, não custam nada. A cor é a variável, então mudar o token basta.

const TOKENS = ['ink-900', 'ink-800', 'ink-700', 'ink-600', 'ink-500', 'ink-400', 'ink-300', 'paper', 'lilac-300', 'deck-skills', 'deck-brain', 'deck-jornada', 'deck-agente', 'deck-saude', 'deck-alavancas', 'deck-promocao',
  'noite-lilas', 'noite-papel', 'noite-carta', 'noite-carta-quieta', 'noite-registro', 'noite-registro-falta', 'noite-ficha', 'noite-opcao', 'noite-sobre',
  'noite-msg', 'noite-balao', 'noite-balao-eu', 'noite-plan', 'noite-plan-cel', 'noite-cad', 'noite-cad-linha', 'plan-topo'];
/** As cartas de baixo de cada deck do Ecossistema, mais escuras: as mesmas misturas de Ecossistema.tsx. */
const DECKS = ['lilac-300', 'paper', ...TOKENS.filter((t) => t.startsWith('deck-') && t !== 'deck-promocao')];
const TEXTO = ['ink-900', 'ink-500'];
export const FILTROS: Record<string, string> = Object.fromEntries([
  ...TOKENS.map((t) => [t, `var(--${t})`]),
  ...DECKS.flatMap((t) => [[`${t}-1`, `color-mix(in srgb,var(--${t}) 78%,var(--ink-900))`], [`${t}-2`, `color-mix(in srgb,var(--${t}) 52%,var(--ink-900))`]]),
]);

export const Filtros = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    {Object.entries(FILTROS).map(([id, cor]) => (
      // tinta é cor de texto: a folga em volta evita cortar a perna das letras quando a linha é justa
      <filter key={id} id={`f-${id}`} colorInterpolationFilters="sRGB" {...(TEXTO.includes(id) ? {} : { x: 0, y: 0, width: 1, height: 1 })}><feFlood floodColor={cor} /><feComposite in2="SourceAlpha" operator="in" /></filter>
    ))}
  </defs></svg>
);
