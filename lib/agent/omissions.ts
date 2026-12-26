import type { StepId } from './orchestrator';

/**
 * Seções do SKILL.md que não valem no conector (obter o material, marcar telas, publicar página), por passo. Os SKILL.md continuam
 * inteiros no repositório, porque são cópia da conta do Gabriel; a omissão é só no briefing.
 * `title` é o título exato, sem os `#`; as subseções saem junto. `keep` preserva o trecho com critério de análise que está no meio da
 * entrega: das linhas que começam com `from` até antes da linha que começa com `to` (sem `to`, até o fim da seção).
 * Se uma atualização da skill renomear um título ou um desses trechos, tests/omissoes.test.ts falha.
 */
export type Omission = { title: string; keep?: { from: string; to?: string } };

export const OMISSIONS: Record<StepId, readonly Omission[]> = {
  // só o que decide as frentes
  rotear: [
    { title: '1. Ingestão: transformar qualquer entrada em telas' },
    { title: '2. Contexto mínimo' },
    { title: '4. Execução' },
    { title: '5. Consolidação (o valor do orquestrador)' },
    { title: '6. Entrega' },
  ],
  heuristica: [
    { title: '1. Obter a tela', keep: { from: '- **Várias telas:**', to: 'Se não for possível acessar a tela' } },
    { title: '6. Marcações' },
    { title: '7. Entrega: página interativa', keep: { from: '**Conteúdo dos campos:**' } },
  ],
  metricas: [
    { title: 'Como obter as telas', keep: { from: '- **Variantes da mesma tela**', to: '- **Imagens anexadas:**' } },
    { title: 'Saída da Fase 1 (parar e pedir confirmação)', keep: { from: 'Se a pessoa não estiver disponível' } },
    { title: 'Numeração e cores' },
    { title: 'Gerar as telas marcadas' },
    { title: 'Fase 3: Entrega', keep: { from: 'O modelo abaixo define o conteúdo' } },
    { title: 'Fase 4: Interface publicada' },
  ],
  estrategia: [
    { title: '1. Obter o material', keep: { from: '**Leia o material inteiro antes de julgar.**' } },
    { title: '6. Telas marcadas (imagens)' },
    { title: '7. Formato da saída', keep: { from: 'O modelo abaixo define o conteúdo' } },
    { title: '8. Interface publicada' },
  ],
  // só a consolidação e as regras
  consolidar: [
    { title: '1. Ingestão: transformar qualquer entrada em telas' },
    { title: '2. Contexto mínimo' },
    { title: '3. Roteamento: quais skills acionar' },
    { title: '4. Execução' },
    { title: '6. Entrega' },
  ],
};

/** Onde começa e termina a seção (linhas), ignorando os `#` dentro de blocos de código; null se o título não existe. */
function sectionRange(lines: readonly string[], title: string): [number, number] | null {
  let fenced = false, start = -1, level = 0;
  for (const [n, line] of lines.entries()) {
    if (line.startsWith('```')) fenced = !fenced;
    const heading = fenced ? null : line.match(/^(#+) (.+)$/);
    if (!heading) continue;
    if (start < 0) { if (heading[2].trim() === title) { start = n; level = heading[1].length; } } else if (heading[1].length <= level) return [start, n];
  }
  return start < 0 ? null : [start, lines.length];
}

/** Tira as seções do texto. O que não for achado fica como está (melhor sobrar texto que faltar método) e volta em `missing`. */
export function omitSections(content: string, omissions: readonly Omission[]): { text: string; missing: string[] } {
  let lines = content.split('\n');
  const missing: string[] = [];
  for (const { title, keep } of omissions) {
    const range = sectionRange(lines, title);
    if (!range) { missing.push(title); continue; }
    const [start, end] = range;
    let kept: string[] = [];
    if (keep) {
      const find = (prefix: string, after: number) => lines.findIndex((l, n) => n > after && n < end && l.startsWith(prefix));
      const from = find(keep.from, start);
      const to = keep.to === undefined ? end : from < 0 ? -1 : find(keep.to, from);
      if (from < 0 || to < 0) { missing.push(`${title} › ${from < 0 ? keep.from : keep.to}`); continue; }
      kept = [lines[start], '', ...lines.slice(from, to), ''];
    }
    lines = [...lines.slice(0, start), ...kept, ...lines.slice(end)];
  }
  return { text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd(), missing };
}
