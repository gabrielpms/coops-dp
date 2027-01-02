'use client';
import { useState } from 'react';

/** A imagem de uma tela do material, inteira e sem corte, com a legenda. `src` nulo: a imagem saiu da mesa. Pensada para carta clara. */
export function ScreenImage({ n, name, src }: { /** número da tela na análise */ n: number; name: string; src: string | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  const [ready, setReady] = useState<string | null>(null);
  const show = src && broken !== src;
  return (
    <figure style={{ margin: 0, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
      {show && <img src={src} alt={`Tela ${n}: ${name}`} onLoad={() => setReady(src)} onError={() => setBroken(src)} style={{ ...(ready === src ? {} : { minWidth: 120, minHeight: 200, background: 'color-mix(in srgb, var(--ink-900) 6%, transparent)' }), display: 'block', alignSelf: 'flex-start', maxWidth: '100%', maxHeight: 320, boxSizing: 'border-box', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)' }} />}
      <figcaption style={{ fontSize: 'var(--fs-13)', overflowWrap: 'anywhere' }}>{show ? `Tela ${n} · ${name}` : src ? `Tela ${n} · não deu para abrir a imagem` : `Tela ${n} · imagem removida da mesa`}</figcaption>
    </figure>
  );
}
