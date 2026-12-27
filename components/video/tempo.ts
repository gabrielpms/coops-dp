// Tempo de vídeo em palavras. Só texto: serve ao tocador (components/ds/VideoPlayer.tsx) e a quem chama o vídeo.

/** Um trecho do vídeo, para quem prefere ler: quando começa, em segundos, o que diz e o que aparece. */
export type Cena = { em: number; diz: string; mostra: string };

const partes = (s: number) => [Math.floor(s / 60), Math.floor(s % 60)] as const;
const conta = (n: number, um: string) => `${n} ${um}${n === 1 ? '' : 's'}`;

/** 78 → "1:18". */
export const relogio = (s: number) => { const [m, r] = partes(s); return `${m}:${String(r).padStart(2, '0')}`; };
/** 78 → "1min18", para uma frase. */
export const curto = (s: number) => { const [m, r] = partes(s); return m ? `${m}min${r ? String(r).padStart(2, '0') : ''}` : `${r}s`; };
/** 78 → "1 minuto e 18 segundos", para o leitor de tela. */
export const falado = (s: number) => { const [m, r] = partes(s); return [m && conta(m, 'minuto'), (r || !m) && conta(r, 'segundo')].filter(Boolean).join(' e '); };
/** O ponto `t` dentro do vídeo: nunca antes do começo nem no fim exato, onde ele já teria acabado. */
export const dentro = (t: number, duracao: number) => Math.max(0, Math.min(duracao - 0.1, t));
