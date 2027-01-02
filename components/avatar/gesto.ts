import { avatarCamadas, avatarSvg, type AvatarConfig } from './avatarSvg';
import { alvo, pintura, tracoDe, type Estado, type Traco } from './expressoes';

// O gesto do rosto da própria pessoa: olhar, sorrir e inclinar a cabeça. Aqui só há contas e desenho, sem navegador; quem anima é reage.ts.
// Parado, a tela mostra o avatarSvg de sempre. Durante o gesto, o mesmo desenho sai em camadas, e só elas se movem.
// Diferente do avatar vivo da landing (expressoes.ts), mantém os olhos, as sobrancelhas, a boca e o enquadramento escolhidos.

/** As molas: as de expressoes.ts mais o quanto a pessoa sorri, de 0 (a boca escolhida) a 1. */
export type Mov = Estado & { riso: number };
/** O que muda no gesto conforme o que a pessoa escolheu. */
export type Jeito = {
  traco: Traco;
  /** quanto o olho pode subir antes de sumir atrás do chapéu */ teto: number;
  /** sem olho aberto, a cabeça conta mais */ semOlho: boolean;
  /** na barba cheia, a boca fica dentro da abertura da barba */ preso: number;
  /** cabelo por cima do rosto: o olho anda menos, para não passar por cima dele */ mecha: number;
  /** franja baixa: a sobrancelha sobe menos */ franja: number;
  franzida: boolean;
  /** rosto pequeno se mexe um pouco mais, para dar para notar */ ganho: number;
};

const TETO: Record<string, number> = { bone: -0.1, boina: -0.15, chapeu: -0.25, bucket: -0.3, gorro: -0.45, bandana: -0.45 };
export function jeitoDe(p: AvatarConfig, tamanho: number): Jeito {
  return {
    traco: tracoDe(p),
    teto: Math.max(p.headwear && Object.hasOwn(TETO, p.headwear) ? TETO[p.headwear] : -1, p.eyes === 'sonolento' ? -0.15 : -1),
    semOlho: p.eyes === 'feliz' || p.eyes === 'sereno' || (!!p.glasses && p.glassesShape === 'escuros'),
    preso: p.facialHair === 'barba-cheia' || p.hairStyle === 'longo-repartido' ? 0.45 : 1,
    mecha: p.hairStyle === 'longo-repartido' ? 0.55 : 1,
    franja: p.hairStyle === 'chanel' ? 0.2 : 1,
    franzida: p.brows === 'franzida',
    ganho: tamanho < 64 ? 1.35 : 1,
  };
}
export const PARADO: Mov = { ...alvo({ jeito: {}, traco: { barba: false, oculos: false } }), riso: 0 };

/** `olha`: só os olhos e um pouco da cabeça (o resto da mesa do squad). `sorri`: o gesto inteiro. `olhar`: para onde, de -1 a 1. `lado`: por onde o mouse entrou na carta; decide a inclinação, que assim não troca no meio. */
export type Pedido = { nivel: 'nada' | 'olha' | 'sorri'; olhar?: [number, number] | null; lado?: number };
/** Aonde cada mola quer chegar. */
export function alvoDe(j: Jeito, { nivel, olhar, lado = 1 }: Pedido): Mov {
  if (nivel === 'nada') return PARADO;
  const sorri = nivel === 'sorri', cabeca = (j.semOlho ? 1.45 : 1) * j.ganho, vira = (sorri ? 1 : 0.45) * cabeca;
  const g: [number, number] = olhar ? [olhar[0], Math.max(j.teto, olhar[1])] : [0, 0];
  const e = alvo({ jeito: {}, reacao: sorri ? 'Oi' : null, traco: j.traco, mouse: g });
  return {
    ...e, giro: sorri ? (lado * 3.2 + g[0] * 2.6) * cabeca : 0, viraX: g[0] * vira, viraY: g[1] * vira,
    sobE: e.sobE * j.franja, sobD: e.sobD * j.franja, ang: sorri && j.franzida ? 13 : 0,
    olhoX: g[0] * j.ganho * j.mecha, olhoY: g[1] * j.ganho, riso: sorri ? 1 : 0,
  };
}

// ---- a boca: dois lábios, cada um uma curva. De P0 a P1 por cima e de volta por baixo.
type Boca = [x0: number, y0: number, a: number, b: number, c: number, d: number, x1: number, y1: number, e: number, f: number, g: number, h: number];
const linha = (x0: number, y0: number, a: number, b: number, c: number, d: number, x1: number, y1: number): Boca => [x0, y0, a, b, c, d, x1, y1, c, d, a, b];
/** A escolhida, com a mesma curva de avatarSvg.ts. */
const ESCOLHIDA: Record<string, Boca> = {
  sorriso: linha(46, 57.5, 48.5, 59.5, 51.5, 59.5, 54, 57.5),
  sorrisao: [45.4, 56.6, 48.4, 56.6, 51.6, 56.6, 54.6, 56.6, 53.2, 62, 46.8, 62],
  neutra: linha(46.5, 58.4, 48.8, 58.4, 51.2, 58.4, 53.5, 58.4),
  lado: linha(46.2, 58.8, 49.4, 59.4, 51.8, 58.2, 54.2, 56),
  surpresa: [48.1, 58.6, 48.1, 55.4, 51.9, 55.4, 51.9, 58.6, 51.9, 61.8, 48.1, 61.8],
};
/** Cada boca sorri do seu jeito: a neutra, menos; a de lado, torta; o sorrisão, mais largo. */
const SORRINDO: Record<string, Boca> = {
  sorriso: [44.9, 56.7, 47.8, 57.7, 52.2, 57.7, 55.1, 56.7, 54.1, 62.4, 45.9, 62.4],
  sorrisao: [44.2, 56.2, 47.4, 56.9, 52.6, 56.9, 55.8, 56.2, 54.8, 63, 45.2, 63],
  neutra: [45.6, 57.3, 48, 58.5, 52, 58.5, 54.4, 57.3, 53.4, 61.6, 46.6, 61.6],
  lado: [45.5, 57.9, 48.2, 58.7, 52.2, 57.7, 55.3, 55.6, 55.2, 61.4, 46.8, 62.2],
  surpresa: [45.4, 57, 48, 57.9, 52, 57.9, 54.6, 57, 53.8, 62.6, 46.2, 62.6],
};
const n = (v: number) => v.toFixed(2);
/** Da tinta ao branco. */
const cinza = (k: number) => { const c = (a: number) => Math.round(a + (255 - a) * k); return `rgb(${c(14)},${c(14)},${c(18)})`; };
/** O traço da boca para um tanto de sorriso. */
export function boca(p: AvatarConfig, riso: number): string {
  const q = p.mouth && Object.hasOwn(ESCOLHIDA, p.mouth) ? p.mouth : 'sorriso', k = Math.min(1.12, Math.max(0, riso));
  // na barba cheia, o sorriso não encosta na beirada da abertura
  const ate = SORRINDO[q].map((v, i) => (p.facialHair === 'barba-cheia' ? (i % 2 ? Math.min(v, 61.8) : 50 + (v - 50) * 0.88) : v));
  const m = ESCOLHIDA[q].map((v, i) => n(v + (ate[i] - v) * k)), surpresa = q === 'surpresa';
  return `<path d="M${m[0]} ${m[1]}C${m.slice(2, 8).join(' ')}C${m.slice(8).join(' ')} ${m[0]} ${m[1]}Z" fill="${surpresa ? cinza(Math.min(1, Math.max(0, k * 1.6 - 0.5))) : '#FFFFFF'}" stroke="#0E0E12" stroke-width="${n(surpresa ? 1.4 * Math.min(1, k * 2) : 1.4)}"/>`;
}

/** As partes que só mudam de lugar. A boca muda de forma: veja `boca`. */
export const PARTES = ['cabeca', 'feicoes', 'sobE', 'sobD', 'olhos', 'fechados', 'palpebra', 'bigode'] as const;
/** O `transform` de cada parte para um estado das molas. */
export function pinta(j: Jeito, x: Mov): Record<(typeof PARTES)[number], string> {
  const v = pintura(x, j.traco), t = (a: number, b: number) => `translate(${n(a)} ${n(b)})`, [ax, ay] = j.traco.oculos ? [1.25, 0.9] : [1.5, 1.4];
  return {
    cabeca: v.cabeca, feicoes: t(x.viraX * 2.1 * j.preso, x.viraY * 1.5 * j.preso), sobE: v.sobE, sobD: v.sobD,
    olhos: t(x.olhoX * ax, x.olhoY * ay), fechados: t(x.olhoX * 0.5, x.olhoY * 0.3 - x.riso * 0.3),
    palpebra: t(0, -0.7 * x.riso), bigode: t(0, -0.5 * x.riso),
  };
}

/** O mesmo desenho de avatarSvg, com as partes que se movem dentro de grupos `data-g`. Sem movimento, sai igual ao de sempre. */
export function emCamadas(p: AvatarConfig, tamanho: number, id: string, rotulo: string): string {
  const inteiro = avatarSvg(p, tamanho, id, rotulo), abre = 'stroke-linejoin="round">', k = avatarCamadas(p, id);
  const g = (nome: (typeof PARTES)[number] | 'boca', dentro: string) => (dentro ? `<g data-g="${nome}">${dentro}</g>` : '');
  const sob = (k.sobrancelhas[0] ?? '').match(/^(.* d=")(M[^M]+)(M[^"]+)(".*)$/); // as duas sobrancelhas vêm no mesmo traço
  const olhos = k.olhos.map((e) => {
    if (e.includes('45.5h4.8')) return g('palpebra', e); // pálpebra do olho sonolento
    const piscada = e.match(/^(<g[^>]*>)(<circle[^>]*>)(<path[^>]*>)<\/g>$/);
    if (piscada) return piscada[1] + g('olhos', piscada[2]) + g('fechados', piscada[3]) + '</g>';
    return g(e.startsWith('<path') ? 'fechados' : 'olhos', e);
  }).join('');
  const fechado = p.eyes === 'feliz' || p.eyes === 'sereno';
  return inteiro.slice(0, inteiro.indexOf(abre) + abre.length)
    + g('cabeca', k.tras.join('')) + k.corpo.join('')
    + g('cabeca', k.rosto.join('') + g('feicoes',
      (sob ? g('sobE', sob[1] + sob[2] + sob[4]) + g('sobD', sob[1] + sob[3] + sob[4]) : '')
      + olhos + g(fechado ? 'fechados' : 'olhos', k.cilios.join('')) + k.nariz.join('') + g('bigode', k.bigode.join('')) + g('boca', k.boca.join('')) + k.oculos.join(''))
      + k.cabeca.join(''))
    + '</g>' + g('cabeca', k.coroa.join('')) + '</svg>';
}
