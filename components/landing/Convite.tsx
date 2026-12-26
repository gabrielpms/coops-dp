import type { WishRole } from '@/lib/validation';
import { BG_DESTAQUE, BIA, LIA, NINA, ROLE_OPTIONS } from './data';
import { Boneco, type AbreLista } from './pecas';

const LUGARES: { papel: WishRole; cor: string; quem: typeof LIA }[] = [
  { papel: 'Lead / Manager', cor: 'var(--lilac-300)', quem: { ...NINA, bg: BG_DESTAQUE } },
  { papel: 'Mentor(a)', cor: 'var(--deck-agente)', quem: BIA },
  { papel: 'Designer IC', cor: 'var(--deck-skills)', quem: LIA },
];

export function Convite({ onLista }: { onLista: AbreLista }) {
  return (
    <section className="bloco papel claro" id="convite" aria-labelledby="t-con">
      <div className="texto"><h2 id="t-con">Quer experimentar a Coops?</h2><p className="corpo">Conte como você trabalha e entre na lista. Avisamos quando abrir a sua vez.</p></div>
      <div className="lugares">
        {LUGARES.map((l) => (
          <button key={l.papel} className="lugar carta" type="button" style={{ background: l.cor }} onClick={(e) => onLista(e, l.papel)}>
            <strong>{ROLE_OPTIONS[l.papel].nome}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></strong>
            <span aria-hidden="true"><Boneco quem={l.quem} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
