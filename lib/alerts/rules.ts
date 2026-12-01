/**
 * Coops · DS · Avisos — regras puras (sem DOM, sem banco).
 * Ordem, agrupamento, dispensa e "quem resolve". Testadas em tests/alerts.test.ts.
 */
export type Severity = 'block' | 'warn' | 'info';
export type AlertIcon = 'plug' | 'cal' | 'sync' | 'gauge' | 'people' | 'info' | 'warn' | 'stop';
export type Resolver = 'manager' | 'inviter' | 'self' | 'none';
/** Página onde o aviso acontece: ele só aparece lá (avisos são contextuais, nunca globais). */
export type AlertPage = 'iniciativas' | 'mesa' | 'time' | 'skills';
export type ViewerRole = 'manager' | 'member';

export type Alert = {
  id: string;                          // estável, ex.: "integration:anthropic"
  severity: Severity;
  pages: AlertPage[];                  // onde aparece: só nessas páginas
  category: string;                    // "Conta" | "Integrações" | "Uso" | "Time"
  icon: AlertIcon;
  title: string;                       // o efeito para a pessoa, não o erro técnico
  body: string;                        // 1 frase com a alternativa ou o prazo
  action: { label: string; key: string };
  resolver: Resolver;
  groupKey?: string;
  triggers?: string[];                 // ações do app que fazem um aviso dispensado voltar
  createdAt: number;                   // epoch ms
  children?: string[];                 // ids agrupados (preenchido por groupAlerts)
};
export type Dismissed = Record<string, number>; // { [alertId]: epochMs }

export const SEVERITY: Record<Severity, { rank: number; label: string; dismissible: boolean }> = {
  block: { rank: 0, label: 'Bloqueio', dismissible: false },
  warn: { rank: 1, label: 'Atenção', dismissible: true },
  info: { rank: 2, label: 'Info', dismissible: true },
};
export const DISMISS_TTL = 7 * 24 * 60 * 60 * 1000; // dispensado volta após 7 dias
export const RESOLVER_LABEL: Record<Resolver, string> = {
  manager: 'Manager resolve', inviter: 'Quem convidou resolve', self: 'Você resolve', none: 'Só para saber',
};

/** Regra 01 · Ordem: gravidade, depois o mais recente. */
export function sortAlerts<T extends Alert>(alerts: T[]): T[] {
  return [...alerts].sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank || b.createdAt - a.createdAt);
}

const defaultGroupTitle = (items: Alert[]) => `${items.length} ${items[0].category.toLowerCase()} pedem a mesma ação`;

/** Regra 03 · Agrupar: mesma causa (groupKey) e mesma ação viram um aviso, com a maior gravidade do grupo. */
export function groupAlerts(alerts: Alert[], groupTitle: (items: Alert[]) => string = defaultGroupTitle): Alert[] {
  const out: Alert[] = [];
  const groups = new Map<string, Alert[]>();
  for (const a of alerts) {
    if (!a.groupKey) { out.push(a); continue; }
    const k = `${a.groupKey}|${a.action.key}`;
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  for (const items of groups.values()) {
    if (items.length === 1) { out.push(items[0]); continue; }
    const top = sortAlerts(items)[0];
    out.push({
      ...top, id: `group:${top.groupKey}`, title: groupTitle(items), body: items.map((i) => i.title).join(' · '),
      createdAt: Math.max(...items.map((i) => i.createdAt)), children: items.map((i) => i.id),
    });
  }
  return out;
}

/** Regra 04 · Dispensar: por pessoa. Bloqueio nunca. Volta após DISMISS_TTL ou quando o app chama retrigger. */
export function isDismissed(alert: Alert, dismissed: Dismissed, now = Date.now()): boolean {
  if (!SEVERITY[alert.severity].dismissible) return false;
  return (alert.children ?? [alert.id]).every((id) => dismissed[id] !== undefined && now - dismissed[id] < DISMISS_TTL);
}

/** Regra 05 · Quem resolve: se é o manager e quem vê não é, a ação vira "Avisar o manager". */
export function actionFor(alert: Alert, viewerRole: ViewerRole): Alert['action'] {
  if (alert.resolver === 'manager' && viewerRole !== 'manager') return { label: 'Avisar o manager', key: `notify-manager:${alert.id}` };
  return alert.action;
}

/** Pipeline completo: agrupa, tira dispensados e ordena. */
export function visibleAlerts(alerts: Alert[], { dismissed = {}, now = Date.now(), groupTitle }: { dismissed?: Dismissed; now?: number; groupTitle?: (items: Alert[]) => string } = {}): Alert[] {
  return sortAlerts(groupAlerts(alerts, groupTitle).filter((a) => !isDismissed(a, dismissed, now)));
}

/** Resumo para o pill: total, gravidade de topo, pontos (máx. 5 + "+N"). */
export function pillSummary(list: Alert[], maxDots = 5) {
  return { count: list.length, top: list[0]?.severity ?? null, dots: list.slice(0, maxDots).map((a) => a.severity), more: Math.max(0, list.length - maxDots) };
}

/** Regra 04 · ids dispensados que voltam quando a pessoa tenta uma ação afetada. */
export function retriggerIds(alerts: Alert[], dismissed: Dismissed, actionKey: string): string[] {
  return alerts.filter((a) => (a.triggers ?? []).includes(actionKey) && dismissed[a.id] !== undefined).map((a) => a.id);
}
