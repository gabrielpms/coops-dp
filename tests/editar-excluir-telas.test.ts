import { describe, expect, it } from 'vitest';
import { holdsText } from '@/components/initiative/DeleteInitiative';
import { changedTexts } from '@/components/initiative/InitiativeDeck';
import { draftsSettled, trackDraft } from '@/components/wizard/draftWrites';

const nada = { cards: 0, files: 0, paths: 0, comments: 0, answers: false, analysis: false };

describe('confirmação de excluir: conta só o que existe', () => {
  it.each([
    [nada, ''],
    [{ ...nada, cards: 1 }, '1 carta de contexto'],
    [{ ...nada, analysis: true }, 'a análise'],
    [{ ...nada, files: 1, paths: 1 }, '1 arquivo e 1 caminho'],
    [{ ...nada, cards: 3, files: 2, analysis: true }, '3 cartas de contexto, 2 arquivos e a análise'],
    [{ cards: 3, files: 2, paths: 1, comments: 4, answers: true, analysis: true }, '3 cartas de contexto, 2 arquivos, 1 caminho, 4 comentários, as respostas ao agente e a análise'],
    [{ ...nada, paths: 2, comments: 1 }, '2 caminhos e 1 comentário'],
  ])('%j', (holds, texto) => expect(holdsText(holds)).toBe(texto));
});

describe('editar: só o que a pessoa mudou', () => {
  const atual = { product: 'Conta', problem: 'Demora', need: '' };
  it('fica de fora o que não foi tocado e o que voltou ao original', () => {
    expect(changedTexts({}, atual)).toEqual({});
    expect(changedTexts({ product: ' Conta ', problem: undefined, need: ' ' }, atual)).toEqual({});
  });
  it('leva o campo mudado, e o que foi apagado vai vazio', () => {
    expect(changedTexts({ product: 'Conta PJ ' }, atual)).toEqual({ product: 'Conta PJ' });
    expect(changedTexts({ problem: '' }, atual)).toEqual({ problem: '' });
  });
});

it('espera os rascunhos a caminho, mesmo os que falham', async () => {
  let chegou = false;
  void trackDraft(new Promise<void>((r) => setTimeout(() => { chegou = true; r(); }, 20)));
  trackDraft(Promise.reject(new Error('sem conexão'))).catch(() => {});
  await draftsSettled();
  expect(chegou).toBe(true);
});
