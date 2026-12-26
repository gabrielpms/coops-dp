import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { avatarCamadas, avatarSvg, CAMADAS, EARRINGS, EYES, FACIAL, GLASSES_SHAPES, HAIRS, HEADWEAR, MOUTHS, BROWS, SHIRTS, SKINS, type AvatarConfig } from '@/components/avatar/avatarSvg';
import { alvo, desenhoVivo, pintura, REACOES, tracoDe, type Expressao, type Reacao } from '@/components/avatar/expressoes';
import { DAVI, THEO, TIME } from '@/components/landing/data';

/** Todas as opções de cada campo, uma de cada vez e combinadas em sequência. */
const amostra = (): AvatarConfig[] => {
  const L: Record<string, readonly string[]> = { skin: SKINS, hairStyle: HAIRS, shirtStyle: SHIRTS, facialHair: FACIAL, eyes: EYES, brows: BROWS, mouth: MOUTHS, glassesShape: GLASSES_SHAPES, headwear: HEADWEAR, earringStyle: EARRINGS };
  const soltas = Object.entries(L).flatMap(([k, v]) => v.map((x) => ({ [k]: x, glasses: true })));
  const juntas = Array.from({ length: 500 }, (_, i) => ({ ...Object.fromEntries(Object.entries(L).map(([k, v], j) => [k, v[(i * (j + 1) + j) % v.length]])), hairColor: i % 2 ? '#F3D36B' : '#0E0E12', glasses: i % 3 === 0, lashes: i % 2 === 0, crown: i % 5 === 0, freckles: i % 4 === 0, blush: i % 7 === 0, beautyMark: i % 6 === 0 }));
  return [{}, ...soltas, ...juntas];
};

describe('camadas do avatar', () => {
  it('a saída de avatarSvg continua idêntica à de antes da separação em camadas', () => {
    const h = createHash('sha256');
    for (const c of amostra()) h.update(avatarSvg(c, 100, 'av:r1:', 'Avatar <x>'));
    // calculado com o avatarSvg anterior (271c93c). Mudou o traço de propósito? Atualize o valor.
    expect(h.digest('hex')).toBe('47b94ea3bd705057b40510ca66af092eed68e29b2792050bf78f15b5fee26c1a');
  });
  it('traz só o que aparece, e tudo que aparece está no desenho inteiro', () => {
    for (const c of amostra()) {
      const k = avatarCamadas(c, 'x'), svg = avatarSvg(c, 100, 'x', '');
      for (const n of CAMADAS) for (const e of k[n]) { expect(e).not.toMatch(/display="none"/); expect(svg).toContain(e); }
    }
  });
});

describe('avatar vivo', () => {
  const nada = { barba: false, oculos: false };
  it('desenha qualquer avatar do produto, fechado e sem conta quebrada', () => {
    for (const c of amostra()) {
      const s = desenhoVivo(c, {}, ':r1:');
      expect(s).not.toMatch(/NaN|undefined/);
      expect((s.match(/<g[ >]/g) ?? []).length).toBe((s.match(/<\/g>/g) ?? []).length);
    }
  });
  it('não deixa texto de fora entrar', () => {
    expect(desenhoVivo({ skin: '"><script>', hairStyle: '<x>', accessoryColor: '"><script>' }, {}, 'a"b')).not.toMatch(/<script|<x>|a"b/);
  });
  it('cabeça, feições, olhos, sobrancelhas e boca são partes separadas do corpo', () => {
    for (const g of TIME) {
      const s = desenhoVivo(g.quem, g.jeito, g.nome);
      expect(s.match(/data-p="cabeca"/g)).toHaveLength(2);
      for (const p of ['feicoes', 'sobE', 'sobD', 'olhoE', 'olhoD', 'boca']) expect(s.match(new RegExp(`data-p="${p}"`, 'g'))).toHaveLength(1);
    }
  });
  it('em repouso segue o próprio jeito, e o mouse vem antes dele', () => {
    const jeito: Expressao = { giro: 5, olhar: [0.5, -0.2] };
    expect(alvo({ jeito, traco: nada })).toMatchObject({ olhoX: 0.5, olhoY: -0.2, giro: 7 });
    expect(alvo({ jeito, traco: nada, mouse: [-1, 0] })).toMatchObject({ olhoX: -1, giro: 1 });
  });
  it('quem não foi escolhido olha para quem foi', () => {
    expect(alvo({ jeito: { giro: 4, olhar: [0, 0] }, traco: nada, foco: [1, 0], mouse: [-1, 0] })).toMatchObject({ olhoX: 1, giro: 6 });
  });
  it('a reação com olhar fixo não segue o mouse', () => {
    expect(alvo({ jeito: {}, reacao: 'Estudo', traco: nada, mouse: [1, -1] })).toMatchObject({ olhoX: -0.25, olhoY: 0.95 });
  });
  it('movimento reduzido: a expressão muda e a cabeça fica', () => {
    const jeito: Expressao = { giro: 3, olhar: [0.2, 0.1] };
    for (const r of Object.keys(REACOES) as Reacao[]) expect(alvo({ jeito, reacao: r, traco: nada, quieto: true, mouse: [1, 1] })).toMatchObject({ giro: 3, sobe: 0, viraX: 0.2, viraY: 0.1 });
    expect(alvo({ jeito, reacao: 'Habilidade', traco: nada, quieto: true }).feliz).toBe(1);
  });
  it('com barba, a boca sempre mostra os dentes', () => {
    expect(tracoDe(DAVI.quem)).toEqual({ barba: true, oculos: false });
    expect(tracoDe(THEO.quem)).toEqual({ barba: false, oculos: true });
    for (const r of Object.keys(REACOES) as Reacao[]) expect(pintura(alvo({ jeito: DAVI.jeito, reacao: r, traco: tracoDe(DAVI.quem) }), tracoDe(DAVI.quem)).dentes).toBe(true);
  });
  it('piscar fecha o olho, rir troca o olho pelo arco', () => {
    const e = alvo({ jeito: {}, traco: nada });
    expect(pintura(e, nada, 1)).toMatchObject({ aberto: 'scale(1 1.00)', brilho: true, rindo: false });
    expect(pintura(e, nada, 0)).toMatchObject({ aberto: 'scale(1 0.12)', brilho: false });
    expect(pintura(alvo({ jeito: {}, reacao: 'Habilidade', traco: nada }), nada).rindo).toBe(true);
  });
});
