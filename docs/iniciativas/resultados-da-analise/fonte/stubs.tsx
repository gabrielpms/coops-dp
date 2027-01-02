// No lugar de next/link e next/navigation: os endereços do protótipo são #hash. O resto é o código do app.
import type { ComponentProps } from 'react';
const ir = (href: string) => { if (href.startsWith('#')) location.hash = href; };
const router = { push: ir, replace: ir, refresh: () => {}, back: () => history.back(), prefetch: () => {} };
export const useRouter = () => router;
export const usePathname = () => '/p/exemplo/iniciativas/exemplo/analise';
export default function Link({ href, ...rest }: ComponentProps<'a'>) { return <a href={href?.startsWith('#') ? href : '#'} {...rest} />; }
