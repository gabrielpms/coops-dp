import { createHmac } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { fail } from './api/http';

const MIN = 60_000, DIA = 24 * 60 * MIN;
/** Limites por janela de tempo. O contador fica no banco, porque cada requisição pode cair em um servidor diferente. */
export const LIMITS = {
  loginPair: { max: 10, window: 15 * MIN }, // mesma conta, mesmo endereço de rede
  loginEmail: { max: 200, window: 15 * MIN }, // mesma conta, de qualquer endereço
  loginIp: { max: 100, window: 15 * MIN }, // um escritório inteiro pode sair por um endereço só
  password: { max: 10, window: 15 * MIN }, // confirmar a senha atual em Meus dados
  signup: { max: 30, window: 60 * MIN },
  wishlist: { max: 30, window: 60 * MIN },
  analysis: { max: 20, window: DIA }, // análises novas pela chave do dono, por projeto
  analysisStep: { max: 200, window: DIA }, // passos executados com a chave do dono, por projeto
  figma: { max: 60, window: DIA }, // importações com o token do dono, por projeto
  upload: { max: 200, window: DIA }, // pedidos de envio de arquivo, por pessoa
  oauthClient: { max: 100, window: 60 * MIN }, // registro de aplicativo; o Claude chama de endereços compartilhados
} as const;
type Kind = keyof typeof LIMITS;
/** O que aconteceu, quando "Muitas tentativas" não explica. */
const REASON: Partial<Record<Kind, string>> = {
  analysis: `Este projeto já começou ${LIMITS.analysis.max} análises em 24 horas.`,
  analysisStep: `As análises deste projeto já usaram os ${LIMITS.analysisStep.max} passos de 24 horas.`,
  figma: `Este projeto já fez ${LIMITS.figma.max} importações do Figma em 24 horas.`,
  upload: `Você já enviou ${LIMITS.upload.max} arquivos em 24 horas.`,
};

/** Só um resumo do e-mail ou do endereço vai para o banco. */
export const throttleKey = (kind: Kind, value: string) => `${kind}:${createHmac('sha256', process.env.SESSION_SECRET ?? '').update(value).digest('base64url')}`;

/** Endereço de rede de quem chama (a Vercel preenche o cabeçalho). Null no computador de desenvolvimento, onde o limite por endereço não vale. */
export function clientIp(req: Request): string | null {
  const ip = (req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? '').trim();
  return !ip || /^(::1|(::ffff:)?127\.)/.test(ip) ? null : ip;
}

const sqlDate = (ms: number) => new Date(ms).toISOString().slice(0, -1);

type Client = Pick<Prisma.TransactionClient, '$queryRaw'>;
type Hits = [Kind, string | null][];
/** Conta uma tentativa em cada chave, na ordem. Para na primeira que passou do limite: quem já está esperando não gasta o limite das seguintes. Devolve a espera, ou null se pode seguir. Dentro de uma transação, passe o `tx`. */
export async function overLimit(hits: Hits, client: Client = db): Promise<{ message: string; seconds: number } | null> {
  const now = Date.now();
  for (const [kind, value] of hits) {
    if (value === null) continue;
    const { max, window } = LIMITS[kind], key = throttleKey(kind, value), at = sqlDate(now), end = sqlDate(now + window);
    // uma instrução só: tentativas ao mesmo tempo não escapam da conta
    const [row] = await client.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "Throttle" ("key", "count", "resetAt") VALUES (${key}, 1, ${end}::timestamp)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "Throttle"."resetAt" <= ${at}::timestamp THEN 1 ELSE "Throttle"."count" + 1 END,
        "resetAt" = CASE WHEN "Throttle"."resetAt" <= ${at}::timestamp THEN ${end}::timestamp ELSE "Throttle"."resetAt" END
      RETURNING "count", "resetAt"`;
    if (row.count > max) {
      const wait = row.resetAt.getTime() - now;
      return { message: `${REASON[kind] ?? 'Muitas tentativas.'} Espere ${waitText(wait)} e tente de novo.`, seconds: Math.max(1, Math.ceil(wait / 1000)) };
    }
  }
  return null;
}

/** Até 60 minutos, em minutos; acima, em horas. Sempre arredonda para cima. */
export function waitText(ms: number) {
  const min = Math.max(1, Math.ceil(ms / MIN));
  if (min > 60) return `${Math.ceil(min / 60)} horas`;
  return `${min} ${min === 1 ? 'minuto' : 'minutos'}`;
}

/** O mesmo limite, já como resposta 429. Null se pode seguir. */
export async function throttled(hits: Hits, client?: Client) {
  const over = await overLimit(hits, client);
  if (!over) return null;
  const r = fail(429, over.message);
  r.headers.set('Retry-After', String(over.seconds));
  return r;
}

/** Deu certo: zera a conta dessa chave e aproveita para apagar as vencidas. */
export const clearThrottle = (kind: Kind, value: string) => db.throttle.deleteMany({ where: { OR: [{ key: throttleKey(kind, value) }, { resetAt: { lt: new Date() } }] } });
