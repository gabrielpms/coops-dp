/** Ícones animados da Administração: o gesto roda no hover/foco do card (classes `ad-*` em styles/motion.css). */
const base = { width: 56, height: 56, viewBox: '0 0 64 64', fill: 'none', stroke: 'var(--ink-900)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { overflow: 'visible' } } as const;

/** Insígnia (posições e níveis): o escudo inclina e as divisas sobem uma de cada vez. */
const rankParts = (bg: string) => (
  <g className="ad-sh"><path d="M32 6l20 7v17c0 13-8.5 21-20 27C20.5 51 12 43 12 30V13z" fill={bg} /><path className="ad-ch" d="M22 42l10-6 10 6" /><path className="ad-ch ad-ch2" d="M22 33l10-6 10 6" /><path className="ad-ch ad-ch3" d="M22 24l10-6 10 6" /></g>
);
export const IconRank = ({ bg }: { bg: string }) => <svg className="ad-ic" {...base}>{rankParts(bg)}</svg>;

export const IconBrief = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><path className="ad-bh" d="M24 20v-6h16v6" /><rect x="12" y="20" width="40" height="34" rx="3" fill={bg} /><path d="M12 34h40M28 34v6h8v-6" /></svg>
);
export const IconDeck = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><g className="ad-f1"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /></g><g className="ad-f2"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /></g><g className="ad-f3"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /><path d="M26 22h12M26 28h8" /></g><path d="M14 54h36" /></svg>
);
export const IconBuild = () => (
  <svg className="ad-ic" {...base}><path d="M16 54V12h22v42M38 26h12v28M10 54h44" />{[['21', '18', ''], ['29', '18', 'ad-w2'], ['21', '27', 'ad-w3'], ['29', '27', 'ad-w4'], ['21', '36', 'ad-w5'], ['29', '36', 'ad-w6']].map(([x, y, c]) => <rect key={x + y} className={`ad-w ${c}`} x={x} y={y} width="4" height="4" />)}<path d="M24 54v-8h6v8M42 32h4M42 40h4" /></svg>
);
/** Barras com a linha que sobe: números do projeto e sinais de uso. */
const barsParts = <><path d="M10 54h44" /><rect className="ad-bar" x="14" y="38" width="8" height="16" rx="1.5" /><rect className="ad-bar ad-bar2" x="28" y="30" width="8" height="24" rx="1.5" /><rect className="ad-bar ad-bar3" x="42" y="22" width="8" height="32" rx="1.5" /><path className="ad-tr" d="M12 26l12-8 8 5 18-13" /><path className="ad-tr ad-trh" d="M42 10h8v8" /></>;
export const IconBars = ({ size = 56, stroke = base.stroke }: { size?: number; stroke?: string }) => <svg className="ad-ic" {...base} width={size} height={size} stroke={stroke}>{barsParts}</svg>;

/** Ícone grande do banner. */
export function BannerIcon({ kind, bg }: { kind: 'admin' | 'me' | 'lid' | 'hab' | 'dados' | 'usr' | 'int' | 'pos' | 'uso'; bg: string }) {
  const p = { width: 84, height: 84, viewBox: '0 0 64 64', fill: 'none', stroke: 'var(--ink-900)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
  if (kind === 'admin') return <svg {...p}><path d="M10 18h44M10 32h44M10 46h44" /><g className="ad-k1"><circle cx="20" cy="18" r="5" fill={bg} /></g><g className="ad-k2"><circle cx="42" cy="32" r="5" fill={bg} /></g><g className="ad-k3"><circle cx="26" cy="46" r="5" fill={bg} /></g></svg>;
  if (kind === 'uso') return <IconBars size={84} />;
  if (kind === 'pos') return <svg {...p}>{rankParts(bg)}</svg>;
  if (kind === 'me') return <svg {...p}><rect x="10" y="14" width="44" height="36" rx="5" fill={bg} /><path d="M26 14v-4h12v4" /><circle cx="23" cy="28" r="5" /><path d="M15 42c1.5-4 4.5-6 8-6s6.5 2 8 6" /><path className="ad-id" d="M36 26h12" /><path className="ad-id ad-id2" d="M36 34h8" /></svg>;
  if (kind === 'int') return <svg {...p}><path d="M24 8v14M40 8v14" /><rect x="14" y="22" width="36" height="18" rx="6" fill={bg} /><path d="M32 40v6c0 6 5 8 10 8h8" /><path className="ad-tr" d="M52 8l-5 8h8l-5 8" /></svg>;
  if (kind === 'usr') return <svg {...p}><circle cx="24" cy="24" r="9" fill={bg} /><path d="M8 54c0-11 7-17 16-17s16 6 16 17z" fill={bg} /><circle cx="44" cy="27" r="7" fill={bg} /><path d="M44 40c8 0 12 5 12 14H44" /></svg>;
  if (kind === 'lid') return <svg {...p}><g className="ad-cr"><path d="M12 46l-2-26 12 11 10-17 10 17 12-11-2 26z" fill={bg} /><path d="M14 52h36" /><circle cx="32" cy="38" r="3" /><path className="ad-gem" d="M50 8v6M47 11h6" /></g></svg>;
  if (kind === 'hab') return <svg {...p}><g className="ad-f1"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /></g><g className="ad-f2"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /></g><g className="ad-f3"><rect x="20" y="12" width="24" height="34" rx="4" fill={bg} /><path d="M26 22h12M26 28h8" /></g><path d="M14 54h36" /></svg>;
  return <svg {...p}><path d="M16 54V12h22v42M38 26h12v28M10 54h44" /><rect className="ad-w" x="21" y="18" width="4" height="4" /><rect className="ad-w ad-w2" x="29" y="18" width="4" height="4" /><rect className="ad-w ad-w3" x="21" y="27" width="4" height="4" /><rect className="ad-w ad-w4" x="29" y="27" width="4" height="4" /><path d="M24 54v-8h6v8M42 32h4M42 40h4" /></svg>;
}

export const IconBino = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><g className="ad-bino"><path d="M14 34l5-16h8l2 16M50 34l-5-16h-8l-2 16" /><path d="M29 28h6" /><circle cx="20" cy="42" r="10" fill={bg} /><circle cx="44" cy="42" r="10" fill={bg} /><path className="ad-gl" d="M15 39a6 6 0 0 1 5-4M39 39a6 6 0 0 1 5-4" /></g></svg>
);
export const AvatarIcon = ({ children, bg }: { children: React.ReactNode; bg: string }) => (
  <span className="ad-av" style={{ display: 'block', width: 56, height: 56, borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--ink-900)', boxSizing: 'border-box', lineHeight: 0, background: bg }}>{children}</span>
);

export const IconHeart = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><g className="ad-hb"><path d="M32 54S10 40 10 24a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 16-22 30-22 30z" fill={bg} /></g><path className="ad-pl" d="M18 30h8l3-6 5 12 3-6h9" /></svg>
);
/** Segmento financeiro usa a maleta; os demais, o coração (Coops21). */
export const isFinSegment = (segment: string) => /financ|banc|pagament|fintech|seguro|cr[eé]dito/i.test(segment);

export const IconCycle = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><rect x="10" y="14" width="44" height="40" rx="4" fill={bg} /><path d="M10 26h44M22 8v10M42 8v10" /><path className="ad-pl" d="M32 34a8 8 0 1 0 8 8M40 36v6h-6" /></svg>
);
/** Usuários (mitose): o boneco se divide em dois, cada um em dois, e os quatro voltam a ser um (`ad-m*` em styles/motion.css). */
export const IconUsers = ({ bg }: { bg: string }) => {
  const person = (<><circle cx="32" cy="22" r="8" fill={bg} /><path d="M17 52c0-10 6.5-16 15-16s15 6 15 16z" fill={bg} /></>);
  return (
    <svg className="ad-ic" {...base}>
      <g className="ad-m ad-m4">{person}</g>
      <g className="ad-m ad-m2">{person}</g>
      <g className="ad-m ad-m3">{person}</g>
      <g className="ad-m ad-m1">{person}</g>
    </svg>
  );
};

/** Integrações: tomada com faísca (a faísca se desenha no hover). */
export const IconPlug = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><path d="M22 8v14M38 8v14" /><rect x="12" y="22" width="36" height="18" rx="6" fill={bg} /><path d="M30 40v6c0 6 5 8 10 8h8" /><path className="ad-tr" d="M52 10l-5 8h8l-5 8" /></svg>
);
/** Baixar: a seta se move sobre a bandeja. */
export const IconDownload = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><path d="M10 40v12h44V40" fill={bg} /><path className="ad-bh" d="M32 10v30M21 30l11 11 11-11" /></svg>
);
/** Crachá: a conta da pessoa. */
export const IconIdCard = ({ bg }: { bg: string }) => (
  <svg className="ad-ic" {...base}><path className="ad-bh" d="M26 14v-5h12v5" /><rect x="10" y="14" width="44" height="38" rx="5" fill={bg} /><circle cx="23" cy="29" r="5" /><path d="M15 43c1.5-4 4.5-6 8-6s6.5 2 8 6M38 28h9M38 36h6" /></svg>
);
