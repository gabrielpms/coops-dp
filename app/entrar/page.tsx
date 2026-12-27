import { redirect } from 'next/navigation';
import { sessionUser } from '@/lib/session';
import { safeNext } from '@/lib/safeNext';
import { EntrarClient } from './EntrarClient';

export default async function Entrar({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const u = await sessionUser();
  if (u) redirect(u.passwordProvisional ? `/nova-senha${next ? `?next=${encodeURIComponent(next)}` : ''}` : next ?? '/hub');
  return <EntrarClient next={next} />;
}
