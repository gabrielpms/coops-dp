import { OUTCOMES, RESULTS } from '@/components/initiative/outcomes';
import { ECO_DECKS, ECO_RULES, LEARNING_KIND, type EcoCardView, type EcoColor, type EcoDeckId, type EcoDirection } from '@/lib/ecosystem';
import { pad2, plural } from '@/lib/format';

/** Textos e cores de cada deck. As regras de campos (tipos, níveis, notas) ficam em lib/ecosystem.ts. */
export type EcoDeckMeta = {
  title: string; sub: string; noun: string; /** rótulo do texto na carta em foco */ dLabel: string; bg: string; b1: string; b2: string; add: string; addSub: string;
  q1: string; h1: string; kL?: string; tL: string; tPh: string; sugg?: string[]; q2: string; h2: string; dPh: string;
  xL?: string; xFmt?: string; s1L?: string; s1Ph?: string; s2L?: string; s2Ph?: string; emptyTitle: string; emptyText: string; emptyCta: string;
};
export const ECO_META: Record<EcoDeckId, EcoDeckMeta> = {
  visao: {
    title: 'Visão do produto', sub: 'Visão, estratégia, proposta de valor e diferencial do produto.', noun: 'VISÃO', dLabel: 'EM DETALHE',
    bg: 'var(--lilac-300)', b1: 'var(--lilac-500)', b2: 'var(--lilac-700)',
    add: 'Carta de visão', addSub: 'Registre a visão, a estratégia, a proposta de valor ou o diferencial',
    q1: 'O que você quer registrar?', h1: 'Escolha o tipo e escreva em uma frase.',
    kL: 'TIPO', tL: 'Em uma frase', tPh: 'Ex.: A primeira conta que a pessoa entende sozinha',
    q2: 'Explique em poucas linhas', h2: 'O que o time precisa lembrar na hora de decidir.', dPh: 'Ex.: Em 2027, quem abre a primeira conta escolhe a Nimbo porque entende tudo sem precisar perguntar.',
    emptyTitle: 'Ainda não tem visão registrada', emptyText: 'Comece pela visão: aonde o produto quer chegar. Depois registre a estratégia, a proposta de valor e o diferencial.', emptyCta: 'Escrever a visão',
  },
  desafios: {
    title: 'Desafios do momento', sub: 'Os principais problemas e gaps que estamos enfrentando no ciclo.', noun: 'DESAFIO', dLabel: 'O QUE ESTÁ ACONTECENDO',
    bg: 'var(--deck-jornada)', b1: '#E06A3C', b2: '#B84F26',
    add: 'Desafio', addSub: 'Registre um problema ou um gap do ciclo',
    q1: 'Qual é o desafio?', h1: 'Diga se é um problema que já acontece ou um gap que falta cobrir.',
    kL: 'TIPO', tL: 'O desafio em uma frase', tPh: 'Ex.: Metade abandona o cadastro na selfie',
    q2: 'O que está acontecendo?', h2: 'Quem sente, desde quando e o que já se sabe.', dPh: 'Ex.: A validação de identidade falha com pouca luz e a pessoa não sabe o que fazer.',
    xL: 'IMPACTO', xFmt: 'IMPACTO ',
    emptyTitle: 'Nenhum desafio no ciclo', emptyText: 'Registre o que trava o produto agora. O time usa este deck para decidir onde focar.', emptyCta: 'Registrar o primeiro desafio',
  },
  apostas: {
    title: 'Apostas', sub: 'As nossas principais apostas no ciclo.', noun: 'APOSTA', dLabel: 'HIPÓTESE',
    bg: 'var(--deck-brain)', b1: '#D987B8', b2: '#B0668F',
    add: 'Aposta', addSub: 'Escreva a hipótese e o quanto o time confia nela',
    q1: 'Qual é a aposta?', h1: 'O que o time está apostando neste ciclo e em que pé ela está.',
    kL: 'STATUS', tL: 'A aposta em uma frase', tPh: 'Ex.: Tutorial em 3 cartas no primeiro acesso',
    q2: 'Qual é a hipótese?', h2: 'Use o formato: se fizermos isso, então aquilo acontece.', dPh: 'Se ..., então ...',
    xL: 'CONFIANÇA', xFmt: 'CONFIANÇA ',
    emptyTitle: 'Nenhuma aposta no ciclo', emptyText: 'Uma aposta é uma hipótese que o time escolheu perseguir. Escreva no formato "se..., então...".', emptyCta: 'Fazer a primeira aposta',
  },
  features: {
    title: 'Key features', sub: 'Os recursos principais do produto.', noun: 'RECURSO', dLabel: 'O QUE RESOLVE',
    bg: 'var(--deck-skills)', b1: '#D9B84B', b2: '#B8962F',
    add: 'Recurso', addSub: 'Registre um recurso principal e como ele está',
    q1: 'Qual é o recurso?', h1: 'Um recurso que a pessoa reconhece e usa.',
    kL: 'STATUS', tL: 'Nome do recurso', tPh: 'Ex.: Cartão virtual',
    q2: 'O que ele resolve?', h2: 'O problema da pessoa que o recurso resolve e como ele está indo.', dPh: 'Ex.: Comprar online na hora, sem esperar o cartão físico.',
    s1L: 'ADOÇÃO OU PRAZO', s1Ph: 'Ex.: 64% usam',
    emptyTitle: 'Nenhum recurso cadastrado', emptyText: 'Liste os recursos que fazem a pessoa escolher o produto. Eles ajudam o time a não perder o foco.', emptyCta: 'Cadastrar o primeiro recurso',
  },
  dims: {
    title: 'Dimensões estratégicas', sub: 'Os eixos em que o produto precisa ser forte e onde ele está hoje.', noun: 'DIMENSÃO', dLabel: 'POR QUE IMPORTA',
    bg: 'var(--deck-saude)', b1: '#7FB8DD', b2: '#4F8DB3',
    add: 'Dimensão', addSub: 'Defina um eixo e compare hoje com o alvo do ciclo',
    q1: 'Qual é a dimensão?', h1: 'Um eixo em que o produto precisa ganhar para vencer.',
    tL: 'Nome da dimensão', tPh: 'Ex.: Confiança', sugg: ['Confiança', 'Simplicidade', 'Velocidade', 'Preço', 'Conveniência', 'Personalização'],
    q2: 'Onde ela está hoje?', h2: 'Por que ela importa e a nota de hoje e do alvo, de 1 a 5.', dPh: 'Ex.: A pessoa sente que o dinheiro dela está seguro.',
    emptyTitle: 'Nenhuma dimensão definida', emptyText: 'Escolha de 3 a 5 eixos em que o produto precisa ser forte e dê a nota de hoje e do alvo.', emptyCta: 'Definir a primeira dimensão',
  },
  indicadores: {
    title: 'Indicadores', sub: 'Como acompanhamos o produto.', noun: 'INDICADOR', dLabel: 'COMO É CALCULADO',
    bg: 'var(--deck-alavancas)', b1: '#9FD68A', b2: '#74B35E',
    add: 'Indicador', addSub: 'Registre o indicador, o valor de hoje e a meta',
    q1: 'Qual indicador?', h1: 'O nome e a frequência com que o time olha para ele.',
    kL: 'FREQUÊNCIA', tL: 'Nome do indicador', tPh: 'Ex.: Ativação em 7 dias',
    q2: 'Como ele está?', h2: 'Como é calculado, o valor de hoje, a meta do ciclo e se ele melhora subindo ou caindo.', dPh: 'Ex.: Pessoas que fazem 3 transações nos primeiros 7 dias.',
    s1L: 'VALOR DE HOJE', s1Ph: 'Ex.: 42%', s2L: 'META DO CICLO', s2Ph: 'Ex.: 55%',
    emptyTitle: 'Nenhum indicador ainda', emptyText: 'Registre os números que mostram se o produto vai bem. Valor de hoje e meta do ciclo, lado a lado.', emptyCta: 'Cadastrar o primeiro indicador',
  },
  experimentos: {
    title: 'Experimentos', sub: 'O que estamos testando no ciclo.', noun: 'EXPERIMENTO', dLabel: 'HIPÓTESE E RESULTADO',
    bg: 'var(--deck-agente)', b1: '#5FC4A4', b2: '#3E9E80',
    add: 'Experimento', addSub: 'Registre o teste, a métrica e o resultado',
    q1: 'O que vocês estão testando?', h1: 'O teste em uma frase e em que pé ele está.',
    kL: 'STATUS', tL: 'Nome do experimento', tPh: 'Ex.: Selfie com guia de luz',
    q2: 'Hipótese e resultado', h2: 'O que vocês esperam, como vão medir e, se acabou, o que deu.', dPh: 'Ex.: Um guia de enquadramento reduz as falhas da selfie.',
    s1L: 'MÉTRICA', s1Ph: 'Ex.: Conclusão do cadastro',
    emptyTitle: 'Nada sendo testado', emptyText: 'Cada aposta merece um experimento. Registre o teste, a métrica e o resultado quando sair.', emptyCta: 'Registrar o primeiro experimento',
  },
  insights: {
    title: 'Insights', sub: 'Os principais insights e aprendizados do ciclo.', noun: 'INSIGHT', dLabel: 'EVIDÊNCIA',
    bg: 'var(--paper)', b1: '#D9D4C8', b2: '#B5AF9F',
    add: 'Insight', addSub: 'Registre o que o time aprendeu e de onde veio',
    q1: 'O que o time aprendeu?', h1: 'O aprendizado em uma frase e de onde ele veio.',
    kL: 'FONTE', tL: 'O aprendizado', tPh: 'Ex.: Quem usa o cartão virtual na 1ª semana fica 2x mais',
    q2: 'O que mostrou isso?', h2: 'A evidência: quantas pessoas, qual dado, qual teste.', dPh: 'Ex.: Coorte de setembro, 4.200 contas abertas.',
    emptyTitle: 'Nenhum insight no ciclo', emptyText: 'Guarde aqui o que o time aprendeu com pesquisa, dados e experimentos. É a memória do produto.', emptyCta: 'Registrar o primeiro insight',
  },
};
export const ECO_PILE: Record<EcoColor, { bg: string; b1: string; b2: string; label: string }> = {
  lilas: { bg: 'var(--lilac-300)', b1: 'var(--lilac-500)', b2: 'var(--lilac-700)', label: 'Lilás' },
  menta: { bg: 'var(--deck-agente)', b1: '#5FC4A4', b2: '#3E9E80', label: 'Menta' },
  rosa: { bg: 'var(--deck-brain)', b1: '#D987B8', b2: '#B0668F', label: 'Rosa' },
  amarelo: { bg: 'var(--deck-skills)', b1: '#D9B84B', b2: '#B8962F', label: 'Amarelo' },
  azul: { bg: 'var(--deck-saude)', b1: '#7FB8DD', b2: '#4F8DB3', label: 'Azul' },
  laranja: { bg: 'var(--deck-jornada)', b1: '#E06A3C', b2: '#B84F26', label: 'Laranja' },
  verde: { bg: 'var(--deck-alavancas)', b1: '#9FD68A', b2: '#74B35E', label: 'Verde' },
};

/** Para onde o indicador precisa ir, como a pessoa lê. */
export const DIRECTION_TEXT: Record<Exclude<EcoDirection, ''>, string> = { sobe: 'Subindo', cai: 'Caindo' };

export type EcoCycle = { id: string; short: string; week: number; total: number };
/** "Q4", com o ano quando não é o do ciclo atual. */
export const cycleName = (cycle: string, now: EcoCycle) => { const [y, q] = cycle.split('-'); return y === now.id.split('-')[0] ? q : `${q} ${y}`; };
/** "Q4 · semana 12 de 13" no ciclo atual; nos outros, só o nome. */
export const cycleLine = (cycle: string, now: EcoCycle) => (cycle === now.id ? `${now.short} · semana ${now.week} de ${now.total}` : cycleName(cycle, now));

export type CardLike = Omit<EcoCardView, 'id'>;
/** O que a carta mostra: a mesma leitura na mesa, no resumo do deck de perguntas e na carta em foco. */
export function cardFace(c: CardLike, now: EcoCycle) {
  const m = ECO_META[c.deck];
  const foot = c.deck === 'dims' ? `Hoje ${c.scoreNow ?? 0} de 5 · alvo ${c.scoreTarget ?? 0} de 5`
    : c.deck === 'experimentos' ? (c.value ? `Métrica: ${c.value}` : 'Sem métrica definida')
    : c.deck === 'features' ? c.value || 'Sem dado de adoção'
    : c.deck === 'indicadores' ? `${c.kind ? `${c.kind} · ` : ''}${c.direction === 'cai' ? 'melhora caindo · ' : ''}${c.target ? `meta ${c.target}` : 'sem meta'}`
    : c.deck === 'desafios' ? (c.kind === 'Gap' ? 'Gap · falta cobrir' : 'Problema · já acontece')
    : `${c.origin?.result ? `${RESULTS[c.origin.result]} · ` : ''}Ciclo ${cycleName(c.cycle, now)}`;
  return {
    kicker: m.noun + (c.kind && c.deck !== 'indicadores' ? ` · ${c.kind.toUpperCase()}` : ''),
    tag: c.origin ? OUTCOMES[c.origin.outcome].toUpperCase() : m.xFmt && c.level ? m.xFmt + c.level.toUpperCase() : c.deck === 'features' ? c.value.toUpperCase() : '',
    big: c.deck === 'indicadores' ? c.value : '', bigLabel: c.target ? `META ${c.target}` : 'HOJE',
    title: c.title || 'Sem título', foot,
  };
}

/** Plural dos tipos no resumo da pilha. O que não está aqui não muda ("2 validando", "2 em uso", "2 suporte"). */
const KIND_MANY: Record<string, string> = {
  'Visão': 'visões', 'Estratégia': 'estratégias', 'Proposta de valor': 'propostas de valor', 'Diferencial': 'diferenciais', 'Problema': 'problemas', 'Gap': 'gaps',
  'Planejado': 'planejados', 'Concluído': 'concluídos', 'Pesquisa': 'pesquisas', 'Experimento': 'experimentos', [LEARNING_KIND]: 'iniciativas',
};
/** Resumo do deck no rodapé da pilha. */
export function deckFoot(deck: EcoDeckId, cards: EcoCardView[]): string {
  const n = cards.length;
  if (!n) return 'Deck vazio · comece pela primeira carta';
  if (deck === 'dims') return `Média hoje ${(cards.reduce((s, c) => s + (c.scoreNow ?? 0), 0) / n).toFixed(1).replace('.', ',')} de 5`;
  if (deck === 'indicadores') { const c = cards[0]; return `${c.title}: ${c.value || '—'}${c.target ? ` · meta ${c.target}` : ''}`; }
  const first = (kind: string) => cards.findIndex((c) => c.kind === kind);
  const top = kindCounts(deck, cards).sort((a, b) => b.n - a.n || first(a.kind) - first(b.kind)).slice(0, 2);
  return top.length ? top.map((k) => `${k.n} ${plural(k.n, k.kind.toLowerCase(), KIND_MANY[k.kind] ?? k.kind.toLowerCase())}`).join(' · ') : `${n} ${plural(n, 'carta', 'cartas')}`;
}
/** Só os tipos que têm carta, na ordem do deck. Em Insights, o aprendizado das iniciativas vem por último. */
export const kindCounts = (deck: EcoDeckId, cards: EcoCardView[]) => [...(ECO_RULES[deck].kinds ?? []), ...(deck === 'insights' ? [LEARNING_KIND] : [])].map((kind) => ({ kind, n: cards.filter((c) => c.kind === kind).length })).filter((k) => k.n > 0);

/** Lê "42%", "4.8", "R$ 1.200,50" ou "3 dias". Ponto seguido de 3 algarismos é milhar; nos outros casos, decimal. */
const NUMBER = /^([\p{L}\s$€£%/]*)(?:([1-9]\d{0,2}(?:\.\d{3})+)(,\d+)?|(\d+(?:[.,]\d+)?))([\p{L}\s$€£%/]*)$/u;
function readNumber(text: string): { n: number; unit: string } | null {
  const m = NUMBER.exec(text.trim());
  if (!m) return null;
  const [, before, thousands, cents = '', plain, after] = m;
  const raw = thousands ? thousands.replace(/\./g, '') + cents : plain;
  return { n: Number(raw.replace(',', '.')), unit: `${before.trim()}|${after.trim()}`.toLowerCase() };
}
/**
 * Quanto da meta já foi alcançado, na direção do indicador, e o texto que explica o número. Null quando não dá para
 * afirmar: texto que não é um número claro ou unidades diferentes. Sem direção (cartas antigas), valor acima da meta
 * também não mostra nada, porque não sabemos se maior é melhor. A porcentagem para em 99 até a meta ser atingida.
 * Caindo não diz a porcentagem em texto: com 8% e meta 5%, "63% da meta" se lê como meta batida.
 */
export function goalProgress(value: string, target: string, direction: EcoDirection): { /** null: não há barra */ pct: number | null; /** linha principal */ text: string | null; /** linha de apoio */ note: string | null } | null {
  const v = readNumber(value), t = readNumber(target);
  if (!v || !t || v.unit !== t.unit) return null;
  const share = (part: number, whole: number) => Math.min(99, Math.round((part / whole) * 100));
  if (!direction) {
    if (t.n <= 0 || v.n > t.n) return null;
    const pct = v.n === t.n ? 100 : share(v.n, t.n);
    return { pct, text: null, note: `${pct}% da meta do ciclo` };
  }
  const up = direction === 'sobe';
  if (up ? v.n >= t.n : v.n <= t.n) return { pct: 100, text: 'Meta atingida', note: null };
  // espaço que não quebra: o "R$" não se separa do número
  const whole = (s: string) => s.trim().replace(/\s+/g, '\u00a0');
  const text = `Falta ${up ? 'subir' : 'cair'} de ${whole(value)} para ${whole(target)}`;
  if (!up) return { pct: t.n === 0 ? null : share(t.n, v.n), text, note: null };
  const pct = share(v.n, t.n);
  return { pct, text, note: `${pct}% da meta do ciclo` };
}
export const betsInPlay = (cards: EcoCardView[]) => cards.filter((c) => c.deck === 'apostas' && (c.kind === 'Em aberto' || c.kind === 'Validando')).length;
export const stat = (n: number, one: string, many: string): [string, string] => [pad2(n), plural(n, one, many)];
export const initial = (name: string) => (Array.from(name.trim())[0] ?? '?').toUpperCase();
export const sortDecks = (ids: EcoDeckId[]) => ECO_DECKS.filter((d) => ids.includes(d));
