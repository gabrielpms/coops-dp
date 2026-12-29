import { label } from '@/components/ds/tokens';
import { claudeReads } from '@/lib/material';

type Material = { name: string; mime: string; size: number };
export const unreadBy = <T extends Material>(files: T[]) => files.filter((f) => !claudeReads(f.mime, f.size).ok);

function why({ mime, size }: Material) {
  const r = claudeReads(mime, size);
  if (r.ok) return null;
  if (r.reason === 'TIPO') return mime.startsWith('video/') ? 'Ele não abre vídeo. Suba as telas em imagem ou PDF.' : 'Ele não abre este tipo de arquivo. Exporte em PDF e suba de novo.';
  return mime === 'application/pdf' ? 'O PDF passa de 3 MB. Divida em partes menores.' : 'A imagem passa de 3 MB. Suba uma versão menor.';
}

/** O arquivo fica na mesa, para o time, mas não entra na análise: a marca, o motivo e a saída. Não aparece no que o Claude lê. */
export function UnreadMark({ file }: { file: Material }) {
  const text = why(file);
  return text && (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--sp-4)', fontSize: 'var(--fs-12)', lineHeight: 1.4 }}>
      <span style={{ ...label(10), color: 'var(--ink-900)', background: 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>O CLAUDE NÃO LÊ</span>
      {text}
    </span>
  );
}
