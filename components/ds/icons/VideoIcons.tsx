import type { ReactNode } from 'react';

// Ícones do tocador (components/ds/VideoPlayer.tsx). O traço segue a cor do texto.
const Traco = ({ size = 24, children }: { size?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
type P = { size?: number };
const CAIXA = <path fill="currentColor" d="M4 10v4h3l5 4V6L7 10z" />;

export const VideoPlay = ({ size }: P) => <Traco size={size}><path fill="currentColor" d="M8 5.5v13l10.5-6.5z" /></Traco>;
export const VideoPause = ({ size }: P) => <Traco size={size}><path strokeWidth="3.4" d="M9 6v12M15 6v12" /></Traco>;
export const VideoStart = ({ size }: P) => <Traco size={size}><path d="M6 5v14" /><path fill="currentColor" d="M19 6v12l-9-6z" /></Traco>;
export const VideoText = ({ size }: P) => <Traco size={size}><path d="M5 7h14M5 12h14M5 17h9" /></Traco>;
export const VideoSound = ({ size }: P) => <Traco size={size}>{CAIXA}<path d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18 7a7 7 0 0 1 0 10" /></Traco>;
export const VideoMuted = ({ size }: P) => <Traco size={size}>{CAIXA}<path d="m16 10 4 4M20 10l-4 4" /></Traco>;
export const VideoFullscreen = ({ size }: P) => <Traco size={size}><path d="M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4" /></Traco>;
export const VideoClose = ({ size }: P) => <Traco size={size}><path d="M6 6l12 12M18 6 6 18" /></Traco>;
/** Triângulo cheio, para a chamada de um vídeo. O tamanho e a cor vêm de quem usa. */
export const VideoBadge = ({ className }: { className?: string }) => <svg className={className} viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M2.5 1.2v11.6L12.6 7z" /></svg>;
