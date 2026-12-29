import { describe, expect, it } from 'vitest';
import { CLAUDE_MAX_BYTES, claudePicks, claudeReads, mimeOf } from '@/lib/material';
import { ALLOWED_MIME } from '@/lib/storage';

describe('o que o Claude lê', () => {
  it('imagem e PDF até 3 MB, inclusive', () => {
    for (const mime of ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']) {
      expect(claudeReads(mime, CLAUDE_MAX_BYTES)).toEqual({ ok: true });
      expect(claudeReads(mime, CLAUDE_MAX_BYTES + 1)).toEqual({ ok: false, reason: 'TAMANHO' });
    }
  });
  it('texto de qualquer tamanho, e a plataforma aceita os três tipos', () => {
    for (const mime of ['text/plain', 'text/csv', 'text/markdown']) {
      expect(claudeReads(mime, 25 * 1024 * 1024)).toEqual({ ok: true });
      expect(ALLOWED_MIME).toContain(mime);
    }
  });
  it('Office, vídeo e tipo desconhecido, nunca; o motivo é o tipo mesmo quando também são grandes', () => {
    for (const mime of [...ALLOWED_MIME.filter((m) => /word|excel|powerpoint|officedocument|video/.test(m)), 'application/zip', '']) expect(claudeReads(mime, 9e9)).toEqual({ ok: false, reason: 'TIPO' });
  });
  it('leva 20 arquivos, telas antes dos textos, e diz por que cada um dos outros fica de fora', () => {
    const f = (name: string, mime = 'image/png', size = 1) => ({ name, mime, size });
    const screens = Array.from({ length: 19 }, (_, n) => f(`t${n}`));
    const { read, left } = claudePicks([f('a.txt', 'text/plain'), f('b.txt', 'text/plain'), f('p.pptx', 'application/vnd.ms-powerpoint'), f('g.pdf', 'application/pdf', CLAUDE_MAX_BYTES + 1), ...screens]);
    expect(read.map((x) => x.name)).toEqual([...screens.map((x) => x.name), 'a.txt']);
    expect(left.map((x) => [x.file.name, x.reason])).toEqual([['b.txt', 'LIMITE'], ['p.pptx', 'TIPO'], ['g.pdf', 'TAMANHO']]);
    expect(claudePicks(Array.from({ length: 22 }, (_, n) => f(`t${n}`))).left.map((x) => x.file.name)).toEqual(['t20', 't21']);
    expect(claudePicks([])).toEqual({ read: [], left: [] });
  });
  it('arquivo de texto é reconhecido pela extensão quando o navegador erra o tipo', () => {
    expect(mimeOf('Notas.MD', 'application/octet-stream')).toBe('text/markdown');
    expect(mimeOf('dados.v2.csv', 'application/vnd.ms-excel')).toBe('text/csv');
    expect(mimeOf('a.txt', '')).toBe('text/plain');
    expect(mimeOf('a.png', 'image/png')).toBe('image/png');
    expect(mimeOf('md', 'application/zip')).toBe('application/zip');
  });
});
