import type { StudyType } from '@prisma/client';
import { retomadaDe, ultimoCheckin, type CheckinRow } from './checkin';

// O ano da pessoa em uma linha (docs/iniciativas/linha-do-tempo/especificacao.md). Funções puras; quem vê a saúde é decidido antes, em lib/yearLineData.ts.

export type YearKind = 'SAUDE' | 'POWERUP' | 'ESTUDO' | 'PROMOCAO';
export type YearItem = {
  id: string; kind: YearKind;
  /** AAAA-MM-DD, em Brasília */
  day: string;
  /** só em POWERUP e ESTUDO */
  step: 'ENTRADA' | 'CONCLUSAO' | null;
  title: string; detail: string | null;
  /** de um dia posterior ao da última conversa; falso se não há conversa */
  isNew: boolean;
};
export type YearLine = {
  /** dos últimos 12 meses, do mais novo ao mais antigo */
  items: YearItem[];
  /** última conversa, de qualquer época, com o que ela deixou em aberto */
  talk: { day: string; days: number; combinados: number; pedidos: number } | null;
  /** tipos com fato novo desde a última conversa; a saúde nunca entra, nem para quem pode vê-la */
  news: Exclude<YearKind, 'SAUDE'>[];
};

type Steps = { id: string; createdAt: Date; completedAt: Date | null; progress: number };
export type YearSource = {
  /** nulo: este usuário não vê a saúde */
  health: { id: string; createdAt: Date }[] | null;
  powerUps: (Steps & { type: string; name: string; frequency: string | null })[];
  studies: (Steps & { type: StudyType; title: string; total: number; powerUpId: string | null })[];
  promotions: { id: string; date: Date; createdAt: Date; title: string; data: unknown }[];
  checkins: CheckinRow[];
};

const brasilia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** O dia (AAAA-MM-DD) de um instante, no horário de Brasília. */
export const dayInBrasilia = (d: Date) => brasilia.format(d);

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

/** Os últimos 12 meses, do mais antigo ao atual, no horário de Brasília. */
export function yearMonths(now = new Date()): string[] {
  const [y, m] = dayInBrasilia(now).split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 7));
}

const STUDY: Record<StudyType, string> = { CURSO: 'Curso', LIVRO: 'Livro', VIDEO: 'Vídeo', ARTIGO: 'Artigo', PODCAST: 'Podcast', LINK: 'Link' };
const POWERUP: Record<string, string> = { MENTORIA: 'Mentoria', CURSO: 'Curso', PROJETO: 'Projeto paralelo' };
const FREQUENCY: Record<string, string> = { Semanal: 'toda semana', Quinzenal: 'a cada 15 dias', Mensal: 'todo mês' };

/** O progresso é o de hoje mesmo num mês passado; concluído, sobra o tipo. */
const withProgress = (type: string, pct: number) => (pct >= 100 ? type : `${type} · ${pct}% hoje`);
/** Abaixo do total nunca arredonda para 100%. */
const percent = (progress: number, total: number) => (progress >= total ? 100 : Math.min(99, Math.round((progress / total) * 100)));
function powerUpDetail(p: YearSource['powerUps'][number]): string {
  const type = POWERUP[p.type] ?? p.type;
  if (p.type !== 'MENTORIA') return withProgress(type, p.progress);
  return p.frequency ? `${type} · ${FREQUENCY[p.frequency] ?? p.frequency}` : type;
}
function promotionDetail(data: unknown): string | null {
  const { de, para } = (data ?? {}) as { de?: string; para?: string };
  return [de && `De ${de}`, para && `${de ? 'para' : 'Para'} ${para}`].filter(Boolean).join(' ') || null;
}

export function yearLine(src: YearSource, now = new Date()): YearLine {
  const first = yearMonths(now)[0], today = dayInBrasilia(now);
  const inside = (day: string) => day.slice(0, 7) >= first && day <= today;
  /**
   * O dia de um registro, gravado à meia-noite UTC. A tela de registros usa a data UTC, que depois das 21h em Brasília já é a de amanhã:
   * por isso, o registro com a data UTC em que foi criado vale no dia de Brasília em que foi criado. Data futura: nulo.
   */
  const recorded = (e: { date: Date; createdAt: Date }) => {
    const date = utcDay(e.date), day = date === utcDay(e.createdAt) ? dayInBrasilia(e.createdAt) : date;
    return day > today ? null : day;
  };

  const checkins = src.checkins.filter(recorded), last = ultimoCheckin(checkins), lastDay = last && recorded(last);
  const open = retomadaDe(checkins)?.itens ?? [], count = (lista: 'COMBINADO' | 'PEDIDO') => open.filter((x) => x.lista === lista).length;
  const talk = lastDay ? { day: lastDay, days: (Date.parse(today) - Date.parse(lastDay)) / 86_400_000, combinados: count('COMBINADO'), pedidos: count('PEDIDO') } : null;

  const rows: { at: number; item: YearItem }[] = [];
  const add = (at: Date, fact: Omit<YearItem, 'isNew'>) => {
    const item = { ...fact, isNew: !!talk && fact.day > talk.day };
    if (inside(item.day)) rows.push({ at: at.getTime(), item });
  };

  const byMonth = new Map<string, NonNullable<YearSource['health']>[number]>(); // vale a última resposta do mês
  for (const h of src.health ?? []) {
    const month = dayInBrasilia(h.createdAt).slice(0, 7), cur = byMonth.get(month);
    if (!cur || h.createdAt > cur.createdAt) byMonth.set(month, h);
  }
  // só que houve: a nota e a observação ficam no deck
  for (const h of byMonth.values()) add(h.createdAt, { id: h.id, kind: 'SAUDE', day: dayInBrasilia(h.createdAt), step: null, title: 'Check-in de saúde', detail: null });

  const steps = (kind: 'POWERUP' | 'ESTUDO', s: Steps, title: string, detail: string) => {
    const start = dayInBrasilia(s.createdAt), end = s.completedAt && dayInBrasilia(s.completedAt);
    // entrada e conclusão no mesmo mês: fica só a conclusão
    if (start.slice(0, 7) !== end?.slice(0, 7)) add(s.createdAt, { id: `${s.id}:entrada`, kind, day: start, step: 'ENTRADA', title, detail });
    if (s.completedAt && end) add(s.completedAt, { id: `${s.id}:conclusao`, kind, day: end, step: 'CONCLUSAO', title, detail });
  };
  for (const p of src.powerUps) steps('POWERUP', p, p.name, powerUpDetail(p));
  // o curso que também é power up aparece uma vez só, em Power ups
  const linked = new Set(src.powerUps.map((p) => p.id));
  for (const s of src.studies) if (!s.powerUpId || !linked.has(s.powerUpId)) steps('ESTUDO', s, s.title, withProgress(STUDY[s.type], percent(s.progress, s.total)));

  for (const e of src.promotions) {
    const day = recorded(e);
    if (day) add(e.createdAt, { id: e.id, kind: 'PROMOCAO', day, step: null, title: e.title, detail: promotionDetail(e.data) });
  }

  const items = rows.sort((a, b) => b.item.day.localeCompare(a.item.day) || b.at - a.at).map((r) => r.item);
  return { items, talk, news: (['PROMOCAO', 'POWERUP', 'ESTUDO'] as const).filter((k) => items.some((i) => i.kind === k && i.isNew)) };
}
