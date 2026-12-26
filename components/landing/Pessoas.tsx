'use client';
import { useState } from 'react';
import { DAVI } from './data';
import { Boneco, Casas, vars } from './pecas';

type Uso = 'time' | 'mentoria';
const NOME: Record<Uso, string> = { time: 'Gerencio um time', mentoria: 'Faço mentoria' };
const USOS: Uso[] = ['time', 'mentoria'];
const TEXTO: Record<Uso, string> = {
  time: 'Registre check-ins e feedbacks, compare sua visão com a autoavaliação e acompanhe os objetivos do ciclo.',
  mentoria: 'Combine um objetivo, registre cada conversa e veja o que a pessoa está estudando.',
};
// --gx e --gy: para onde a carta recolhe, atrás do Davi
const LUGAR = { a: { '--gx': '130px', '--gy': '260px' }, b: { '--gx': '-130px', '--gy': '240px' }, c: { '--gx': '-150px', '--gy': '0px' } } as const;
const CARTAS = [
  { uso: 'time', lugar: 'a', cor: 'var(--deck-skills)', k: 'Habilidade', t: 'Facilitação', resto: <span className="notas" role="img" aria-label="Você deu 4 de 5. Davi se deu 3 de 5."><span>Você</span><span className="pts"><Casas n={4} de={5} /></span><span>Davi</span><span className="pts"><Casas n={3} de={5} /></span></span> },
  { uso: 'time', lugar: 'b', cor: 'var(--paper)', k: 'Check-in · 12 mai', t: 'Quer liderar um projeto até o fim do ano' },
  { uso: 'time', lugar: 'c', cor: 'var(--deck-jornada)', k: 'Objetivo do ciclo', t: '3 testes com usuários', resto: <span className="pts" role="img" aria-label="2 de 3 feitos"><Casas n={2} de={3} /></span> },
  { uso: 'mentoria', lugar: 'a', cor: 'var(--deck-jornada)', k: 'Objetivo combinado', t: 'Apresentar um projeto para a diretoria', resto: <span className="a-parte">Projeto de cadastro, em julho</span> },
  { uso: 'mentoria', lugar: 'b', cor: 'var(--paper)', k: 'Conversa · 20 mai', t: 'Abrir com o problema, não com a tela' },
  { uso: 'mentoria', lugar: 'c', cor: 'var(--deck-brain)', k: 'Estudo', t: 'Livro sobre apresentações', resto: <span className="a-parte">6 de 10 capítulos</span> },
] satisfies { uso: Uso; lugar: keyof typeof LUGAR; cor: string; k: string; t: string; resto?: React.ReactNode }[];

export function Pessoas() {
  const [uso, setUso] = useState<Uso>('time');
  const [diz, setDiz] = useState('');
  const troca = (u: Uso) => { setUso(u); setDiz(`${NOME[u]}. Cartas de Davi: ${CARTAS.filter((c) => c.uso === u).map((c) => c.t).join('; ')}.`); };
  return (
    <section className="bloco papel claro" id="pessoas" aria-labelledby="t-pes">
      <div className="duas">
        <div className="texto">
          <h2 id="t-pes">Como essa pessoa está crescendo?</h2>
          <fieldset className="troca"><legend>Como você usa a Coops</legend><i aria-hidden="true" />
            {USOS.map((u) => <label key={u}><input type="radio" name="uso" value={u} checked={uso === u} onChange={() => troca(u)} autoComplete="off" /><span>{NOME[u]}</span></label>)}
          </fieldset>
          <div className="usos">{USOS.map((u) => <p key={u} className="corpo" hidden={uso !== u}>{TEXTO[u]}</p>)}</div>
          <p className="corpo sempre">E ela acompanha junto: avalia as próprias habilidades, guarda entregas e anota os feedbacks que recebe.</p>
          <p className="so-leitor" aria-live="polite">{diz}</p>
        </div>
        <div className="palco" data-uso={uso}>
          <div className="quem" aria-hidden="true"><Boneco quem={DAVI} /></div>
          {CARTAS.map((c) => (
            <div key={c.uso + c.lugar} className={`carta ${c.lugar}`} data-de={c.uso} style={vars({ background: c.cor, ...LUGAR[c.lugar] })}><span className="k">{c.k}</span><span className="t">{c.t}</span>{c.resto}</div>
          ))}
        </div>
      </div>
    </section>
  );
}
