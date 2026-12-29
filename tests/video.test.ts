import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAPA, CENAS, CONVITE, CORTE, DURACAO, VIDEO } from '../components/landing/videoDados';
import { curto, dentro, falado, relogio } from '../components/video/tempo';

describe('tempo do vídeo', () => {
  it('no relógio, os segundos têm dois dígitos', () => {
    expect([0, 7.8, 59.99, 60, 93.92].map(relogio)).toEqual(['0:00', '0:07', '0:59', '1:00', '1:33']);
  });
  it('por extenso, na frase e para o leitor de tela', () => {
    expect([45, 60, 65, 78.02].map(curto)).toEqual(['45s', '1min', '1min05', '1min18']);
    expect([0, 1, 60, 61, 78.02, 120].map(falado)).toEqual(['0 segundos', '1 segundo', '1 minuto', '1 minuto e 1 segundo', '1 minuto e 18 segundos', '2 minutos']);
  });
  it('andar não passa das pontas', () => {
    expect([-5, 30, 200].map((t) => dentro(t, 90))).toEqual([0, 30, 89.9]);
  });
});

/** A duração escrita no próprio mp4 (caixa mvhd, versão 0). */
const duracaoDoArquivo = () => { const b = readFileSync(join(process.cwd(), 'public', VIDEO)), i = b.indexOf('mvhd') + 4; expect(b[i]).toBe(0); return b.readUInt32BE(i + 16) / b.readUInt32BE(i + 12); };

describe('vídeo da landing', () => {
  it('os arquivos existem e a duração é a do vídeo', () => {
    expect(existsSync(join(process.cwd(), 'public', CAPA))).toBe(true);
    expect(duracaoDoArquivo()).toBeCloseTo(DURACAO, 1);
  });
  it('as 12 cenas estão em ordem, dentro do vídeo, e uma delas é o ponto de início', () => {
    const t = CENAS.map((c) => c.em);
    expect(t).toHaveLength(12);
    expect(t).toEqual([...t].sort((a, b) => a - b));
    expect(t[0]).toBe(0); expect(t.at(-1)!).toBeLessThan(CONVITE); expect(CONVITE).toBeLessThan(DURACAO);
    expect(CENAS.find((c) => c.em === CORTE)?.diz).toBe('Seu time inteiro, em cartas.');
  });
  it('a chamada diz a duração a partir do corte', () => { expect(curto(DURACAO - CORTE)).toBe('1min18'); });
});
