import { redirect } from 'next/navigation';
import { safeNext } from '@/lib/safeNext';
import { sessionUser } from '@/lib/session';
import { NovaSenhaClient } from './NovaSenhaClient';

export const dynamic = 'force-dynamic';

export default async function NovaSenha({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const u = await sessionUser();
  if (!u) redirect('/entrar');
  if (!u.passwordProvisional) redirect(next ?? '/hub');
  return <NovaSenhaClient email={u.email} next={next} />;
}
