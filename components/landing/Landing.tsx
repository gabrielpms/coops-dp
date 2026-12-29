'use client';
import { useCallback, useRef, useState } from 'react';
import '@/styles/landing.css';
import '@/styles/landing-filtro.css';
import { Abertura } from './Abertura';
import { Acompanhamento } from './Acompanhamento';
import { Convite } from './Convite';
import { Dor } from './Dor';
import { Ecossistema } from './Ecossistema';
import { Filtros } from './Filtros';
import { Iniciativas } from './Iniciativas';
import type { AbreLista, Diz } from './pecas';
import { Pessoas } from './Pessoas';
import { ScriptTema, useTemaDaPagina } from './tema';
import { Barra, Elos, Marca } from './Topo';
import { Video } from './Video';
import { WishlistSheet, type Pedido } from './WishlistSheet';

/** Página pública. Desenho e comportamento em docs/iniciativas/landing-refino/ (especificacao.md e prototipo.html). */
export function Landing({ loggedIn = false }: { loggedIn?: boolean }) {
  const [lista, setLista] = useState<Pedido | null>(null); // null = fechada
  const origem = useRef<HTMLElement | null>(null);
  const voz = useRef<HTMLParagraphElement>(null);
  const diz: Diz = useCallback((texto) => { if (voz.current) voz.current.textContent = texto; }, []);
  useTemaDaPagina();
  const abre: AbreLista = (e, papel) => { origem.current = e.currentTarget; setLista({ papel: papel ?? null }); };
  // ao fechar, o foco volta ao botão que abriu (o Safari não foca botões no clique, então não dá para contar com o navegador)
  const fecha = () => { setLista(null); origem.current?.focus({ preventScroll: true }); origem.current = null; };

  return (
    <div className="lp">
      <ScriptTema />
      <Filtros />
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <main>
        <Abertura loggedIn={loggedIn} onLista={abre} diz={diz} />
        <Dor diz={diz} />
        <Pessoas diz={diz} />
        <Acompanhamento />
        <Video onLista={abre} />
        <Iniciativas diz={diz} />
        <Ecossistema />
        <Convite onLista={abre} />
      </main>
      <footer className="rodape"><div className="largura"><Marca /><nav aria-label="Rodapé"><Elos loggedIn={loggedIn} /></nav><span lang="en">Your design companion</span></div></footer>
      <Barra onLista={abre} />
      <WishlistSheet pedido={lista} onClose={fecha} />
      <p className="so-leitor" ref={voz} aria-live="polite" />
    </div>
  );
}
