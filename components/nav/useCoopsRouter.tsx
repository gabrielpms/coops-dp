'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useReducer, useTransition, type ComponentProps, type MouseEvent } from 'react';

/** Fica no layout raiz: tira a cortina quando a rota muda de fato, em vez de por tempo fixo (que revelava a página antiga em esperas longas). */
export const CurtainGuard = () => <Suspense><Guard /></Suspense>;
function Guard() {
  const path = usePathname();
  const search = useSearchParams().toString(); // uma Novidade pode levar à mesma tela, só com outra conversa no endereço
  useEffect(() => {
    const t = window.setTimeout(() => document.documentElement.classList.remove('coops-leaving'), 120);
    return () => window.clearTimeout(t);
  }, [path, search]);
  return null;
}

/** Cortina entre páginas: escurece (html.coops-leaving, 260 ms) enquanto a navegação já começa em paralelo, então a espera do servidor e a animação não se somam. */
export function useCoopsRouter() {
  const router = useRouter();
  // Quando o servidor responde rápido, o React às vezes recebe a página nova e não a mostra até a próxima renderização: a tela fica com o dado antigo.
  // Enquanto a troca estiver pendente, uma renderização leve a cada 200 ms faz o React retomá-la.
  const [pending, start] = useTransition();
  const [, nudge] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!pending) return;
    const t = window.setInterval(nudge, 200);
    return () => window.clearInterval(t);
  }, [pending]);
  const go = useCallback((href: string, opts?: { replace?: boolean }) => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('coops-leaving');
    start(() => (opts?.replace ? router.replace : router.push)(href));
    // A cortina só sai quando a nova página aparece (CurtainGuard); este tempo é só uma rede de segurança.
    window.setTimeout(() => document.documentElement.classList.remove('coops-leaving'), reduce ? 0 : 12000);
  }, [router]);
  const refresh = useCallback(() => start(() => router.refresh()), [router]);
  return { go, refresh, /** a página nova ainda está a caminho */ pending };
}

export function CoopsLink({ href, onClick, children, ...rest }: ComponentProps<typeof Link>) {
  const { go } = useCoopsRouter();
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.classList.add('coops-go');
    go(String(href));
  };
  return <Link href={href} onClick={click} {...rest}>{children}</Link>;
}
