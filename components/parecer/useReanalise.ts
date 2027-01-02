'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/components/net/request';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import type { Resultados } from '@/lib/agent/schemas';
import type { Reanalise } from '@/lib/reanalysis';

const PEDIDO_MS = 3000, ESPERA_MS = 10_000;
export type Gravou = { ok: true } | { ok: false; erro: string; /** o parecer mudou: o texto só vale no novo */ antigo?: boolean };

/**
 * O parecer vivo na tela: começa com o que a página trouxe e acompanha a reanálise sem recarregar.
 * Busca de novo ao abrir, ao voltar para a aba (a pessoa foi ao Claude), a cada 3 s com a folha do pedido aberta e mais devagar
 * enquanto algum ponto está sendo reavaliado.
 */
export function useReanalise({ initiativeId, results, rean, pedido, escrevendo, guardar }: {
  initiativeId: string; results: Resultados; rean: Reanalise; /** a folha do pedido está aberta */ pedido: boolean; /** a folha do contexto está aberta: nada troca por baixo do que a pessoa escreve */ escrevendo: boolean; /** grava o que a pessoa escreveu e espera terminar, antes de a página trocar; `false` se não gravou */ guardar?: () => Promise<boolean>;
}) {
  const router = useCoopsRouter();
  const api = `/api/initiatives/${initiativeId}/reanalysis`;
  const [dados, setDados] = useState({ results, rean });
  const [semRede, setSemRede] = useState(false);
  const vez = useRef(0), indo = useRef(-1), vivo = useRef(true), preso = useRef(escrevendo); preso.current = escrevendo; // vez: uma busca que começou antes de uma gravação já nasceu velha; indo: a vez da busca que está a caminho

  /** Traz o parecer novo inteiro. Espera o rascunho chegar ao servidor: sem isso, a página nova o leria sem as últimas palavras. */
  const abrirNovo = async () => { if (guardar && !(await guardar())) return false; router.refresh(); return true; };
  const buscar = async () => {
    if (indo.current === vez.current) return; // uma por vez: a resposta que está a caminho ainda vale, mesmo que demore mais que o intervalo
    const minha = indo.current = vez.current;
    try {
      const r = await request(api, { cache: 'no-store' }), d = await r.json().catch(() => null);
      if (!vivo.current || minha !== vez.current) return;
      setSemRede(!r.ok);
      if (!r.ok || !d?.review) return;
      if (d.review.runId === rean.runId) setDados({ results: d.results, rean: d.review });
      else if (!preso.current) void abrirNovo(); // alguém analisou de novo
    } catch { if (vivo.current && minha === vez.current) setSemRede(true); }
    finally { if (indo.current === minha) indo.current = -1; }
  };
  const mudar = async (method: 'POST' | 'PATCH' | 'DELETE', url: string, body?: object): Promise<Gravou> => {
    vez.current++;
    try {
      const r = await request(url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
      if (!r.ok || !d.review) { vez.current++; void buscar(); return { ok: false, antigo: d.code === 'OLD_RUN', erro: d.error ?? `Não deu para ${method === 'DELETE' ? 'apagar' : 'salvar'}. Tente de novo.` }; }
      vez.current++;
      if (vivo.current) setDados((x) => ({ ...x, rean: d.review }));
      return { ok: true };
    } catch { return { ok: false, erro: 'Sem conexão. Tente de novo.' }; }
  };

  const ultima = useRef(buscar); ultima.current = buscar;
  useEffect(() => {
    vivo.current = true;
    const ver = () => { if (document.visibilityState === 'visible') void ultima.current(); };
    ver(); // voltar pelo navegador mostra a página guardada, de antes do que mudou
    document.addEventListener('visibilitychange', ver); window.addEventListener('focus', ver);
    return () => { vivo.current = false; document.removeEventListener('visibilitychange', ver); window.removeEventListener('focus', ver); };
  }, []);
  const reavaliando = !dados.rean.encerrada && Object.values(dados.rean.pontos).some((p) => p.rodadas.at(-1)?.estado === 'REAVALIANDO');
  const ritmo = pedido ? PEDIDO_MS : reavaliando ? ESPERA_MS : 0;
  useEffect(() => {
    if (!ritmo) return;
    const t = setInterval(() => { if (pedido || document.visibilityState === 'visible') void ultima.current(); }, ritmo);
    return () => clearInterval(t);
  }, [ritmo, pedido]);

  return {
    ...dados, semRede, buscar, abrirNovo,
    /** Sem `nota`, abre uma rodada nova; com ela, muda o texto do que ainda não foi respondido. */
    salvar: (point: string, text: string, nota?: string) => (nota ? mudar('PATCH', `${api}/${nota}`, { text }) : mudar('POST', api, { runId: rean.runId, point, text })),
    apagar: (nota: string) => mudar('DELETE', `${api}/${nota}`),
  };
}
