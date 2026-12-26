import type { Metadata } from 'next';
import { currentUser } from '@/lib/session';
import { Landing } from '@/components/landing/Landing';

// O que aparece na busca e ao compartilhar o link: as mesmas palavras da abertura.
export const metadata: Metadata = {
  title: 'Coops · Tudo o que seu time sabe fica na mesma mesa',
  description: 'Conversas, objetivos, estratégia e iniciativas em um lugar só, para quem gerencia, mentora ou faz o produto acontecer.',
};

export const dynamic = 'force-dynamic';

// A landing é sempre a página principal. Quem já está logado vê o atalho "Abrir meu painel" no menu.
export default async function Home() {
  return <Landing loggedIn={!!(await currentUser())} />;
}
