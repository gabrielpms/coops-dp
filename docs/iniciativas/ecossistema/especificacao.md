# Ecossistema

Status: pronto para o merge
Pedido em: 26/12/2026 (design de 10/12/2026) · Branch: claude/project-thread-dil664 · PR: https://github.com/gabrielpms/coops-dp/pull/156

## Pedido

"Crie uma nova seção que deve ficar ao lado de time e iniciativas chamado ecossistema, nele o usuário pode cadastrar produtos. Ao cadastrar produtos ele pode criar decks relacionados a: Visão do produto, Desafios do momento, Apostas, Key features, Dimensões estratégicas, Indicadores, Experimentos e Insights." Em 26/12: "resgate os designs que estavam prontos, revise e mande para implementação".

## Problema e objetivo

O que o time sabe sobre cada produto fica espalhado. O Ecossistema centraliza: cada produto do projeto é uma pilha de decks, e cada deck guarda cartas curtas.

## O que entra

1. Aba **Ecossistema** no cabeçalho do projeto, depois de Iniciativas, para manager e IC.
2. **Produtos** (`/p/[projectId]/ecossistema`): banner azul com contadores (produtos, cartas, apostas em jogo = Em aberto + Validando), uma pilha por produto (inicial, total de cartas, quadradinho por deck ligado, momento, nome, frase) e "Novo produto".
3. **Produto aberto** (`/p/[projectId]/ecossistema/[productId]`): banner na cor do produto, os decks ligados como pilhas com resumo no rodapé, "Editar produto" e o aviso dos decks desligados com atalho para ligar.
4. **Deck aberto** (`/p/[projectId]/ecossistema/[productId]/[deck]`): banner, filtros por tipo/status com contagem, cartas e "+ Carta".
5. **Carta em foco**: clicar numa carta abre o modal com o detalhe, "← Anterior", "Próxima →" (respeitando o filtro) e "Editar carta". A bottom sheet é **só** para criar e editar (pedido do Gabriel).
6. Decks de perguntas de produto (3 perguntas e resumo) e de carta (2 perguntas e resumo), que mudam conforme o deck.
7. Animações do protótipo: carta nova voa e pousa, deck nasce, volta para o produto com "N NOVA(S)", produto novo cai na lista, e **cada ícone com a sua própria animação** (pedido do Gabriel). Ícones soltos, sem caixa com borda, 56 px na carta e 64 px no modal.

## O que fica de fora

- Histórico de ciclos do produto. A carta guarda o ciclo em que nasceu, o que permite fazer isso depois.
- Ligar produtos a iniciativas, squads ou pessoas, e reordenar cartas.

## Critérios de aceite

1. Dado um projeto, a aba Ecossistema aparece ao lado de Iniciativas e fica ativa nas três telas; em 390 px o cabeçalho não gera rolagem horizontal.
2. Sem produtos, a lista mostra o caminho para o primeiro (manager) ou explica que ainda não há produtos (IC).
3. O manager cria um produto com nome, frase, momento, cor e decks. Sem nome ou sem nenhum deck, não avança e a mensagem aparece.
4. Em cada um dos 8 decks, "+ Carta" pede os campos próprios daquele deck, com os textos do protótipo, e a carta mostra o que foi salvo.
5. Recarregar a página mantém produtos, cartas e decks ligados.
6. Clicar numa carta abre o modal com ícone, caminho, título, pills, texto com o rótulo do deck e a ficha. Indicadores mostram valor, meta e a barra; Dimensões mostram hoje e alvo de 1 a 5. Esc, clique fora e Fechar fecham; anterior/próxima passam pelas cartas do filtro.
7. "Editar carta" fecha o modal e abre a sheet na primeira pergunta com os dados preenchidos. Nunca há dois sheets/modais abertos.
8. Editar e remover carta e produto funcionam, com confirmação ao remover.
9. Desligar um deck o tira do produto; religar traz as cartas de volta.
10. O filtro mostra só tipos que têm carta, com a contagem certa; os totais das três telas batem.
11. IC do projeto vê tudo e não vê ações de criar, editar ou remover; na API recebe 403. Pessoa de outro projeto recebe 404, e sem sessão 401.
12. Fechar a sheet de um produto novo ou carta nova não perde o digitado.
13. O ciclo e a semana exibidos são os do projeto (3, 4 ou 6 meses), não textos fixos.
14. Funciona em 390 px sem rolagem horizontal, por teclado e com `prefers-reduced-motion`.
15. Time, squads e iniciativas continuam como estavam.

## Design

- Protótipo: `docs/referencia/Coops22-Ecossistema.dc.html` (as telas 22b e 22c do canvas são o mesmo arquivo, abertas em outro estado). Precisa do `support.js` do canvas para abrir. No objeto `ECO` estão os textos, campos, cores e ícones de cada deck (`DK`, `PC`, `STAGES`, `ICONS`, `KIC`, `DLABEL`, `FILL`); as animações estão nas classes `.eco-*` e `@keyframes eco*`. O `SEED` é exemplo e não vai para o produto.
- Reaproveitar: o par `SquadHomeClient`/`SquadDeckClient` (pilhas, banner, filtros, foco, retorno), `FocusCard`, `BottomSheet`, `QuestionDeck`, `useDeckDraft`, `useDeckEntry`, `deckMotion`, `BackLink`, `Button`, e as animações `ic-*` do squad. O modal do protótipo tem 760 px: dar a `FocusCard` uma largura opcional, sem mudar o padrão.
- Novo: `components/ecosystem/`, `components/ds/icons/EcosystemIcons`, `styles/ecosystem.css`.

## Contrato

Banco (só acrescenta; repetir em `prisma/schema.sql`):

- `EcoProduct { id, projectId → Project (Cascade), name, tagline String @default(""), stage, color, decks String[], createdById?, createdAt, updatedAt, deletedAt?, @@index([projectId]) }`
- `EcoCard { id, productId → EcoProduct (Cascade), deck, kind String @default(""), title, description String @default(""), level String @default(""), value String @default(""), target String @default(""), scoreNow Int?, scoreTarget Int?, cycle, createdById?, updatedById?, createdAt, updatedAt, deletedAt?, @@index([productId, deck]) }`
- `EcoDeckSeen { userId, productId → EcoProduct (Cascade), deck, seenAt, @@id([userId, productId, deck]) }`, como `SquadDeckSeen`.

`lib/ecosystem.ts`, sem acesso ao banco, usado pelos dois lados:

- `ECO_DECKS = ['visao','desafios','apostas','features','dims','indicadores','experimentos','insights']`, `type EcoDeckId`, `ECO_STAGES = ['Descoberta','Construção','Crescimento','Maturidade']`, `ECO_COLORS = ['lilas','menta','rosa','amarelo','azul','laranja','verde']`.
- `ECO_RULES: Record<EcoDeckId, { kinds?: string[]; levels?: string[]; value?: true; target?: true; score?: true }>`, conforme `kinds`, `xs`, `s1L`, `s2L` e `meter` do protótipo.
- `type EcoCardView = { id, deck, kind, title, description, level, value, target, scoreNow: number | null, scoreTarget: number | null, cycle }` e `type EcoProductView = { id, name, tagline, stage, color, decks: EcoDeckId[] }`.

`lib/ecosystemData.ts` (servidor), para as páginas: `loadEcosystem(projectId)` → `{ products: (EcoProductView & { cards: EcoCardView[] })[] }`, `loadProduct(projectId, productId)` → produto com cartas ou `null`, e `ecoUnseen(userId, productId)` → `Record<deck, { ids: string[]; latestTitle: string }>`. Produtos e cartas do mais novo ao mais antigo.

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /api/projects/[id]/products` | `{ name, tagline, stage, color, decks }` | 201 `{ product: { id } }` |
| `PATCH /api/products/[productId]` | igual | `{ ok: true }` |
| `DELETE /api/products/[productId]` | — | `{ ok: true }` (exclusão lógica) |
| `POST /api/products/[productId]/cards` | `{ deck, kind, title, description, level, value, target, scoreNow, scoreTarget }` | 201 `{ card: { id } }` |
| `PATCH /api/products/[productId]/cards/[cardId]` | igual; o `deck` não muda | `{ ok: true }` |
| `DELETE /api/products/[productId]/cards/[cardId]` | — | `{ ok: true }` (exclusão lógica) |
| `POST /api/products/[productId]/decks/[deck]/seen` | — | `{ ok: true }` (manager e IC) |

- O servidor grava `cycle` com `projectCycle` ao criar e não o muda ao editar. Valida cada campo por `ECO_RULES` e zera o que não é do deck. Notas de 1 a 5, obrigatórias só em `dims`. Criar carta num deck desligado: 400.
- Limites: nome 80, frase 160, título 140, descrição 2000, valor e meta 60. Nome de produto repetido no projeto: 409 "Já existe um produto com esse nome."
- Escrita só do manager do projeto; leitura de quem tem acesso ao projeto.
- Rascunhos: `scope: 'eco:product'` com `entityId: projectId`, e `scope: 'eco:<deck>'` com `entityId: productId`. O POST apaga o rascunho.

## Decisões

- 26/12: designs resgatados da conversa e do canvas e confirmados pelo Gabriel ("pode seguir"), inclusive que Dimensões estratégicas são os eixos em que o produto precisa ser forte, com nota de hoje e alvo de 1 a 5.
- 26/12 (PM): o manager edita e o IC vê, igual aos decks do squad. O design não mostra a visão do IC. Reverter é simples, se o Gabriel quiser que o IC também escreva.
- 26/12 (PM, revisão do design): "Ciclo Q4" e "semana 6 de 12" eram textos fixos e passam a vir do ciclo do projeto; na carta aparece o ciclo em que ela nasceu.
- 26/12 (PM, revisão do design): remover produto ou carta pede confirmação, o que o protótipo não fazia.
- 26/12 (PM, QA P1): nos Indicadores, a barra e a porcentagem só aparecem quando valor e meta são números claros na mesma unidade e o valor não passa da meta (não sabemos se maior é melhor); valor igual à meta é 100%. "4.8" é decimal e "1.200" é milhar.
