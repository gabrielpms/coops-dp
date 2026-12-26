import { isResponse, json, parse, requireUser } from '@/lib/api/http';
import { notificationReadSchema } from '@/lib/validation';
import { markRead } from '@/lib/notifications/inbox';

export async function POST(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const b = await parse(req, notificationReadSchema);
  if (isResponse(b)) return b;
  return json({ ok: true, unread: await markRead(u.id, b) });
}
