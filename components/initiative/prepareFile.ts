import { CLAUDE_MAX_BYTES } from '@/lib/material';

const SHRINKS = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AREA = 16_000_000; // acima disto o Safari do iPhone devolve um canvas vazio
const LONG_MIN = 1600; // o lado maior nunca fica abaixo disto
const SHORT_MIN = 900; // numa captura muito alta, é a largura que decide se dá para ler

const TALL = 5000; // acima disto o Claude encolhe a captura até o texto sumir, ou a recusa
const PART = 2500, OVERLAP = 120, MAX_PARTS = 8;

/** Imagem que pode precisar de preparo; só abrindo dá para saber o tamanho em pixels. */
export const isPicture = (f: File) => SHRINKS.includes(f.type);

type Crop = { x: number; y: number; w: number; h: number };
const paint = (img: CanvasImageSource, crop: Crop, w: number, h: number, matte?: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('sem canvas');
  ctx.imageSmoothingQuality = 'high';
  if (matte) { ctx.fillStyle = matte; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
  return { canvas, ctx };
};
const encode = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));

function hasTransparency(img: ImageBitmap) {
  const { ctx } = paint(img, { x: 0, y: 0, w: img.width, h: img.height }, Math.min(img.width, 512), Math.min(img.height, 512));
  const { data } = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/** O trecho em até 3 MB, a partir da escala `start`: primeiro baixa a qualidade, depois o tamanho. Null se não coube. */
async function fit(img: ImageBitmap, crop: Crop, start: number, clear: boolean): Promise<Blob | null> {
  const floor = Math.min(start, Math.max(LONG_MIN / Math.max(crop.w, crop.h), SHORT_MIN / Math.min(crop.w, crop.h)));
  let type = clear ? 'image/webp' : 'image/jpeg';
  for (let scale = start; ;) {
    const size = [Math.max(1, Math.round(crop.w * scale)), Math.max(1, Math.round(crop.h * scale))] as const;
    let { canvas } = paint(img, crop, ...size, type === 'image/jpeg' ? '#fff' : undefined);
    let last = Infinity;
    for (const quality of scale > floor ? [0.9, 0.8] : [0.9, 0.8, 0.65, 0.5]) {
      let blob = await encode(canvas, type, quality);
      if (blob?.type !== type && type === 'image/webp') { type = 'image/jpeg'; ({ canvas } = paint(img, crop, ...size, '#fff')); blob = await encode(canvas, type, quality); }
      if (!blob) return null;
      if (blob.size <= CLAUDE_MAX_BYTES) return blob;
      last = blob.size;
    }
    if (scale <= floor) return null;
    scale = Math.max(floor, scale * Math.min(0.9, Math.sqrt(CLAUDE_MAX_BYTES / last)));
  }
}

/** Faixas iguais ao longo do lado maior, cada uma repetindo os últimos 120 px da anterior: nada que esteja no corte se perde. */
export function slices(long: number): { from: number; size: number }[] {
  const span = long - OVERLAP, n = Math.ceil(span / (PART - OVERLAP));
  return Array.from({ length: n }, (_, i) => { const from = Math.round((i * span) / n); return { from, size: Math.round(((i + 1) * span) / n) + OVERLAP - from }; });
}

export type Prepared = { files: File[]; how: 'igual' | 'reduzida' | 'dividida' | 'falhou' };

/**
 * Deixa a imagem como o Claude consegue ler: a captura muito alta (ou larga) vira partes em ordem, e a que passa de 3 MB é reduzida.
 * Sai em JPEG; com transparência, em WebP, e sobre fundo branco no navegador que não grava WebP. Se não der, volta a original.
 */
export async function prepareImage(file: File): Promise<Prepared> {
  let img: ImageBitmap | undefined;
  let how: Prepared['how'] = file.size > CLAUDE_MAX_BYTES ? 'falhou' : 'igual';
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' }); // a foto do celular guarda o giro à parte
    const { width, height } = img;
    const long = Math.max(width, height), short = Math.min(width, height);
    const strip = long > TALL && long >= short * 2; // foto grande ou tela 5K só diminui: cortada em faixas, perderia o sentido
    if (long <= TALL && how === 'igual') return { files: [file], how };
    how = 'falhou';
    const clear = file.type !== 'image/jpeg' && hasTransparency(img);
    const base = file.name.replace(/\.[^.]+$/, '').slice(0, 150);
    const named = (blob: Blob, suffix = '') => new File([blob], `${base}${suffix}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: blob.type });
    if (!strip) {
      const blob = await fit(img, { x: 0, y: 0, w: width, h: height }, Math.min(1, TALL / long, Math.sqrt(MAX_AREA / (width * height))), clear);
      return blob ? { files: [named(blob)], how: 'reduzida' } : { files: [file], how };
    }
    // mais comprida do que 8 partes cobrem, ou larga demais para o Claude: a imagem inteira diminui antes de ser cortada
    const scale = Math.min(1, (MAX_PARTS * (PART - OVERLAP) + OVERLAP) / long, TALL / short);
    const cuts = slices(Math.floor(long * scale)), files: File[] = [];
    for (const [i, c] of cuts.entries()) {
      const from = c.from / scale, size = Math.min(c.size / scale, long - from);
      const blob = await fit(img, height >= width ? { x: 0, y: from, w: width, h: size } : { x: from, y: 0, w: size, h: height }, scale, clear);
      if (!blob) return { files: [file], how };
      files.push(named(blob, ` (${i + 1} de ${cuts.length})`));
    }
    return { files, how: 'dividida' };
  } catch { return { files: [file], how }; } finally { img?.close(); }
}
