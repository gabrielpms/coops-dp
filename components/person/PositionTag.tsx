'use client';
import { useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button, ButtonLink } from '@/components/ds/Button';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { DetailMark } from '@/components/ds/icons/DetailMark';
import { SkillStar } from '@/components/ds/icons/PersonTagIcons';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { MONTHS_LONG, firstName, plural, tenureFull } from '@/lib/format';
import { nameKey, personPosition, type PersonPosition, type PositionView } from '@/lib/positions';
import { JoinedSheet } from './JoinedSheet';
import { PersonPositionDeck } from './PersonPositionDeck';

const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
/** "Desde 2 de agosto de 2025". Lê o dia gravado, sem fuso. */
const sinceDay = (day: string) => { const [y, m, d] = day.split('-').map(Number); return `Desde ${d === 1 ? '1º' : d} de ${MONTHS_LONG[m - 1]} de ${y}`; };
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`);
const textOf = (t: string) => t.trim() || 'Sem descrição ainda.';

/** O cargo sem o nível no fim, que vem logo depois dele na tag. Sem cargo, o nome da posição. */
export function roleText(title: string, position: PersonPosition | null): string {
  const t = title.trim().normalize('NFC'), level = position?.level?.name.trim().normalize('NFC');
  const role = level && ` ${nameKey(t)}`.endsWith(` ${nameKey(level)}`) ? t.slice(0, -level.length).replace(/[\s·,/|–-]+$/, '') : t;
  return role || position?.name || 'Sem cargo ainda';
}

/** Um degrau por nível, cheios até o atual. Com um só ou mais de seis, a tag fica com o nome. */
const Ladder = ({ step, total }: { step: number; total: number }) => (step && total > 1 && total <= 6
  ? <span className="pn-mini" aria-hidden="true">{Array.from({ length: total }, (_, k) => <i key={k} data-on={k < step || undefined} style={{ height: Math.round(5 + (9 * k) / (total - 1)) }} />)}</span> : null);

function Part({ cls, kicker, title, text, children }: { cls: string; kicker?: string; title?: string; text: string; children?: ReactNode }) {
  return <section className={`pn-sec ${cls}`}>{kicker && <span className="pn-k">{kicker}</span>}{title && <h3>{title}</h3>}<p>{text}</p>{children}</section>;
}

export type TagPerson = { id: string; name: string; title: string; hasAccount: boolean; mainSkill: string; squads: { id: string; name: string; /** referência no squad */ crown: boolean }[] };

/** Os fatos da carta, do mesmo jeito para todos; `first` liga as ações do manager. */
function Facts({ person, joinedAt, today, first, onSquad, onJoined }: { person: TagPerson; joinedAt: string | null; today: string; first: string | null; onSquad: () => void; onJoined: () => void }) {
  const { squads, mainSkill } = person, leads = squads.filter((q) => q.crown).map((q) => q.name);
  const fact = (name: string, values: string[], note: string, action?: ReactNode) => <div><dt>{name}</dt><dd>{values.map((v, i) => <b key={i}>{v}</b>)}{note && <small>{note}</small>}</dd>{action && <dd>{action}</dd>}</div>;
  const edit = (text: string, aria: string, onClick: () => void) => first && <Button variant="outline" size="compact" aria-label={aria} onClick={onClick}>{text}</Button>;
  if (!first && !squads.length && !joinedAt && !mainSkill) return null;
  return (
    <dl className="hp-fatos">
      {squads.length > 0 ? fact(plural(squads.length, 'Squad', 'Squads'), squads.map((q) => q.name), leads.length ? (squads.length === 1 ? 'Referência no squad' : `Referência em ${list(leads)}`) : '', edit('Mudar', 'Mudar de squad', onSquad))
        : first && fact('Squad', ['Sem squad'], '', edit('Escolher', 'Escolher um squad', onSquad))}
      {joinedAt ? fact('Empresa', [tenureFull(joinedAt, today).replace(/^m/, 'M')], sinceDay(joinedAt), edit('Mudar', 'Mudar a data de entrada na empresa', onJoined))
        : first && fact('Empresa', ['Sem data de entrada'], '', edit('Informar', 'Informar a data de entrada na empresa', onJoined))}
      {mainSkill && fact('Skill principal', [mainSkill], '')}
    </dl>
  );
}

/** O que a carta em foco mostra (exportado para os testes). Tudo à vista: textos inteiros, e a carta rola. */
export function PositionDetail({ position, person, joinedAt, today, first, positionsInProject, goals, jornada, admin, onClose, onChange, onSquad, onJoined }: {
  position: PersonPosition | null; person: TagPerson; joinedAt: string | null; today: string;
  /** nome de quem é o perfil, só para o manager em outro perfil: é o que liga as ações */ first: string | null; /** muda o texto de quem ainda não tem posição */ positionsInProject: boolean;
  goals: number; jornada: string; admin: string; onClose: () => void; onChange: (at: 0 | 1) => void; onSquad: () => void; onJoined: () => void;
}) {
  const role = roleText(person.title, position), level = position?.level ?? null;
  // a posição só aparece quando o cargo diz outra coisa; o nível, quando há mais de um
  const note = position && [nameKey(position.name) !== nameKey(role) && `Posição: ${position.name}`, level ? position.total > 1 && `nível ${position.step} de ${position.total}` : 'Falta o nível'].filter(Boolean).join(' · ').replace(/^n/, 'N');
  return (
    <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
      <div className="pn-head">
        <div><span className="pn-k pn-path">PERFIL › PAPEL E NÍVEL</span><h2>{role}{level && `, ${level.name}`}</h2>{note && <span>{note}</span>}</div>
        <FocusClose onClick={onClose} />
      </div>
      <Facts person={person} joinedAt={joinedAt} today={today} first={first} onSquad={onSquad} onJoined={onJoined} />
      {position ? <Levels position={position} first={first} admin={admin} />
        : first ? (positionsInProject
          ? <Part cls="pn-next" title="Falta definir a posição" text={`Com ela, você e ${first} veem o nível atual e o que falta para o próximo.`} />
          : <Part cls="pn-next" title="Este projeto ainda não tem posições" text="Crie a primeira para mostrar o nível de cada pessoa e o que falta para o próximo." />)
          : positionsInProject && <Part cls="pn-next" title="A liderança ainda não definiu o seu nível" text="Quando definir, você vê aqui o que falta para o próximo." />}
      {(position || first) && (
        <div className="coops-fx-foot pn-foot">
          {position && goals > 0 && <CoopsLink className="pn-link" href={jornada}>{goals} {plural(goals, 'objetivo', 'objetivos')} na Jornada →</CoopsLink>}
          {first && (level ? <Button variant="outline" size="md" aria-label="Mudar nível e posição" onClick={() => onChange(0)}>Mudar nível</Button>
            : position ? <Button variant="dark" size="md" onClick={() => onChange(1)}>Escolher nível</Button>
              : positionsInProject ? <Button variant="dark" size="md" onClick={() => onChange(0)}>Definir posição</Button>
                : <ButtonLink variant="dark" size="md" href={admin}>Criar a primeira posição</ButtonLink>)}
          {position && <span className="pn-see"><Lock />Só {first ?? 'você'} e os managers do projeto veem</span>}
        </div>
      )}
    </div>
  );
}

/** O que falta para o próximo nível, o nível atual, as responsabilidades e os outros níveis. */
function Levels({ position, first, admin }: { position: PersonPosition; first: string | null; admin: string }) {
  const { level, next, levels, total } = position;
  const describe = first ? <CoopsLink className="pn-link" href={admin}>Descrever na Administração →</CoopsLink> : null;
  const nextEmpty = !!next && !next.responsibilities.trim(), levelEmpty = !!level && !level.responsibilities.trim();
  const others = levels.filter((l) => l.id !== level?.id && l.id !== next?.id);
  return (<>
    {!level && (first
      ? <Part cls="pn-next" title="O nível anterior saiu desta posição" text="Escolha outro para mostrar o que falta para o próximo." />
      : <Part cls="pn-next" title="Seu nível ainda não foi escolhido" text="A liderança do projeto define. Enquanto isso, veja o que cada nível entrega." />)}
    {next && <Part cls="pn-next" kicker="PRÓXIMO NÍVEL" title={`O que falta para ${next.name}`} text={textOf(next.responsibilities)}>{nextEmpty && describe}</Part>}
    {level && <Part cls={next ? 'pn-now' : 'pn-next'} kicker="NÍVEL ATUAL" title={`O que ${level.name} entrega`} text={textOf(level.responsibilities)}>
      {!next && <strong>{total === 1 ? 'É o único nível desta posição.' : 'É o nível mais alto desta posição.'}</strong>}
      {levelEmpty && !nextEmpty && describe}
    </Part>}
    {position.responsibilities.trim() && <Part cls="pn-more" kicker="RESPONSABILIDADES, EM TODOS OS NÍVEIS" text={position.responsibilities.trim()} />}
    {others.length > 0 && (
      <section className="pn-sec pn-more">
        <span className="pn-k">{!level ? 'NÍVEIS DA POSIÇÃO' : plural(others.length, 'OUTRO NÍVEL', 'OUTROS NÍVEIS')}</span>
        <ul className="pn-list" role="list">{others.map((l) => <li key={l.id}><span>{levels.indexOf(l) + 1}</span><div><b>{l.name}</b><p>{textOf(l.responsibilities)}</p></div></li>)}</ul>
      </section>
    )}
  </>);
}

/**
 * Papel e nível no hero do perfil, em uma tag só, ao lado da skill principal. A tag abre a carta em foco com os fatos
 * (squad, empresa e skill) e o nível: a pessoa e os managers do projeto leem o mesmo conteúdo.
 * `positions` só vem para o manager em perfil de outra pessoa: é o que liga as ações.
 */
export function PositionTag({ projectId, person, goals, position, positions, projectHasPositions, joinedAt, today, tag, onPosition, onJoined, onSquad }: {
  projectId: string; person: TagPerson; /** objetivos da pessoa no ciclo atual */ goals: number;
  position: PersonPosition | null; positions: PositionView[] | null;
  /** só para a própria pessoa: com posições no projeto, ela lê que a dela ainda não foi definida */ projectHasPositions: boolean;
  /** dia de entrada na empresa, AAAA-MM-DD */ joinedAt: string | null; /** hoje, dado pelo servidor */ today: string; tag: RefObject<HTMLButtonElement | null>;
  /** já salvo: a tela muda antes de a página se atualizar */ onPosition: (p: PersonPosition | null) => void; onJoined: (day: string | null) => void; /** abre a folha de squad */ onSquad: () => void;
}) {
  const { refresh } = useCoopsRouter();
  const [from, setFrom] = useState<DOMRect | null>(null); // de onde a carta abre; null quando está fechada
  const [deckAt, setDeckAt] = useState<0 | 1 | null>(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [said, setSaid] = useState('');

  const admin = `/admin/${projectId}?aba=posicoes`, role = roleText(person.title, position), level = position?.level?.name;
  const missing = position ? 'Falta o nível' : positions?.length ? 'Sem nível' : '';
  const openCard = (el: HTMLButtonElement) => { el.focus({ preventScroll: true }); setSaid(''); setFrom(el.getBoundingClientRect()); }; // o Safari não foca botão no clique, e a carta devolve o foco a quem o tinha
  // uma janela por vez: a carta sai e a folha entra no lugar dela
  const leave = (next: () => void) => () => { setSaid(''); setFrom(null); next(); };
  const saved = (positionId: string | null, levelId: string | null) => {
    onPosition(personPosition(positions?.find((p) => p.id === positionId) ?? null, levelId));
    setSaid(levelId ? 'Posição e nível salvos.' : 'Posição tirada.'); setDeckAt(null); refresh();
  };
  const savedDay = (day: string | null) => { onJoined(day); setSaid(day ? 'Data de entrada salva.' : 'Data de entrada tirada.'); setDateOpen(false); refresh(); };

  const text = <span className="hp-papel" style={{ '--letras': role.length } as CSSProperties}><span><b>{role}</b></span>{(level || missing) && <span>{level && position && <Ladder step={position.step} total={position.total} />}<b data-falta={level ? undefined : ''}>{level ?? missing}</b></span>}</span>;
  // sem nada para a carta mostrar, o cargo só informa
  const opens = !!positions || !!position || projectHasPositions || person.squads.length > 0 || !!joinedAt || !!person.mainSkill;
  return (<>
    <div className="hp-dupla">
      {opens ? <button ref={tag} type="button" className="pn-tag" data-sem={position ? undefined : ''} aria-haspopup="dialog" aria-label={`${role}${level ? `, ${level}` : missing && `, ${missing.toLowerCase()}`}. Ver detalhes`} onClick={(e) => openCard(e.currentTarget)}>{text}<DetailMark /></button>
        : <span className="hp-info">{text}</span>}
      {person.mainSkill && <span className="hp-info hp-skill"><SkillStar /><span className="hp-nome"><span><span className="hp-rotulo">Skill principal: </span>{person.mainSkill}</span></span></span>}
    </div>
    <span role="status" className="pos-said">{said}</span>
    {/* no body: dentro do banner, herdariam o texto centralizado, as cores e as animações dele */}
    {from && createPortal(
      <FocusCard origin={from} bg={position ? 'var(--deck-agente)' : 'var(--paper)'} ariaLabel={`Papel e nível de ${person.name}`} onClose={() => setFrom(null)}>
        <PositionDetail position={position} person={person} joinedAt={joinedAt} today={today} first={positions && firstName(person.name)} positionsInProject={positions ? positions.length > 0 : projectHasPositions} goals={goals} jornada={`/p/${projectId}/pessoas/${person.id}/jornada`} admin={admin}
          onClose={() => setFrom(null)} onChange={(at) => leave(() => setDeckAt(at))()} onSquad={leave(onSquad)} onJoined={leave(() => setDateOpen(true))} />
      </FocusCard>, document.body)}
    {deckAt !== null && positions && createPortal(
      <PersonPositionDeck projectId={projectId} person={person} positions={positions} current={position} startAt={deckAt} returnFocus={tag} onClose={() => setDeckAt(null)} onSaved={saved} />, document.body)}
    {dateOpen && positions && <JoinedSheet projectId={projectId} person={person} joinedAt={joinedAt} returnFocus={tag} onClose={() => setDateOpen(false)} onSaved={savedDay} />}
  </>);
}
