'use client';
import { useEffect, useRef, useState } from 'react';
import { useCena, type Reacao, type Vivo } from '../avatar/AvatarVivo';
import { BIA, DAVI, NINA, type Gente } from './data';
import { acende, Cara, emLinha, Registro, semMovimento, vars, type Diz } from './pecas';

type Carta = [nome: string, tipo: string, txt: string, reacao: Reacao];
const USOS: { quem: Gente; nome: string; texto: string; r: Carta[] }[] = [
  { quem: NINA, nome: 'Gerencio um\u00a0time', texto: 'Registre conversas e feedbacks, compare a sua visão com a dela e acompanhe os objetivos.',
    r: [['Habilidade', 'Facilitação', 'Nina deu nota 4,\nDavi se deu 3', 'Habilidade'], ['Conversa', '12 de maio', 'Quer liderar um projeto\naté o fim do ano', 'Conversa'], ['Objetivo', 'deste ciclo', '3 testes com usuários:\n2 já feitos', 'Objetivo']] },
  { quem: BIA, nome: 'Faço mentoria', texto: 'Combine um objetivo, registre cada conversa e veja o que a pessoa está estudando.',
    r: [['Objetivo', 'combinado', 'Apresentar um projeto\npara a diretoria', 'Objetivo'], ['Conversa', '20 de maio', 'Abrir com o problema,\nnão com a tela', 'Feedback'], ['Estudo', 'em andamento', 'Livro sobre apresentações:\n6 de 10 capítulos', 'Estudo']] },
];

export function Pessoas({ diz }: { diz: Diz }) {
  const [uso, setUso] = useState(0);
  const [cartas, setCartas] = useState([0, 0, 0].map((de) => ({ de, sai: false }))); // de qual uso é cada carta: elas trocam uma por vez
  const [reage, setReage] = useState<Reacao | null>(null);
  const secao = useRef<HTMLElement>(null), davi = useRef<Vivo>(null), quem = useRef<(Vivo | null)[]>([]);
  const trocas = useRef<ReturnType<typeof setTimeout>[]>([]), oi = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cena = useCena(secao);
  useEffect(() => () => { trocas.current.forEach(clearTimeout); clearTimeout(oi.current); }, []);

  const muda = (j: number, p: Partial<{ de: number; sai: boolean }>) => setCartas((c) => c.map((x, i) => (i === j ? { ...x, ...p } : x)));
  const escolhe = (i: number) => {
    setUso(i); setReage('Oi');
    diz(`Cartas do Davi: ${USOS[i].r.map((x) => `${x[0]}, ${emLinha(x[2])}`).join('; ')}.`);
    davi.current?.impulso(-22, 22); quem.current[i]?.impulso(-20, 20);
    clearTimeout(oi.current); oi.current = setTimeout(() => setReage(null), 1100);
    trocas.current.forEach(clearTimeout);
    if (semMovimento()) return setCartas([0, 0, 0].map(() => ({ de: i, sai: false })));
    // uma carta por vez: o texto sai, muda e entra
    trocas.current = [0, 1, 2].flatMap((j) => [setTimeout(() => muda(j, { sai: true }), j * 90), setTimeout(() => muda(j, { de: i, sai: false }), j * 90 + 180)]);
  };

  return (
    <section className="bloco papel" id="pessoas" aria-labelledby="t-pessoas" ref={secao}><div className="largura lados">
      <div className="davi">
        <Cara ref={davi} p={DAVI} cena={cena} reacao={reage} foco={reage === 'Oi' ? () => quem.current[uso]?.el : null} />
        <ul aria-label="Cartas do Davi">
          {cartas.map((c, j) => {
            const [nome, tipo, txt] = USOS[c.de].r[j];
            return (
              <li key={j} className={`reg${c.sai ? ' sai' : ''}`}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') { clearTimeout(oi.current); setReage(USOS[uso].r[j][3]); } }}
                onPointerLeave={(e) => { if (e.pointerType === 'mouse') setReage(null); }}>
                <Registro nome={nome} tipo={tipo} txt={txt} />
              </li>
            );
          })}
        </ul>
      </div>
      <div className="texto">
        <h2 id="t-pessoas">Como essa pessoa está crescendo?</h2>
        <div className="usos">{USOS.map((u, i) => <p key={i} className={`apoio${i === uso ? '' : ' fora'}`}>{u.texto}</p>)}</div>
        <fieldset className="escolha"><legend className="so-leitor">Como você usa a Coops</legend>
          {USOS.map((u, i) => (
            <label key={i} style={vars(acende(u.quem.cor))}>
              <input type="radio" name="uso" value={i} autoComplete="off" checked={i === uso} onChange={() => escolhe(i)} />
              <Cara ref={(v) => { quem.current[i] = v; }} p={u.quem} cena={cena} mouseAntes reacao={i === uso && reage === 'Oi' ? 'Oi' : null} foco={() => davi.current?.el} /><span>{u.nome}</span>
            </label>
          ))}
        </fieldset>
        <p className="miudo">E a pessoa acompanha junto: avalia as próprias habilidades, guarda entregas e anota os feedbacks que recebe.</p>
      </div>
    </div></section>
  );
}
