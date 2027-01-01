'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, ButtonLink } from '@/components/ds/Button';
import { Card, CardKicker, CardTitle } from '@/components/ds/Card';
import { LongText } from '@/components/ds/LongText';
import { IconRank } from '@/components/ds/icons/AdminIcons';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { firstName } from '@/lib/format';
import { personPosition, type PersonPosition, type PositionLevelView, type PositionView } from '@/lib/positions';
import { PersonPositionDeck } from './PersonPositionDeck';

const BG = 'var(--deck-agente)';
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

function LevelCard({ kicker, name, pending, children }: { kicker: string; name: string; pending?: boolean; children: ReactNode }) {
  return <Card as="article" size="free" bg={BG} className="pos-card" data-pending={pending}><CardKicker>{kicker}</CardKicker><h3><CardTitle>{name}</CardTitle></h3>{children}</Card>;
}
const Delivers = ({ level }: { level: PositionLevelView }) => <span className="pos-text">{level.responsibilities.trim() ? <LongText lines={4} about={level.name}>{level.responsibilities.trim()}</LongText> : 'Sem descrição ainda.'}</span>;
const Empty = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="pos-empty"><span className="pos-tile" aria-hidden="true"><IconRank bg="none" /></span><span><h2>Posição e nível</h2><p>{text}</p></span>{children}</div>
);

/**
 * Posição, nível atual e próximo, no perfil. A pessoa e os managers do projeto leem o mesmo conteúdo.
 * `positions` só vem para o manager em perfil de outra pessoa: é o que liga as ações.
 */
export function PositionArea({ projectId, person, position, positions, projectHasPositions }: {
  projectId: string; person: { id: string; name: string; hasAccount: boolean }; position: PersonPosition | null; positions: PositionView[] | null;
  /** só para a própria pessoa: com posições no projeto, ela lê que a dela ainda não foi definida */ projectHasPositions: boolean;
}) {
  const { refresh } = useCoopsRouter();
  const [shown, setShown] = useState(position);
  const [deckAt, setDeckAt] = useState<0 | 1 | null>(null);
  const [saves, setSaves] = useState(0);
  const [said, setSaid] = useState('');
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => setShown(position), [position]);

  const first = firstName(person.name), admin = `/admin/${projectId}?aba=posicoes`;
  const open = (at: 0 | 1) => { setSaid(''); setDeckAt(at); };
  const saved = (positionId: string | null, levelId: string | null) => {
    setShown(personPosition(positions?.find((p) => p.id === positionId) ?? null, levelId));
    setSaid(levelId ? 'Posição e nível salvos.' : 'Posição tirada.'); setSaves((n) => n + 1); setDeckAt(null); refresh();
  };

  let body: ReactNode;
  if (!shown) {
    if (positions) body = positions.length
      ? <Empty text={`${first} ainda não tem posição neste projeto.`}><Button ref={action} variant="accent" size="sm" color={BG} onClick={() => open(0)}>Definir posição</Button></Empty>
      : <Empty text={`Este projeto ainda não tem posições. Crie a primeira para definir a de ${first}.`}><ButtonLink variant="accent" size="sm" color={BG} href={admin}>Criar posição</ButtonLink></Empty>;
    else if (projectHasPositions) body = <Empty text="A liderança do projeto ainda não definiu a sua posição e o seu nível." />;
    else return null;
  } else {
    const { level, next, step, total } = shown;
    const blank = [level, next].some((l) => l && !l.responsibilities.trim());
    body = (<>
      <div className="pos-head ad-hv">
        <span className="pos-tile" aria-hidden="true"><IconRank bg={BG} /></span>
        <div className="pos-name"><span className="pos-kicker">POSIÇÃO</span><h2>{shown.name}</h2></div>
        {positions && level && <Button ref={action} variant="ghost" size="compact" aria-label="Mudar posição e nível" onClick={() => open(0)}>Mudar</Button>}
      </div>
      <div className="pos-levels" data-one={next ? undefined : ''}>
        {level ? (
          <LevelCard kicker={`NÍVEL ATUAL · ${step} DE ${total}`} name={level.name}>
            <Delivers level={level} />
            {!next && <span className="pos-note">{total === 1 ? 'É o único nível desta posição.' : 'É o nível mais alto desta posição.'}</span>}
          </LevelCard>
        ) : (
          <LevelCard pending kicker="NÍVEL" name="Falta escolher o nível">
            <span className="pos-text">{positions ? 'O nível anterior saiu desta posição.' : 'A liderança do projeto ainda não escolheu o seu nível.'}</span>
            {positions && <Button ref={action} variant="accent" size="sm" color={BG} onClick={() => open(1)} style={{ alignSelf: 'flex-start', marginTop: 6 }}>Escolher nível</Button>}
          </LevelCard>
        )}
        {next && <LevelCard pending kicker="PRÓXIMO NÍVEL · O QUE SE ESPERA" name={next.name}><Delivers level={next} /></LevelCard>}
      </div>
      <div className="pos-foot">
        <span className="pos-see"><Lock />Só {positions ? first : 'você'} e os managers do projeto veem</span>
        {positions && blank && <CoopsLink className="pos-link" href={admin}>Descrever na Administração →</CoopsLink>}
      </div>
    </>);
  }
  return (
    <section className="pos-area" aria-label="Posição e nível" data-new={saves ? '' : undefined}>
      {/* a chave refaz a entrada das cartas a cada vez que se salva */}
      <div key={saves} className="pos-area">{body}</div>
      <span role="status" className="pos-said">{said}</span>
      {deckAt !== null && positions && <PersonPositionDeck projectId={projectId} person={person} positions={positions} current={shown} startAt={deckAt} returnFocus={action} onClose={() => setDeckAt(null)} onSaved={saved} />}
    </section>
  );
}
