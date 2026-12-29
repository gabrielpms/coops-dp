/** O que o Claude de cada pessoa consegue abrir pelo conector. Puro: a tela, o conector e o briefing usam a mesma regra. */

/** A Vercel recusa respostas acima de 4,5 MB, e o base64 aumenta o arquivo em um terço: 3 MB viram 4 MB. */
export const CLAUDE_MAX_BYTES = 3 * 1024 * 1024;
const TEXT = ['text/plain', 'text/csv', 'text/markdown'];

export type ClaudeReads = { ok: true } | { ok: false; reason: 'TIPO' | 'TAMANHO' };

/** Texto chega sempre (o conector corta o que passa do limite de caracteres); imagem e PDF, até 3 MB; o resto, nunca. */
export function claudeReads(mime: string, size: number): ClaudeReads {
  if (isText(mime)) return { ok: true };
  if (!mime.startsWith('image/') && mime !== 'application/pdf') return { ok: false, reason: 'TIPO' };
  return size <= CLAUDE_MAX_BYTES ? { ok: true } : { ok: false, reason: 'TAMANHO' };
}

export const isText = (mime: string) => TEXT.includes(mime);

/** Quantos arquivos cada análise leva. */
export const CLAUDE_MAX_FILES = 20;
/** Os arquivos que vão para a análise, com as telas antes dos textos, e os que ficam de fora, na ordem em que vieram, com o motivo. */
export function claudePicks<T extends { mime: string; size: number }>(files: T[]): { read: T[]; left: { file: T; reason: 'TIPO' | 'TAMANHO' | 'LIMITE' }[] } {
  const ok = files.filter((f) => claudeReads(f.mime, f.size).ok);
  const read = [...ok.filter((f) => !isText(f.mime)), ...ok.filter((f) => isText(f.mime))].slice(0, CLAUDE_MAX_FILES);
  const picked = new Set(read);
  return { read, left: files.filter((f) => !picked.has(f)).map((file) => { const r = claudeReads(file.mime, file.size); return { file, reason: r.ok ? 'LIMITE' : r.reason }; }) };
}

const BY_EXTENSION: Record<string, string> = { txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', markdown: 'text/markdown' };
/** Tipo do arquivo de texto pela extensão: conforme o sistema, o navegador manda .md sem tipo e .csv como Excel. O resto fica como veio. */
export const mimeOf = (name: string, mime: string) => BY_EXTENSION[name.split('.').length > 1 ? name.split('.').pop()!.toLowerCase() : ''] ?? mime;
