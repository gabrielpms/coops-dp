import { isResponse, json, requireUser } from '@/lib/api/http';
import { remindOwner } from '@/lib/privacy/ask';
import { listInbox, unreadCount } from '@/lib/notifications/inbox';

/** Novidades de quem está na sessão. `?count=1` devolve só o contador, para o cabeçalho. */
export async function GET(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  await remindOwner(u.id);
  if (new URL(req.url).searchParams.get('count') === '1') return json({ unread: await unreadCount(u.id) });
  return json(await listInbox(u.id));
}
