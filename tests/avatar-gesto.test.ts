import { describe, expect, it } from 'vitest';
import { avatarSvg, BROWS, EARRINGS, EYES, FACIAL, GLASSES_SHAPES, HAIRS, HEADWEAR, MOUTHS, SHIRTS, SKINS, type AvatarConfig } from '@/components/avatar/avatarSvg';
import { alvoDe, boca, emCamadas, jeitoDe, PARADO, PARTES, pinta, type Mov, type Pedido } from '@/components/avatar/gesto';

/** Todas as opções de cada campo, uma de cada vez e combinadas em sequência. */
const amostra = (): AvatarConfig[] => {
  const L: Record<string, readonly string[]> = { skin: SKINS, hairStyle: HAIRS, shirtStyle: SHIRTS, facialHair: FACIAL, eyes: EYES, brows: BROWS, mouth: MOUTHS, glassesShape: GLASSES_SHAPES, headwear: HEADWEAR, earringStyle: EARRINGS };
  const soltas = Object.entries(L).flatMap(([k, v]) => v.flatMap((x) => [{ [k]: x }, { [k]: x, glasses: true, lashes: true }]));
  const juntas = Array.from({ length: 500 }, (_, i) => ({ ...Object.fromEntries(Object.entries(L).map(([k, v], j) => [k, v[(i * (j + 1) + j) % v.length]])), hairColor: i % 2 ? '#F3D36B' : '#0E0E12', glasses: i % 3 === 0, lashes: i % 2 === 0, crown: i % 5 === 0, freckles: i % 4 === 0, blush: i % 7 === 0, beautyMark: i % 6 === 0 }));
  return [{}, ...soltas, ...juntas];
};
/** Tira do desenho os elementos que `fora` escolhe: com tudo que há dentro, ou só o invólucro. */
function semElementos(svg: string, fora: (tag: string) => boolean, conteudo: boolean): string {
  const pilha: boolean[] = [];
  let saida = '';
  for (const t of svg.match(/<[^>]*>/g)!) {
    if (t.startsWith('</')) { const f = pilha.pop(); if (!f && !(conteudo && pilha.includes(true))) saida += t; continue; }
    const f = fora(t);
    if (!f && !(conteudo && pilha.includes(true))) saida += t;
    if (!t.endsWith('/>')) pilha.push(f);
  }
  expect(pilha).toHaveLength(0); // tudo que abre, fecha
  return saida;
}
const visivel = (svg: string) => semElementos(svg, (t) => t.includes('display="none"'), true);
/** Junta de novo as duas sobrancelhas, que no avatarSvg são um traço só. */
const juntaSobrancelhas = (svg: string) => svg.replace(/<g data-g="sobE">(.*?d=")([^"]+)(".*?)<\/g><g data-g="sobD">.*?d="([^"]+)".*?<\/g>/, '$1$2$4$3');
const OLHARES: Pedido['olhar'][] = [null, [1.1, 0], [-1.1, 0], [0, -1.1], [0.7, 1]];

describe('gesto do avatar', () => {
  it('sem movimento, as camadas são o mesmo desenho de avatarSvg', () => {
    for (const c of amostra()) {
      const camadas = emCamadas(c, 150, 'av:r1:', 'Ana <x>');
      expect(semElementos(juntaSobrancelhas(camadas), (t) => t.includes('data-g='), false)).toBe(visivel(avatarSvg(c, 150, 'av:r1:', 'Ana <x>')));
    }
  });
  it('em repouso, nenhuma parte sai do lugar e a boca é a escolhida', () => {
    for (const c of amostra()) for (const v of Object.values(pinta(jeitoDe(c, 150), PARADO))) expect(v.replace(/-?\b0(\.00)?\b/g, '0')).toMatch(/^translate\(0 0\)( rotate\(0 [\d.]+ [\d.]+\))?$/);
    const pontas = { sorriso: ['M46.00 57.50', '54.00 57.50'], sorrisao: ['M45.40 56.60', '54.60 56.60'], neutra: ['M46.50 58.40', '53.50 58.40'], lado: ['M46.20 58.80', '54.20 56.00'] };
    for (const [q, [de, ate]] of Object.entries(pontas)) { const b = boca({ mouth: q }, 0); expect(b).toContain(de); expect(b).toContain(ate); }
    expect(boca({ mouth: 'surpresa' }, 0)).toContain('fill="rgb(14,14,18)"');
  });
  it('desenha qualquer avatar, em qualquer ponto do gesto, sem conta quebrada', () => {
    for (const c of amostra()) for (const tamanho of [38, 150]) {
      const j = jeitoDe(c, tamanho);
      for (const nivel of ['nada', 'olha', 'sorri'] as const) for (const olhar of OLHARES) {
        const a = alvoDe(j, { nivel, olhar, lado: -1 });
        for (const k of [0, 0.5, 1, 1.15]) { // 1,15: a mola passa um pouco do ponto
          const x = Object.fromEntries(Object.keys(PARADO).map((m) => [m, PARADO[m as keyof Mov] + (a[m as keyof Mov] - PARADO[m as keyof Mov]) * k])) as Mov;
          expect(Object.values(pinta(j, x)).join() + boca(c, x.riso)).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
    }
  });
  it('não deixa texto de fora entrar', () => {
    const mau = '"><script>alert(1)</script>', c = { skin: mau, bg: mau, hairColor: mau, accessoryColor: mau, hairStyle: mau, headwear: mau, eyes: mau, brows: mau, mouth: mau, facialHair: mau, glasses: true, glassesShape: mau, earringStyle: mau, shirtStyle: mau };
    expect(emCamadas(c, 100, 'a"b', mau) + boca(c, 1)).not.toMatch(/<script|a"b/);
    for (const k of ['constructor', '__proto__', 'toString']) { expect(boca({ mouth: k }, 1)).toBe(boca({}, 1)); expect(JSON.stringify(jeitoDe({ headwear: k }, 150))).toBe(JSON.stringify(jeitoDe({}, 150))); }
  });
  it('a cabeça leva cabelo, chapéu e coroa; corpo e fundo ficam', () => {
    const s = emCamadas({ hairStyle: 'longo', headwear: 'gorro', crown: true, facialHair: 'bigode' }, 100, 'x', '');
    expect(s.match(/data-g="cabeca"/g)).toHaveLength(3);
    for (const p of ['feicoes', 'sobE', 'sobD', 'olhos', 'bigode', 'boca']) expect(s).toContain(`data-g="${p}"`);
    expect(s.match(/data-g="(\w+)"/g)!.every((g) => [...PARTES, 'boca'].some((p) => g === `data-g="${p}"`))).toBe(true);
  });
  it('só sorri quem é apontado, e a inclinação segue o lado da entrada', () => {
    const j = jeitoDe({}, 150);
    expect(alvoDe(j, { nivel: 'nada', olhar: [1, 1] })).toBe(PARADO);
    expect(alvoDe(j, { nivel: 'olha', olhar: [1, 0] })).toMatchObject({ riso: 0, giro: 0, olhoX: 1 });
    expect(alvoDe(j, { nivel: 'sorri', olhar: null, lado: 1 }).giro).toBeCloseTo(3.2);
    expect(alvoDe(j, { nivel: 'sorri', olhar: null, lado: -1 }).giro).toBeCloseTo(-3.2);
  });
  it('respeita o rosto: chapéu segura o olho, olho fechado vira mais a cabeça', () => {
    const sobe: Pedido = { nivel: 'sorri', olhar: [0, -1] }, lado: Pedido = { nivel: 'sorri', olhar: [1, 0] };
    expect(alvoDe(jeitoDe({ headwear: 'bone' }, 150), sobe).olhoY).toBeCloseTo(-0.1);
    expect(alvoDe(jeitoDe({}, 150), sobe).olhoY).toBe(-1);
    expect(alvoDe(jeitoDe({ eyes: 'feliz' }, 150), lado).viraX).toBeGreaterThan(alvoDe(jeitoDe({}, 150), lado).viraX);
  });
});
