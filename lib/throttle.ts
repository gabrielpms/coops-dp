import { createHmac } from 'node:crypto';
import { db } from './db';
import { fail } from './api/http';

const MIN = 60_000;
/** Limites por janela de tempo. O contador fica no banco, porque cada requisição pode cair em um servidor diferente. */
export const LIMITS = {
  loginPair: { max: 10, window: 15 * MIN }, // mesma conta, mesmo endereço de rede
  loginEmail: { max: 200, window: 15 * MIN }, // mesma conta, de qualquer endereço
  loginIp: { max: 100, window: 15 * MIN }, // um escritório inteiro pode sair por um endereço só
  password: { max: 10, window: 15 * MIN }, // confirmar a senha atual em Meus dados
  signup: { max: 30, window: 60 * MIN },
  wishlist: { max: 30, window: 60 * MIN },
} as const;
type Kind = keyof typeof LIMITS;

/** Só um resumo do e-mail ou do endereço vai para o banco. */
export const throttleKey = (kind: Kind, value: string) => `${kind}:${createHmac('sha256', process.env.SESSION_SECRET ?? '').update(value).digest('base64url')}`;

/** Endereço de rede de quem chama (a Vercel preenche o cabeçalho). Null no computador de desenvolvimento, onde o limite por endereço não vale. */
export function clientIp(req: Request): string | null {
  const ip = (req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? '').trim();
  return !ip || /^(::1|(::ffff:)?127\.)/.test(ip) ? null : ip;
}

const sqlDate = (ms: number) => new Date(ms).toISOString().slice(0, -1);

/** Conta uma tentativa em cada chave, na ordem. Para na primeira que passou do limite: quem já está esperando não gasta o limite das seguintes. Devolve a resposta 429, ou null se pode seguir. */
export async function throttled(hits: [Kind, string | null][]) {
  const now = Date.now();
  for (const [kind, value] of hits) {
    if (value === null) continue;
    const { max, window } = LIMITS[kind], key = throttleKey(kind, value), at = sqlDate(now), end = sqlDate(now + window);
    // uma instrução só: tentativas ao mesmo tempo não escapam da conta
    const [row] = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "Throttle" ("key", "count", "resetAt") VALUES (${key}, 1, ${end}::timestamp)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "Throttle"."resetAt" <= ${at}::timestamp THEN 1 ELSE "Throttle"."count" + 1 END,
        "resetAt" = CASE WHEN "Throttle"."resetAt" <= ${at}::timestamp THEN ${end}::timestamp ELSE "Throttle"."resetAt" END
      RETURNING "count", "resetAt"`;
    if (row.count > max) return tooMany(row.resetAt.getTime() - now);
  }
  return null;
}

function tooMany(wait: number) {
  const min = Math.max(1, Math.ceil(wait / MIN));
  const r = fail(429, `Muitas tentativas. Espere ${min} ${min === 1 ? 'minuto' : 'minutos'} e tente de novo.`);
  r.headers.set('Retry-After', String(Math.ceil(wait / 1000)));
  return r;
}

/** Deu certo: zera a conta dessa chave e aproveita para apagar as vencidas. */
export const clearThrottle = (kind: Kind, value: string) => db.throttle.deleteMany({ where: { OR: [{ key: throttleKey(kind, value) }, { resetAt: { lt: new Date() } }] } });
