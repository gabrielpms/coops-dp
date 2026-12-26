import type { EcoDeckId } from '@/lib/ecosystem';

/** Ícones do Ecossistema (grade 64, traço 2). Cada um tem o seu gesto em styles/ecosystem.css, que roda no hover/foco da carta. */
type Part = [cls: string, d: string];
export const ECO_ICONS = {
  'k-eye': [['eco-blink', 'M6 32s10-16 26-16 26 16 26 16-10 16-26 16S6 32 6 32z'], ['eco-blink eco-look', 'M25 32a7 7 0 1 0 14 0a7 7 0 1 0-14 0z']],
  'k-route': [['ic-ring', 'M32 6a26 26 0 1 0 0 52a26 26 0 1 0 0-52zM32 18a14 14 0 1 0 0 28a14 14 0 1 0 0-28z'], ['ic-sweep', 'M32 32 49 15'], ['ic-blip', 'M43 22h.01'], ['', 'M32 32h.01']],
  'k-gem': [['eco-gem', 'M18 12h28l10 14-24 30L8 26z'], ['', 'M8 26h48M26 12l6 44 6-44'], ['eco-glint', 'M50 4v8M46 8h8'], ['eco-glint eco-glint2', 'M10 46v6M7 49h6']],
  'k-bolt': [['eco-zap', 'M36 6 14 36h16l-4 22 24-32H34z']],
  'k-warn': [['eco-alert', 'M32 8 58 54H6z'], ['eco-excl', 'M32 24v14M32 46h.01']],
  'k-gap': [['eco-gapl', 'M4 34h20M10 34v20M20 34v20M24 34l5-7'], ['eco-gapr', 'M40 34h20M44 34v20M54 34v20M40 34l-5-7']],
  'k-check': [['eco-pop', 'M8 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0z'], ['eco-tick', 'M21 33l8 8 14-17']],
  'k-tool': [['eco-wrench', 'M40 8a12 12 0 0 0-11 16L10 43a5 5 0 0 0 7 7l19-19a12 12 0 0 0 16-11l-7 7-6-2-2-6z']],
  'k-cal': [['', 'M10 14h44v40H10zM10 26h44'], ['ic-peg', 'M22 8v10'], ['ic-peg', 'M42 8v10'], ['ic-day', 'M25 40l6 6 9-11']],
  'k-talk': [['', 'M10 12h44v30H28l-12 10V42h-6z'], ['eco-type', 'M22 27h.01'], ['eco-type eco-type2', 'M32 27h.01'], ['eco-type eco-type3', 'M42 27h.01']],
  'k-pie': [['', 'M30 10a22 22 0 1 0 24 24H30z'], ['eco-slice', 'M36 4a22 22 0 0 1 22 22H36z']],
  'k-head': [['', 'M12 38v-6a20 20 0 0 1 40 0v6'], ['eco-cup', 'M8 36h8v14H8z'], ['eco-cup eco-cup2', 'M48 36h8v14h-8z'], ['eco-mic', 'M52 50c0 6-8 8-16 8']],
  'k-store': [['eco-awn', 'M8 26l6-14h36l6 14z'], ['', 'M12 26v28h40V26'], ['eco-door', 'M26 54V40h12v14']],
  eco: [['eco-o0', 'M26 32a6 6 0 1 0 12 0a6 6 0 1 0-12 0z'], ['', 'M18 32a14 14 0 1 0 28 0a14 14 0 1 0-28 0z'], ['', 'M8 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0z'], ['eco-o1', 'M43 18.5a3.5 3.5 0 1 0 .01 0z'], ['eco-o2', 'M8 28.5a3.5 3.5 0 1 0 .01 0z']],
  visao: [['eco-star', 'M32 8l5 17 17 7-17 7-5 17-5-17-17-7 17-7z'], ['eco-spk', 'M52 6v8M48 10h8'], ['eco-spk eco-spk2', 'M12 46v6M9 49h6']],
  desafios: [['ic-mount', 'M8 50 26 16l10 18 6-8 14 24z'], ['', 'M26 16v-8'], ['ic-flag', 'M26 8l8 3-8 3']],
  apostas: [['', 'M10 32a22 22 0 1 0 44 0a22 22 0 1 0-44 0z'], ['', 'M20 32a12 12 0 1 0 24 0a12 12 0 1 0-24 0z'], ['eco-o0', 'M29 32a3 3 0 1 0 6 0a3 3 0 1 0-6 0z'], ['eco-dart', 'M32 32 56 8M50 6l6 2 2 6M46 10l4 4']],
  features: [['eco-key', 'M8 42a10 10 0 1 0 20 0a10 10 0 1 0-20 0zM25 35 52 8M44 16l7 7M37 23l6 6']],
  dims: [['', 'M32 6 55 19v26L32 58 9 45V19z'], ['', 'M32 6v52M9 19l46 26M55 19 9 45'], ['eco-radar', 'M32 16 47 26 42 44 23 46 17 25z']],
  indicadores: [['', 'M8 56h48'], ['ic-ib ic-ib1', 'M14 48V36'], ['ic-ib ic-ib2', 'M26 48V28'], ['ic-ib ic-ib3', 'M38 48V32'], ['ic-ib ic-ib4', 'M50 48V20'], ['eco-trend', 'M12 26l14-10 12 6 16-14']],
  experimentos: [['', 'M24 6h16M28 6v16L13 50a4 4 0 0 0 4 6h30a4 4 0 0 0 4-6L36 22V6'], ['', 'M18 42h28'], ['eco-bub', 'M27 50h.01'], ['eco-bub eco-bub2', 'M36 48h.01'], ['eco-bub eco-bub3', 'M31 44h.01']],
  insights: [['eco-glow', 'M32 12a14 14 0 0 0-8 25c2 2 3 4 3 7h10c0-3 1-5 3-7a14 14 0 0 0-8-25z'], ['', 'M27 50h10M29 56h6'], ['eco-ray', 'M32 2v4M14 10l3 3M50 10l-3 3M6 26h4M54 26h4']],
} satisfies Record<string, Part[]>;
export type EcoIconName = keyof typeof ECO_ICONS;

const FILL: Record<string, string> = {
  'eco-o0': 'var(--ink-900)', 'eco-o1': 'var(--paper)', 'eco-o2': 'var(--paper)', 'eco-radar': 'color-mix(in srgb, var(--ink-900) 16%, transparent)',
};
/** Decks em que o ícone da carta muda com o tipo; nos outros, a carta usa o ícone do deck. */
const KIND_ICON: Partial<Record<EcoDeckId, Record<string, EcoIconName>>> = {
  visao: { 'Visão': 'k-eye', 'Estratégia': 'k-route', 'Proposta de valor': 'k-gem', Diferencial: 'k-bolt' },
  desafios: { Problema: 'k-warn', Gap: 'k-gap' },
  features: { 'Em uso': 'k-check', 'Em construção': 'k-tool', Planejado: 'k-cal' },
  insights: { Pesquisa: 'k-talk', Dados: 'k-pie', Experimento: 'experimentos', Suporte: 'k-head', Mercado: 'k-store' },
};
export const ecoCardIcon = (deck: EcoDeckId, kind: string): EcoIconName => KIND_ICON[deck]?.[kind] ?? deck;

/** 56 px na carta e na pilha, 64 px na carta em foco, 84 px no banner. */
export function EcoIcon({ name, size = 56, stroke = 'var(--ink-900)' }: { name: EcoIconName; size?: number; stroke?: string }) {
  return (
    <svg className="eco-ic" width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}>
      {ECO_ICONS[name].map(([c, d], i) => <path key={i} className={c || undefined} d={d} fill={FILL[c] ?? 'none'} />)}
    </svg>
  );
}
