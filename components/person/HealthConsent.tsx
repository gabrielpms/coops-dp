'use client';
import { useEffect, useRef, useState, type Ref } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { label } from '@/components/ds/tokens';
import { request } from '@/components/net/request';

const alertStyle = { fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' } as const;
/** Grava ou retira o acordo. Devolve a mensagem quando não deu certo. */
async function save(personId: string, method: 'POST' | 'DELETE', fallback: string): Promise<string | null> {
  try {
    const r = await request(`/api/people/${personId}/health/consent`, { method });
    return r.ok ? null : (await r.json().catch(() => ({}))).error ?? fallback;
  } catch { return 'Sem conexão. Tente de novo.'; }
}

/** Acordo da saúde: aparece no lugar das cartas até a pessoa concordar em registrar respostas neste projeto. */
export function HealthConsent({ personId, leader, answered, onAgreed, onErase, boxRef }: { personId: string; /** quem, além da pessoa, vê as respostas */ leader: string | null; /** já respondeu antes de o acordo existir */ answered: boolean; onAgreed: () => void; /** apaga as respostas dadas antes, sem concordar */ onErase: () => void; boxRef: Ref<HTMLDivElement> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const agree = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    const e = await save(personId, 'POST', 'Não deu para guardar o acordo. Tente de novo.');
    if (e) { setError(e); setBusy(false); } else onAgreed();
  };
  const items: [string, string][] = [
    ['O QUE É GUARDADO', 'As suas quatro notas, o comentário, se você escrever um, e a data de cada resposta.'],
    ['QUEM VÊ', leader ? `Você e ${leader}, com o seu nome. Se a sua liderança mudar, quem passa a ver é a nova, e você recebe uma novidade. Uma nota 1 ou 2 também aparece na sua carta em Time, só para a liderança direta.` : 'Só você, por enquanto. Se você passar a ter uma liderança com conta no projeto, ela também vê, e você recebe uma novidade.'],
    ['NO SQUAD', 'As suas notas entram na média do squad, sem o seu nome.'],
    ['SE MUDAR DE IDEIA', 'Você pode retirar o acordo nesta tela. As suas respostas neste projeto são apagadas.'],
  ];
  return (
    <div ref={boxRef} tabIndex={-1} role="region" aria-labelledby="hc-titulo" style={{ borderRadius: 'var(--r-22)', border: '1.5px dashed var(--ink-400)', padding: 'var(--sp-28)', maxWidth: 680, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', outline: 'none' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
        <h2 id="hc-titulo" style={{ margin: 0, fontSize: 'var(--fs-20)', fontWeight: 700 }}>Antes de responder</h2>
        <p style={{ margin: 0, color: 'var(--ink-300)', lineHeight: 1.5 }}>{answered ? 'Para continuar respondendo, precisamos do seu acordo. As respostas que você já deu continuam guardadas.' : 'Responder é uma escolha sua. Veja o que acontece com as suas respostas neste projeto.'}</p>
      </div>
      <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
        {items.map(([k, t]) => <div key={k}><dt style={{ ...label(11), color: 'var(--deck-saude)' }}>{k}</dt><dd style={{ margin: '4px 0 0', lineHeight: 1.5, overflowWrap: 'anywhere' }}>{t}</dd></div>)}
      </dl>
      {error && <span role="alert" style={alertStyle}>{error}</span>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)' }}>
        <Button variant="accent" color="var(--deck-saude)" aria-disabled={busy} onClick={agree} style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Guardando…' : 'Concordo e quero responder'}</Button>
        {answered && <Button variant="ghost" aria-disabled={busy} onClick={() => { if (!busy) onErase(); }}>Apagar minhas respostas</Button>}
      </div>
    </div>
  );
}

/** "Retirar o acordo": confirma antes de apagar as respostas da pessoa neste projeto. */
export function WithdrawConsent({ personId, agreed, onClose, onDone }: { personId: string; /** falso: só apaga o que foi respondido antes do acordo */ agreed: boolean; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancel.current?.focus(); }, []);
  const close = () => { if (!busy) onClose(); };
  const withdraw = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    const e = await save(personId, 'DELETE', agreed ? 'Não deu para retirar o acordo. Tente de novo.' : 'Não deu para apagar as respostas. Tente de novo.');
    if (e) { setError(e); setBusy(false); } else onDone();
  };
  return (
    <BottomSheet tag="SAÚDE · ACORDO" title={agreed ? 'Retirar o acordo?' : 'Apagar as suas respostas?'} sub={null} onClose={close}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', fontSize: 'var(--fs-16)', lineHeight: 1.45 }}>
        <p style={{ margin: 0 }}>Todas as suas respostas de saúde neste projeto são apagadas, de todos os ciclos, com os comentários e o rascunho. Não dá para desfazer.</p>
        <p style={{ margin: 0 }}>A média do squad passa a ser calculada sem elas. Para responder de novo, basta concordar.</p>
      </div>
      {error && <span role="alert" style={alertStyle}>{error}</span>}
      <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <Button ref={cancel} variant="ghost" size="md" aria-disabled={busy} onClick={close}>Cancelar</Button>
        <Button variant="primary" size="md" aria-disabled={busy} onClick={withdraw} style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Apagando…' : agreed ? 'Retirar e apagar respostas' : 'Apagar respostas'}</Button>
      </div>
    </BottomSheet>
  );
}
