'use client';
import { useEffect, useRef, useState } from 'react';
import '@/styles/landing.css';
import { Abertura } from './Abertura';
import { Acompanhamento } from './Acompanhamento';
import { Convite } from './Convite';
import { Dor } from './Dor';
import { Ecossistema } from './Ecossistema';
import { Iniciativas } from './Iniciativas';
import type { AbreLista } from './pecas';
import { Pessoas } from './Pessoas';
import { Elos } from './Topo';
import { WishlistSheet, type WishSeed } from './WishlistSheet';

/** Página pública. Roteiro e comportamento em docs/iniciativas/landing-storytelling/especificacao.md. */
export function Landing({ loggedIn = false }: { loggedIn?: boolean }) {
  const [lista, setLista] = useState<WishSeed | undefined>(undefined); // undefined = fechada; null = aberta sem papel marcado
  const origem = useRef<HTMLElement | null>(null);
  const abre: AbreLista = (e, papel) => { origem.current = e.currentTarget; setLista(papel ? { role: papel } : null); };
  // ao fechar, o foco volta ao botão que abriu (o Safari não foca botões no clique, então não dá para contar com o navegador)
  useEffect(() => { if (lista === undefined) { origem.current?.focus({ preventScroll: true }); origem.current = null; } }, [lista]);

  return (
    <>
      <div className="lp">
        <a className="pular" href="#conteudo">Ir para o conteúdo</a>
        <Abertura loggedIn={loggedIn} onLista={abre} />
        <main id="conteudo" tabIndex={-1} style={{ outline: 0 }}>
          <div className="largura">
            <Dor />
            <Pessoas />
            <Acompanhamento />
            <Iniciativas />
            <Ecossistema />
            <Convite onLista={abre} />
          </div>
          <footer className="rodape">
            <span className="marca" style={{ fontSize: 'var(--fs-22)' }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></span>
            <nav aria-label="Rodapé"><Elos loggedIn={loggedIn} /></nav>
            <span className="assina" lang="en">Your design companion</span>
          </footer>
        </main>
      </div>
      {lista !== undefined && <WishlistSheet seed={lista} onClose={() => setLista(undefined)} />}
    </>
  );
}
