'use client';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { avatarSvg, type AvatarConfig } from './avatarSvg';
import { liga } from './reage';

/** O avatar que reage a quem o aponta (use `<Avatar reage />`). Durante o gesto, reage.ts troca o conteúdo da caixa por baixo do React. */
export function AvatarQueReage({ cfg, size, id, label }: { cfg: AvatarConfig; size: number; id: string; label: string }) {
  const caixa = useRef<HTMLSpanElement>(null), chave = JSON.stringify(cfg);
  // o mesmo objeto enquanto o desenho não muda: um novo faria o React redesenhar por cima do gesto
  const desenho = useMemo(() => ({ __html: avatarSvg(cfg, size, id, label) }), [chave, size, id, label]);
  useLayoutEffect(() => liga(caixa.current!, cfg, size, id, label), [desenho]);
  // sem eventos de ponteiro: o desenho troca durante o gesto, e um clique que começasse nele se perderia. Quem recebe é a carta em volta.
  return <span ref={caixa} style={{ display: 'inline-block', width: size, height: size, position: 'relative', lineHeight: 0, pointerEvents: 'none' }} dangerouslySetInnerHTML={desenho} />;
}
