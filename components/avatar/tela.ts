// O avatar vivo pintado em canvas. Só para quando o navegador recolore a página por conta própria (components/landing/tema.tsx): ele muda SVG, mas não o que é pintado direto no canvas.
// O SVG continua na página, escondido por quem usa, e segue sendo animado por vida.ts; aqui ele é copiado forma por forma, com Path2D. Desenhar o SVG como imagem no canvas não serve: sai recolorido.

// O canvas passa do círculo para caber o cabelo durante um salto: 10% de cada lado, 20% em cima. Medidas no viewBox do avatar (0 a 100).
// Densidade entre 2 e 3: nítido em tela comum, sem pesar no celular.
const LADO = 120, FORA_X = 10, FORA_Y = 20, DENSIDADE = 3;
export type Tela = { /** redesenha se `rosto` (o texto que resume a expressão) mudou */ pinta: (rosto: string) => void; solta: () => void };

const formas = new WeakMap<Element, { d: string; p: Path2D }>();
function forma(e: SVGElement): Path2D | null {
  const v = (n: string) => Number(e.getAttribute(n)) || 0, d = e.tagName === 'path' ? e.getAttribute('d') ?? '' : '', pronta = formas.get(e);
  if (pronta?.d === d) return pronta.p; // só a boca muda de forma
  const p = new Path2D(d);
  if (e.tagName === 'circle') p.arc(v('cx'), v('cy'), v('r'), 0, 2 * Math.PI);
  else if (e.tagName === 'ellipse') p.ellipse(v('cx'), v('cy'), v('rx'), v('ry'), 0, 0, 2 * Math.PI);
  else if (e.tagName === 'rect') p.roundRect(v('x'), v('y'), v('width'), v('height'), v('rx'));
  else if (e.tagName !== 'path') return null;
  formas.set(e, { d, p });
  return p;
}

function desenha(e: SVGElement, g: CanvasRenderingContext2D, escala: string, cheio: string, traco: string) {
  const a = (n: string) => e.getAttribute(n);
  if (e.tagName === 'defs' || a('display') === 'none' || e.style.display === 'none') return;
  g.save();
  const recorte = a('clip-path')?.match(/#([^)"]+)/)?.[1];
  if (recorte) g.clip(new Path2D(e.ownerSVGElement!.getElementById(recorte).firstElementChild!.getAttribute('d')!));
  if (e.style.transform) { const m = new DOMMatrix(e.style.transform.replace(/var\([^)]*\)/, escala)); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); }
  const giros = (e as SVGGraphicsElement).transform.baseVal;
  for (let i = 0; i < giros.numberOfItems; i++) { const m = giros.getItem(i).matrix; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); }
  cheio = a('fill') ?? cheio; traco = a('stroke') ?? traco;
  if (a('stroke-width')) g.lineWidth = Number(a('stroke-width'));
  if (a('stroke-linecap')) g.lineCap = a('stroke-linecap') as CanvasLineCap;
  if (a('stroke-linejoin')) g.lineJoin = a('stroke-linejoin') as CanvasLineJoin;
  if (a('opacity')) g.globalAlpha *= Number(a('opacity'));
  const p = forma(e);
  if (p && cheio !== 'none') { g.fillStyle = cheio; g.fill(p); }
  if (p && traco !== 'none') { g.strokeStyle = traco; g.stroke(p); }
  for (const f of e.children) desenha(f as SVGElement, g, escala, cheio, traco);
  g.restore();
}

/** Põe um canvas sobre o SVG de `caixa`, que precisa ser o bloco de referência (position). */
export function criaTela(caixa: HTMLElement): Tela {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, svg = caixa.querySelector('svg')!;
  c.style.cssText = `position:absolute;left:${-FORA_X}%;top:${-FORA_Y}%;width:${LADO}%;height:${LADO}%;pointer-events:none`;
  c.width = c.height = 0;
  caixa.append(c);
  const escala = getComputedStyle(caixa).getPropertyValue('--avatar-escala').trim() || '1.24';
  let atual = '', espera: ReturnType<typeof setTimeout> | undefined;
  const redesenha = () => {
    if (!c.width) return;
    const k = c.width / LADO;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, FORA_X * k, FORA_Y * k);
    desenha(svg, g, escala, 'black', 'none');
  };
  const mede = () => {
    const lado = Math.round(caixa.offsetWidth * (LADO / 100) * Math.min(DENSIDADE, Math.max(2, devicePixelRatio || 1)));
    if (lado && lado !== c.width) { c.width = c.height = lado; redesenha(); }
  };
  // enquanto o círculo cresce ou encolhe, o desenho pronto só estica; ele é refeito quando para
  const ob = new ResizeObserver(() => { clearTimeout(espera); if (c.width) espera = setTimeout(mede, 120); else mede(); });
  mede(); ob.observe(caixa);
  return {
    pinta: (rosto) => { if (rosto !== atual) { atual = rosto; redesenha(); } },
    solta: () => { clearTimeout(espera); ob.disconnect(); c.remove(); },
  };
}
