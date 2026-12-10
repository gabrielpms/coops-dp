import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { safeNext } from '@/lib/safeNext';
import { EntrarClient } from './EntrarClient';

export default async function Entrar({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next ?? '/hub');
  return <EntrarClient next={next} />;
}
