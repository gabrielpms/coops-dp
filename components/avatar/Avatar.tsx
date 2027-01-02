import { useId } from 'react';
import { AvatarQueReage } from './AvatarQueReage';
import { avatarSvg, type AvatarConfig } from './avatarSvg';

export * from './avatarSvg';

/** Avatar do Coops: SVG de 100×100 no traço do produto (contorno de 1,6 em tinta, formas chapadas, paleta do produto).
 * Parado por padrão. Com `reage`, a pessoa olha, sorri e inclina a cabeça quando alguém aponta a área marcada com `data-reage` em volta dela (ou ela mesma, se não houver). */
export function Avatar({ size = 160, label = 'Avatar', reage = false, ...p }: AvatarConfig & { size?: number; label?: string; reage?: boolean }) {
  const uid = useId();
  const n = Number(size);
  if (reage) return <AvatarQueReage cfg={p} size={n} id={`av${uid}`} label={label} />;
  return <span style={{ display: 'inline-block', width: n, height: n, position: 'relative', lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: avatarSvg(p, n, `av${uid}`, label) }} />;
}
