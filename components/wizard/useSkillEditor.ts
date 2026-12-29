'use client';
import { useState } from 'react';
import { addSkill, removalQuestion, removeSkill, renameSkill, skillEntries, type SkillEdits, type SkillItem } from './skillEdits';

export type Renaming = { id: string; text: string; error: string | null };

/** Liga a peça SkillChips às funções de skillEdits: um nome em edição por vez, e nada do que foi escrito se perde ao seguir. */
export function useSkillEditor({ base, edits, onChange, reserved, confirmRatings = false }: {
  base: SkillItem[]; edits: SkillEdits; onChange: (e: SkillEdits) => void;
  /** Nomes do projeto que não estão nesta tela. */
  reserved?: string[];
  /** Tirar uma skill com notas pede confirmação (só onde tirar apaga). */
  confirmRatings?: boolean;
}) {
  const [renaming, setRenaming] = useState<Renaming | null>(null);
  const items = skillEntries(base, edits);
  /** Fecha a edição aberta gravando o nome. Devolve as mudanças já com ele, ou null se o nome não serve. */
  const settle = (): SkillEdits | null => {
    if (!renaming) return edits;
    const r = renameSkill(base, edits, renaming.id, renaming.text, reserved);
    if (r.error) { setRenaming({ ...renaming, error: r.error }); return null; }
    setRenaming(null); onChange(r.edits);
    return r.edits;
  };
  const add = (name: string) => onChange(addSkill(base, edits, name));
  const chips = {
    items, renaming,
    onStart: (id: string) => { const e = settle(); if (e) setRenaming({ id, text: skillEntries(base, e).find((s) => s.id === id)?.name ?? '', error: null }); },
    onText: (text: string) => setRenaming((r) => r && { ...r, text, error: null }),
    onSave: () => { settle(); },
    onCancel: () => setRenaming(null),
    onRemove: (i: number) => {
      const s = items[i], ask = confirmRatings && s.ratedPeople > 0;
      if (ask && !window.confirm(removalQuestion(s.name, s.ratedPeople))) return;
      onChange(removeSkill(base, edits, i, ask));
    },
  };
  return { chips, add, settle };
}
