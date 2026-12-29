import { describe, expect, it } from 'vitest';
import { CLAUDE_MAX_BYTES, claudeReads, mimeOf } from '@/lib/material';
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
  it('arquivo de texto é reconhecido pela extensão quando o navegador erra o tipo', () => {
    expect(mimeOf('Notas.MD', 'application/octet-stream')).toBe('text/markdown');
    expect(mimeOf('dados.v2.csv', 'application/vnd.ms-excel')).toBe('text/csv');
    expect(mimeOf('a.txt', '')).toBe('text/plain');
    expect(mimeOf('a.png', 'image/png')).toBe('image/png');
    expect(mimeOf('md', 'application/zip')).toBe('application/zip');
  });
});
