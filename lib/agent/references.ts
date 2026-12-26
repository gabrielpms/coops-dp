/** Materiais de `skills/<dir>/references/`: o que a skill manda ler antes de analisar. */
export type SkillReference = { name: string; content: string };

/** Até aqui o arquivo vai inteiro; acima disso, vai o índice das seções. */
export const WHOLE_FILE = 40_000;
/** Teto da soma das seções pedidas numa chamada. */
export const MAX_SECTIONS = 60_000;

type Section = { n: number; title: string; text: string };

/** Seções `## ` numeradas a partir de 1; o que vem antes da primeira é a 0 (só existe se tiver texto). */
export function splitSections(content: string): Section[] {
  const [intro, ...rest] = content.split(/^(?=## )/m);
  // sem texto antes do primeiro título, o split já começa nele
  const parts = /^## /.test(intro) ? ['', intro, ...rest] : [intro, ...rest];
  return parts
    .map((text, n) => ({ n, title: n ? text.split('\n', 1)[0].replace(/^##\s+/, '').trim() : 'Abertura', text: text.trimEnd() }))
    .filter((s) => s.n > 0 || s.text.trim());
}

/** Arquivos que o SKILL.md cita em `references/` e que não estão no projeto. */
export function missingReferences(content: string, references: readonly SkillReference[]): string[] {
  const cited = new Set([...content.matchAll(/references\/([\p{L}\p{N}_.-]+\.md)\b/gu)].map((m) => m[1]));
  return [...cited].filter((name) => !references.some((r) => r.name === name));
}

const chars = (n: number) => `${n.toLocaleString('pt-BR')} caracteres`;

export type ReadResult = { ok: true; text: string } | { ok: false; message: string };

/** Texto de uma referência: inteira, índice ou só as seções pedidas. O nome precisa ser um dos da lista, então nada fora dela é lido. */
export function readReference(references: readonly SkillReference[], file: string, sections: readonly number[] = []): ReadResult {
  const name = file.replace(/^references\//, ''); // é assim que a skill cita o arquivo
  const ref = references.find((r) => r.name === name);
  if (!ref) return { ok: false, message: `Este arquivo não é uma referência do passo atual. Use um destes: ${references.map((r) => r.name).join(', ')}.` };
  if (!sections.length && ref.content.length <= WHOLE_FILE) return { ok: true, text: ref.content };

  const all = splitSections(ref.content);
  if (!sections.length) {
    return { ok: true, text: [
      `ÍNDICE de ${ref.name} (${chars(ref.content.length)}, grande demais para vir inteiro). Chame obter_referencia de novo com "secoes" e os números que quer ler, até ${chars(MAX_SECTIONS)} somados por vez. O número da seção é o do começo da linha, não o do capítulo.`,
      ...all.map((s) => `${s.n} · ${s.title} (${chars(s.text.length)})`),
    ].join('\n') };
  }
  const wanted = [...new Set(sections)];
  const unknown = wanted.filter((n) => !all.some((s) => s.n === n));
  if (unknown.length) return { ok: false, message: `Seção inexistente em ${ref.name}: ${unknown.join(', ')}. As seções vão de ${all[0]?.n ?? 0} a ${all.at(-1)?.n ?? 0}.` };
  const picked = wanted.map((n) => all.find((s) => s.n === n)!);
  const total = picked.reduce((sum, s) => sum + s.text.length, 0);
  if (total > MAX_SECTIONS) {
    return { ok: false, message: picked.length > 1
      ? `As seções pedidas somam ${chars(total)}, acima do limite de ${chars(MAX_SECTIONS)}. Peça menos seções por vez.`
      : `A seção ${picked[0].n} tem ${chars(total)}, acima do limite de ${chars(MAX_SECTIONS)}, e não pode ser lida por aqui. Trate-a como não lida e não a cite.` };
  }
  return { ok: true, text: picked.map((s) => s.text).join('\n\n') };
}
