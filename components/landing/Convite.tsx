'use client';
import { useRef, useState } from 'react';
import type { WishRole } from '@/lib/validation';
import { useCena, type Vivo } from '../avatar/AvatarVivo';
import { MEIO, PESSOA_DO_PAPEL, ROLE_OPTIONS, TIME } from './data';
import { acende, Cara, vars, type AbreLista } from './pecas';

const PAPEIS: WishRole[] = ['Lead / Manager', 'Mentor(a)', 'Designer IC'];

export function Convite({ onLista }: { onLista: AbreLista }) {
  const [papel, setPapel] = useState<WishRole | null>(null);
  const secao = useRef<HTMLElement>(null), rostos = useRef<(Vivo | null)[]>([]);
  const cena = useCena(secao);
  const sel = papel ? TIME.indexOf(PESSOA_DO_PAPEL[papel]) : -1;
  return (
    <section className="bloco lilas" id="convite" aria-labelledby="t-convite" ref={secao}><div className="largura">
      <h2 id="t-convite">Quer experimentar a Coops?</h2>
      <p className="apoio"><span>Conte como você trabalha e entre na lista. </span><span>Avisamos quando abrir a sua vez.</span></p>
      <fieldset className="papel7"><legend className="so-leitor">Como você trabalha</legend>
        {PAPEIS.map((p) => (
          <label key={p} style={vars(acende(PESSOA_DO_PAPEL[p].cor))}>
            <input type="radio" name="papel" value={p} autoComplete="off" checked={p === papel} onChange={() => { setPapel(p); rostos.current[TIME.indexOf(PESSOA_DO_PAPEL[p])]?.impulso(-26, 20); }} /><span>{ROLE_OPTIONS[p].nome}</span>
          </label>
        ))}
      </fieldset>
      <button className="btn" type="button" onClick={(e) => onLista(e, papel)}><span>Quero entrar na lista</span></button>
      <div className="turma" aria-hidden="true">
        {TIME.map((g, i) => <Cara key={g.nome} ref={(v) => { rostos.current[i] = v; }} p={g} className={`cara${i === (sel < 0 ? MEIO : sel) ? ' maior' : ''}`} cena={cena} mouseAntes reacao={i === sel ? 'Oi' : null} foco={sel >= 0 && i !== sel ? () => rostos.current[sel]?.el : null} />)}
      </div>
    </div></section>
  );
}
