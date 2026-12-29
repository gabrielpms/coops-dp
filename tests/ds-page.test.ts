import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A página /ds mostra os componentes reais. Peça redesenhada à mão envelhece: a página passa a mostrar algo que as telas não têm.
const src = readdirSync(join(process.cwd(), 'app/ds')).map((f) => readFileSync(join(process.cwd(), 'app/ds', f), 'utf8')).join('\n');

describe('página do design system', () => {
  it('não redesenha banner, X nem pilha', () => {
    for (const c of ['coops-mban', 'coops-x', 'coops-pile', 'coops-front']) expect(src, `${c}: use o componente da plataforma`).not.toMatch(new RegExp(`className=["{\`'][^>]*\\b${c}\\b`));
  });
  it('mostra as peças centrais das telas', () => {
    for (const c of ['AppHeader', 'BottomSheet', 'FocusClose', 'AdminBanner', 'OpenDeckBanner', 'AdminCard', 'AddCard', 'DeckPile', 'EcoEmpty', 'EmptyPanel', 'EmptyBox', 'EmptyDeckCard', 'SummaryRow', 'AddRow', 'ChipList', 'SkillChips', 'Choices', 'PasswordField', 'AvatarEditor', 'Button', 'Input', 'TextArea']) expect(src, c).toMatch(new RegExp(`<${c}[\\s>]`));
  });
});
