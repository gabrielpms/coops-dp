import { describe, expect, it } from 'vitest';
import { ENGINE_SKILLS, type EngineSkillKey } from '@/lib/agent/catalog';
import { readSkill } from '@/lib/agent/catalog.server';
import { OMISSIONS, omitSections } from '@/lib/agent/omissions';

const SKILL_OF: Record<keyof typeof OMISSIONS, EngineSkillKey> = { rotear: 'integrada', heuristica: 'heuristica', metricas: 'metricas', estrategia: 'estrategia', consolidar: 'integrada' };
const real = async (step: keyof typeof OMISSIONS) => (await readSkill(ENGINE_SKILLS.find((s) => s.key === SKILL_OF[step])!.dir)).content;
const steps = Object.keys(OMISSIONS) as (keyof typeof OMISSIONS)[];

describe('omissão de seções', () => {
  const md = ['# A', 'a', '```', '# B', '```', '## A1', 'a1', '# B', 'b', '- fica', 'fim', '# C', 'c'].join('\n');
  it('tira a seção com as subseções e ignora # dentro de bloco de código', () => {
    expect(omitSections(md, [{ title: 'A' }]).text).toBe('# B\nb\n- fica\nfim\n# C\nc');
    expect(omitSections(md, [{ title: 'A1' }]).text).toContain('```\n# B\n```\n# B\nb');
  });
  it('preserva o trecho pedido, com o título', () => {
    expect(omitSections(md, [{ title: 'B', keep: { from: '- fica', to: 'fim' } }]).text).toContain('# B\n\n- fica\n\n# C');
    expect(omitSections(md, [{ title: 'B', keep: { from: '- fica' } }]).text).toContain('- fica\nfim');
  });
  it('título ou trecho que não existe volta em missing, e o texto fica inteiro', () => {
    const r = omitSections(md, [{ title: 'Z' }, { title: 'B', keep: { from: 'nada' } }, { title: 'B', keep: { from: '- fica', to: 'nada' } }]);
    expect(r).toEqual({ text: md, missing: ['Z', 'B › nada', 'B › nada'] });
  });
});

describe('omissões nas skills do repositório', () => {
  it.each(steps)('%s: todos os títulos e trechos existem no SKILL.md (se falhar, a skill mudou: reveja lib/agent/omissions.ts)', async (step) => {
    expect(omitSections(await real(step), OMISSIONS[step]).missing).toEqual([]);
  });
  const expected: Record<keyof typeof OMISSIONS, { stays: string[]; leaves: string[] }> = {
    rotear: { stays: ['## 3. Roteamento', 'Padrão: se o usuário não especificou, rodar as três', '## Regras'], leaves: ['## 1.', '## 2.', '## 4.', '## 5.', '## 6.', 'artifact do tipo Docs'] },
    heuristica: { stays: ['Várias telas:', '# 2. Entender', '# 3. Lentes', '## D. Acessibilidade', '# 4. Severidade', '# 5. Score', 'tetos por severidade', '### Quick wins', '### Como validar', '# 8. Regras'], leaves: ['<!DOCTYPE', 'grade.py', 'montar.py', 'publish_files', '# 6. Marcações'] },
    metricas: { stays: ['# Modelo de métricas', 'Variantes da mesma tela', '## O que extrair', '## Como escolher os pontos', 'Pergunta que responde', '### Métricas consolidadas', '# Regras de qualidade'], leaves: ['anotar.py', 'grade.py', 'publish_files', 'get_metadata', 'Aguardar a resposta', '# Fase 4'] },
    estrategia: { stays: ['Leia o material inteiro', '## 2.1', '## Lente 6', '# 4. Severidade', '# 5. Score', 'tetos', '### 3. Cenários negativos', '# 9. Base', '# 10. Regras'], leaves: ['anotar.py', 'pdftoppm', 'publish_files', '# 6. Telas marcadas', '# 8. Interface'] },
    consolidar: { stays: ['## 5. Consolidação', '## Regras'], leaves: ['## 1.', '## 2.', '## 3.', '## 4.', '## 6.', 'db_get'] },
  };
  it.each(steps)('%s: fica o método e sai a entrega', async (step) => {
    const { text } = omitSections(await real(step), OMISSIONS[step]);
    for (const t of expected[step].stays) expect(text).toContain(t);
    for (const t of expected[step].leaves) expect(text).not.toContain(t);
  });
});
