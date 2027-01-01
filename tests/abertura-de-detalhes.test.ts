import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Nada abre no lugar (docs/iniciativas/abertura-de-detalhes): detalhe abre na carta em foco, por cima da tela.
// Exceções, com quantas vezes cada uma usa `aria-expanded`: menus de ações e navegação, balão, painéis e a transcrição do vídeo.
const ALLOWED: Record<string, number> = {
  'components/ds/AppHeader.tsx': 1, // menu da conta
  'components/landing/Topo.tsx': 1, // menu da landing
  'components/ds/VideoPlayer.tsx': 1, // transcrição, a alternativa acessível do vídeo
  'components/ds/InfoTip.tsx': 1, // balão de uma frase
  'components/ds/NewsButton.tsx': 1, // painel de novidades
  'components/alerts/AlertCenter.tsx': 1, // painel de avisos
};
const USE = 'Detalhe não abre no lugar. Use <OpenDetail> (components/ds/OpenDetail.tsx) com <FocusCard>, <LongText> para texto longo, <BottomSheet> para formulário ou <InfoTip> para uma frase. Veja "Como os detalhes abrem" em /ds.';
const ROOT = process.cwd();
const walk = (dir: string): string[] => readdirSync(join(ROOT, dir)).flatMap((n) => (statSync(join(ROOT, dir, n)).isDirectory() ? walk(`${dir}/${n}`) : [`${dir}/${n}`]));
const files = [...walk('app'), ...walk('components')].filter((f) => /\.[jt]sx?$/.test(f));
const count = (f: string, re: RegExp) => (readFileSync(join(ROOT, f), 'utf8').match(re) ?? []).length;

describe('como os detalhes abrem', () => {
  it('ninguém usa <details>', () => {
    const found = files.filter((f) => count(f, /<(details|summary)\b|createElement\(\s*['"](details|summary)['"]/g));
    expect(found, `${USE}\n${found.join('\n')}`).toEqual([]);
  });
  it('aria-expanded só nas exceções', () => {
    const found = files.map((f) => [f, count(f, /aria-expanded|ariaExpanded/g)] as const).filter(([f, n]) => n > (ALLOWED[f] ?? 0)).map(([f, n]) => `${f}: ${n} (limite ${ALLOWED[f] ?? 0})`);
    expect(found, `${USE}\n${found.join('\n')}`).toEqual([]);
  });
  it('a lista de exceções não tem sobra', () => {
    for (const [f, n] of Object.entries(ALLOWED)) expect(count(f, /aria-expanded/g), `${f} mudou: atualize ALLOWED`).toBe(n);
  });
  it('o botão que abre a carta diz que abre uma janela, e o estilo dele é carregado', () => {
    expect(readFileSync(join(ROOT, 'components/ds/OpenDetail.tsx'), 'utf8')).toContain('aria-haspopup="dialog"');
    expect(readFileSync(join(ROOT, 'app/layout.tsx'), 'utf8')).toContain("'@/styles/detail.css'");
  });
});
