import { CLAUDE_MAX_BYTES } from './material';

/** Importação de telas do Figma: lista os frames de um link e baixa cada um como PNG, ou como JPG quando o PNG passa do que o Claude lê (API REST do Figma, token pessoal do dono do projeto). */
const API = 'https://api.figma.com/v1';
export const MAX_FRAMES = 20;
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_SIDE = 2500; // o Claude reduz a no máximo 2.576 px e, com muitas imagens no pedido, recusa as maiores

export type FigmaLink = { fileKey: string; nodeId: string | null };
export type FigmaFrame = { id: string; name: string; /** lado maior em px, na escala 1; ausente quando o Figma não informa */ side?: number; /** comprida (lado maior acima do dobro do menor) e grande demais: sai menor, e o texto pode ficar ilegível */ tall?: boolean };
export type Res<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** Aceita links de arquivo, página ou frame (design/file/proto/board…); o node-id vem com "-" na URL e com ":" na API. */
export function parseFigmaUrl(raw: string): FigmaLink | null {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { return null; }
  if (!/(^|\.)figma\.com$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/^\/(?:design|file|proto|board|make)\/([A-Za-z0-9]{10,40})(?:\/branch\/([A-Za-z0-9]{10,40}))?/);
  if (!m) return null;
  const node = u.searchParams.get('node-id');
  return { fileKey: m[2] ?? m[1], nodeId: node ? node.replace(/-/g, ':') : null };
}
export const isFigmaUrl = (raw: string) => parseFigmaUrl(raw) !== null;

const msg = (status: number): string =>
  status === 403 ? 'O token do Figma não tem acesso a esse arquivo. Use um token de quem pode abrir o arquivo.'
    : status === 404 ? 'Não encontrei esse arquivo ou frame no Figma. Confira o link.'
    : status === 429 ? 'O Figma pediu para esperar um pouco. Tente de novo em instantes.'
    : 'O Figma não respondeu como esperado. Tente de novo.';

async function figma<T>(token: string, path: string): Promise<Res<T>> {
  try {
    const r = await fetch(`${API}${path}`, { headers: { 'X-Figma-Token': token }, signal: AbortSignal.timeout(45_000) });
    if (!r.ok) return { ok: false, status: r.status, message: msg(r.status) };
    return { ok: true, data: (await r.json()) as T };
  } catch { return { ok: false, status: 504, message: 'Sem resposta do Figma. Tente de novo.' }; }
}

/** Valida o token (tela de Integrações). Token só com leitura de arquivos não enxerga /me: o Figma responde 403 "Invalid scope", e isso conta como token válido. */
export async function checkFigmaToken(token: string): Promise<Res<{ handle: string }>> {
  try {
    const r = await fetch(`${API}/me`, { headers: { 'X-Figma-Token': token }, signal: AbortSignal.timeout(30_000) });
    if (r.ok) return { ok: true, data: { handle: ((await r.json()) as { handle?: string }).handle ?? '' } };
    const body = (await r.json().catch(() => ({}))) as { err?: string; message?: string };
    if (r.status === 403 && /scope/i.test(`${body.err ?? ''} ${body.message ?? ''}`)) return { ok: true, data: { handle: '' } };
    if (r.status === 401 || r.status === 403) return { ok: false, status: r.status, message: 'O Figma não aceitou esse token. Gere outro e cole inteiro.' };
    return { ok: false, status: r.status, message: msg(r.status) };
  } catch { return { ok: false, status: 504, message: 'Sem resposta do Figma. Tente de novo.' }; }
}

type Box = { width: number; height: number } | null;
type Node = { id: string; name: string; type: string; visible?: boolean; children?: Node[]; absoluteBoundingBox?: Box; absoluteRenderBounds?: Box };
const SCREEN = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE']);

/** Telas do link: um frame vira uma tela; página ou seção viram os frames de primeiro nível; sem node-id, o primeiro nível de todas as páginas. */
function screensOf(root: Node, pickChildren: boolean): Node[] {
  const kids = (root.children ?? []).filter((c) => c.visible !== false);
  if (!pickChildren && SCREEN.has(root.type)) return [root];
  const out: Node[] = [];
  for (const c of kids) {
    if (SCREEN.has(c.type)) out.push(c);
    else if (c.type === 'SECTION') out.push(...(c.children ?? []).filter((x) => x.visible !== false && SCREEN.has(x.type)));
  }
  return out;
}

/** O maior entre o frame e o que ele desenha: sombra que passa da borda também entra na imagem. */
const toFrame = (n: Node): FigmaFrame => {
  const boxes = [n.absoluteBoundingBox, n.absoluteRenderBounds].filter((b) => !!b);
  if (!boxes.length) return { id: n.id, name: n.name };
  const w = Math.max(...boxes.map((b) => b.width)), h = Math.max(...boxes.map((b) => b.height)), side = Math.max(w, h);
  return { id: n.id, name: n.name, side, tall: side > MAX_SIDE && side > 2 * Math.min(w, h) };
};

export async function listFrames(token: string, link: FigmaLink): Promise<Res<FigmaFrame[]>> {
  if (link.nodeId) {
    const r = await figma<{ nodes: Record<string, { document: Node } | null> }>(token, `/files/${link.fileKey}/nodes?ids=${encodeURIComponent(link.nodeId)}&depth=3`);
    if (!r.ok) return r;
    const doc = r.data.nodes[link.nodeId]?.document;
    if (!doc) return { ok: false, status: 404, message: msg(404) };
    const list = screensOf(doc, doc.type === 'CANVAS' || doc.type === 'SECTION');
    return { ok: true, data: list.map(toFrame) };
  }
  const r = await figma<{ document: Node }>(token, `/files/${link.fileKey}?depth=3`);
  if (!r.ok) return r;
  const list = (r.data.document.children ?? []).flatMap((page) => screensOf(page, true));
  return { ok: true, data: list.map(toFrame) };
}

export type Rendered = { name: string; mime: 'image/png' | 'image/jpeg'; bytes: Uint8Array; tall: boolean };

/** Pede as imagens ao Figma e baixa cada uma, pelo id do frame. As que o Figma não gerou ou que não baixaram ficam de fora. */
async function exportFrames(token: string, fileKey: string, ids: string[], format: 'png' | 'jpg', scale: number): Promise<Res<Map<string, Uint8Array>>> {
  const r = await figma<{ images: Record<string, string | null>; err?: string | null }>(token, `/images/${fileKey}?ids=${encodeURIComponent(ids.join(','))}&format=${format}&scale=${scale}`);
  if (!r.ok) return r;
  const out = new Map<string, Uint8Array>();
  for (const id of ids) {
    const url = r.data.images[id];
    if (!url) continue;
    try {
      const img = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (!img.ok) continue;
      const buf = new Uint8Array(await img.arrayBuffer());
      if (buf.byteLength > 0) out.set(id, buf);
    } catch { /* tela que não baixou fica de fora */ }
  }
  return { ok: true, data: out };
}

/** Escala em que o lado maior cabe no limite. Vai de 5 em 5 centésimos, para juntar telas no mesmo pedido, e de 1 em 1 abaixo de 0,25, onde a perda pesaria. O mínimo do Figma é 0,01. */
const scaleOf = (f: FigmaFrame) => {
  if (!f.side || f.side <= MAX_SIDE) return 1;
  const cents = Math.floor((MAX_SIDE / f.side) * 100);
  return Math.max(1, cents < 25 ? cents : cents - (cents % 5)) / 100;
};

/** Um pedido por escala, porque o Figma aceita uma só por vez. Só é erro quando nenhuma tela veio. */
async function exportAll(token: string, fileKey: string, frames: FigmaFrame[], format: 'png' | 'jpg'): Promise<Res<Map<string, Uint8Array>>> {
  const out = new Map<string, Uint8Array>();
  let failed: Res<never> | null = null;
  const scales = [...new Set(frames.map(scaleOf))];
  for (const r of await Promise.all(scales.map((scale) => exportFrames(token, fileKey, frames.filter((f) => scaleOf(f) === scale).map((f) => f.id), format, scale)))) {
    if (r.ok) r.data.forEach((bytes, id) => out.set(id, bytes)); else failed = r;
  }
  return failed && !out.size ? failed : { ok: true, data: out };
}

/** Renderiza os frames em PNG, menores quando o lado passa do que o Claude aceita. O que passa de 3 MB é pedido de novo em JPG, que o Claude consegue abrir; se nem assim couber, fica o PNG. */
export async function renderFrames(token: string, fileKey: string, frames: FigmaFrame[]): Promise<Res<Rendered[]>> {
  const png = await exportAll(token, fileKey, frames, 'png');
  if (!png.ok) return png;
  const heavy = frames.filter((f) => (png.data.get(f.id)?.byteLength ?? 0) > CLAUDE_MAX_BYTES);
  const jpg = heavy.length ? await exportAll(token, fileKey, heavy, 'jpg') : null;
  const out: Rendered[] = [];
  for (const f of frames) {
    const tall = !!f.tall, small = jpg?.ok ? jpg.data.get(f.id) : undefined, original = png.data.get(f.id);
    if (small && small.byteLength <= CLAUDE_MAX_BYTES) out.push({ name: f.name, mime: 'image/jpeg', bytes: small, tall });
    else if (original && original.byteLength <= MAX_BYTES) out.push({ name: f.name, mime: 'image/png', bytes: original, tall });
  }
  return { ok: true, data: out };
}
