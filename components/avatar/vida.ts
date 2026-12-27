import { alvo, pintura, type Estado, type Expressao, type Reacao, type Traco } from './expressoes';
import { criaTela, type Tela } from './tela';

// O movimento dos avatares vivos. Cada rosto tem molas que buscam um alvo. Há um laço só para a página inteira,
// que calcula apenas as cenas à vista e para sozinho quando nada se mexe ou a aba está oculta.

/** Um pedaço da página com gente: tem o seu mouse e só anima quando está à vista. */
export type Cena = { rato: [number, number] | null; naTela: boolean };
export type Rosto = {
  caixa: HTMLElement; cena: Cena; traco: Traco; jeito: Expressao; reacao: Reacao | null;
  /** coisa ou pessoa para onde olhar */ foco: (() => Element | null | undefined) | null;
  /** o mouse vem antes do foco */ mouseAntes: boolean;
  partes: Record<string, SVGElement[]>; x: Estado; v: Partial<Record<keyof Estado, number>>; palpebra: number; pisca: number; relogio?: ReturnType<typeof setTimeout>; tela?: Tela;
};

const rostos = new Set<Rosto>();
let quadro = 0, antes = 0, preferencia: MediaQueryList | undefined;
export const semMovimento = () => (preferencia ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;

const MOLA: Partial<Record<keyof Estado, [forca: number, freio: number]>> = { olhoX: [260, 30], olhoY: [260, 30], feliz: [300, 32], larg: [240, 26], cima: [240, 28], baixo: [240, 26] };

function olhaPara(r: Rosto, x: number, y: number): [number, number] {
  const c = r.caixa.getBoundingClientRect(), dx = x - c.left - c.width / 2, dy = y - c.top - c.height * 0.38, d = Math.hypot(dx, dy) || 1, f = d / (d + c.width * 0.9);
  return [(dx / d) * f * 1.15, (dy / d) * f * 1.15];
}
function alvoDe(r: Rosto): Estado {
  if (semMovimento()) return alvo({ ...r, foco: null, quieto: true });
  const mouse = r.cena.rato && olhaPara(r, ...r.cena.rato), b = !(r.mouseAntes && mouse) && r.foco?.()?.getBoundingClientRect();
  return alvo({ ...r, mouse, foco: b ? olhaPara(r, b.left + b.width / 2, b.top + b.height * 0.38) : null });
}
function pinta({ partes: p, x, traco, palpebra, tela }: Rosto) {
  const v = pintura(x, traco, palpebra);
  for (const nome of ['cabeca', 'feicoes', 'sobE', 'sobD', 'olhoE', 'olhoD', 'aberto', 'riso'] as const) p[nome]?.forEach((e) => e.setAttribute('transform', v[nome]));
  const ve = (nome: string, on: boolean) => p[nome]?.forEach((e) => { e.style.display = on ? '' : 'none'; });
  ve('aberto', !v.rindo); ve('cilio', !v.rindo); ve('riso', v.rindo); ve('brilho', v.brilho);
  p.boca?.forEach((e) => { e.setAttribute('d', v.boca); e.setAttribute('fill', v.dentes ? '#FFFFFF' : 'none'); });
  tela?.pinta(Object.values(v).join());
}

let emTela = false;
const comTela = (r: Rosto) => { r.tela?.solta(); r.tela = emTela ? criaTela(r.caixa) : undefined; if (emTela) pinta(r); };
/** Liga ou desliga a pintura em canvas de todos os avatares vivos da página (veja tela.ts). Quem liga também esconde o SVG. */
export function pintaEmTela(on: boolean) { if (on !== emTela) { emTela = on; rostos.forEach(comTela); } }

function passo(t: number) {
  const dt = Math.min(0.032, (t - antes) / 1000 || 0.016);
  antes = t;
  const vistos = [...rostos].filter((r) => r.cena.naTela), alvos = vistos.map(alvoDe); // mede tudo antes de desenhar
  let mexe = false;
  vistos.forEach((r, i) => {
    for (const c of Object.keys(alvos[i]) as (keyof Estado)[]) {
      const [forca, freio] = MOLA[c] ?? [120, 15], v0 = r.v[c] ?? 0, falta = alvos[i][c] - r.x[c], v = v0 + (falta * forca - v0 * freio) * dt;
      r.v[c] = v; r.x[c] += v * dt;
      if (Math.abs(v) > 0.02 || Math.abs(alvos[i][c] - r.x[c]) > 0.01) mexe = true;
    }
    if (r.pisca) { const q = (t - r.pisca) / 170; r.palpebra = q >= 1 ? 1 : Math.abs(1 - 2 * Math.max(0, q)); if (q >= 1) r.pisca = 0; mexe = true; }
    pinta(r);
  });
  quadro = mexe ? requestAnimationFrame(passo) : 0;
}

/** Chame quando algo mudou. Com movimento reduzido, a expressão nova aparece na hora. */
export function acorda() {
  if (semMovimento()) {
    cancelAnimationFrame(quadro); quadro = 0;
    rostos.forEach((r) => { r.x = alvoDe(r); r.v = {}; r.palpebra = 1; r.pisca = 0; pinta(r); });
  } else if (!quadro && !document.hidden) { antes = performance.now(); quadro = requestAnimationFrame(passo); }
}

/** Um empurrão: a cabeça sobe e gira, e a mola traz de volta. */
export function impulso(r: Rosto | null | undefined, sobe: number, giro: number) {
  if (!r || semMovimento()) return;
  r.v.sobe = (r.v.sobe ?? 0) + sobe; r.v.giro = (r.v.giro ?? 0) + giro;
  acorda();
}

const aoOcultar = () => { if (document.hidden) { cancelAnimationFrame(quadro); quadro = 0; } else acorda(); };

/** Dá vida ao desenho que já está em `caixa`. Devolve o rosto e a função que o desliga. */
export function liga(caixa: HTMLElement, dados: Pick<Rosto, 'cena' | 'traco' | 'jeito' | 'reacao' | 'foco' | 'mouseAntes'>): [Rosto, () => void] {
  const partes: Rosto['partes'] = {};
  caixa.querySelectorAll<SVGElement>('[data-p]').forEach((e) => (partes[e.dataset.p!] ??= []).push(e));
  const r: Rosto = { caixa, ...dados, partes, x: alvo({ jeito: dados.jeito, traco: dados.traco }), v: {}, palpebra: 1, pisca: 0 };
  if (!rostos.size) { semMovimento(); preferencia?.addEventListener('change', acorda); document.addEventListener('visibilitychange', aoOcultar); }
  rostos.add(r);
  if (emTela) comTela(r);
  // piscadas raras, cada pessoa no seu tempo
  const agenda = (espera: number) => { r.relogio = setTimeout(() => { if (r.cena.naTela && !document.hidden && !semMovimento()) { r.pisca = performance.now(); acorda(); } agenda(4000 + Math.random() * 7000); }, espera); };
  agenda(4000 + Math.random() * 11000);
  acorda();
  return [r, () => {
    clearTimeout(r.relogio); r.tela?.solta(); rostos.delete(r);
    if (!rostos.size) { cancelAnimationFrame(quadro); quadro = 0; preferencia?.removeEventListener('change', acorda); document.removeEventListener('visibilitychange', aoOcultar); }
  }];
}
