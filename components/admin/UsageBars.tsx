import type { CSSProperties } from 'react';

/** Uma coluna: `n` de `total`. `note` vai embaixo do rótulo; `text` é a frase do leitor de tela, que não recebe o desenho. */
export type UsageBar = { label: string; note?: string; n: number; total: number; /** período em andamento */ now?: boolean; text: string };

/** Série curta de parte e total, sobre carta clara. A altura toda é 100% do total da coluna. A aparência mora em styles/usage.css. */
export function UsageBars({ bars, label }: { bars: UsageBar[]; label: string }) {
  return (
    <ol role="list" className="us-bars" aria-label={label} style={{ ['--cols' as string]: bars.length } as CSSProperties}>
      {bars.map((b) => (
        <li key={b.text}>
          <span className="us-sr">{b.text}</span>
          <span aria-hidden="true">
            <span className="us-val">{b.total ? <><b>{b.n}</b><span>de {b.total}</span></> : <b>–</b>}</span>
            <span className="us-track" data-now={b.now || undefined} data-none={!b.total || undefined}>{b.total > 0 && b.n > 0 && <span className="us-fill" style={{ ['--part' as string]: `${(b.n / b.total) * 100}%` } as CSSProperties} />}</span>
            <span className="us-month"><span>{b.label}</span>{b.note && <span>{b.note}</span>}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
