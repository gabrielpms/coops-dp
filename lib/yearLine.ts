import type { StudyType } from '@prisma/client';
import { lowHealth } from './signals';

// O ano da pessoa em uma linha (docs/iniciativas/linha-do-tempo/especificacao.md). Funções puras; quem vê a saúde é decidido antes, em lib/yearLineData.ts.

export type YearKind = 'SAUDE' | 'POWERUP' | 'ESTUDO' | 'PROMOCAO';
export type YearItem = {
  id: string; kind: YearKind;
  /** AAAA-MM-DD; o mês é `day.slice(0, 7)` */
  day: string;
  /** só em POWERUP e ESTUDO */
  step: 'ENTRADA' | 'CONCLUSAO' | null;
  title: string; detail: string | null;
};
export type YearLine = {
  /** 12 × AAAA-MM, do mais antigo ao atual */
  months: string[];
  /** assuntos que este usuário vê; sem 'SAUDE' quando não pode */
  kinds: YearKind[];
  /** do mais antigo ao mais novo, só dentro de `months` */
  items: YearItem[];
  /** AAAA-MM-DD, se dentro de `months` */
  lastCheckin: string | null;
};

type Steps = { id: string; createdAt: Date; completedAt: Date | null; progress: number };
export type YearSource = {
  /** nulo: este usuário não vê a saúde */
  health: { id: string; createdAt: Date; saude: number; design: number; produto: number; negocio: number; note: string | null }[] | null;
  powerUps: (Steps & { type: string; name: string; frequency: string | null })[];
  studies: (Steps & { type: StudyType; title: string; total: number; powerUpId: string | null })[];
  promotions: { id: string; date: Date; createdAt: Date; title: string; data: unknown }[];
  lastCheckin: Date | null;
};

const brasilia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** O dia (AAAA-MM-DD) de um instante, no horário de Brasília. */
export const dayInBrasilia = (d: Date) => brasilia.format(d);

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
  const months = yearMonths(now), today = dayInBrasilia(now), utcToday = now.toISOString().slice(0, 10);
  const inside = (day: string) => day.slice(0, 7) >= months[0] && day <= today;
  /**
   * O dia de um registro, gravado à meia-noite UTC. A tela de registros usa a data UTC, que depois das 21h em Brasília já é a de amanhã:
   * até a meia-noite daqui, esse registro conta como de hoje. Data futura de verdade: nulo.
   */
  const recorded = (d: Date) => { const day = d.toISOString().slice(0, 10); return day > utcToday ? null : day > today ? today : day; };

  const rows: { at: number; item: YearItem }[] = [];
  const add = (at: Date, item: YearItem) => { if (inside(item.day)) rows.push({ at: at.getTime(), item }); };

  const byMonth = new Map<string, NonNullable<YearSource['health']>[number]>(); // vale a última resposta do mês
  for (const h of src.health ?? []) {
    const month = dayInBrasilia(h.createdAt).slice(0, 7), cur = byMonth.get(month);
    if (!cur || h.createdAt > cur.createdAt) byMonth.set(month, h);
  }
  for (const h of byMonth.values()) {
    const avg = ((h.saude + h.design + h.produto + h.negocio) / 4).toFixed(1).replace('.', ',');
    add(h.createdAt, { id: h.id, kind: 'SAUDE', day: dayInBrasilia(h.createdAt), step: null, title: `Média ${avg} de 5`, detail: h.note?.trim() || lowHealth(h) });
  }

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
    const day = recorded(e.date);
    if (day) add(e.createdAt, { id: e.id, kind: 'PROMOCAO', day, step: null, title: e.title, detail: promotionDetail(e.data) });
  }

  const last = src.lastCheckin && recorded(src.lastCheckin);
  return {
    months,
    kinds: [...(src.health ? ['SAUDE' as const] : []), 'POWERUP', 'ESTUDO', 'PROMOCAO'],
    items: rows.sort((a, b) => (a.item.day < b.item.day ? -1 : a.item.day > b.item.day ? 1 : a.at - b.at)).map((r) => r.item),
    lastCheckin: last && inside(last) ? last : null,
  };
}
