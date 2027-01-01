'use client';
import { AddCard, Card, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { EmptyBox, EmptyPanel } from '@/components/ds/EmptyState';
import { FilterPill } from '@/components/ds/FilterPill';
import { RadioPills } from '@/components/ds/RadioPills';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { BGS, HAIRS, SKINS } from '@/components/avatar/Avatar';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { AppHeader } from '@/components/ds/AppHeader';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { LongText } from '@/components/ds/LongText';
import { SuggestionCard } from '@/components/person/SuggestionCard';
import { YearTag } from '@/components/person/YearTag';
import type { SuggestionView } from '@/lib/suggestions';
import type { YearItem, YearLine } from '@/lib/yearLine';
import { FocusBody, FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { InfoTip } from '@/components/ds/InfoTip';
import { OpenDetail } from '@/components/ds/OpenDetail';
import { TeamList } from '@/components/initiative/InitiativeTeam';
import { PasswordField } from '@/components/ds/PasswordField';
import { ProjectProvider } from '@/components/ds/ProjectContext';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { IconBino, IconUsers } from '@/components/ds/icons/AdminIcons';
import { label } from '@/components/ds/tokens';
import { ECO_PILE } from '@/components/ecosystem/meta';
import { Choices, EcoEmpty, Meter, RemoveLink, SectionHead } from '@/components/ecosystem/parts';
import { AccessFields } from '@/components/team/AccessFields';
import { SquadChoice } from '@/components/team/SquadChoice';
import { AddRow, ChipList, SkillChips, SummaryRow } from '@/components/wizard/parts';
import { noSkillEdits } from '@/components/wizard/skillEdits';
import { useSkillEditor } from '@/components/wizard/useSkillEditor';

const noop = () => {};
const col = { display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' } as const;
const SKILLS = [{ id: 'ds-1', name: 'Pesquisa com usuários', ratedPeople: 2 }, { id: 'ds-2', name: 'Facilitação' }];
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-28)', alignItems: 'start' } as const;
const lightCard = { ...col, background: 'var(--deck-skills)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', borderRadius: 'var(--r-22)', padding: 'var(--sp-20)', minWidth: 0 } as const;
const Name = ({ children }: { children: string }) => <span style={label(11, '0')}>{children}</span>;

/** Cabeçalho das telas logadas, com e sem projeto. `inert`: é só vitrine, não navega nem encerra a sessão de quem abriu a página. */
export function HeaderDemo() {
  const project = { id: 'exemplo', name: 'Nimbo Pay', mePersonId: 'exemplo', manager: { name: 'Carla', isMe: false } };
  return (
    <div style={{ ...col, gap: 'var(--sp-28)' }}>
      <div style={col}><Name>Manager, fora de um projeto</Name><div inert><AppHeader name="Carla" email="carla@exemplo.com" role="MANAGER" /></div></div>
      <div style={col}><Name>IC, dentro de um projeto</Name><div inert><ProjectProvider value={project}><AppHeader name="Mariana" email="mariana@exemplo.com" role="IC" /></ProjectProvider></div></div>
    </div>
  );
}

/** Painel que sobe da base: o de verdade, aberto pelo botão. */
export function SheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="accent" size="md" onClick={() => setOpen(true)} style={{ alignSelf: 'flex-start' }}>Abrir o painel</Button>
      {open && <BottomSheet tag="DS · PAINEL" title="Título do painel" sub="Um painel por vez." onClose={() => setOpen(false)}><p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>Aqui entram os decks de perguntas e os formulários. Esc, o X e o clique fora fecham.</p></BottomSheet>}
    </>
  );
}

/** Carta, pilha, carta encerrada e as cartas de criar, com os componentes das telas. */
export function PileDemo() {
  const eco = ECO_PILE.lilas;
  return (
    <div style={grid}>
      <AdminCard bg="var(--deck-skills)" icon={<IconUsers bg="var(--deck-skills)" />} big="12" bigLabel="NÚMERO" kicker="CARTA" title="Carta comum" foot="Levanta e inclina no hover" onClick={noop} aria="Exemplo de carta comum" />
      <DeckPile id="ds-pilha" href="#cartas-e-pilha" aria="Exemplo de pilha de cartas" {...eco}><CardTop icon={<EcoIcon name="eco" />} big="04" bigLabel="CARTAS" /><CardKicker>PILHA</CardKicker><CardTitle>Pilha de cartas</CardTitle><CardFoot>Abre em leque no hover</CardFoot></DeckPile>
      <AdminCard bg="var(--ink-300)" icon={<IconUsers bg="var(--ink-300)" />} big="03" bigLabel="NÚMERO" kicker="ENCERRADA" title="Carta encerrada" foot="Mesma carta, em cinza" onClick={noop} aria="Exemplo de carta encerrada" />
      <Card as="div" size="free" bg="var(--paper)"><CardKicker>TEXTO LONGO</CardKicker><LongText lines={4} about="O que acontece com um texto que não cabe?" kicker="EXEMPLO › TEXTO LONGO">{'Um texto que a pessoa escreveu aparece cortado quando não cabe na carta. Tocar no trecho ou em “Ver tudo” abre o texto inteiro na carta em foco, com a pergunta como título, e a carta de origem não muda de tamanho. Quando o texto é curto, o botão não aparece, e a carta fica do tamanho do que foi escrito.'}</LongText></Card>
      <AddCard title="Nova carta" sub="A mesma em todas as telas" onClick={noop} />
      <AddCard title="Este deck ainda não tem cartas" cta="Cadastrar a primeira carta" onClick={noop} />
    </div>
  );
}

const GUESSES = ['A core action é concluir o cadastro e criar a primeira conta. O contexto fala em “ativação”, sem dizer qual ação conta.', 'As telas enviadas são a versão atual em produção, e não uma proposta nova.', 'O público principal é quem abre a conta sozinho pelo celular, sem ajuda do atendimento.'];
const TEAM = ['Marina Duarte', 'Caio Prado', 'Ana Reis', 'Joana Alves', 'Bruno Sá', 'Rafael Nunes', 'Lívia Monteiro', 'Téo Barros', 'Beatriz Albuquerque Fontes'].map((name, i) => ({ id: `ds-p${i}`, name, avatar: { ...DEFAULT_AVATAR_CFG, hairStyle: HAIRS[i % HAIRS.length], skin: SKINS[i % SKINS.length], bg: BGS[i % BGS.length] } }));
const LONG = `Na maior parte dos casos é a própria pessoa, pelo celular, e quase sempre na primeira semana depois de receber o convite da empresa. O gerente de conta entra em duas situações: quando o documento é recusado mais de uma vez e quando a empresa contrata mais de cinquenta pessoas no mesmo mês.

Nos dois casos ele abre a conta junto com a pessoa, por telefone, e usa a mesma tela. Não existe uma visão só para ele, e foi isso que gerou a dúvida: quem digita não é quem é o dono dos dados.

O que ficou combinado: o fluxo principal é desenhado para a própria pessoa. O caso assistido entra como variação do passo 3, com uma frase que diga de quem são os dados.`;
const say = (t: string) => <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{t}</p>;
const DETAILS: Record<'tag' | 'guesses' | 'team' | 'card', { bg: string; kicker: string; title: string; node: ReactNode }> = {
  tag: { bg: 'var(--deck-skills)', kicker: 'EXEMPLO › TAG', title: 'Designer II', node: say('A tag mostra o essencial. O detalhe abre aqui, a partir dela, e volta para ela ao fechar com Esc, com o botão ou com um clique fora.') },
  guesses: { bg: 'var(--paper)', kicker: 'ANÁLISE DO AGENTE › SUPOSIÇÕES', title: 'Suposições do agente', node: <ol className="ds-detail-list">{GUESSES.map((t, i) => <li key={t}><b>{i + 1}</b><span>{t}</span></li>)}</ol> },
  team: { bg: 'var(--deck-agente)', kicker: 'INICIATIVA › PARTICIPANTES', title: `${TEAM.length} pessoas na mesa`, node: <TeamList team={TEAM} /> },
  card: { bg: 'var(--deck-skills)', kicker: 'EXEMPLO › CARTA', title: 'Usabilidade', node: say('A carta tocada cresce na mesma cor. Tudo o que ela tem está à vista; se for longo, a carta rola.') },
};
const Glyph = ({ d, w = 2.4 }: { d: string; w?: number }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const DOWN = 'M6 9l6 6 6-6';
const Signal = ({ show, title, children }: { show: ReactNode; title: string; children: ReactNode }) => <div><div className="am">{show}</div><b>{title}</b><span>{children}</span></div>;
/** Os dois lados são desenhos parados: `inert` tira os componentes de verdade do teclado e do clique. */
const Pair = ({ yes, yesText, no, noText }: { yes: ReactNode; yesText: string; no: ReactNode; noText: string }) => (
  <div className="dd-par">
    <div><span className="dd-selo"><Glyph d="M5 12.5l4.5 4.5L19 7.5" w={3} />FAÇA</span><div className="am" inert>{yes}</div><p>{yesText}</p></div>
    <div className="no"><span className="dd-selo"><Glyph d="M6 6l12 12M18 6 6 18" w={3} />NÃO FAÇA</span><div className="am" inert>{no}</div><p>{noText}</p></div>
  </div>
);
const Lines = ({ widths }: { widths: number[] }) => <>{widths.map((w, i) => <i key={i} className="dd-ln" style={{ width: `${w}%` }} />)}</>;

/** A regra de abertura: o que cada sinal promete, os componentes reais abrindo, o que fazer e a carta por dentro. */
export function DetailDemo() {
  const [open, setOpen] = useState<{ k: keyof typeof DETAILS; rect: DOMRect } | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const show = (k: keyof typeof DETAILS) => (e: MouseEvent<HTMLElement>) => { from.current = e.currentTarget; setOpen({ k, rect: e.currentTarget.getBoundingClientRect() }); };
  const cur = open && DETAILS[open.k];
  const head = (t: string) => <span className="nm" style={label(11, '0.08em')}>{t}</span>;
  return (
    <div className="dd">
      {head('O QUE CADA SINAL PROMETE')}
      <div className="dd-prom">
        <Signal title="Ampliar: tem mais" show={<OpenDetail look="tag" onClick={show('tag')}>Designer II</OpenDetail>}>A tag ou o texto abre a carta em foco.</Signal>
        <Signal title="Carta: ela inteira abre" show={<span className="dd-mini"><svg width="30" height="30" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="20" y="12" width="24" height="34" rx="4" /><path d="M26 22h12M26 28h8M14 54h36" /></svg></span>}>Não leva o sinal: a carta já cresce a partir do lugar dela.</Signal>
        <Signal title="“i”: uma frase" show={<InfoTip label="Exemplo de balão">Uma frase que explica o título.</InfoTip>}>Abre um balão. Nunca leva um dado que só existe ali.</Signal>
        <Signal title="Botão sem sinal: ação" show={<div inert><Button variant="ghost" size="sm">+ Registro</Button></div>}>Faz, ou sobe o painel com o formulário, a escolha ou a conversa.</Signal>
        <Signal title="Seta para a direita: outra tela" show={<span className="dd-link">Ver ferramentas →</span>}>Sai daqui. Com ↗, abre em outra aba.</Signal>
      </div>
      {head('EXEMPLOS · TOQUE PARA ABRIR')}
      <div className="dd-ex">
        <div>{head('OpenDetail look="tag"')}<div className="am"><OpenDetail look="tag" onClick={show('guesses')}>Suposições do agente · {GUESSES.length}</OpenDetail><OpenDetail look="tag" bg="var(--deck-skills)" onClick={show('tag')}>Designer II</OpenDetail></div></div>
        <div>{head('OpenDetail look="text"')}<div className="am"><OpenDetail look="text" aria-label="e mais 3: ver todos os participantes" onClick={show('team')}>e mais 3</OpenDetail></div></div>
        <div>{head('LongText')}<Card as="div" size="free" bg="var(--paper)"><LongText lines={4} about="Quem abre a conta: a própria pessoa ou alguém por ela?" kicker="CONFERE SE ENTENDI? › RESOLVIDO COM O AGENTE">{LONG}</LongText></Card></div>
        <div>{head('Card')}<Card size="low" bg="var(--deck-skills)" aria-label="Exemplo de carta que abre inteira" onClick={show('card')}><CardTop icon={<IconBino bg="var(--deck-skills)" />} big="72" bigLabel="SCORE" /><CardKicker>HEURÍSTICA</CardKicker><CardTitle>Usabilidade</CardTitle><CardFoot>6 achados · O progresso some no passo 2</CardFoot></Card></div>
      </div>
      {head('FAÇA E NÃO FAÇA')}
      <div className="dd-pares">
        <Pair yes={<OpenDetail look="tag">Designer II</OpenDetail>} yesText="O sinal diz que há mais para ver." no={<span className="dd-falso" data-tag>Designer II <Glyph d={DOWN} /></span>} noText="Seta para baixo promete um menu." />
        <Pair yes={<div className="dd-cena"><i /><i /><i /><i data-por /></div>} yesText="A carta vem por cima. A tela continua onde estava." no={<div className="dd-cena"><i /><i data-abre /><i /></div>} noText="Abrir no lugar empurra tudo o que vem depois." />
        <Pair yes={<div className="dd-txt"><Lines widths={[92, 64]} /><OpenDetail look="text">Ver tudo</OpenDetail></div>} yesText="O corte do texto leva à carta com o texto inteiro." no={<div className="dd-txt"><Lines widths={[92, 64]} /><span className="dd-falso" data-txt>Ver mais <Glyph d="M12 5v14M5 12h14" /></span></div>} noText="Nada de “Ver mais” e “Ver menos”. O + é só para criar." />
        <Pair yes={<div className="dd-foco"><b /><Lines widths={[92, 70, 92, 50, 92, 80]} /></div>} yesText="Dentro da carta tudo está à vista. Se for longo, ela rola." no={<div className="dd-foco"><b />{['Achados', 'Perguntas', 'Lacunas'].map((t) => <span key={t}>{t} <Glyph d={DOWN} /></span>)}</div>} noText="Não esconda de novo dentro da carta." />
      </div>
      {head('A CARTA EM FOCO POR DENTRO')}
      <ol className="dd-anat">
        <li><b>Cor.</b> A da carta que foi tocada. Se o gatilho está direto na mesa, a cor do assunto, ou papel quando o assunto não tem cor.</li>
        <li><b>Sobretítulo e Fechar.</b> De onde veio: “INICIATIVA › PARTICIPANTES”. Ficam presos no topo quando a carta rola.</li>
        <li><b>Título.</b> O que a pessoa tocou, não “Detalhes”.</li>
        <li><b>Conteúdo.</b> O principal primeiro, sem outro botão para expandir.</li>
        <li><b>Um caminho, se ajudar.</b> Um link com → no fim. Formulário abre no painel que sobe da base.</li>
      </ol>
      {open && cur && <FocusCard origin={open.rect} bg={cur.bg} ariaLabel={cur.title} onClose={() => { setOpen(null); from.current?.focus({ preventScroll: true }); }}>{(close) => <FocusBody kicker={cur.kicker} title={cur.title} close={close}>{cur.node}</FocusBody>}</FocusCard>}
    </div>
  );
}

/** Sugestão de conteúdo no Brain gym: a da pessoa, com as respostas, e as do manager, à espera e recusada. */
export function SuggestionDemo() {
  const s: SuggestionView = { id: 'ds-sug', type: 'LIVRO', title: 'Continuous Discovery Habits', url: 'producttalk.org', skillName: 'Pesquisa com usuários', total: 10, status: 'PENDENTE', authorName: 'Marina Duarte', isMine: false, createdAt: '2026-12-12T12:00:00.000Z',
    reason: 'O capítulo de árvore de oportunidades responde à dúvida que você trouxe no último check-in, sobre como escolher o que pesquisar primeiro. O resto pode ficar para depois, e no nosso próximo check-in a gente conversa sobre o que fez sentido para o seu dia a dia e o que não fez.' };
  return (
    <div style={col}><Name>SuggestionCard: para a própria pessoa; para quem sugeriu, à espera e “Agora não”</Name>
      <div style={{ ...grid, gap: 'var(--sp-20)' }}>
        <SuggestionCard s={s} isOwn onAct={noop} onOpen={noop} />
        <SuggestionCard s={{ ...s, id: 'ds-sug-2', isMine: true, reason: null }} isOwn={false} onAct={noop} onOpen={noop} />
        <SuggestionCard s={{ ...s, id: 'ds-sug-3', isMine: true, reason: null, url: null, status: 'RECUSADA' }} isOwn={false} onAct={noop} onOpen={noop} />
      </div>
    </div>
  );
}

/** Etiqueta do ano da pessoa: com novidades, sem conversa e no perfil da própria pessoa. */
export function YearTagDemo() {
  const items: YearItem[] = [
    { id: 'y1', kind: 'POWERUP', day: '2026-11-24', step: 'ENTRADA', title: 'Guilda de acessibilidade', detail: 'Projeto paralelo · 20% hoje', isNew: true },
    { id: 'y2', kind: 'PROMOCAO', day: '2026-11-16', step: null, title: 'Promoção a sênior', detail: 'De pleno para sênior', isNew: true },
    { id: 'y3', kind: 'SAUDE', day: '2026-11-12', step: null, title: 'Check-in de saúde', detail: null, isNew: true },
    { id: 'y4', kind: 'ESTUDO', day: '2026-06-22', step: 'CONCLUSAO', title: 'Escrita para interfaces', detail: 'Livro', isNew: false },
  ];
  const year: YearLine = { items, talk: { day: '2026-11-06', days: 56, combinados: 2, pedidos: 0 }, news: ['PROMOCAO', 'POWERUP'] }, p = { name: 'Davi Rocha', leader: 'Helena Prado', base: '#' };
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-8)', background: 'var(--lilac-300)', borderRadius: 'var(--r-22)', padding: 'var(--sp-20)' }}><YearTag {...p} isOwn={false} year={year} /><YearTag {...p} isOwn={false} year={{ items: items.map((x) => ({ ...x, isNew: false })), talk: null, news: [] }} /><YearTag {...p} isOwn year={year} /></div>;
}

/** O mesmo OpenDeckBanner nas outras telas; o de deck pessoal fica em BannerDemo. */
export function BannersDemo() {
  return (
    <div style={{ ...col, gap: 'var(--sp-28)' }}>
      <div style={col}><Name>Administração</Name><AdminBanner view="admin" title="Administração" desc="Descrição curta do que mora nesse deck." back={{ href: '#banner-do-deck', label: 'Hub de projetos' }} meAvatar={DEFAULT_AVATAR_CFG} onMe={noop} cta={{ label: '+ Projeto', onClick: noop }} /></div>
      <div style={col}><Name>Com números; com a pilha de cartas e só para leitura</Name>
        <OpenDeckBanner bg="var(--deck-saude)" kicker="NIMBO PAY · CICLO Q4" title="Ecossistema" desc="Descrição curta da área." stats={[['02', 'produtos'], ['11', 'cartas']]} icon={<EcoIcon name="eco" size={84} />} cta={{ label: '+ Produto', onClick: noop }} />
        <OpenDeckBanner bg="var(--deck-brain)" title="Apostas" desc="Descrição curta do deck." stats={[['04', 'cartas']]} icon={<EcoIcon name="apostas" size={84} />} layers={2} locked="Só o manager edita" />
      </div>
    </div>
  );
}

/** Botão de fechar sobre carta clara. O do painel, sobre fundo escuro, aparece em "Painel que sobe da base". */
export const CloseDemo = () => <div style={{ ...lightCard, padding: 'var(--sp-16)', alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center' }}><FocusClose onClick={noop} /><span style={{ fontSize: 'var(--fs-14)' }}>Fechar a carta</span></div>;

/** Peças de preencher e de conferir usadas dentro dos decks de perguntas. */
export function FormPiecesDemo() {
  const [text, setText] = useState('');
  const [items, setItems] = useState(['Pesquisa', 'Prototipação']);
  const [edits, setEdits] = useState({ ...noSkillEdits(), added: ['Escrita (ainda não salva)'] });
  const skills = useSkillEditor({ base: SKILLS, edits, onChange: setEdits, confirmRatings: true });
  const [pick, setPick] = useState<string | null>('Crescimento');
  const [squad, setSquad] = useState<string | null>('s1');
  const [pass, setPass] = useState('');
  const [access, setAccess] = useState('');
  return (
    <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' }}>
      <div style={lightCard}><Name>AddRow e ChipList</Name>
        <AddRow value={text} onChange={setText} placeholder="Ex.: Estratégia" aria="Nova skill de exemplo" onAdd={() => { const t = text.trim(); if (t && !items.includes(t)) setItems([...items, t]); setText(''); }} />
        <ChipList items={items} onRemove={(i) => setItems(items.filter((_, k) => k !== i))} />
      </div>
      <div style={lightCard}><Name>SkillChips</Name>
        <SkillChips {...skills.chips} />
        <span style={{ fontSize: 'var(--fs-14)' }}>Tocar no nome muda o nome; o × tira. Skill com notas pede confirmação.</span>
      </div>
      <div style={lightCard}><Name>Choices e SquadChoice</Name>
        <Choices title="MOMENTO" items={['Descoberta', 'Crescimento', 'Maturidade']} value={pick} onPick={setPick} />
        <SquadChoice squads={[{ id: 's1', name: 'Pagamentos', color: 'var(--deck-jornada)' }, { id: 's2', name: 'Conta', color: 'var(--deck-agente)' }]} value={squad} onChange={setSquad} />
      </div>
      <div style={lightCard}><Name>AccessFields</Name><AccessFields id="ds-acesso" email="mariana@exemplo.com" password={access} onPassword={setAccess} /></div>
      <div style={lightCard}><Name>SummaryRow, Meter e RemoveLink</Name><SummaryRow k="OBJETIVO" v="Conduzir a pesquisa do ciclo" /><Meter now={3} target={5} /><RemoveLink busy={false} onClick={noop}>Remover esta carta</RemoveLink></div>
      <div style={col}><Name>PasswordField</Name><PasswordField id="ds-senha" label="Senha" value={pass} onChange={setPass} autoComplete="new-password" hint="Pelo menos 8 caracteres" /></div>
    </div>
  );
}

export function EcoEmptyDemo() {
  return <div style={col}><SectionHead id="ds-section-head" title="Título de seção" hint="SectionHead, com o apoio à direita" /><EcoEmpty color="var(--deck-saude)" icon="eco" kicker="DECK VAZIO" title="Nenhuma carta ainda" text="Explica o que entra aqui e oferece a primeira ação." cta={{ label: 'Criar a primeira', onClick: noop }} />
    <div style={{ display: 'flex' }}><EmptyPanel className="ep" kicker="SQUADS · NENHUM" title="Painel vazio" text="EmptyPanel: ilustração, explicação e a primeira ação." cta="+ Criar o primeiro" onClick={noop} visual={<EcoIcon name="eco" size={96} stroke="var(--lilac-300)" />} /></div>
    <EmptyBox title="Quadro vazio"><p>EmptyBox: quando falta conteúdo e não há ação a tomar.</p></EmptyBox></div>;
}

export function AvatarEditorDemo() {
  const [v, setV] = useState(DEFAULT_AVATAR_CFG);
  return <div style={{ ...lightCard, maxWidth: 720, boxSizing: 'border-box' }}><AvatarEditor value={v} onChange={setV} /></div>;
}

/** Filtro em pílula. */
export function FilterDemo() {
  const [tab, setTab] = useState('Todas');
  return <div role="tablist" aria-label="Exemplo de filtros" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>{['Todas', 'Ativas', 'Encerradas'].map((t) => <FilterPill key={t} on={tab === t} onClick={() => setTab(t)}>{t} · 4</FilterPill>)}</div>;
}

/** Sobre carta clara: escolha única (RadioPills) e caixas de marcar (FilterPill com tone="card"). */
export function ChoiceDemo() {
  const [one, setOne] = useState<'a' | 'b' | 'c'>('a');
  const [many, setMany] = useState(['Ana']);
  return (
    <div style={{ background: 'var(--deck-agente)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
      <RadioPills aria="Exemplo de escolha única" options={[['a', 'Continua'], ['b', 'Feito'], ['c', 'Não vale mais']]} value={one} onChange={setOne} />
      <div role="group" aria-label="Exemplo de caixas de marcar" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>{['Ana', 'Bruno', 'Caio'].map((t) => <FilterPill key={t} as="checkbox" tone="card" on={many.includes(t)} onClick={() => setMany((m) => (m.includes(t) ? m.filter((x) => x !== t) : [...m, t]))}>{t}</FilterPill>)}</div>
    </div>
  );
}
