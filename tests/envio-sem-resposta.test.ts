import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '@/components/net/request';
import { draftsSettled, inTime, trackDraft } from '@/components/wizard/draftWrites';

let rede: EventTarget;
const cai = () => rede.dispatchEvent(new Event('offline'));
beforeEach(() => {
  vi.useFakeTimers();
  rede = new EventTarget();
  vi.stubGlobal('addEventListener', rede.addEventListener.bind(rede)); vi.stubGlobal('removeEventListener', rede.removeEventListener.bind(rede));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
/** O que aconteceu com a promessa até agora. */
const olha = (p: Promise<unknown>) => { const x = { fim: 'esperando' }; p.then((v) => { x.fim = v === false ? 'false' : 'ok'; }, () => { x.fim = 'falhou'; }); return x; };
/** Um pedido que só termina quando é cancelado, como o `fetch` com uma conexão parada. */
const parado = (signal?: AbortSignal | null) => new Promise<never>((_, no) => signal?.addEventListener('abort', () => no(signal.reason)));

describe('request: o envio que trava um botão', () => {
  it('desiste em 20 s, e não antes', async () => {
    vi.stubGlobal('fetch', (_: string, i: RequestInit) => parado(i.signal));
    const x = olha(request('/x')); await vi.advanceTimersByTimeAsync(19_900); expect(x.fim).toBe('esperando');
    await vi.advanceTimersByTimeAsync(200); expect(x.fim).toBe('falhou');
  });
  it('vale também para o corpo que não chega', async () => {
    vi.stubGlobal('fetch', async (_: string, i: RequestInit) => new Response(new ReadableStream({ start: (c) => { c.enqueue(new Uint8Array(1)); i.signal!.addEventListener('abort', () => c.error(i.signal!.reason)); } })));
    const x = olha(request('/x')); await vi.advanceTimersByTimeAsync(19_900); expect(x.fim).toBe('esperando');
    await vi.advanceTimersByTimeAsync(200); expect(x.fim).toBe('falhou');
  });
  it('desiste na hora em que a rede cai', async () => {
    vi.stubGlobal('fetch', (_: string, i: RequestInit) => parado(i.signal));
    const x = olha(request('/x')); await vi.advanceTimersByTimeAsync(100); cai(); await vi.advanceTimersByTimeAsync(0); expect(x.fim).toBe('falhou');
  });
  it('outro limite, e sem limite só com o aviso de rede', async () => {
    vi.stubGlobal('fetch', (_: string, i: RequestInit) => parado(i.signal));
    const figma = olha(request('/x', {}, 120_000)), arquivo = olha(request('/x', {}, null));
    await vi.advanceTimersByTimeAsync(119_000); expect(figma.fim).toBe('esperando');
    await vi.advanceTimersByTimeAsync(2000); expect([figma.fim, arquivo.fim]).toEqual(['falhou', 'esperando']);
    await vi.advanceTimersByTimeAsync(3_600_000); expect(arquivo.fim).toBe('esperando');
    cai(); await vi.advanceTimersByTimeAsync(0); expect(arquivo.fim).toBe('falhou');
  });
  it('entrega a resposta como veio, sem nada pendente', async () => {
    const pedidos: unknown[] = [];
    vi.stubGlobal('fetch', async (u: string, i: RequestInit) => { pedidos.push([u, i.method]); return u === '/vazio' ? new Response(null, { status: 204 }) : new Response('{"error":"Não"}', { status: 409, headers: { 'x-a': 'b' } }); });
    const r = await request('/x', { method: 'POST' });
    expect([r.ok, r.status, r.headers.get('x-a'), await r.json(), pedidos]).toEqual([false, 409, 'b', { error: 'Não' }, [['/x', 'POST']]]);
    expect((await request('/vazio')).status).toBe(204);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('draftsSettled: a espera pelo rascunho', () => {
  const grava = () => { const c = new AbortController(); trackDraft(parado(c.signal), () => c.abort()).catch(() => {}); return c.signal; };
  it('sem nada a caminho, segue', async () => { expect(await draftsSettled()).toBe(true); });
  it('passa de 8 s: false, cancela, e a próxima tentativa não para nele', async () => {
    const a = grava(), b = grava(), x = olha(draftsSettled());
    await vi.advanceTimersByTimeAsync(7900); expect([x.fim, a.aborted]).toEqual(['esperando', false]);
    await vi.advanceTimersByTimeAsync(200); expect([x.fim, a.aborted, b.aborted]).toEqual(['false', true, true]);
    expect(await draftsSettled()).toBe(true); expect(vi.getTimerCount()).toBe(0);
  });
  it('a rede cai: false na hora', async () => {
    const a = grava(), x = olha(draftsSettled()); await vi.advanceTimersByTimeAsync(50); cai(); await vi.advanceTimersByTimeAsync(0);
    expect([x.fim, a.aborted]).toEqual(['false', true]);
  });
  it('já estava sem rede: não espera os 8 s', async () => {
    vi.stubGlobal('navigator', { onLine: false }); grava();
    const x = olha(draftsSettled()); await vi.advanceTimersByTimeAsync(1100); expect(x.fim).toBe('false');
  });
  it('o que chega a tempo, mesmo com falha, não impede o envio', async () => {
    trackDraft(new Promise((ok) => setTimeout(ok, 3000))); trackDraft(Promise.reject(new Error('500'))).catch(() => {});
    const x = olha(draftsSettled()); await vi.advanceTimersByTimeAsync(2900); expect(x.fim).toBe('esperando'); await vi.advanceTimersByTimeAsync(200); expect(x.fim).toBe('ok');
  });
  it('duas esperas ao mesmo tempo somam 8 s, não 16', async () => {
    grava(); const x = olha(Promise.all([inTime(new Promise(() => {}), () => {}), draftsSettled()]));
    await vi.advanceTimersByTimeAsync(8100); expect(x.fim).toBe('ok');
  });
});
