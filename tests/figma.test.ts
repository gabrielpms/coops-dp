import { afterEach, describe, expect, it, vi } from 'vitest';
import { listFrames, parseFigmaUrl, renderFrames } from '@/lib/figma';

describe('parseFigmaUrl', () => {
  it('lê arquivo e frame (node-id com hífen vira dois-pontos)', () => {
    expect(parseFigmaUrl('https://www.figma.com/design/AbC123xyz90/Meu-arquivo?node-id=12-345&t=x')).toEqual({ fileKey: 'AbC123xyz90', nodeId: '12:345' });
    expect(parseFigmaUrl('figma.com/file/AbC123xyz90/Nome')).toEqual({ fileKey: 'AbC123xyz90', nodeId: null });
  });
  it('usa a chave do branch quando há', () => {
    expect(parseFigmaUrl('https://www.figma.com/design/AbC123xyz90/branch/Zz9988776655/Nome')?.fileKey).toBe('Zz9988776655');
  });
  it('recusa o que não é link do Figma', () => {
    expect(parseFigmaUrl('https://example.com/design/AbC123xyz90/x')).toBeNull();
    expect(parseFigmaUrl('https://evil-figma.com/design/AbC123xyz90/x')).toBeNull();
    expect(parseFigmaUrl('texto solto')).toBeNull();
  });
});

describe('renderFrames', () => {
  const MB = 1024 * 1024;
  afterEach(() => vi.unstubAllGlobals());
  /** Figma simulado: `sizes` diz o tamanho de cada tela por formato; sem tamanho, o Figma não gera a imagem. */
  function mock(sizes: Record<string, { png?: number; jpg?: number }>, jpgStatus = 200) {
    const asked: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (raw: string) => {
      const u = new URL(raw);
      if (u.hostname === 'img.test') return new Response(new Uint8Array(Number(u.searchParams.get('size'))));
      const format = u.searchParams.get('format') as 'png' | 'jpg', ids = u.searchParams.get('ids')!;
      asked.push(`${format}:${ids}`);
      if (format === 'jpg' && jpgStatus !== 200) return new Response('{}', { status: jpgStatus });
      return Response.json({ images: Object.fromEntries(ids.split(',').map((id) => [id, sizes[id][format] ? `https://img.test/x?size=${sizes[id][format]}` : null])) });
    }));
    return asked;
  }
  const run = async (...ids: string[]) => {
    const r = await renderFrames('token', 'arquivo', ids.map((id) => ({ id, name: `Tela ${id}` })));
    return r.ok ? r.data.map((x) => [x.name, x.mime, x.bytes.byteLength]) : r;
  };
  it('só a tela acima de 3 MB é pedida em JPG, e a ordem fica igual', async () => {
    const asked = mock({ a: { png: 10 }, b: { png: 4 * MB, jpg: MB }, c: { png: 3 * MB } });
    expect(await run('a', 'b', 'c')).toEqual([['Tela a', 'image/png', 10], ['Tela b', 'image/jpeg', MB], ['Tela c', 'image/png', 3 * MB]]);
    expect(asked).toEqual(['png:a,b,c', 'jpg:b']);
  });
  it('sem tela pesada não há segundo pedido', async () => {
    const asked = mock({ a: { png: 10 } });
    await run('a');
    expect(asked).toEqual(['png:a']);
  });
  it('se o JPG falha ou também passa de 3 MB, fica o PNG original', async () => {
    mock({ a: { png: 4 * MB, jpg: MB } }, 500);
    expect(await run('a')).toEqual([['Tela a', 'image/png', 4 * MB]]);
    mock({ a: { png: 5 * MB, jpg: 4 * MB }, b: { png: 4 * MB } });
    expect(await run('a', 'b')).toEqual([['Tela a', 'image/png', 5 * MB], ['Tela b', 'image/png', 4 * MB]]);
  });
  it('nenhuma tela passa de 2.500 px no lado maior, no PNG e no JPG, e as compridas que diminuíram são marcadas', async () => {
    const box = (width: number, height: number) => ({ absoluteBoundingBox: { x: 0, y: 0, width, height } });
    const frame = (id: string, extra: object) => ({ id, name: id.toUpperCase(), type: 'FRAME', ...extra });
    const children = [frame('a', box(1000, 2500)), frame('b', box(1440, 12_000)), frame('c', { ...box(2490, 1500), absoluteRenderBounds: { x: 0, y: 0, width: 2510, height: 1520 } }), frame('d', { absoluteBoundingBox: null }), frame('e', box(1440, 3000)), frame('f', box(2560, 1440))];
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ document: { children: [{ id: 'p', name: 'P', type: 'CANVAS', children }] } })));
    const frames = await listFrames('token', { fileKey: 'arquivo', nodeId: null });
    if (!frames.ok) throw new Error(frames.message);
    expect(frames.data.map((f) => f.side)).toEqual([2500, 12_000, 2510, undefined, 3000, 2560]);
    mock({ a: { png: 1 }, b: { png: 4 * MB, jpg: 2 }, c: { png: 3 }, d: { png: 4 }, e: { png: 5 }, f: { png: 6 } });
    const r = await renderFrames('token', 'arquivo', frames.data);
    expect(r.ok && r.data.map((x) => [x.name, x.bytes.byteLength, x.tall])).toEqual([['A', 1, false], ['B', 2, true], ['C', 3, false], ['D', 4, false], ['E', 5, true], ['F', 6, false]]);
    const asked = vi.mocked(fetch).mock.calls.map(([u]) => new URL(String(u))).filter((u) => u.hostname !== 'img.test').map((u) => ['format', 'ids', 'scale'].map((k) => u.searchParams.get(k)).join(' '));
    expect(asked).toEqual(['png a,d 1', 'png b 0.2', 'png c,f 0.95', 'png e 0.8', 'jpg b 0.2']);
  });
  it('tela que o Figma não gerou fica de fora, e o erro do Figma é repassado', async () => {
    mock({ a: {}, b: { png: 1 } });
    expect(await run('a', 'b')).toEqual([['Tela b', 'image/png', 1]]);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 403 })));
    expect(await run('a')).toMatchObject({ ok: false, status: 403 });
  });
});
