'use client';
import { useEffect, useRef, useState } from 'react';
import type { AbreLista } from './pecas';
import { BotaoTema } from './tema';

export function Elos({ loggedIn }: { loggedIn: boolean }) {
  return (
    <>
      <a href="#pessoas">Pessoas</a>
      <a href="#iniciativas">Iniciativas</a>
      <a href="#ecossistema">Ecossistema</a>
      <a href={loggedIn ? '/hub' : '/entrar'}>{loggedIn ? 'Abrir meu painel' : 'Entrar'}</a>
    </>
  );
}
export const Marca = () => <a className="marca" href="#topo" aria-label="Coops, início">coops.</a>;

export function Topo({ loggedIn }: { loggedIn: boolean }) {
  const [aberto, setAberto] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const teclado = useRef(false);

  useEffect(() => {
    if (!aberto) return;
    if (teclado.current) nav.current?.querySelector('a')?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); botao.current?.focus(); } };
    const clique = (e: MouseEvent) => { const t = e.target as Element; if (!botao.current?.contains(t) && (!nav.current?.contains(t) || t.closest('a'))) setAberto(false); };
    document.addEventListener('keydown', tecla);
    document.addEventListener('click', clique);
    return () => { document.removeEventListener('keydown', tecla); document.removeEventListener('click', clique); };
  }, [aberto]);

  return (
    <header className="topo">
      <Marca />
      <nav className={`elos${aberto ? ' aberto' : ''}`} id="elos" aria-label="Principal" ref={nav}><Elos loggedIn={loggedIn} /></nav>
      <BotaoTema />
      <button ref={botao} className="menu" type="button" aria-label="Menu" aria-expanded={aberto} aria-controls="elos" onClick={(e) => { teclado.current = e.detail === 0; setAberto((v) => !v); }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 9h16M4 15h16" /></svg>
      </button>
    </header>
  );
}

/** Barra fixa: entra quando a abertura sai da tela e some quando o botão do convite aparece. */
export function Barra({ onLista }: { onLista: AbreLista }) {
  const [abertura, setAbertura] = useState(true);
  const [convite, setConvite] = useState(false);
  useEffect(() => {
    const obs = [
      new IntersectionObserver((e) => setAbertura(e[e.length - 1].isIntersecting)),
      new IntersectionObserver((e) => { const u = e[e.length - 1]; setConvite(u.isIntersecting || u.boundingClientRect.top < 0); }),
    ];
    ['#topo', '#convite .btn'].forEach((s, i) => { const el = document.querySelector(s); if (el) obs[i].observe(el); });
    return () => obs.forEach((o) => o.disconnect());
  }, []);
  return (
    <div className={`barra${!abertura && !convite ? ' dentro' : ''}`}>
      <div className="largura"><Marca /><BotaoTema /><button className="btn claro" type="button" onClick={onLista}><span>Quero entrar na lista</span></button></div>
    </div>
  );
}
