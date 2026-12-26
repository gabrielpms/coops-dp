# Posições e níveis

Status: no ar (merge em 26/12/2026)
Pedido em: 26/12/2026 · Branch: claude/project-thread-dil664 · PR: https://github.com/gabrielpms/coops-dp/pull/150

## Pedido

"Tinha duas coisas já desenhadas que eu iria levar para implementação, a parte de criação de posições e níveis e parte de ecossistema. Resgate os designs que estavam prontos, revise e mande para implementação."

## Problema e objetivo

O manager não tem onde registrar as posições do time (Product Designer, UX Researcher…), os níveis de cada uma e o que cada nível entrega. Com isto, ele cadastra tudo na Administração do projeto, e a base fica pronta para o perfil da pessoa mostrar o nível atual e o próximo.

## O que entra

- Aba **Posições e níveis · N** em `/admin/[projectId]`, entre Liderança e Categorias de skill, com banner, cartas e a carta "Nova posição".
- Deck de 4 perguntas e resumo para criar e editar, como em [design.md](design.md): textos, erros, regras e acessibilidade valem como estão lá.
- Remover a posição, com confirmação.
- O rodapé do card do projeto em `/admin` passa a contar as posições.

## O que fica de fora

- Vincular a pessoa a uma posição e a um nível, e mostrar isso no perfil. O design marca como uso futuro.
- Renomear um nível no lugar. Remove-se e adiciona-se outro, como no protótipo.

## Critérios de aceite

Os 10 da seção 8 de [design.md](design.md), e mais:

11. O IC e pessoas de fora do projeto não veem a aba e recebem 403/404 nas rotas; sem sessão, 401.
12. Duas posições com o mesmo nome no projeto (sem diferenciar maiúsculas) são recusadas com "Já existe uma posição com esse nome."; dois níveis iguais na mesma posição também.
13. Ao editar, os níveis que continuam mantêm o `id`, mesmo depois de reordenar.
14. Fechar a sheet no meio de uma posição nova não perde o que foi digitado (rascunho, como nos outros decks). Ao editar, não há rascunho.
15. As abas e cartas de Liderança, Categorias de skill e Dados do projeto continuam como estavam.

## Design

- Protótipo: `docs/referencia/Coops21c-Admin-Posicoes.dc.html`. Precisa do `support.js` do canvas para abrir; o HTML, o CSS (`.ad-sh`, `.ad-ch`, `.pw-*`) e a lógica estão no arquivo.
- Reaproveitar: `AdminBanner`, `AdminCard`, `AddCard`, `BottomSheet`, `QuestionDeck`, `useDeckDraft`, `wizard/parts`, `useDeckEntry`. O modelo mais próximo é `CategoryDeck`.
- Novo: ícone de insígnia em `components/ds/icons/AdminIcons.tsx` (com a animação) e a vista `pos` do `AdminBanner`, em `var(--deck-agente)`.

## Contrato

Banco (só acrescenta; repetir em `prisma/schema.sql`):

- `JobPosition { id, projectId → Project (Cascade), name, responsibilities String @default(""), createdAt, updatedAt, levels, @@index([projectId]) }`
- `JobLevel { id, positionId → JobPosition (Cascade), name, order Int, responsibilities String @default(""), @@index([positionId]) }`

`lib/positions.ts`, sem acesso ao banco, usado pelos dois lados: `SUGGESTED_LEVELS`, `DEFAULT_LEVELS`, `POSITION_SUGGESTIONS` (nome → texto), `LEVEL_SUGGESTIONS` (nível → texto), `levelSuggestion(nome)` (com o texto `_outro`), `insertIndex(levels, nome)` (ordem canônica; personalizado no fim) e `type PositionView = { id: string; name: string; responsibilities: string; levels: { id: string; name: string; responsibilities: string }[] }`, com os níveis já em ordem. Os textos vêm de [sugestoes.json](sugestoes.json).

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /api/projects/[id]/positions` | `{ name, responsibilities, levels: [{ id?, name, responsibilities }] }`, na ordem | 201 `{ position: { id } }` |
| `PATCH /api/projects/[id]/positions/[pid]` | igual | 200 `{ ok: true }` |
| `DELETE /api/projects/[id]/positions/[pid]` | — | 200 `{ ok: true }` |

- Só o manager do projeto (`requireManagerOfProject`). Erros: 400 inválido (textos de design.md), 401, 403, 404, 409 nome repetido.
- Limites: nome 80, nível 40, textos 2000, 12 níveis. No PATCH, casa o nível por `id` da própria posição e, sem `id`, por nome; `id` de outra posição é recusado com 400.
- Rascunho: `scope: 'position'`, `entityId: projectId`, `{ form: { name, responsibilities, levels }, step }`. O POST apaga o rascunho.

## Decisões

- 26/12: designs resgatados da conversa e do canvas e confirmados pelo Gabriel ("pode seguir").
- 26/12 (PM, revisão do design): os textos que dizem que as pessoas já veem o próprio nível e o próximo ficam para quando o vínculo existir, porque hoje não seria verdade. Banner: "As posições do time, os níveis de cada uma e o que cada nível entrega." Resumo com tudo descrito: "Todos os níveis estão descritos." Nível sem descrição: "Sem descrição ainda."
- 26/12 (PM): o título do banner e a aba "Categorias de skill" seguem a plataforma atual (o título é o nome da seção e o projeto vem na descrição), não o protótipo, que é anterior.
- 26/12 (PM): nome de posição repetido é recusado, como já acontece com categorias.
