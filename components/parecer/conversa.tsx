import type { ReactNode } from 'react';
import { label } from '@/components/ds/tokens';
import { dayLong, plural } from '@/lib/format';
import type { Mudanca, Reanalise, Rodada } from '@/lib/reanalysis';
import { doPonto, rodadaDe, type NomeDoPonto } from './estado';

// O contexto que a pessoa deu e a resposta do Claude, dentro da carta em foco, no desenho das conversas da iniciativa (styles/conversa.css).
const Mudou = ({ l }: { l: Mudanca[] }) => <>{l.map(({ campo, antes, agora }, i) => <p key={i}>{agora ? <><b>{campo}:</b> antes {antes || 'em branco'}, agora {agora}.</> : <><b>{campo} de antes:</b> {antes || 'em branco'}</>}</p>)}</>;
const Msg = ({ quem, quando, children }: { quem: string; quando?: string; children: ReactNode }) => <article className="co-msg"><header><b>{quem}</b>{quando && <time dateTime={quando}>{dayLong(quando)}</time>}</header>{children}</article>;
const Conversa = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => <div className="eco-fx-desc"><span style={label(11, '0')}>{rotulo}</span><div className="co-talk" data-tone="card"><div className="co-talk-log">{children}</div></div></div>;
/** A resposta vem antes do contexto: é ela que a pessoa voltou para ver. */
const Troca = ({ x, encerrada }: { x: Rodada; encerrada: boolean }) => (<>
  {x.resposta && <Msg quem="Resposta do Claude" quando={x.resposta.quando}><Mudou l={x.resposta.mudou.filter((m) => m.agora)} /><p>{x.resposta.texto}</p><Mudou l={x.resposta.mudou.filter((m) => !m.agora)} /></Msg>}
  <Msg quem={x.resposta ? `Contexto de ${x.autor}` : x.autor} quando={x.quando}><p>{x.contexto}</p></Msg>
  {!x.resposta && <span className="co-talk-quiet" role="status">{encerrada ? 'A iniciativa foi encerrada antes da reanálise. O contexto fica guardado aqui.' : x.estado === 'REAVALIANDO' ? 'O Claude está reavaliando este ponto. Pode fechar e voltar depois.' : x.estado === 'FALHOU' ? 'A reanálise não foi concluída. O contexto continua salvo, e você pode pedir de novo.' : 'O contexto está salvo. Você já pode pedir a reanálise ao seu Claude.'}</span>}
</>);

/** A última rodada, no alto da carta: é o que a pessoa voltou para ver. */
export function UltimaRodada({ r, id, nome }: { r: Reanalise; id: string; nome: NomeDoPonto }) {
  const p = r.pontos[id], x = rodadaDe(r, id);
  if (!p) return null;
  return (<>
    {p.origem && <Conversa rotulo={`AJUSTE PELA REANÁLISE ${doPonto(nome(p.origem.de)?.nome ?? 'outro ponto').toUpperCase()}`}><Msg quem="Claude"><p>{p.origem.texto}</p><Mudou l={p.origem.mudou} /></Msg></Conversa>}
    {x && <Conversa rotulo={x.resposta ? 'REANÁLISE' : 'CONTEXTO PARA A REANÁLISE'}><Troca x={x} encerrada={r.encerrada} /></Conversa>}
  </>);
}
/** As rodadas de antes, no fim da carta, todas à vista. */
export function RodadasAnteriores({ r, id }: { r: Reanalise; id: string }) {
  const l = (r.pontos[id]?.rodadas ?? []).slice(0, -1).reverse();
  return l.length ? <Conversa rotulo={plural(l.length, 'RODADA ANTERIOR', 'RODADAS ANTERIORES')}>{l.map((x) => <Troca key={x.id} x={x} encerrada={r.encerrada} />)}</Conversa> : null;
}
