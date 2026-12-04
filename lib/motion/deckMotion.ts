/**
 * Coops · Motion · Carta nova no deck (porte em TS do pacote coops-motion-deck, Web Animations API).
 *
 * 1. "O deck nasce"    – primeira carta de um deck vazio
 * 2. "Entra na frente" – carta nova num deck que já tem cartas / num grid de cartas
 * 3. "O deck volta"    – voltar do deck para a lista de decks
 *
 * Diferenças para o pacote original: as cartas são achadas por `data-card-id` (a nova carta não precisa
 * estar na posição 0 e o deslize das outras é calculado por id, não por índice).
 * Tudo o que anima é transform/opacity/posição de um clone fixo; os elementos temporários saem do body sozinhos.
 */

export const TIMING = {
  flight: 760, flightBirth: 780, lift: -160, liftBirth: -180,
  shift: 520, shiftStagger: 60, faceSwap: 300, squash: 420, ticks: 520,
  newHighlight: 4000, backFlight: 580, ringOnList: 2000, numberRoll: 450, backTTL: 120000,
} as const;

const EASE = { out: 'cubic-bezier(.22,1,.36,1)', spring: 'cubic-bezier(.34,1.56,.64,1)', inout: 'cubic-bezier(.65,0,.25,1)', flight: 'cubic-bezier(.45,0,.2,1)' };
const ID = 'data-card-id';

export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const afterPaint = () => new Promise<void>((r) => setTimeout(() => requestAnimationFrame(() => r()), 60));

/** A carta de verdade dentro do elemento com `data-card-id` (ex.: a frente de uma pilha). Sem `data-card-face`, é o próprio elemento. */
const faceOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-card-face]') ?? el;
const cardsOf = (grid: Element) => [...grid.querySelectorAll<HTMLElement>(`[${ID}]`)];

/** Traços de impacto em contorno (sem confete). */
export function impactTicks(rect: DOMRect, { atTop = false, color = 'var(--paper)' } = {}) {
  const y = atTop ? rect.top + 6 : rect.top + rect.height - 4;
  const [a1, a2, a3] = atTop ? [0.36, 0.5, 0.62] : [0.42, 0.56, 0.68];
  [-160, -125, -55, -20].forEach((a) => {
    const t = document.createElement('i');
    t.style.cssText = `position:fixed;z-index:9001;pointer-events:none;width:16px;height:2px;border-radius:2px;background:${color};transform-origin:0 50%;left:${rect.left + rect.width / 2}px;top:${y}px`;
    document.body.appendChild(t);
    t.animate([
      { transform: `rotate(${a}deg) translateX(${rect.width * a1}px) scaleX(0)`, opacity: 1 },
      { transform: `rotate(${a}deg) translateX(${rect.width * a2}px) scaleX(1)`, opacity: 1, offset: 0.5 },
      { transform: `rotate(${a}deg) translateX(${rect.width * a3}px) scaleX(.2)`, opacity: 0 },
    ], { duration: TIMING.ticks, easing: 'ease-out', fill: 'forwards' }).onfinish = () => t.remove();
  });
}

export function squash(el: HTMLElement) {
  return el.animate([
    { transform: 'none' }, { transform: 'scale(1.04,.94) translateY(6px)', offset: 0.35 }, { transform: 'scale(.98,1.03)', offset: 0.7 }, { transform: 'none' },
  ], { duration: TIMING.squash, easing: 'ease-out' });
}

/** Anel menta + selo "NOVA" por `ms`. Idempotente. */
export function markNew(host: HTMLElement | null, ms: number = TIMING.newHighlight, label = 'NOVA') {
  const el = host ? faceOf(host) : null;
  if (!el || el.querySelector(':scope > .coops-newtag')) return;
  el.classList.add('coops-ringed-card');
  const tag = document.createElement('span');
  tag.className = 'coops-newtag';
  tag.setAttribute('aria-hidden', 'true');
  tag.textContent = label;
  el.appendChild(tag);
  setTimeout(() => {
    el.classList.remove('coops-ringed-card');
    tag.style.opacity = '0'; tag.style.transform = 'translateY(-6px)';
    setTimeout(() => tag.remove(), 500);
  }, ms);
}

export function bumpStats(els?: Iterable<Element> | ArrayLike<Element> | null) {
  Array.from(els ?? []).forEach((e, i) => e.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 420, delay: i * 60, easing: EASE.spring }));
}

export type BannerEls = { icon?: Element | null; layer1?: Element | null; subtitle?: Element | null; stats?: Iterable<Element> | ArrayLike<Element> | null };

/** "O deck nasce": o ícone do banner pula e a 1ª camada da pilha aparece. */
export function deckBirth({ icon, layer1, subtitle }: BannerEls = {}) {
  icon?.animate([{ transform: 'none' }, { transform: 'scale(1.1) rotate(-4deg)' }, { transform: 'none' }], { duration: 520, easing: EASE.spring });
  layer1?.animate([{ transform: 'none', opacity: 0 }, { transform: 'rotate(3deg) translate(3px,-3px)', opacity: 1 }], { duration: 520, delay: 120, easing: EASE.spring, fill: 'backwards' });
  subtitle?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420 });
}

/* ------------------------------------------------------------------ */
/* 1 + 2 · carta entrando                                              */
/* ------------------------------------------------------------------ */

export type Snap = { from: DOMRect | null; bg: string; old: Map<string, DOMRect>; empty: boolean };

/**
 * Chame ANTES de fechar a sheet / mudar o estado. `sheetCard` é a carta de resumo do deck de perguntas
 * (`[data-deck-summary]`); sem ela o efeito vira um fade simples com anel e selo.
 */
export function captureOrigin({ sheetCard, grid }: { sheetCard?: Element | null; grid?: Element | null }): Snap {
  const cards = grid ? cardsOf(grid) : [];
  return {
    from: sheetCard ? sheetCard.getBoundingClientRect() : null,
    bg: sheetCard ? getComputedStyle(sheetCard).backgroundColor : 'var(--paper)',
    old: new Map(cards.map((c) => [c.getAttribute(ID) as string, c.getBoundingClientRect()])),
    empty: cards.length === 0,
  };
}

/**
 * Depois que a nova carta já está no grid (use afterPaint()). `newId` é o `data-card-id` dela.
 * As demais cartas deslizam da posição antiga para a nova (FLIP, por id); a nova voa em arco e pousa.
 */
export function playCardEnter(snap: Snap, { grid, newId, banner, onLand }: { grid: Element | null; newId: string; banner?: BannerEls | (() => BannerEls); onLand?: () => void }): Promise<void> {
  return new Promise((resolve) => {
    const target = grid ? cardsOf(grid).find((c) => c.getAttribute(ID) === newId) : null;
    if (!grid || !target) return resolve();

    const land = () => {
      markNew(target);
      const els = () => (typeof banner === 'function' ? banner() : banner) ?? {};
      bumpStats(els().stats);
      onLand?.(); // o componente troca o estado do banner (contorno sólido, camadas, subtítulo)...
      // ...e só depois do render o nascimento do deck anima os elementos que acabaram de aparecer
      if (snap.empty) requestAnimationFrame(() => requestAnimationFrame(() => deckBirth(els())));
      resolve();
    };

    if (prefersReducedMotion() || !snap.from) {
      target.style.visibility = '';
      target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      return land();
    }

    target.style.visibility = 'hidden';
    let i = 0;
    for (const c of cardsOf(grid)) {
      if (c === target) continue;
      const o = snap.old.get(c.getAttribute(ID) as string);
      if (!o) continue;
      const n = c.getBoundingClientRect();
      if (Math.abs(o.left - n.left) < 1 && Math.abs(o.top - n.top) < 1) continue;
      c.animate([{ transform: `translate(${o.left - n.left}px,${o.top - n.top}px)` }, { transform: 'none' }], { duration: TIMING.shift, delay: i++ * TIMING.shiftStagger, easing: EASE.out, fill: 'backwards' });
    }

    const face0 = faceOf(target);
    const to = face0.getBoundingClientRect();
    const cs = getComputedStyle(face0);
    const radius = cs.borderRadius && cs.borderRadius !== '0px' ? cs.borderRadius : '22px';
    const fr = snap.from;
    const f = document.createElement('div');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `position:fixed;z-index:9000;pointer-events:none;overflow:hidden;border-radius:26px;border:2px solid var(--ink-900);box-shadow:0 30px 60px rgba(0,0,0,.6);left:${fr.left}px;top:${fr.top}px;width:${fr.width}px;height:${fr.height}px;background:${snap.bg};color:var(--ink-900);font-family:${cs.fontFamily}`;
    const face = face0.cloneNode(true) as HTMLElement;
    face.removeAttribute(ID);
    face.querySelectorAll('.coops-newtag').forEach((n) => n.remove());
    face.style.cssText += ';visibility:visible;position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0;box-shadow:none;transform:none;opacity:0;margin:0;animation:none';
    f.appendChild(face);
    document.body.appendChild(f);
    face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TIMING.faceSwap, delay: 160, fill: 'forwards' });

    const lift = snap.empty ? TIMING.liftBirth : TIMING.lift;
    const mx = fr.left + (to.left - fr.left) * 0.45;
    const my = fr.top + (to.top - fr.top) * 0.45 + lift;
    f.animate([
      { left: `${fr.left}px`, top: `${fr.top}px`, width: `${fr.width}px`, height: `${fr.height}px`, transform: 'rotate(0)' },
      { left: `${mx}px`, top: `${my}px`, width: `${(fr.width + to.width) / 2}px`, height: `${(fr.height + to.height) / 2}px`, transform: 'rotate(-9deg)', offset: 0.45, easing: 'cubic-bezier(.3,0,.5,1)' },
      { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, transform: 'rotate(0)', borderRadius: radius },
    ], { duration: snap.empty ? TIMING.flightBirth : TIMING.flight, easing: EASE.flight, fill: 'forwards' }).onfinish = () => {
      target.style.visibility = '';
      f.remove();
      impactTicks(to);
      squash(face0);
      land();
    };
  });
}

/** Ao abrir um deck que tinha cartas novas: as N mais recentes ganham anel e NOVA. */
export function highlightUnseen(grid: Element | null, ids: string[]) {
  if (!grid) return;
  const set = new Set(ids);
  cardsOf(grid).filter((c) => set.has(c.getAttribute(ID) as string)).forEach((c) => markNew(c));
}

/* ------------------------------------------------------------------ */
/* 3 · voltar para a lista de decks                                    */
/* ------------------------------------------------------------------ */

const RETURN_KEY = 'coops:deckReturn';
export type DeckReturn = { squadId: string; deckId: string; at: number; r: { left: number; top: number; width: number; height: number }; bg: string };

export function rememberReturn({ bannerEl, squadId, deckId }: { bannerEl: Element | null; squadId: string; deckId: string }) {
  if (!bannerEl) return;
  const r = bannerEl.getBoundingClientRect();
  try { sessionStorage.setItem(RETURN_KEY, JSON.stringify({ squadId, deckId, at: Date.now(), r: { left: r.left, top: r.top, width: r.width, height: r.height }, bg: getComputedStyle(bannerEl).backgroundColor })); } catch { /* sem storage: a lista mostra só selo e número */ }
}

export function consumeReturn(): DeckReturn | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(RETURN_KEY) || 'null') as DeckReturn | null;
    sessionStorage.removeItem(RETURN_KEY);
    if (!v || Date.now() - v.at > TIMING.backTTL) return null;
    return v;
  } catch { return null; }
}

function rollNumber(el: HTMLElement, from: string, to: string) {
  const h = el.offsetHeight || 44;
  Object.assign(el.style, { display: 'inline-block', overflow: 'hidden', height: `${h}px`, verticalAlign: 'top' });
  el.innerHTML = `<span style="display:block">${from}</span><span style="display:block">${to}</span>`;
  const o: KeyframeAnimationOptions = { duration: TIMING.numberRoll, easing: EASE.inout, fill: 'forwards' };
  (el.children[0] as HTMLElement).animate([{ transform: 'none' }, { transform: `translateY(-${h}px)` }], o);
  (el.children[1] as HTMLElement).animate([{ transform: 'none' }, { transform: `translateY(-${h}px)` }], o).onfinish = () => { el.textContent = to; el.style.height = ''; el.style.overflow = ''; };
}

export function showNewBadge(pileEl: HTMLElement, { count, latestTitle, frontEl }: { count: number; latestTitle?: string; frontEl?: Element | null }) {
  if (!count || pileEl.querySelector('.coops-nbadge')) return;
  const b = document.createElement('span');
  b.className = 'coops-nbadge';
  b.setAttribute('aria-hidden', 'true');
  b.innerHTML = `<i></i>${count}${count > 1 ? ' NOVAS' : ' NOVA'}`;
  pileEl.appendChild(b);
  if (!prefersReducedMotion()) b.animate([{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(4deg)', offset: 0.7 }, { transform: 'none' }], { duration: 450, easing: EASE.spring });
  const pk = document.createElement('span');
  pk.className = 'coops-peek';
  pk.setAttribute('aria-hidden', 'true');
  pk.style.background = frontEl ? getComputedStyle(frontEl).backgroundColor : 'var(--paper)';
  const label = document.createElement('span');
  label.textContent = count > 1 ? 'MAIS RECENTE' : 'CARTA NOVA';
  pk.append(label, document.createTextNode(latestTitle || ''));
  pileEl.insertBefore(pk, pileEl.firstChild);
}

export type PileArgs = {
  pileEl: HTMLElement; frontEl: HTMLElement; backLayerEl?: Element | null; countEl?: HTMLElement | null;
  squadId: string; deckId: string; total: number; unseen?: { count: number; latestTitle?: string } | null;
  back: DeckReturn | null; siblings?: Element[];
};

/** Na montagem da lista de decks, para cada pilha. */
export function playDeckReturn({ pileEl, frontEl, backLayerEl, countEl, squadId, deckId, total, unseen, back, siblings = [] }: PileArgs) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const n = unseen?.count || 0;
  const isBack = !!(n && back && back.squadId === squadId && back.deckId === deckId && !prefersReducedMotion());

  if (!isBack) {
    if (n) showNewBadge(pileEl, { count: n, latestTitle: unseen?.latestTitle, frontEl });
    return;
  }
  if (countEl) countEl.textContent = pad(Math.max(0, total - n));
  const r = frontEl.getBoundingClientRect();
  const fr = back!.r;
  pileEl.style.visibility = 'hidden';
  siblings.forEach((o, i) => o.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 + i * 50, fill: 'backwards', easing: EASE.out }));

  const f = document.createElement('div');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = `position:fixed;z-index:9000;pointer-events:none;border:2px solid var(--ink-900);box-shadow:0 30px 60px rgba(0,0,0,.6);background:${back!.bg};left:${fr.left}px;top:${fr.top}px;width:${fr.width}px;height:${fr.height}px;border-radius:28px`;
  document.body.appendChild(f);
  f.animate([
    { left: `${fr.left}px`, top: `${fr.top}px`, width: `${fr.width}px`, height: `${fr.height}px`, borderRadius: '28px' },
    { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: '22px' },
  ], { duration: TIMING.backFlight, easing: EASE.inout, fill: 'forwards' }).onfinish = () => {
    pileEl.style.visibility = '';
    f.remove();
    backLayerEl?.animate([{ transform: 'rotate(5deg) translate(-16px,12px)' }, { transform: 'rotate(5deg)' }], { duration: 480, easing: EASE.spring });
    frontEl.animate([{ transform: 'none' }, { transform: 'scale(1.03,.95) translateY(6px)', offset: 0.35 }, { transform: 'none' }], { duration: 380 });
    impactTicks(r, { atTop: true });
    if (countEl) rollNumber(countEl, pad(Math.max(0, total - n)), pad(total));
    pileEl.classList.add('coops-ringed');
    setTimeout(() => pileEl.classList.remove('coops-ringed'), TIMING.ringOnList);
    setTimeout(() => showNewBadge(pileEl, { count: n, latestTitle: unseen?.latestTitle, frontEl }), 200);
  };
}
