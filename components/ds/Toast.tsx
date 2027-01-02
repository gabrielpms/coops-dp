'use client';
import { useEffect, useRef, useState } from 'react';
import { SHEET_EVENT } from '@/lib/alerts/client';

/** Um objeto novo a cada aviso: o mesmo texto duas vezes aparece e é lido duas vezes. */
export type ToastMessage = { text: string; /** quanto tempo fica, em ms */ ms?: number };

/**
 * Confirmação curta embaixo da tela, para o que deu certo sem mudar a página de lugar. Some em 6 s, ou no `ms` da mensagem, ou quando uma folha abre.
 * O aviso visual e o texto lido são dois: a classe esconde com `visibility`, e uma região que nasce escondida pode não ser lida.
 * Por isso fica sempre na página, com `message` nulo quando não há o que dizer.
 */
export function Toast({ message, onEnd }: { message: ToastMessage | null; onEnd: () => void }) {
  const [live, setLive] = useState('');
  const shown = useRef(''); // o texto continua no aviso enquanto ele desce
  if (message) shown.current = message.text;
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!message) return;
    setLive('');
    const read = setTimeout(() => setLive(message.text), 150); // depois de o foco chegar aonde vai
    const gone = setTimeout(() => end.current(), message.ms ?? 6000);
    const layer = () => end.current();
    document.addEventListener(SHEET_EVENT, layer);
    return () => { clearTimeout(read); clearTimeout(gone); document.removeEventListener(SHEET_EVENT, layer); };
  }, [message]);
  return (
    <>
      <div className="coops-asr" role="status">{live}</div>
      <div className={`coops-atoast${message ? ' is-on' : ''}`} aria-hidden="true">{shown.current}</div>
    </>
  );
}
