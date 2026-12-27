import { avatarCamadas, type AvatarConfig } from './avatarSvg';

// Avatar com expressão: o desenho do produto (avatarSvg) em camadas, com olhos, sobrancelhas e boca que se movem.
// Aqui só há contas e texto, sem navegador. Quem anima é vida.ts; quem monta é AvatarVivo.tsx.
// O traço novo (sobrancelha em arco, brilho no olho, dentes, brinco de papel) vale só neste avatar.

/** Giro da cabeça em graus. Boca: larg, cima e baixo (curva dos lábios), torta (um canto mais alto). Sobrancelhas: sobE, sobD (altura) e ang (positivo: ponta de dentro mais alta). */
type Feicoes = { giro: number; sobe: number; larg: number; cima: number; baixo: number; torta: number; sobE: number; sobD: number; ang: number; feliz: number };
/** Uma expressão: o que não vier fica neutro. `olhar` é a direção fixa do olho, de -1 a 1. */
export type Expressao = Partial<Feicoes> & { olhar?: [number, number] };
/** Tudo que tem mola: as feições, a direção dos olhos e quanto a cabeça vira. */
export type Estado = Feicoes & { olhoX: number; olhoY: number; viraX: number; viraY: number };

const NEUTRA: Feicoes = { giro: 0, sobe: 0, larg: 4, cima: 2, baixo: 2, torta: 0, sobE: 0, sobD: 0, ang: 0, feliz: 0 };

/** Reação da pessoa a cada tipo de registro, além de um "oi" e do cansaço. */
export const REACOES = {
  Oi: { larg: 5, cima: 0.9, baixo: 5.3, sobE: -1.3, sobD: -1.3, sobe: -0.6 },
  Conversa: { giro: 3, larg: 4.4, cima: 0.9, baixo: 4.4, sobE: -0.7, sobD: -0.7 },
  Habilidade: { giro: -3, sobe: -1.6, larg: 5.3, cima: 0.6, baixo: 6.3, sobE: -1.7, sobD: -1.7, feliz: 1 },
  Objetivo: { giro: 5, larg: 3.6, cima: 1, baixo: 1, torta: 1.5, sobE: -0.1, sobD: -1.8, olhar: [0.6, -0.95] },
  Feedback: { giro: 8, larg: 4.2, cima: 2.8, baixo: 2.8, sobE: -1, sobD: -1, ang: 8, olhar: [0, -0.1] },
  Estudo: { giro: -4, sobe: 0.8, larg: 4, cima: 2.4, baixo: 2.4, sobE: -0.3, sobD: -0.3, olhar: [-0.25, 0.95] },
  Projeto: { giro: -2, larg: 4.7, cima: 2.2, baixo: 2.2, torta: 1, sobE: 0.5, sobD: -0.3, ang: -7 },
  Cansado: { giro: -5, sobe: 1.4, larg: 3.4, cima: 0.2, baixo: 0.2, sobE: 0.4, sobD: 0.4, ang: 9, olhar: [0.2, 0.75] },
} satisfies Record<string, Expressao>;
export type Reacao = keyof typeof REACOES;

/** O que muda na conta conforme a pessoa. */
export type Traco = { barba: boolean; oculos: boolean };
export const tracoDe = (p: AvatarConfig): Traco => ({ barba: p.facialHair === 'barba' || p.facialHair === 'barba-cheia', oculos: !!p.glasses });

type Situacao = {
  jeito: Expressao; reacao?: Reacao | null; traco: Traco;
  /** para onde olhar, de -1 a 1: a pessoa ou coisa em foco, ou o mouse */ foco?: [number, number] | null; mouse?: [number, number] | null;
  /** movimento reduzido: só a expressão muda, a cabeça fica */ quieto?: boolean;
};
/** Aonde cada mola quer chegar. */
export function alvo({ jeito, reacao, traco, foco, mouse, quieto }: Situacao): Estado {
  const { olhar: olharJeito, ...repouso } = jeito;
  const { olhar: olharReacao, ...reage }: Expressao = reacao ? REACOES[reacao] : {};
  const e = { ...NEUTRA, ...(reacao ? reage : repouso) };
  if (traco.barba) e.baixo = Math.max(e.baixo, e.cima + 3.1); // na pele escura com barba, uma fresta de dentes mantém a boca legível
  const base = olharJeito ?? [0, 0];
  if (quieto) {
    if (reacao) { e.giro = repouso.giro ?? 0; e.sobe = 0; }
    const g = olharReacao ?? base;
    return { ...e, olhoX: g[0], olhoY: g[1], viraX: base[0], viraY: base[1] };
  }
  const fixo = reacao ? olharReacao : olharJeito;
  const g = foco ?? (reacao ? fixo ?? mouse : mouse ?? fixo) ?? [0, 0];
  return { ...e, giro: e.giro * (reacao || !foco ? 1 : 0.5) + g[0] * 4, olhoX: g[0], olhoY: g[1], viraX: g[0], viraY: g[1] };
}

const n = (v: number) => v.toFixed(2);
/** Os atributos do SVG para um estado. `palpebra` vai de 1 (aberta) a 0. */
export function pintura(s: Estado, traco: Traco, palpebra = 1) {
  const ergue = Math.min(0, s.olhoY) * 0.5, sob = (alto: number) => n(Math.max(-2.4, alto + ergue));
  const aberto = Math.max(0.12, (1 - 2 * s.feliz) * palpebra);
  const olho = (x: number) => `translate(${n(x + s.olhoX * 1.5)} ${n(47 + s.olhoY * (traco.oculos ? 0.9 : 1.4))})`;
  const w = s.larg, x0 = 50 - w, x1 = 50 + w, y0 = 57.2 + Math.max(0, s.torta) * 0.5, y1 = 57.2 - s.torta * 0.7, dentes = s.baixo - s.cima > 0.5;
  return {
    cabeca: `translate(${n(s.viraX * 1.3)} ${n(s.viraY * 0.8 + s.sobe)}) rotate(${n(s.giro)} 50 68)`,
    feicoes: `translate(${n(s.viraX * 2.1)} ${n(s.viraY * 1.5)})`,
    sobE: `translate(0 ${sob(s.sobE)}) rotate(${n(-s.ang)} 43 42.3)`, sobD: `translate(0 ${sob(s.sobD)}) rotate(${n(s.ang)} 57 42.3)`,
    olhoE: olho(44), olhoD: olho(56),
    aberto: `scale(1 ${n(aberto)})`, brilho: aberto >= 0.5,
    rindo: s.feliz > 0.5, riso: `scale(1 ${n(Math.min(1, Math.max(0.1, 2 * s.feliz - 1)))})`,
    boca: `M${n(x0)} ${n(y0)}C${n(x0 + w * 0.6)} ${n(y0 + s.cima)} ${n(x1 - w * 0.6)} ${n(y1 + s.cima)} ${n(x1)} ${n(y1)}`
      + (dentes ? `C${n(x1 - w * 0.18)} ${n(y1 + s.baixo)} ${n(x0 + w * 0.18)} ${n(y0 + s.baixo)} ${n(x0)} ${n(y0)}Z` : ''),
    dentes,
  };
}

const INK = '#0E0E12', PAPEL = '#F5F2EC';
const mostra = (v: boolean) => (v ? '' : ' style="display:none"');

/** O SVG já na expressão de repouso, para o servidor e o navegador começarem iguais. Ampliado a partir da base: com 1,24 (o padrão), o cabelo passa do círculo em cima e, embaixo, o corpo segue o círculo. Quem usa muda a ampliação com a variável CSS --avatar-escala; a landing escura faz isso para o cabelo caber no círculo. */
export function desenhoVivo(p: AvatarConfig, jeito: Expressao, idBruto: string): string {
  const id = idBruto.replace(/[^a-zA-Z0-9]/g, ''), traco = tracoDe(p);
  const k = avatarCamadas({ ...p, accessoryColor: p.accessoryColor ?? PAPEL }, id), v = pintura(alvo({ jeito, traco }), traco);
  const cilio = p.glasses ? 'M%1.6 -1.2l%1.2 -.9' : 'M%1.6 -1.2l%1.8 -1.2'; // com óculos, mais curto
  const olho = (nome: string, lado: '' | '-', onde: string) => `<g data-p="${nome}" transform="${onde}"><g data-p="aberto" transform="${v.aberto}"${mostra(!v.rindo)}><ellipse rx="1.7" ry="2" fill="${INK}" stroke="none"/><circle data-p="brilho" cx=".6" cy="-.7" r=".55" fill="#FFFFFF" stroke="none"/></g>`
    + `<path data-p="riso" d="M-2.5 1.1C-1.5-1.9 1.5-1.9 2.5 1.1" fill="none" stroke-width="1.6" transform="${v.riso}"${mostra(v.rindo)}/>`
    + (p.lashes ? `<path data-p="cilio" d="${cilio.replaceAll('%', lado)}" fill="none" stroke-width="1.2"${mostra(!v.rindo)}/>` : '') + '</g>';
  const cabeca = (dentro: string) => `<g data-p="cabeca" transform="${v.cabeca}">${dentro}</g>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}c"><path d="M-30-40h160V50H100A50 50 0 0 1 0 50H-30z"/></clipPath><clipPath id="${id}t"><path d="M12 104C14 86 28 77 50 77s36 9 38 27z"/></clipPath></defs>`
    + `<g clip-path="url(#${id}c)"><g style="transform:translate(50px,98px) scale(var(--avatar-escala,1.24)) translate(-50px,-98px)" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">`
    + cabeca(k.tras.join('')) + k.corpo.join('')
    + cabeca(k.rosto.join('')
      + `<g data-p="feicoes" transform="${v.feicoes}"><path data-p="sobE" d="M40.3 42.7q2.2-1.7 4.9-.9" fill="none" transform="${v.sobE}"/><path data-p="sobD" d="M59.7 42.7q-2.2-1.7-4.9-.9" fill="none" transform="${v.sobD}"/>`
      + olho('olhoE', '-', v.olhoE) + olho('olhoD', '', v.olhoD) + k.nariz.join('') + k.bigode.join('')
      + `<path data-p="boca" d="${v.boca}" fill="${v.dentes ? '#FFFFFF' : 'none'}" stroke-width="1.4"/>${k.oculos.join('')}</g>`
      + k.cabeca.join('') + k.coroa.join(''))
    + '</g></g></svg>';
}
