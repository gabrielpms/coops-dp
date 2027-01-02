'use client';
import { AddCard, Card, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { EmptyBox, EmptyPanel } from '@/components/ds/EmptyState';
import { FilterPill } from '@/components/ds/FilterPill';
import { RadioPills } from '@/components/ds/RadioPills';
import { Fragment, useState } from 'react';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { AppHeader } from '@/components/ds/AppHeader';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { LongText } from '@/components/ds/LongText';
import { SuggestionCard } from '@/components/person/SuggestionCard';
import { YearTag } from '@/components/person/YearTag';
import type { SuggestionView } from '@/lib/suggestions';
import type { YearItem, YearLine } from '@/lib/yearLine';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { FocusBar, FocusNav, useFocusNav } from '@/components/ds/FocusNav';
import { ScreenImage } from '@/components/ds/ScreenImage';
import { CAPA } from '@/components/landing/videoDados';
import { PasswordField } from '@/components/ds/PasswordField';
import { ProjectProvider } from '@/components/ds/ProjectContext';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { IconUsers } from '@/components/ds/icons/AdminIcons';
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
      <Card as="div" size="free" bg="var(--paper)"><CardKicker>TEXTO LONGO</CardKicker><LongText lines={4}>{'Um texto que a pessoa escreveu aparece recolhido quando não cabe, e o botão mostra o resto. Nada é cortado: o texto inteiro está sempre na página, também para o leitor de tela. Quando ele é curto, o botão não aparece, e a carta fica do tamanho do que foi escrito.'}</LongText></Card>
      <AddCard title="Nova carta" sub="A mesma em todas as telas" onClick={noop} />
      <AddCard title="Este deck ainda não tem cartas" cta="Cadastrar a primeira carta" onClick={noop} />
    </div>
  );
}

/** Sugestão de conteúdo no Brain gym: a da pessoa, com as respostas, e as do manager, à espera e recusada. */
export function SuggestionDemo() {
  const s: SuggestionView = { id: 'ds-sug', type: 'LIVRO', title: 'Continuous Discovery Habits', url: 'producttalk.org', skillId: null, skillName: 'Pesquisa com usuários', total: 10, status: 'PENDENTE', authorName: 'Marina Duarte', isMine: false, createdAt: '2026-12-12T12:00:00.000Z',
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

/** Passagem entre cartas em foco e a barra da ação, como no Ecossistema e no parecer: as setas dão a volta. */
const TRES = ['Primeira carta', 'Segunda carta', 'Terceira carta'];
function FocusNavCard({ id, origin, onHop, onClose }: { id: string; origin: DOMRect | null; onHop: (id: string) => void; onClose: () => void }) {
  const { pos, hop } = useFocusNav(id, TRES, onHop);
  return (
    <FocusCard origin={origin} bg="var(--deck-skills)" ariaLabel={id} width={760} extraClass="coops-icdemo" onClose={onClose}>
      <div className="coops-fx-body eco-fx" style={col}>
        <FocusNav icon={<EcoIcon name="k-eye" size={44} />} name="CARTA" count={`${pos + 1} DE ${TRES.length}`} hop={hop} onClose={onClose} />
        <Fragment key={id}><h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800 }}>{id}</h2><p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6 }}>As setas do teclado também passam. Da última carta, a próxima é a primeira.</p></Fragment>
      </div>
      <FocusBar><Button size="md" className="eco-fx-edit" onClick={onClose}>Uma ação só</Button></FocusBar>
    </FocusCard>
  );
}
export function FocusNavDemo() {
  const [open, setOpen] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  return (
    <>
      <Button variant="accent" size="md" onClick={(e) => setOpen({ id: TRES[0], rect: e.currentTarget.getBoundingClientRect() })} style={{ alignSelf: 'flex-start' }}>Abrir cartas com passagem</Button>
      {open && <FocusNavCard {...open} origin={open.rect} onHop={(id) => setOpen({ ...open, id })} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Imagem de uma tela do material, com e sem a imagem na mesa. */
export const ScreenImageDemo = () => <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' }}><div style={lightCard}><Name>Com imagem</Name><ScreenImage n={2} name="Seus dados" src={CAPA} /></div><div style={lightCard}><Name>Removida da mesa</Name><ScreenImage n={3} name="Documento" src={null} /></div></div>;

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
