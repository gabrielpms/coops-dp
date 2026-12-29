import { CLAUDE_MAX_BYTES } from '@/lib/material';

const SHRINKS = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AREA = 16_000_000; // acima disto o Safari do iPhone devolve um canvas vazio
const LONG_MIN = 1600; // o lado maior nunca fica abaixo disto
const SHORT_MIN = 900; // numa captura muito alta, é a largura que decide se dá para ler

/** O tipo pela extensão: o navegador manda .md sem tipo, e o Windows chama .csv de planilha do Excel. */
const BY_EXT: Record<string, string> = { txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', markdown: 'text/markdown' };
export const mimeOf = (f: File) => BY_EXT[f.name.split('.').pop()!.toLowerCase()] ?? (f.type || 'application/octet-stream');

/** Imagem que o Claude só lê depois de reduzida. */
export const needsShrink = (f: File) => SHRINKS.includes(f.type) && f.size > CLAUDE_MAX_BYTES;

const paint = (img: CanvasImageSource, w: number, h: number, matte?: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('sem canvas');
  ctx.imageSmoothingQuality = 'high';
  if (matte) { ctx.fillStyle = matte; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx };
};
const encode = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));

function hasTransparency(img: ImageBitmap) {
  const { ctx } = paint(img, Math.min(img.width, 512), Math.min(img.height, 512));
  const { data } = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/**
 * Reduz a imagem até caber no que o Claude lê: primeiro a qualidade, depois o tamanho. Sai em JPEG; com transparência, em WebP,
 * e sobre fundo branco no navegador que não grava WebP. Devolve null quando não coube ou o navegador não abriu a imagem.
 */
export async function shrinkImage(file: File): Promise<File | null> {
  let img: ImageBitmap | undefined;
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' }); // a foto do celular guarda o giro à parte
    const { width, height } = img;
    const start = Math.min(1, Math.sqrt(MAX_AREA / (width * height)));
    const floor = Math.min(start, Math.max(LONG_MIN / Math.max(width, height), SHORT_MIN / Math.min(width, height)));
    let type = file.type !== 'image/jpeg' && hasTransparency(img) ? 'image/webp' : 'image/jpeg';
    for (let scale = start; ;) {
      const size = [Math.round(width * scale), Math.round(height * scale)] as const;
      let { canvas } = paint(img, ...size, type === 'image/jpeg' ? '#fff' : undefined);
      let last = Infinity;
      for (const quality of scale > floor ? [0.9, 0.8] : [0.9, 0.8, 0.65, 0.5]) {
        let blob = await encode(canvas, type, quality);
        if (blob?.type !== type && type === 'image/webp') { type = 'image/jpeg'; ({ canvas } = paint(img, ...size, '#fff')); blob = await encode(canvas, type, quality); }
        if (!blob) return null;
        if (blob.size <= CLAUDE_MAX_BYTES) return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${type === 'image/webp' ? 'webp' : 'jpg'}`, { type });
        last = blob.size;
      }
      if (scale <= floor) return null;
      scale = Math.max(floor, scale * Math.min(0.9, Math.sqrt(CLAUDE_MAX_BYTES / last)));
    }
  } catch { return null; } finally { img?.close(); }
}
