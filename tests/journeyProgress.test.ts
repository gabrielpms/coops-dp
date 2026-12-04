import { describe, expect, it } from 'vitest';
import { cycleProgress, goalFraction, goalPercent, goalReached, legacyLevel, parseActivities } from '@/lib/journeyProgress';
import { journeyPatchSchema } from '@/lib/validation';

const act = (status?: 'NAO' | 'PARCIAL' | 'ATINGIDA') => ({ title: 'a', signal: 's', status });

describe('progresso do objetivo pelas atividades', () => {
  it('parcial vale metade: 1 alcançada, 1 parcial e 1 não alcançada = 50%', () => {
    expect(goalPercent({ progress: 0, activities: [act('ATINGIDA'), act('PARCIAL'), act('NAO')] })).toBe(50);
  });
  it('sem estado, a atividade conta como não alcançada', () => {
    expect(goalFraction({ progress: 0, activities: [act(), act('ATINGIDA')] })).toBe(0.5);
  });
  it('só está atingido com todas as atividades alcançadas', () => {
    expect(goalReached({ progress: 0, activities: [act('ATINGIDA'), act('ATINGIDA')] })).toBe(true);
    expect(goalReached({ progress: 0, activities: [act('ATINGIDA'), act('PARCIAL')] })).toBe(false);
  });
  it('objetivo antigo (sem atividades) segue a nota de 1 a 5', () => {
    expect(goalPercent({ progress: 3 })).toBe(60);
    expect(goalReached({ progress: 5 })).toBe(true);
    expect(goalReached({ progress: 4 })).toBe(false);
  });
  it('a escala antiga guardada nunca chega a 5 sem tudo alcançado', () => {
    expect(legacyLevel(1)).toBe(5);
    expect(legacyLevel(0.9)).toBe(4);
    expect(legacyLevel(0.5)).toBe(2);
    expect(legacyLevel(0)).toBe(0);
  });
  it('média do ciclo e objetivos atingidos', () => {
    const goals = [{ progress: 0, activities: [act('ATINGIDA'), act('ATINGIDA')] }, { progress: 0, activities: [act('NAO'), act('PARCIAL')] }];
    expect(cycleProgress(goals)).toEqual({ percent: 63, reached: 1 });
    expect(cycleProgress([])).toEqual({ percent: 0, reached: 0 });
  });
  it('lê o JSON do banco com segurança', () => {
    expect(parseActivities(null)).toEqual([]);
    expect(parseActivities([{ title: 'x', signal: 'y' }, { title: 'z', signal: 'w', status: 'PARCIAL' }, 7]).map((a) => a.status)).toEqual(['NAO', 'PARCIAL']);
  });
});

describe('journeyPatchSchema', () => {
  it('aceita o estado de uma atividade', () => expect(journeyPatchSchema.safeParse({ activity: { index: 0, status: 'PARCIAL' } }).success).toBe(true));
  it('aceita a nota manual dos objetivos antigos', () => expect(journeyPatchSchema.safeParse({ progress: 3 }).success).toBe(true));
  it('recusa estado inválido e corpo vazio', () => {
    expect(journeyPatchSchema.safeParse({ activity: { index: 0, status: 'TALVEZ' } }).success).toBe(false);
    expect(journeyPatchSchema.safeParse({}).success).toBe(false);
  });
});
