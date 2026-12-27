'use client';
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { Lua, Sol } from '../ds/icons/ThemeIcons';

// Versão clara ou escura da landing. Segue o aparelho (menos no Samsung Internet, abaixo) até a pessoa escolher no botão; a escolha fica neste navegador.
// O tema mora em <html data-tema>, que só existe enquanto a landing está aberta. As cores estão em styles/landing.css.

type Tema = 'claro' | 'escuro';
const LS = 'coops.tema', META = 'cor-do-topo', ESCURO = '(prefers-color-scheme: dark)';
/** O Samsung Internet diz "claro" mesmo no modo escuro e recolore a página clara por conta própria. Nele, sem escolha, abrimos a escura, que é a mais próxima do que ele mostraria. */
const NAO_AVISA = 'SamsungBrowser';
/** A cor do alto da página, para a barra do navegador continuar o fundo. */
const TOPO: Record<Tema, string> = { claro: '--lilac-300', escuro: '--noite-lilas' };

/** Roda enquanto o HTML chega, antes da primeira pintura: a página já nasce na cor certa. Faz o mesmo que `aplica(atual())`. */
const INICIAL = `(function(d){var t;try{t=localStorage.getItem('${LS}')}catch(e){}if(t!=='claro'&&t!=='escuro')t=matchMedia('${ESCURO}').matches||navigator.userAgent.indexOf('${NAO_AVISA}')>=0?'escuro':'claro';`
  + `d.documentElement.dataset.tema=t;var m=d.createElement('meta');m.id='${META}';m.name='theme-color';m.content=getComputedStyle(d.documentElement).getPropertyValue(t==='escuro'?'${TOPO.escuro}':'${TOPO.claro}').trim();d.head.prepend(m)})(document)`;
/** Ao chegar por um link de dentro da plataforma, o React não executa scripts (e avisa disso no console): ali quem aplica é useTemaDaPagina. */
export const ScriptTema = () => <script type={typeof window === 'undefined' ? undefined : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INICIAL }} />;

let escolha: Tema | null = null; // vale mesmo se o navegador não deixar guardar
const guardada = (): Tema | null => { try { const t = localStorage.getItem(LS); if (t === 'claro' || t === 'escuro') return t; } catch {} return escolha; };
const atual = (): Tema => guardada() ?? (window.matchMedia(ESCURO).matches || navigator.userAgent.includes(NAO_AVISA) ? 'escuro' : 'claro');

const ouvintes = new Set<() => void>();
const aplica = (t: Tema) => {
  const raiz = document.documentElement;
  raiz.dataset.tema = t;
  // uma meta só nossa, antes da do layout: o navegador usa a primeira, e o React não mexe nela
  let m = document.getElementById(META) as HTMLMetaElement | null;
  if (!m) { m = document.createElement('meta'); m.id = META; m.name = 'theme-color'; document.head.prepend(m); }
  m.content = getComputedStyle(raiz).getPropertyValue(TOPO[t]).trim();
  ouvintes.forEach((f) => f());
};

const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;
/** Liga o tema enquanto a landing está aberta e devolve o resto da plataforma como estava ao sair. */
export function useTemaDaPagina() {
  useAntesDePintar(() => {
    const aparelho = window.matchMedia(ESCURO), segue = () => aplica(atual());
    segue(); aparelho.addEventListener('change', segue);
    return () => { aparelho.removeEventListener('change', segue); delete document.documentElement.dataset.tema; document.getElementById(META)?.remove(); };
  }, []);
}

const assina = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export function BotaoTema() {
  const escuro = useSyncExternalStore(assina, () => document.documentElement.dataset.tema === 'escuro', () => false);
  const troca = () => { escolha = escuro ? 'claro' : 'escuro'; try { localStorage.setItem(LS, escolha); } catch {} aplica(escolha); };
  return <button className="luz" type="button" aria-label={escuro ? 'Usar a versão clara' : 'Usar a versão escura'} onClick={troca}><Lua /><Sol /></button>;
}
