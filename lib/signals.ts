import { currentCycleFor, cycleOf, cycleRange, type CycleMonths } from './cycles';
import { cycleLabel } from './format';

/** Sinais da carta em Time: quem precisa de uma conversa e por quê. Funções puras; quem pode ver a saúde é decidido em lib/teamSignals.ts. */
export type Signal = { kind: 'SAUDE'; text: string; cycle: string } | { kind: 'CHECKIN'; /** nulo: nunca teve */ days: number | null };
type Notas = { saude: number; design: number; produto: number; negocio: number };

/** A partir destes dias sem check-in, a carta avisa. */
export const CHECKIN_DAYS = 30;

const LOW = [['saude', 'Saúde em baixa'], ['design', 'Clareza de design em baixa'], ['produto', 'Clareza de produto em baixa'], ['negocio', 'Clareza de negócio em baixa']] as const;
/** Texto da nota mais baixa entre as que são 1 ou 2; no empate, a primeira na ordem das cartas. */
export function lowHealth(r: Notas): string | null {
  return LOW.filter(([d]) => r[d] <= 2).sort(([a], [b]) => r[a] - r[b])[0]?.[1] ?? null;
}

/** Dias entre as datas, sem a hora, como em `retomadaDe` (lib/checkin.ts). Data futura conta como 0. */
const daysFrom = (d: Date, now: Date) => Math.max(0, Math.floor(now.getTime() / 86_400_000) - Math.floor(d.getTime() / 86_400_000));

/** `last`: data do último check-in não arquivado. Sem nenhum, conta desde a entrada da pessoa na Coops. */
export function checkinSignal(last: Date | null, createdAt: Date, now = new Date()): Signal | null {
  const days = daysFrom(last ?? createdAt, now);
  return days < CHECKIN_DAYS ? null : { kind: 'CHECKIN', days: last ? days : null };
}

/** `last`: a resposta mais recente. Compara datas, não ids: a duração do ciclo do projeto pode ter mudado depois dela. */
export function healthSignal(last: (Notas & { cycle: string }) | null, months: CycleMonths, now = new Date()): Signal | null {
  const text = last && lowHealth(last), answered = last && cycleRange(last.cycle);
  if (!text || !answered) return null;
  const current = cycleRange(currentCycleFor(months, now))!;
  const previous = cycleRange(cycleOf(new Date(current.start.getTime() - 1), months))!;
  return answered.end > previous.start ? { kind: 'SAUDE', text, cycle: last.cycle } : null;
}

const urgency = (signals: Signal[]) => { const c = signals.find((s) => s.kind === 'CHECKIN'); return [signals.some((s) => s.kind === 'SAUDE') ? 1 : 0, c ? c.days ?? Infinity : 0]; };
/** Ordem do filtro: primeiro quem tem sinal de saúde, depois quem está há mais tempo sem check-in (nunca ter tido é o maior tempo). */
export function byAttention(a: { signals: Signal[] }, b: { signals: Signal[] }): number {
  const [ha, da] = urgency(a.signals), [hb, db] = urgency(b.signals);
  return hb - ha || (da === db ? 0 : db - da);
}

export const signalText = (s: Signal) => (s.kind === 'SAUDE' ? s.text : s.days === null ? 'Nenhum check-in ainda' : `Sem check-in há ${s.days} dias`);
/** Segunda linha da saúde: de quando é a resposta e quem vê. */
export const signalNote = (s: Signal) => (s.kind === 'SAUDE' ? `${cycleLabel(s.cycle)} · Só você vê` : null);
/** Texto completo de um sinal, em uma linha. */
export const signalLabel = (s: Signal) => [signalText(s), signalNote(s)].filter(Boolean).join(' · ');
/** Nome acessível da carta: substitui o conteúdo para o leitor de tela, então leva os sinais. */
export const cardName = (name: string, signals: Signal[]) => [`Abrir ${name}`, ...signals.map(signalLabel)].join('. ');
