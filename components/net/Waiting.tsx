'use client';
import { useEffect, useState } from 'react';

const LONG_MS = 10_000;

/** O rótulo do botão enquanto espera: depois de 10 s, diz que ainda está tentando. Conta desde o toque. */
export function useWaitLabel(busy: boolean, text: string) {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setLong(true), LONG_MS);
    return () => { clearTimeout(t); setLong(false); };
  }, [busy]);
  return long ? 'Ainda tentando…' : text;
}

/** A espera para o leitor de tela. */
export const WaitStatus = ({ children }: { children: string }) => <span role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{children}</span>;
