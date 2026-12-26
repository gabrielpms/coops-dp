import type { Metadata } from 'next';
import { currentUser } from '@/lib/session';
import { Landing } from '@/components/landing/Landing';

// O que aparece na busca e ao compartilhar o link: as mesmas palavras da abertura.
export const metadata: Metadata = {
  title: 'Coops · Tudo o que seu time de design sabe, na mesma mesa',
  description: 'A Coops junta as conversas, os objetivos e o contexto de cada projeto. Para quem gerencia, mentora ou faz design.',
};

export const dynamic = 'force-dynamic';

// A landing é sempre a página principal. Quem já está logado vê o atalho "Abrir meu painel" no menu.
export default async function Home() {
  return <Landing loggedIn={!!(await currentUser())} />;
}
