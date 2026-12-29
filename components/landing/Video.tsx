'use client';
import { useEffect, useRef, useState } from 'react';
import { useCena } from '../avatar/AvatarVivo';
import { VideoBadge } from '../ds/icons/VideoIcons';
import { VideoPlayer, type VideoPlayerHandle } from '../ds/VideoPlayer';
import { curto, falado } from '../video/tempo';
import { MEIO, NINA, TIME } from './data';
import { Cara, type AbreLista } from './pecas';
import { CAPA, CENAS, CONVITE, CORTE, DURACAO, VIDEO } from './videoDados';

/** O time do convite, no fim do vídeo. */
function Turma() {
  const area = useRef<HTMLDivElement>(null), cena = useCena(area);
  return <div className="turma" aria-hidden="true" ref={area}>{TIME.map((g, i) => <Cara key={g.nome} p={g} className={`cara${i === MEIO ? ' maior' : ''}`} cena={cena} reacao={g === NINA ? 'Oi' : null} />)}</div>;
}

/** A faixa entre as pessoas e as iniciativas: a gestão de pessoas nas telas de verdade. Desenho em docs/iniciativas/landing-video/. */
export function Video({ onLista }: { onLista: AbreLista }) {
  const tocador = useRef<VideoPlayerHandle>(null), quadro = useRef<HTMLButtonElement>(null);
  // a capa é pedida uma tela antes de aparecer: o loading="lazy" do Chrome já a pediria na abertura da página
  const [perto, setPerto] = useState(false);
  useEffect(() => {
    const ob = new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { setPerto(true); ob.disconnect(); } }, { rootMargin: '100% 0px' });
    ob.observe(quadro.current!);
    return () => ob.disconnect();
  }, []);
  return (
    <>
      <section className="bloco lilas" id="video" aria-labelledby="t-video"><div className="largura">
        <h2 id="t-video">Agora, nas telas da Coops.</h2>
        <p className="apoio">Do check-in à promoção, a gestão de pessoas em {curto(DURACAO - CORTE)}.</p>
        <button ref={quadro} className="quadro" type="button" aria-haspopup="dialog" aria-label={`Ver o vídeo da gestão de pessoas, ${falado(DURACAO - CORTE)}`} onClick={(e) => tocador.current?.abre(e.currentTarget)}>
          {perto && <img decoding="async" src={CAPA} width={1280} height={720} alt="" />}<span className="disco"><VideoBadge /></span>
        </button>
      </div></section>
      <VideoPlayer ref={tocador} src={VIDEO} capa={CAPA} titulo="Gestão de pessoas na Coops" nota="Com trilha, sem narração" duracao={DURACAO} inicio={CORTE} final={CONVITE} cenas={CENAS}
        fim={{ titulo: <>Acompanhe de perto <br />cada pessoa do time.</>, acao: { texto: 'Quero entrar na lista', faz: (origem) => onLista({ currentTarget: origem }) }, arte: <Turma /> }} />
    </>
  );
}
