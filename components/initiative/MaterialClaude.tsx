import { label } from '@/components/ds/tokens';
import { CLAUDE_MAX_FILES, type claudePicks } from '@/lib/material';

/** Por que o arquivo fica de fora da análise. */
export type LeftReason = ReturnType<typeof claudePicks>['left'][number]['reason'];

function why(mime: string, reason: LeftReason) {
  if (reason === 'LIMITE') return `Cada análise leva até ${CLAUDE_MAX_FILES} arquivos. Para incluir este, tire outro da mesa.`;
  if (reason === 'TIPO') return mime.startsWith('video/') ? 'Ele não abre vídeo. Suba as telas em imagem ou PDF.' : 'Ele não abre este tipo de arquivo. Exporte em PDF e suba de novo.';
  return mime === 'application/pdf' ? 'O PDF passa de 3 MB. Divida em partes menores.' : 'A imagem passa de 3 MB. Suba uma versão menor.';
}

/** O arquivo fica na mesa, para o time, mas não entra na análise: a marca, o motivo e a saída. Não aparece no que o Claude lê. */
export function UnreadMark({ mime, reason }: { mime: string; reason?: LeftReason }) {
  return reason && (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--sp-4)', fontSize: 'var(--fs-12)', lineHeight: 1.4 }}>
      <span style={{ ...label(10), color: 'var(--ink-900)', background: 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>{reason === 'LIMITE' ? 'FORA DA ANÁLISE' : 'O CLAUDE NÃO LÊ'}</span>
      {why(mime, reason)}
    </span>
  );
}
