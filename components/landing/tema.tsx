'use client';
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { pintaEmTela } from '../avatar/vida';
import { Lua, Sol } from '../ds/icons/ThemeIcons';

// Versão clara ou escura da landing. Segue o aparelho até a pessoa escolher no botão; a escolha fica neste navegador.
// O tema mora em <html data-tema>, que só existe enquanto a landing está aberta. As cores estão em styles/landing.css.
// O Samsung Internet diz "claro" mesmo no modo escuro e recolore a página por conta própria. Quando percebemos esse filtro, <html data-filtro> liga
// styles/landing-filtro.css e a pintura das pessoas em canvas, e a página fica sempre na escura, sem o botão, até o filtro sair.

type Tema = 'claro' | 'escuro';
const LS = 'coops.tema', META = 'cor-do-topo', ESCURO = '(prefers-color-scheme: dark)';
/** A cor do alto da página, para a barra do navegador continuar o fundo. */
const TOPO: Record<Tema, string> = { claro: '--lilac-300', escuro: '--noite-lilas' };
/** Quanto o Samsung Internet espera a resposta do filtro antes de mostrar a página, em ms. */
const ESPERA = 150;

/** O navegador está recolorindo a página? O filtro muda um SVG desenhado no canvas e não muda o que é pintado direto nele: um path na cor da tinta (--ink-900) volta claro.
 *  O quadrado ao lado, pintado direto, é a prova de que a leitura vale: há navegador que embaralha os pixels por privacidade.
 *  Precisa caber sozinha em um texto: o script do <head> usa a mesma função. */
function veFiltro(responde: (on: boolean) => void) {
  const im = new Image(), tinta = 'rgb(14,14,18)';
  im.onload = () => {
    let on = false;
    try {
      const c = document.createElement('canvas'); c.width = 80; c.height = 60;
      const g = c.getContext('2d')!; g.fillStyle = tinta; g.fillRect(60, 0, 20, 60); g.drawImage(im, 0, 0, 60, 60);
      on = g.getImageData(30, 30, 1, 1).data[0] > 40 && g.getImageData(70, 30, 1, 1).data[0] < 40;
    } catch {}
    responde(on);
  };
  im.onerror = () => responde(false);
  im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><path fill="' + tinta + '" d="M2 2h50l4 50H2z"/></svg>');
}

/** Roda enquanto o HTML chega, antes da primeira pintura: a página já nasce na cor certa. Faz o mesmo que `aplica(atual())` e procura o filtro; só no Samsung Internet a página espera a resposta. */
const INICIAL = `(function(d){var r=d.documentElement,t;try{t=localStorage.getItem('${LS}')}catch(e){}if(t!=='claro'&&t!=='escuro')t=matchMedia('${ESCURO}').matches?'escuro':'claro';`
  + `var m=d.createElement('meta');m.id='${META}';m.name='theme-color';d.head.prepend(m);`
  + `function poe(t){r.dataset.tema=t;m.content=getComputedStyle(r).getPropertyValue(t==='escuro'?'${TOPO.escuro}':'${TOPO.claro}').trim()}`
  + `function mostra(){delete r.dataset.espera}poe(t);if(navigator.userAgent.indexOf('SamsungBrowser')>=0){r.dataset.espera='';setTimeout(mostra,${ESPERA})}`
  + `(${veFiltro})(function(on){if(on&&r.dataset.tema){r.dataset.filtro='';poe('escuro')}mostra()})})(document)`;
/** Ao chegar por um link de dentro da plataforma, o React não executa scripts (e avisa disso no console): ali quem aplica é useTemaDaPagina. */
export const ScriptTema = () => <script type={typeof window === 'undefined' ? undefined : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INICIAL }} />;

let filtro = false;
let escolha: Tema | null = null; // vale mesmo se o navegador não deixar guardar
const guardada = (): Tema | null => { try { const t = localStorage.getItem(LS); if (t === 'claro' || t === 'escuro') return t; } catch {} return escolha; };
const atual = (): Tema => (filtro ? 'escuro' : guardada() ?? (window.matchMedia(ESCURO).matches ? 'escuro' : 'claro'));

const ouvintes = new Set<() => void>();
const aplica = (t: Tema) => {
  const raiz = document.documentElement;
  raiz.dataset.tema = t;
  raiz.toggleAttribute('data-filtro', filtro); pintaEmTela(filtro);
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
    const aparelho = window.matchMedia(ESCURO), raiz = document.documentElement, segue = () => aplica(atual());
    let aberta = true;
    // o filtro liga e desliga nas configurações do navegador: a pergunta se repete quando a aba volta
    const procura = () => { if (!document.hidden) veFiltro((on) => { if (aberta && (on !== filtro || on !== raiz.hasAttribute('data-filtro'))) { filtro = on; segue(); } }); };
    filtro = raiz.hasAttribute('data-filtro'); // o script do começo pode já ter respondido
    segue(); procura();
    aparelho.addEventListener('change', segue); document.addEventListener('visibilitychange', procura); window.addEventListener('focus', procura);
    return () => {
      aberta = false; filtro = false; pintaEmTela(false);
      aparelho.removeEventListener('change', segue); document.removeEventListener('visibilitychange', procura); window.removeEventListener('focus', procura);
      for (const a of ['data-tema', 'data-filtro', 'data-espera']) raiz.removeAttribute(a);
      document.getElementById(META)?.remove();
    };
  }, []);
}

const assina = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export function BotaoTema() {
  const escuro = useSyncExternalStore(assina, () => document.documentElement.dataset.tema === 'escuro', () => false);
  const troca = () => { escolha = escuro ? 'claro' : 'escuro'; try { localStorage.setItem(LS, escolha); } catch {} aplica(escolha); };
  return <button className="luz" type="button" aria-label={escuro ? 'Usar a versão clara' : 'Usar a versão escura'} onClick={troca}><Lua /><Sol /></button>;
}
