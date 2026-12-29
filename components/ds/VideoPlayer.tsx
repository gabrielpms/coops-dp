'use client';
import { useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import '@/styles/video.css';
import { dentro, falado, relogio, type Cena } from '../video/tempo';
import { VideoClose, VideoFullscreen, VideoMuted, VideoPause, VideoPlay, VideoSound, VideoStart, VideoText } from './icons/VideoIcons';

export type VideoPlayerHandle = {
  /** Abre e toca. Chame dentro do clique, para o navegador deixar tocar com som. O foco volta a `origem` ao fechar. */
  abre: (origem: HTMLElement) => void;
};
type Props = {
  ref?: Ref<VideoPlayerHandle>;
  /** Endereço do vídeo e da imagem que aparece enquanto ele carrega. Nada disso é pedido antes de abrir. */
  src: string; capa: string;
  titulo: string; /** Ao lado do título, em telas largas. */ nota?: string;
  /** Em segundos. */
  duracao: number; /** Onde começa; acima de zero, a barra ganha "Ver do início". */ inicio?: number;
  /** A partir daqui, um clique na imagem já mostra o fim: é onde o vídeo desenha botões que não funcionam. */
  final?: number;
  cenas: readonly Cena[];
  fim: { titulo: ReactNode; /** O próximo passo. O tocador fecha antes de chamar. */ acao?: { texto: string; faz: (origem: HTMLElement) => void }; arte?: ReactNode };
};

/** Espera antes de avisar que está carregando, e sem nenhum avanço antes de desistir, em ms. */
const AVISO = 400, PACIENCIA = 20000;
const SOBE = 'cubic-bezier(.2,.8,.2,1)';
type VideoDoIphone = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitExitFullscreen?: () => void };
const foca = (el: HTMLElement | null | undefined, opcoes: FocusOptions & { focusVisible?: boolean } = {}) => el?.focus(opcoes);
const anima = (el: Element | null, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) => (el && !matchMedia('(prefers-reduced-motion: reduce)').matches ? el.animate(quadros, opcoes) : undefined);

/** Tocador de vídeo em uma carta escura, por cima da página. Desenho e comportamento em docs/iniciativas/landing-video/. A aparência mora em styles/video.css. */
export function VideoPlayer({ ref, src, capa, titulo, nota, duracao, inicio = 0, final = Infinity, cenas, fim }: Props) {
  const [aberto, setAberto] = useState(false);
  const [parado, setParado] = useState(true);
  const [mudo, setMudo] = useState(false);
  const [cheia, setCheia] = useState(false);
  const [lento, setLento] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [acabou, setAcabou] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [tempo, setTempo] = useState({ em: 0, baixado: 0 });
  const dialogo = useRef<HTMLDialogElement>(null), mesa = useRef<HTMLDivElement>(null), video = useRef<VideoDoIphone>(null);
  const botao = useRef<HTMLButtonElement>(null), texto = useRef<HTMLDivElement>(null), idTexto = useId();
  /** o que não aparece na tela: quem abriu, o ponto do vídeo (vale mesmo sem ele carregado) e os relógios */
  const m = useRef({ origem: null as HTMLElement | null, onde: 0, tocava: false, saindo: false, fora: false, abriu: 0, aviso: 0, desiste: 0, quieta: 0 }).current;

  // ---------- carregar: o aviso só aparece se demorar; sem avanço por 20 segundos, vira falha
  const desisteDepois = () => { clearTimeout(m.desiste); m.desiste = window.setTimeout(falha, PACIENCIA); };
  const espera = () => { clearTimeout(m.aviso); m.aviso = window.setTimeout(() => setLento(true), AVISO); desisteDepois(); };
  const chegou = () => { clearTimeout(m.aviso); clearTimeout(m.desiste); m.desiste = 0; setLento(false); };
  /** Para de baixar. */
  const larga = () => { const v = video.current; if (!v) return; v.pause(); v.removeAttribute('src'); v.load(); };
  function falha() {
    if (!m.origem) return;
    chegou(); larga();
    flushSync(() => { setFalhou(true); setParado(true); }); // sem endereço, o vídeo não avisa que parou
    if (!texto.current) foca(dialogo.current?.querySelector<HTMLElement>('.falhou .btn'));
  }
  const toca = () => {
    const v = video.current!;
    if (v.readyState < 3) espera();
    // o navegador não deixou tocar: fica pausado, com o botão em foco
    v.play().catch((e: Error) => { if (e.name === 'NotAllowedError' && m.origem) { chegou(); foca(botao.current); } });
  };
  const carrega = (em: number) => {
    const v = video.current!;
    m.onde = em; setFalhou(false); setAcabou(false); pinta();
    v.src = src + (em ? `#t=${em}` : ''); v.currentTime = em; toca();
  };

  // ---------- andar no vídeo
  const pinta = () => {
    const v = video.current; if (!v) return;
    let baixado = m.onde; const b = v.buffered;
    for (let i = 0; i < b.length; i++) if (b.start(i) <= m.onde + 0.3) baixado = Math.max(baixado, b.end(i));
    setTempo({ em: v.ended ? duracao : m.onde, baixado });
  };
  const vai = (t: number) => { const v = video.current!; m.onde = dentro(t, duracao); setAcabou(false); if (v.hasAttribute('src')) v.currentTime = m.onde; pinta(); };
  const tocaDe = (t: number) => { if (falhou) carrega(t); else { vai(t); toca(); } };
  const alterna = () => {
    if (acabou) tocaDe(inicio);
    else if (falhou) carrega(m.onde);
    else if (video.current!.paused) toca(); else video.current!.pause();
  };
  const termina = () => {
    video.current!.pause(); chegou();
    if (texto.current) return;
    if (!document.fullscreenElement) video.current!.webkitExitFullscreen?.(); // no iPhone, a tela cheia é do sistema e esconderia o fim
    flushSync(() => setAcabou(true));
    foca(dialogo.current?.querySelector<HTMLElement>('.final .btn'), { focusVisible: false });
  };
  const le = (sim: boolean) => {
    if (sim) { m.tocava = !video.current!.paused; video.current!.pause(); chegou(); }
    flushSync(() => setLendo(sim));
    if (sim) foca(texto.current, { preventScroll: true });
  };
  const saiDoTexto = () => { if (lendo) le(false); };

  // ---------- abrir e fechar: a carta cresce a partir de quem foi clicado e volta para lá
  const voa = (volta: boolean) => {
    const a = m.origem!.getBoundingClientRect(), z = mesa.current!.getBoundingClientRect();
    const longe = { transform: `translate(${a.left + a.width / 2 - z.left - z.width / 2}px,${a.top + a.height / 2 - z.top - z.height / 2}px) scale(${a.width / z.width}) rotate(-3deg)`, opacity: 0.2 }, perto = { transform: 'none', opacity: 1 };
    anima(dialogo.current, [{ opacity: volta ? 1 : 0 }, { opacity: volta ? 0 : 1 }], { duration: volta ? 240 : 160, pseudoElement: '::backdrop' });
    return anima(mesa.current, volta ? [perto, { opacity: 1, offset: 0.55 }, longe] : [longe, { opacity: 1, offset: 0.45 }, perto], { duration: volta ? 240 : 460, easing: volta ? 'ease-in' : SOBE });
  };
  /** O segundo clique de um clique duplo na chamada cai no tocador, e não pode pausar nem fechar. */
  const cliqueDuplo = () => performance.now() - m.abriu < 500;
  const abre = (origem: HTMLElement) => {
    if (m.origem) return;
    m.origem = origem; m.abriu = performance.now();
    flushSync(() => { setAberto(true); setParado(true); setMudo(false); setFalhou(false); setAcabou(false); setLendo(false); });
    document.documentElement.style.overflow = 'hidden';
    dialogo.current!.showModal(); foca(botao.current, { focusVisible: false });
    void voa(false); carrega(inicio);
  };
  /** Fecha sem animação e devolve quem abriu. */
  const limpa = () => {
    const { origem } = m; if (!origem) return null;
    m.origem = null; chegou(); clearTimeout(m.quieta); larga();
    document.documentElement.style.overflow = '';
    if (dialogo.current?.open) dialogo.current.close();
    setAberto(false); foca(origem, { preventScroll: true });
    return origem;
  };
  const fecha = async () => {
    if (m.saindo || !m.origem) return;
    m.saindo = true; video.current!.pause();
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    if (m.origem) await voa(true)?.finished.catch(() => {});
    m.saindo = false; limpa();
  };
  useImperativeHandle(ref, () => ({ abre }));
  // sair da página com o vídeo aberto
  useEffect(() => () => { if (m.origem) limpa(); }, []);

  // ---------- tela cheia: os controles somem quando o mouse para
  const trocaCheia = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    const el: { requestFullscreen?: () => Promise<void> } = mesa.current!;
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {}); else video.current!.webkitEnterFullscreen?.(); // no iPhone, só o vídeo vai para a tela cheia
  };
  useEffect(() => {
    if (!aberto) return;
    const troca = () => setCheia(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', troca);
    return () => { document.removeEventListener('fullscreenchange', troca); setCheia(false); };
  }, [aberto]);
  const acorda = () => {
    const el = mesa.current!; el.classList.remove('quieta'); clearTimeout(m.quieta);
    m.quieta = window.setTimeout(() => { if (!video.current?.paused) el.classList.add('quieta'); }, 2500);
  };

  /** Espaço pausa e as setas andam 5 segundos, a não ser que o foco esteja num botão ou no que cobre o vídeo. */
  const tecla = (e: KeyboardEvent) => {
    acorda();
    const alvo = e.target as Element; if (alvo.closest('.por-cima') || e.altKey || e.ctrlKey || e.metaKey) return;
    const passo = ({ ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 } as Record<string, number>)[e.key];
    if (passo) vai(m.onde + passo);
    else if (e.key === 'Home') vai(0);
    else if (e.key === 'End') vai(duracao);
    else if (e.key === ' ' && !alvo.closest('button')) { saiDoTexto(); alterna(); }
    else return;
    e.preventDefault();
  };

  return (
    <dialog ref={dialogo} className="tocador" aria-label={`Vídeo: ${titulo}`} onCancel={(e) => { e.preventDefault(); void fecha(); }} onClose={() => limpa()} onKeyDown={tecla}
      // só fecha se o toque também começou fora: soltar ali a barra de avanço não conta
      onPointerDown={(e) => { m.fora = e.target === e.currentTarget; acorda(); }} onPointerMove={acorda} onClick={(e) => { if (e.target === e.currentTarget && m.fora && !cliqueDuplo()) void fecha(); }}>
      {aberto && (
        <div className="mesa-video" ref={mesa}>
          <div className="cabo"><b>{titulo}</b>{nota && <span>{nota}</span>}<button className="tec" type="button" aria-label="Fechar vídeo" onClick={() => void fecha()}><VideoClose /></button></div>
          <div className={`tela${falhou || acabou || lendo ? ' alta' : ''}`}>
            <video ref={video} preload="none" playsInline tabIndex={-1} poster={capa} aria-label={`${titulo}. O botão Em texto descreve cada cena.`}
              onLoadedMetadata={(e) => { const v = e.currentTarget; if (Math.abs(v.currentTime - m.onde) > 0.6) v.currentTime = m.onde; }}
              onPlay={() => setParado(false)} onPause={() => setParado(true)} onVolumeChange={(e) => setMudo(e.currentTarget.muted)}
              onPlaying={chegou} onWaiting={(e) => { if (!e.currentTarget.paused) espera(); }} onSeeked={(e) => { if (e.currentTarget.paused) chegou(); }}
              onProgress={() => { if (m.desiste) desisteDepois(); pinta(); }} onTimeUpdate={(e) => { if (e.currentTarget.currentTime) m.onde = e.currentTarget.currentTime; pinta(); }}
              onEnded={termina} onError={(e) => { if (e.currentTarget.hasAttribute('src')) falha(); }}
              onClick={(e) => { if (!cliqueDuplo()) (e.currentTarget.currentTime >= final ? termina : alterna)(); }} />
            <p className="recado" role="status" hidden={!lento}>Carregando o vídeo<i /></p>
            {falhou && (
              <div className="por-cima falhou" role="alert"><p className="forte">O vídeo não carregou.</p><p>Confira a conexão e tente de novo.</p>
                <div className="acoes"><button className="btn" type="button" onClick={() => { carrega(m.onde); foca(botao.current); }}><span>Tentar de novo</span></button><button className="btn sec" type="button" onClick={() => le(true)}><span>Ler em texto</span></button></div>
              </div>
            )}
            {acabou && (
              <div className="por-cima final"><h2>{fim.titulo}</h2>
                <div className="acoes">
                  {fim.acao && <button className="btn" type="button" onClick={() => { const origem = limpa(); if (origem) fim.acao!.faz(origem); }}><span>{fim.acao.texto}</span></button>}
                  <button className={`btn${fim.acao ? ' sec' : ''}`} type="button" onClick={() => { tocaDe(inicio); foca(botao.current); }}><span>Ver de novo</span></button>
                </div>
                {fim.arte}
              </div>
            )}
            {lendo && (
              <div className="por-cima texto-video" id={idTexto} ref={texto} tabIndex={-1} role="region" aria-label="O que aparece no vídeo"><div>
                <h3>O que aparece no vídeo</h3>
                <ol>{cenas.map((c) => <li key={c.em}><button type="button" onClick={() => { le(false); tocaDe(c.em); foca(botao.current); }}><time>{relogio(c.em)}</time><span><b>{c.diz}</b><span>{c.mostra}</span></span></button></li>)}</ol>
              </div></div>
            )}
          </div>
          <div className="barra-video">
            <div className="grupo">
              <button className="tec" type="button" ref={botao} aria-label={parado ? 'Tocar' : 'Pausar'} onClick={() => { saiDoTexto(); alterna(); }}>{parado ? <VideoPlay /> : <VideoPause />}</button>
              {inicio > 0 && <button className="tec" type="button" aria-label="Ver do início" onClick={() => { saiDoTexto(); tocaDe(0); }}><VideoStart /><span>Ver do início</span></button>}
            </div>
            <div className="avanco" style={{ '--p': tempo.em / duracao, '--b': Math.min(1, tempo.baixado / duracao) } as CSSProperties}>
              <i /><i className="baixado" /><i className="feito" /><i className="pega" />
              <input type="range" min={0} max={duracao} step={0.1} value={tempo.em} autoComplete="off" aria-label="Posição no vídeo" aria-valuetext={`${falado(tempo.em)} de ${falado(Math.round(duracao))}`} onChange={(e) => vai(Number(e.target.value))} />
            </div>
            <span className="tempo"><b>{relogio(tempo.em === duracao ? Math.round(duracao) : tempo.em)}</b> / {relogio(Math.round(duracao))}</span>
            <div className="grupo">
              <button className="tec" type="button" aria-expanded={lendo} aria-controls={lendo ? idTexto : undefined} aria-label="Em texto" onClick={() => { le(!lendo); if (lendo && m.tocava) toca(); }}><VideoText /><span>Em texto</span></button>
              <button className="tec" type="button" aria-label={mudo ? 'Ligar o som' : 'Tirar o som'} onClick={() => { video.current!.muted = !video.current!.muted; }}>{mudo ? <VideoMuted /> : <VideoSound />}</button>
              {('requestFullscreen' in Element.prototype || 'webkitEnterFullscreen' in HTMLVideoElement.prototype) && <button className="tec" type="button" aria-label={cheia ? 'Sair da tela cheia' : 'Tela cheia'} onClick={trocaCheia}><VideoFullscreen /></button>}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
