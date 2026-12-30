'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useReducer, useTransition, type ComponentProps, type MouseEvent } from 'react';

const lift = () => document.documentElement.classList.remove('coops-leaving');
/** A troca de página passa por aqui, e não por quem pediu: a folha ou a carta tocada pode sair da tela antes de a página nova chegar. */
let travel = (navigate: () => void) => navigate();

/**
 * Quando o servidor responde rápido, o React às vezes recebe a página nova e não a mostra até a próxima renderização: a tela fica com o dado antigo.
 * Enquanto a troca estiver pendente, uma renderização leve a cada 200 ms faz o React retomá-la.
 */
function useNudge(pending: boolean) {
  const [, nudge] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!pending) return;
    const t = window.setInterval(nudge, 200);
    return () => window.clearInterval(t);
  }, [pending]);
}

/**
 * Fica no layout raiz: tira a cortina quando a navegação termina, em vez de por tempo fixo (que revelava a página antiga em esperas longas).
 * Olha o fim da navegação, e não o endereço, que não muda quando o link leva à própria tela ou o destino redireciona de volta para ela.
 */
export function CurtainGuard() {
  const [pending, start] = useTransition();
  useNudge(pending); // quem pediu a troca pode já ter saído da tela, como a folha de Novidades
  useEffect(() => { travel = start; return () => { travel = (navigate) => navigate(); }; }, [start]);
  useEffect(() => {
    if (pending) return;
    const t = window.setTimeout(lift, 120);
    return () => window.clearTimeout(t);
  }, [pending]);
  return null;
}

/** Cortina entre páginas: escurece (html.coops-leaving, 260 ms) enquanto a navegação já começa em paralelo, então a espera do servidor e a animação não se somam. */
export function useCoopsRouter() {
  const router = useRouter();
  const [pending, start] = useTransition();
  useNudge(pending);
  const go = useCallback((href: string, opts?: { replace?: boolean }) => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('coops-leaving');
    start(() => travel(() => (opts?.replace ? router.replace : router.push)(href)));
    // A cortina só sai quando a navegação termina (CurtainGuard); este tempo é só uma rede de segurança.
    window.setTimeout(lift, reduce ? 0 : 12000);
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
