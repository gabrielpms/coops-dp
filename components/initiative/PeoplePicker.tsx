'use client';
import { useState } from 'react';
import { Input } from '@/components/ds/Field';
import { FilterPill } from '@/components/ds/FilterPill';

export type Pessoa = { id: string; name: string };
const SEARCH_FROM = 13;
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Pessoas do projeto em caixas de marcar. A ordem é a da abertura: quem já vinha marcado primeiro, sem mudar de lugar ao tocar. */
export function PeoplePicker({ label, people, chosen, onToggle }: { /** nome do grupo para leitores de tela */ label: string; people: Pessoa[]; chosen: string[]; onToggle: (id: string) => void }) {
  const [first] = useState(() => new Set(chosen));
  const [q, setQ] = useState('');
  const shown = [...people.filter((p) => first.has(p.id)), ...people.filter((p) => !first.has(p.id))].filter((p) => plain(p.name).includes(plain(q.trim())));
  return (<>
    {people.length >= SEARCH_FROM && <Input type="search" aria-label="Buscar pessoa" placeholder="Buscar pessoa" value={q} onChange={(e) => setQ(e.target.value)} />}
    <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
      {shown.map((p) => <FilterPill key={p.id} as="checkbox" tone="card" on={chosen.includes(p.id)} onClick={() => onToggle(p.id)}>{p.name}</FilterPill>)}
    </div>
    {q.trim() && shown.length === 0 && <span role="status" style={{ fontSize: 'var(--fs-14)' }}>Ninguém com esse nome no projeto.</span>}
  </>);
}

/** Marca ou desmarca uma pessoa na lista. */
export const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
