/** Sino das Novidades. `dashed` é a versão grande e tracejada do estado vazio. O gesto roda em `.coops-nvb` (styles/novidades.css). */
export const NewsBell = ({ size = 24, dashed = false }: { size?: number; dashed?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={dashed ? 1.6 : 5} strokeDasharray={dashed ? '3 3' : undefined} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="nv-bell"><path d="M32 10a16 16 0 0 0-16 16c0 14-5 18-7 22h46c-2-4-7-8-7-22a16 16 0 0 0-16-16zM32 10V6" /></g>
    <path className="nv-clap" d="M26 54a6.5 6.5 0 0 0 12 0" />
  </svg>
);

/** Chave: mudou o acesso da pessoa. */
export const AccessKey = () => (
  <svg className="di" width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="ic-bub"><circle cx="20" cy="32" r="12" /><circle cx="20" cy="32" r="4" /><path d="M32 32h24v9M46 32v7" /></g>
  </svg>
);

/** Boia: alguém pediu ajuda. */
export const HelpBuoy = () => (
  <svg className="di" width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="ic-bub"><circle cx="32" cy="32" r="22" /><circle cx="32" cy="32" r="9" /><path d="M25 26 16 17M39 26l9-9M25 38l-9 9M39 38l9 9" /></g>
  </svg>
);

/** Crachá: alguém pediu para excluir a conta, ou a resposta chegou. */
export const AccountCard = () => (
  <svg className="di" width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="ic-bub"><rect x="10" y="14" width="44" height="36" rx="5" /><path d="M26 14v-4h12v4" /><circle cx="23" cy="28" r="5" /><path d="M15 42c1.5-4 4.5-6 8-6s6.5 2 8 6M38 28h10M38 36h7" /></g>
  </svg>
);
