import { describe, expect, it } from 'vitest';
import { latestSave } from '@/lib/latestSave';

const cena = () => {
  const idas: [string, number][] = [], respostas: ((ok: boolean) => void)[] = [], voltas: [string, number][] = [];
  const s = latestSave<number>((k, v) => { idas.push([k, v]); return new Promise((r) => respostas.push(r)); }, (k, v) => voltas.push([k, v]));
  return { s, idas, voltas, responde: async (i: number, ok = true) => { respostas[i](ok); await new Promise((r) => setTimeout(r)); } };
};

describe('latestSave', () => {
  it('manda um por vez e pula os toques intermediários', async () => {
    const { s, idas, responde } = cena();
    void s.save('a', 1, 0); void s.save('a', 2, 1); void s.save('a', 3, 2);
    expect(idas).toEqual([['a', 1]]);
    await responde(0); expect(idas.at(-1)).toEqual(['a', 3]); expect(idas).toHaveLength(2);
  });
  it('uma chave não espera a outra', () => {
    const { s, idas } = cena(); void s.save('a', 1, 0); void s.save('b', 5, 4);
    expect(idas.map(([k]) => k)).toEqual(['a', 'b']);
  });
  it('a falha volta ao último valor confirmado, não ao anterior na tela', async () => {
    const { s, voltas, responde } = cena(); void s.save('a', 1, 0); void s.save('a', 2, 1);
    await responde(0); await responde(1, false); expect(voltas).toEqual([['a', 1]]);
  });
  it('se a primeira falha e há outro toque, tenta o mais novo sem avisar', async () => {
    const { s, idas, voltas, responde } = cena(); void s.save('a', 1, 0); void s.save('a', 2, 1);
    await responde(0, false); await responde(1); expect(idas.map(([, v]) => v)).toEqual([1, 2]); expect(voltas).toEqual([]);
  });
  it('voltar ao valor depois de uma falha sem resposta grava de novo: o servidor pode ter gravado', async () => {
    const { s, idas, responde } = cena(); void s.save('a', 1, 0); void s.save('a', 0, 1);
    await responde(0, false); expect(idas.at(-1)).toEqual(['a', 0]);
  });
  it('guarda o toque por cima de uma lista que pode ser antiga', async () => {
    const { s, responde } = cena(); void s.save('a', 1, 0); s.refreshing(); expect(s.kept('a')).toBe(1);
    await responde(0); expect(s.kept('a')).toBe(1); s.refreshing(); expect(s.kept('a')).toBeUndefined();
  });
  it('ao sair, manda só o que ainda esperava', () => {
    const { s, idas } = cena(); void s.save('a', 1, 0); void s.save('b', 7, 6); void s.save('b', 8, 7); s.leave();
    expect(idas.at(-1)).toEqual(['b', 8]); expect(idas).toHaveLength(3);
  });
});
