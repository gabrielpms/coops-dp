import { avatarSvg, type AvatarConfig } from './avatarSvg';
import { alvoDe, boca, emCamadas, jeitoDe, PARADO, PARTES, pinta, type Jeito, type Mov, type Pedido } from './gesto';

// Quem reage, quando e com que mola: só a área apontada, por mouse, foco de teclado ou toque.
// Há uma escuta e um laço só para a página. O laço para quando nada se mexe ou a aba está oculta.
// Quem está parado mostra o texto exato de avatarSvg: as camadas entram no começo do gesto e saem quando a mola assenta.
//
// Na tela: `data-reage` marca a área que dispara o gesto dos avatares `reage` dentro dela; `data-reage-pausa`, o pedaço da área em que o rosto volta ao repouso.
// Com mais de um avatar na área (a mesa do squad), todos olham, e sorri quem está mais perto do mouse; no teclado, o primeiro.

type Rosto = {
  el: HTMLElement; cfg: AvatarConfig; id: string; rotulo: string; tamanho: number; jeito: Jeito; area: Element;
  /** o svg em camadas, só durante o gesto */ svg: Element | null; partes: Record<string, Element[]>; x: Mov; v: Partial<Record<keyof Mov, number>>; ultima: Record<string, string>;
  centro: [number, number] | null;
};
const rostos = new Map<HTMLElement, Rosto>();
/** em camadas agora */
const vivos = new Set<Rosto>();

let rato: [number, number] | null = null, sobre: Element | null = null, foco: Element | null = null, toque: Element | null = null;
/** o mouse ou o foco está em `data-reage-pausa` */ let pausa = false;
let lado = 1, relogio: ReturnType<typeof setTimeout> | undefined, quadro = 0, antes = 0;
/** onde o mouse estava na última vez */ let ultimoX = -1, ultimoY = -1;
let preferencia: MediaQueryList | undefined;
const semMovimento = () => (preferencia ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
const ativa = () => toque ?? sobre ?? foco;

// força e freio, os mesmos de vida.ts
const MOLA: Partial<Record<keyof Mov, [forca: number, freio: number]>> = { olhoX: [260, 30], olhoY: [260, 30], riso: [240, 27] };
const CHAVES = ['giro', 'sobe', 'sobE', 'sobD', 'ang', 'olhoX', 'olhoY', 'viraX', 'viraY', 'riso'] as const;
const DURA_O_TOQUE = 800;

const dentroDe = (t: EventTarget | null, marca: string) => (t instanceof Element ? t.closest(marca) : null);
function centroDe(r: Rosto): [number, number] {
  if (!r.centro) { const b = r.el.getBoundingClientRect(); r.centro = [b.left + b.width / 2, b.top + b.height * 0.47]; }
  return r.centro;
}
const esqueceCentros = () => rostos.forEach((r) => { r.centro = null; });
function olhar(r: Rosto): [number, number] | null {
  if (!rato) return null;
  const [cx, cy] = centroDe(r), dx = rato[0] - cx, dy = rato[1] - cy, d = Math.hypot(dx, dy) || 1, f = d / (d + r.tamanho * 0.5);
  return [(dx / d) * f * 1.1, (dy / d) * f * 1.1];
}
/** Quem sorri entre os rostos da área ativa. */
function quemSorri(mesa: Rosto[]): Rosto | undefined {
  if (mesa.length < 2) return mesa[0];
  if (!rato) return mesa.reduce((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_PRECEDING ? b : a));
  const [x, y] = rato, dist = (r: Rosto) => { const [cx, cy] = centroDe(r); return Math.hypot(x - cx, y - cy); };
  return mesa.reduce((a, b) => (dist(b) < dist(a) ? b : a));
}

function monta(r: Rosto) {
  r.el.innerHTML = emCamadas(r.cfg, r.tamanho, r.id, r.rotulo);
  Object.assign(r, { svg: r.el.firstElementChild, partes: {}, ultima: {}, x: { ...PARADO }, v: {} });
  r.el.querySelectorAll('[data-g]').forEach((e) => (r.partes[e.getAttribute('data-g')!] ??= []).push(e));
  vivos.add(r);
}
function desmonta(r: Rosto) {
  // se o React já trocou o desenho (avatar novo), o que está na tela é o certo: não mexe
  if (r.svg && r.el.firstElementChild === r.svg) r.el.innerHTML = avatarSvg(r.cfg, r.tamanho, r.id, r.rotulo);
  r.svg = null; r.partes = {}; vivos.delete(r);
}
function desenha(r: Rosto) {
  const v = pinta(r.jeito, r.x);
  for (const nome of PARTES) {
    if (!r.partes[nome] || r.ultima[nome] === v[nome]) continue;
    r.ultima[nome] = v[nome]; r.partes[nome].forEach((e) => e.setAttribute('transform', v[nome]));
  }
  if (r.partes.boca && (r.x.riso > 0.001 || r.ultima.boca)) {
    const b = boca(r.cfg, r.x.riso);
    if (r.ultima.boca !== b) { r.ultima.boca = b; r.partes.boca[0].innerHTML = b; }
  }
}

function passo(t: number) {
  const dt = Math.min(0.032, (t - antes) / 1000 || 0.016), area = ativa(), mesa = pausa || !area ? [] : [...rostos.values()].filter((r) => r.area === area), sorri = quemSorri(mesa);
  antes = t;
  // mede tudo antes de desenhar
  const pedidos = [...new Set([...mesa, ...vivos])].map((r): [Rosto, Pedido] => {
    if (!mesa.includes(r)) return [r, { nivel: 'nada' }];
    const o = olhar(r);
    return [r, { nivel: r === sorri ? 'sorri' : o ? 'olha' : 'nada', olhar: o, lado }];
  });
  let mexe = false;
  for (const [r, q] of pedidos) {
    if (!r.svg) { if (q.nivel === 'nada') continue; monta(r); if (q.nivel === 'sorri') r.v.sobe = -16; } // um pulinho de "oi"
    const a = alvoDe(r.jeito, q);
    let meu = false;
    for (const c of CHAVES) {
      const [forca, freio] = MOLA[c] ?? [120, 15], v0 = r.v[c] ?? 0, v = v0 + ((a[c] - r.x[c]) * forca - v0 * freio) * dt;
      r.v[c] = v; r.x[c] += v * dt;
      if (Math.abs(v) > 0.04 || Math.abs(a[c] - r.x[c]) > 0.008) meu = true;
    }
    if (!meu && q.nivel === 'nada') { desmonta(r); continue; }
    desenha(r); mexe ||= meu;
  }
  quadro = mexe ? requestAnimationFrame(passo) : 0;
}
const para = () => { cancelAnimationFrame(quadro); quadro = 0; };
function acorda() {
  if (semMovimento()) { para(); [...vivos].forEach(desmonta); return; }
  if (quadro || document.hidden || !(vivos.size || ativa())) return;
  antes = performance.now(); quadro = requestAnimationFrame(passo);
}

/** O mouse ou o dedo está em `area`: para onde olhar e para que lado inclinar. */
function chega(area: Element | null, e: PointerEvent) {
  rato = [e.clientX, e.clientY];
  if (!area) return;
  esqueceCentros(); // a tela pode ter mudado desde a última vez
  const b = area.getBoundingClientRect(); lado = e.clientX < b.left + b.width / 2 ? -1 : 1;
}
function aponta(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return;
  const andou = e.clientX !== ultimoX || e.clientY !== ultimoY;
  ultimoX = e.clientX; ultimoY = e.clientY;
  if (foco && !andou) return; // a tela rolou sob um mouse parado: quem está no teclado continua
  const nova = dentroDe(e.target, '[data-reage]');
  rato = [e.clientX, e.clientY]; foco = null; pausa = !!dentroDe(e.target, '[data-reage-pausa]');
  if (nova !== sobre) { sobre = nova; chega(nova, e); }
  acorda();
}
function saiDaJanela() { rato = null; sobre = null; acorda(); }
function soltaToque() { clearTimeout(relogio); if (toque) { toque = null; rato = null; acorda(); } }
function toca(e: PointerEvent) {
  if (e.pointerType === 'mouse') return;
  clearTimeout(relogio); foco = null; sobre = null; rato = null; pausa = !!dentroDe(e.target, '[data-reage-pausa]');
  toque = dentroDe(e.target, '[data-reage]');
  if (toque) { chega(toque, e); relogio = setTimeout(soltaToque, DURA_O_TOQUE); }
  acorda();
}
function foca(e: FocusEvent) {
  const t = e.target;
  if (!(t instanceof Element) || !t.matches(':focus-visible')) return;
  foco = dentroDe(t, '[data-reage]'); pausa = !!dentroDe(t, '[data-reage-pausa]'); rato = null; sobre = null; lado = 1; acorda();
}
function desfoca() { foco = null; acorda(); }
function rola() { esqueceCentros(); acorda(); }
function aba() { if (document.hidden) para(); else acorda(); }

/** Uma escuta só para a página, ligada com o primeiro avatar e desligada com o último. */
let desligaEscuta: (() => void) | null = null;
function escuta() {
  const fim = new AbortController(), signal = fim.signal, leve = { passive: true, signal };
  document.addEventListener('pointermove', aponta, leve); document.addEventListener('pointerover', aponta, leve);
  document.documentElement.addEventListener('pointerleave', saiDaJanela, leve);
  document.addEventListener('pointerdown', toca, leve); document.addEventListener('pointercancel', soltaToque, leve); // cancel: era rolagem, não toque
  document.addEventListener('focusin', foca, leve); document.addEventListener('focusout', desfoca, leve);
  window.addEventListener('scroll', rola, { ...leve, capture: true }); window.addEventListener('resize', rola, leve);
  document.addEventListener('visibilitychange', aba, leve);
  semMovimento(); preferencia!.addEventListener('change', acorda, leve);
  return () => { fim.abort(); para(); clearTimeout(relogio); rato = sobre = foco = toque = null; pausa = false; };
}

/** Avisa o motor de que este avatar reage. Devolve como desligar: no meio do gesto, o desenho volta ao de sempre. */
export function liga(el: HTMLElement, cfg: AvatarConfig, tamanho: number, id: string, rotulo: string): () => void {
  const r: Rosto = { el, cfg, id, rotulo, tamanho, jeito: jeitoDe(cfg, tamanho), area: el.closest('[data-reage]') ?? el, svg: null, partes: {}, x: { ...PARADO }, v: {}, ultima: {}, centro: null };
  rostos.set(el, r); desligaEscuta ??= escuta();
  if (ativa() === r.area) acorda(); // o avatar mudou com o mouse em cima
  return () => {
    desmonta(r); rostos.delete(el);
    // ao trocar de avatar, o React desliga e liga na mesma volta: espera por ela antes de largar a escuta
    queueMicrotask(() => { if (!rostos.size && desligaEscuta) { desligaEscuta(); desligaEscuta = null; } });
  };
}
