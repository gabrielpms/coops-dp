/** O nome que fica no que pertence ao time ou a outra pessoa quando a conta sai. */
export const GONE_NAME = 'Conta excluída';
export const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? n;
export const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const plural = (n: number, a: string, b: string) => (n === 1 ? a : b);
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** "2 anos e 4 meses de casa" / "8 meses de casa" / "menos de 1 mês de casa" */
export function tenureLong(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return '';
  const d = new Date(iso);
  const m = Math.max(0, (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth());
  if (m < 1) return 'menos de 1 mês de casa';
  const y = Math.floor(m / 12), r = m % 12;
  const parts = [y ? `${y} ${plural(y, 'ano', 'anos')}` : '', r ? `${r} ${plural(r, 'mês', 'meses')}` : ''].filter(Boolean);
  return `${parts.join(' e ')} de casa`;
}
const brasilia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** AAAA-MM-DD de hoje em Brasília, a data padrão de um registro. Em UTC, depois das 21h já seria o dia seguinte. */
export const todayIso = (now = new Date()) => brasilia.format(now);
/** Meses completos entre dois dias AAAA-MM-DD, sem depender do fuso. Quem entrou no dia 31 completa o mês no último dia dos meses mais curtos. */
function fullMonths(from: string, to: string): number {
  const [y1, m1, d1] = from.slice(0, 10).split('-').map(Number), [y2, m2, d2] = to.slice(0, 10).split('-').map(Number);
  const lastDay = new Date(Date.UTC(y2, m2, 0)).getUTCDate();
  return Math.max(0, (y2 - y1) * 12 + m2 - m1 - (d2 < Math.min(d1, lastDay) ? 1 : 0));
}
/** Tempo de empresa na tag: "1º mês de empresa", "8 meses de empresa", "1 ano de empresa". Recebe o dia de entrada, AAAA-MM-DD. */
export function tenureTag(day: string | null | undefined, today = todayIso()): string {
  if (!day) return '';
  const m = fullMonths(day, today), y = Math.floor(m / 12);
  return `${m < 1 ? '1º mês' : y ? `${y} ${plural(y, 'ano', 'anos')}` : `${m} ${plural(m, 'mês', 'meses')}`} de empresa`;
}
/** Tempo de empresa na carta: "1 ano e 5 meses", "menos de 1 mês". Recebe o dia de entrada, AAAA-MM-DD. */
export function tenureFull(day: string | null | undefined, today = todayIso()): string {
  if (!day) return '';
  const m = fullMonths(day, today), y = Math.floor(m / 12), r = m % 12;
  return [y ? `${y} ${plural(y, 'ano', 'anos')}` : '', r ? `${r} ${plural(r, 'mês', 'meses')}` : ''].filter(Boolean).join(' e ') || 'menos de 1 mês';
}
/** Tempo de uma novidade: "agora", "há 5 min", "há 3 h", "ontem", "há 3 dias", "12 dez". */
export function ago(iso: string, now = new Date()): string {
  const d = new Date(iso), min = Math.floor((now.getTime() - d.getTime()) / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)} h`;
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86_400_000);
  return days <= 1 ? 'ontem' : days < 7 ? `há ${days} dias` : `${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()}`;
}
/** "29 de dez. de 2026", sempre no horário de Brasília: servidor e navegador escrevem o mesmo dia. */
export const dayLong = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' });
export const cycleLabel = (c: string) => { const [y, q] = c.split('-'); return `${q} ${y}`; };
export const STATUS_LABEL = { ENTREGUE: 'ENTREGUE', EM_ANDAMENTO: 'EM ANDAMENTO', PAUSADA: 'PAUSADA' } as const;
export const STATUS_LONG = { ENTREGUE: 'Entregue', EM_ANDAMENTO: 'Em andamento', PAUSADA: 'Pausada' } as const;

/** Texto de objetivo exibido nos cards: no máximo 288 caracteres (o completo abre no detalhe). */
export const OBJECTIVE_CARD_MAX = 288;
export const clip = (s: string, n: number = OBJECTIVE_CARD_MAX) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
