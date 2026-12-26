'use client';
import { useEffect, useRef, useState } from 'react';
import type { AbreLista } from './pecas';

export function Elos({ loggedIn }: { loggedIn: boolean }) {
  return (
    <>
      <a className="elo" href="#pessoas">Pessoas</a>
      <a className="elo" href="#iniciativas">Iniciativas</a>
      <a className="elo" href="#ecossistema">Ecossistema</a>
      <a className="elo" href={loggedIn ? '/hub' : '/entrar'}>{loggedIn ? 'Abrir meu painel' : 'Entrar'}</a>
    </>
  );
}

export function Topo({ loggedIn, onLista }: { loggedIn: boolean; onLista: AbreLista }) {
  const [aberto, setAberto] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const teclado = useRef(false);

  useEffect(() => {
    if (!aberto) return;
    if (teclado.current) nav.current?.querySelector<HTMLElement>('.elo')?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); botao.current?.focus(); } };
    const clique = (e: MouseEvent) => { const t = e.target as HTMLElement; if (!nav.current?.contains(t) || t.closest('.elo')) setAberto(false); };
    document.addEventListener('keydown', tecla);
    document.addEventListener('click', clique);
    return () => { document.removeEventListener('keydown', tecla); document.removeEventListener('click', clique); };
  }, [aberto]);

  return (
    <header className="topo">
      <a className="marca" href="#topo" aria-label="Coops, início">coops.</a>
      <nav aria-label="Principal" ref={nav} className={aberto ? 'aberto' : undefined}>
        <div className="elos" id="elos"><Elos loggedIn={loggedIn} /></div>
        <div className="acoes">
          <button className="btn" type="button" onClick={(e) => { setAberto(false); onLista(e); }}>Quero entrar na lista</button>
          <button ref={botao} className="abre-menu" type="button" aria-label="Menu" aria-expanded={aberto} aria-controls="elos" onClick={(e) => { teclado.current = e.detail === 0; setAberto((v) => !v); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
          </button>
        </div>
      </nav>
    </header>
  );
}
