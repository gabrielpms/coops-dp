'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ds/Button';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { firstName, plural } from '@/lib/format';
import { nameKey, personPosition, type PersonPosition, type PositionView } from '@/lib/positions';
import { PersonPositionDeck } from './PersonPositionDeck';

const BG = 'var(--deck-agente)';
const Arrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>;
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
const textOf = (t: string) => t.trim() || 'Sem descrição ainda.';

/** O cargo na linha, sem o nível no fim, que a tag já diz. Sem cargo, o nome da posição. */
function roleText(title: string, position: PersonPosition | null): string {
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

/** O que a carta em foco mostra (exportado para os testes). Tudo à vista: textos inteiros, e a carta rola. */
export function PositionDetail({ position, first, goals, jornada, admin, onClose, onChange }: {
  position: PersonPosition; /** nome de quem é o perfil, só para o manager em outro perfil: é o que liga as ações */ first: string | null;
  goals: number; jornada: string; admin: string; onClose: () => void; onChange: (at: 0 | 1) => void;
}) {
  const { level, next, levels, step, total } = position;
  const describe = first ? <CoopsLink className="pn-link" href={admin}>Descrever na Administração →</CoopsLink> : null;
  const nextEmpty = !!next && !next.responsibilities.trim(), levelEmpty = !!level && !level.responsibilities.trim();
  const others = levels.filter((l) => l.id !== level?.id && l.id !== next?.id);
  return (
    <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
      <div className="pn-head">
        <div><span className="pn-k pn-path">PERFIL › POSIÇÃO E NÍVEL</span><h2>{level ? level.name : 'Falta o nível'}</h2><span>{position.name}{level && total > 1 ? ` · nível ${step} de ${total}` : ''}</span></div>
        <FocusClose onClick={onClose} />
      </div>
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
      <div className="coops-fx-foot pn-foot">
        {goals > 0 && <CoopsLink className="pn-link" href={jornada}>{goals} {plural(goals, 'objetivo', 'objetivos')} na Jornada →</CoopsLink>}
        {first && (level
          ? <Button variant="outline" size="md" aria-label="Mudar posição e nível" onClick={() => onChange(0)}>Mudar</Button>
          : <Button variant="dark" size="md" onClick={() => onChange(1)}>Escolher nível</Button>)}
        <span className="pn-see"><Lock />Só {first ?? 'você'} e os managers do projeto veem</span>
      </div>
    </div>
  );
}

/**
 * Linha do cargo no banner do perfil, com a tag do nível. A tag abre a carta em foco com o nível atual e o próximo:
 * a pessoa e os managers do projeto leem o mesmo conteúdo.
 * `positions` só vem para o manager em perfil de outra pessoa: é o que liga as ações.
 */
export function PositionTag({ projectId, person, goals, position, positions, projectHasPositions }: {
  projectId: string; person: { id: string; name: string; title: string; hasAccount: boolean }; /** objetivos da pessoa no ciclo atual */ goals: number;
  position: PersonPosition | null; positions: PositionView[] | null;
  /** só para a própria pessoa: com posições no projeto, ela lê que a dela ainda não foi definida */ projectHasPositions: boolean;
}) {
  const { refresh } = useCoopsRouter();
  const [shown, setShown] = useState(position);
  const [from, setFrom] = useState<DOMRect | null>(null); // de onde a carta abre; null quando está fechada
  const [deckAt, setDeckAt] = useState<0 | 1 | null>(null);
  const [said, setSaid] = useState('');
  const tag = useRef<HTMLButtonElement>(null);
  useEffect(() => setShown(position), [position]);

  const admin = `/admin/${projectId}?aba=posicoes`;
  const openCard = (el: HTMLButtonElement) => { el.focus({ preventScroll: true }); setSaid(''); setFrom(el.getBoundingClientRect()); }; // o Safari não foca botão no clique, e a carta devolve o foco a quem o tinha
  // uma janela por vez: a carta sai e o deck entra no lugar dela
  const openDeck = (at: 0 | 1) => { setSaid(''); setFrom(null); setDeckAt(at); };
  const saved = (positionId: string | null, levelId: string | null) => {
    setShown(personPosition(positions?.find((p) => p.id === positionId) ?? null, levelId));
    setSaid(levelId ? 'Posição e nível salvos.' : 'Posição tirada.'); setDeckAt(null); refresh();
  };

  return (<>
    <div className="pn-role">
      <span>{roleText(person.title, shown)}</span>
      {shown ? (
        <button ref={tag} type="button" className="pn-tag" aria-haspopup="dialog" aria-label={`${shown.level ? `Nível: ${shown.level.name}` : 'Falta o nível'}. Posição: ${shown.name}. Ver detalhes`} onClick={(e) => openCard(e.currentTarget)}>
          <Ladder step={shown.step} total={shown.total} /><span>{shown.level ? shown.level.name : 'Falta o nível'}</span><Arrow />
        </button>
      ) : positions && (positions.length
        ? <button ref={tag} type="button" className="pn-tag" data-todo="" aria-haspopup="dialog" onClick={() => openDeck(0)}>+ Definir posição</button>
        : <CoopsLink className="pn-tag" data-todo="" href={admin}>+ Criar a primeira posição</CoopsLink>)}
    </div>
    {!shown && !positions && projectHasPositions && <span className="pn-wait">A liderança ainda não definiu o seu nível.</span>}
    <span role="status" className="pos-said">{said}</span>
    {/* no body: dentro do banner, herdariam o texto centralizado, as cores e as animações dele */}
    {from && shown && createPortal(
      <FocusCard origin={from} bg={BG} ariaLabel={`Posição e nível de ${person.name}`} onClose={() => setFrom(null)}>
        <PositionDetail position={shown} first={positions && firstName(person.name)} goals={goals} jornada={`/p/${projectId}/pessoas/${person.id}/jornada`} admin={admin} onClose={() => setFrom(null)} onChange={openDeck} />
      </FocusCard>, document.body)}
    {deckAt !== null && positions && createPortal(
      <PersonPositionDeck projectId={projectId} person={person} positions={positions} current={shown} startAt={deckAt} returnFocus={tag} onClose={() => setDeckAt(null)} onSaved={saved} />, document.body)}
  </>);
}
