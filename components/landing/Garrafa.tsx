import { vars } from './pecas';

const CONFETES = [['10px', '-14px', '140deg'], ['16px', '-4px', '-120deg'], ['4px', '-20px', '200deg'], ['-6px', '-16px', '-160deg'], ['18px', '-16px', '90deg'], ['-10px', '-6px', '180deg']];
/** Garrafa da promoção: o desenho é o de ds/icons/EventTypeIcon. Aqui ela é clara (a carta já tem a cor do deck), toca uma vez e termina aberta. */
export function Garrafa() {
  return (
    <svg className="garrafa" viewBox="0 0 64 64" aria-hidden="true">
      <g transform="rotate(24 32 40)"><g className="lp-g-bt">
        <path d="M22 62h20V38c0-8-5-10-5-15v-6h-10v6c0 5-5 7-5 15z" fill="var(--paper)" /><path d="M22 44h20M22 54h20M27 23h10" />
        <g className="lp-g-ck"><path d="M28 17V11h8v6zM27 11c0-4 10-4 10 0" /></g><path className="lp-g-fm" d="M27 17c-2-3 1-5 3-4 1-3 5-3 5 0 3-1 4 2 2 4" />
      </g></g>
      {CONFETES.map(([x, y, g]) => <rect key={g} className="lp-g-cf" style={vars({ '--x': x, '--y': y, '--g': g })} x="42.5" y="12.5" width="3" height="5" rx="1" />)}
    </svg>
  );
}
