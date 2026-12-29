# QA: iniciativa como entrega desde a criação

## Rodada 2 · 29/12/2026 · APROVADO

Testado: commit `3009100`, build de produção e banco descartável. Reteste do que mudou desde a rodada 1. Os 16 critérios passam.

| Item | Resultado | Como foi verificado |
|---|---|---|
| P1, critério 9 | Corrigido | Tela: com a iniciativa cancelada, a pessoa edita o impacto da entrega pausada. Ao reabrir, a entrega volta a "Em andamento" com o texto dela. API: finalizar depois passa a "Entregue". A que a própria pessoa pausou continua pausada |
| P2, histórico de ciclos | Corrigido | Tela: "Ainda em andamento" no lugar de "Impacto pendente" |
| P3, erro ao criar | Corrigido | Tela, com falha provocada no banco: "Não deu para criar. Tente de novo.". Sem conexão: "Sem conexão. Tente de novo.". Nos dois casos o deck fica preenchido |
| P4, nome antigo | Limite conhecido | Decisão do PM, registrada em "O que fica de fora" |

- **Roteiros, inteiros:** `iniciativa-como-entrega`, `iniciativa-como-entrega-telas`, `fechar-o-ciclo` e `decidir-em-conjunto` passaram. Tipos, 723 testes de unidade e build também.
- **Banco:** `deliveryPaused` é só acréscimo, com valor padrão, igual em `schema.prisma` e `schema.sql`.
- **Roteiro de tela:** passou a cobrir P1 pela interface e as duas mensagens de P3.
- **Sem problemas novos.**

**Não testado:** a rodada completa de `e2e/` não foi repetida depois das correções, a pedido do PM. O restante é o mesmo da rodada 1.

## Rodada 1 · 29/12/2026 · REPROVADO

Testado: branch `claude/project-thread-crx21b`, commit `2ad48f2`, com o diff desde `6248dcc`. Build de produção (`next build` + `next start`) e banco descartável.

O fluxo principal funciona de ponta a ponta. Reprova por um caso do critério 9: a entrega que o cancelamento pausou não volta se a pessoa a editar antes de a iniciativa ser reaberta.

**Base:** tipos ok, 721 testes de unidade ok, build ok. Rodada completa de `e2e/`, uma vez: os 31 roteiros passaram, inclusive E14 de `fechar-o-ciclo`.

Depois dessa rodada, criei `e2e/iniciativa-como-entrega-telas.mjs` e acrescentei um caso a `e2e/iniciativa-como-entrega.mjs`. Nesta rodada os dois falhavam, por P1 e P2.

### Critérios

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Tela: IC cria pelo deck. As duas pessoas veem a carta com nome, data e link da mesa, e a manager, não marcada, não vê nada |
| 2 | Passou | API |
| 3 | Passou | Tela: "Editar participantes" com clique duplo. API: cinco pedidos ao mesmo tempo |
| 4 | Passou | Tela: tirar do perfil e finalizar. API: sair e entrar, reabrir, entrega própria |
| 5 | Passou | Tela: a intocada. API: a mexida |
| 6 | Passou | Tela, com IC finalizando: mesmos registros, data do dia e impacto. "Entregue em parte" pela API |
| 7 | Passou | Tela: título mudado no deck da pessoa. API: impacto, data e estado. Ver P4 |
| 8 | Passou | Tela, com a manager cancelando. API: a própria e a pausada pela pessoa |
| 9 | **Falhou em um caso** | Tela e API: o caminho comum passa. P1 |
| 10 | Passou | Tela: a Novidade aparece e abre as Entregas. Quem finaliza não recebe |
| 11 | Passou | Tela, como IC e manager: com andamento, com pausada e sem nenhuma. Com 2 em andamento, em 390 px |
| 12 | Passou | Tela, com datas recuadas no banco: em andamento só no Q2, concluída só no Q4. Em Registros, só depois de concluída |
| 13 | Passou | Tela: a manager vê uma carta com os nomes, e o IC só a própria |
| 14 | Passou nas Entregas | Tela, dos dois lados. O histórico de ciclos ainda cobra: P2 |
| 15 | Passou | Tela: falha provocada no banco, com mensagem, deck preenchido e rascunho após recarregar. Tentar de novo cria uma só. Ver P3 |
| 16 | Passou | 390 px: deck, perfil, Entregas, foco, mesa, ciclos, Registros, Novidades e encerramento, com nome de 160 caracteres, com e sem espaços |

### Problemas

**P1 · Importante, reprova (critério 9) · dev-backend.** A entrega pausada pelo cancelamento fica pausada para sempre se a pessoa a editar antes de reabrirem.
1. Téo participa de uma iniciativa e escreve o papel dele na entrega.
2. A iniciativa é cancelada. A entrega fica "Pausada".
3. Téo registra o impacto nela. O foco da carta pausada oferece "Inserir impacto".
4. Alguém reabre a iniciativa e, depois, finaliza.

Esperado: volta a "Em andamento" ao reabrir e passa a "Entregue" ao finalizar. Obtido: "Pausada" nas duas vezes.
Causa: `updatedById` nulo é o único sinal de que a Coops pausou, e qualquer edição da pessoa o preenche. O contrato da especificação pede exatamente esse sinal, então o PM precisa ajustá-lo junto. Prova: `node e2e/iniciativa-como-entrega.mjs cancelar`.

**P2 · Importante · dev-frontend.** O histórico de ciclos cobra o impacto da entrega em andamento.
1. Criar uma iniciativa e abrir "Histórico de ciclos" no perfil, no ciclo atual.

Esperado: sem cobrança, como nas Entregas. Obtido: "EM ANDAMENTO" com "Impacto pendente" no rodapé. O texto já existia, mas agora aparece para toda iniciativa aberta. Está em `pessoas/[personId]/ciclos/page.tsx`. Prova: `node e2e/iniciativa-como-entrega-telas.mjs ciclos`.

**P3 · Detalhe, já existia · dev-frontend.** Quando o servidor falha ao criar, a mensagem é "Sem conexão. Tente de novo.", mesmo com conexão. A resposta 500 vem sem corpo, `res.json()` falha e "Não deu para criar. Tente de novo." nunca aparece (`InitiativeDeck.tsx`).

**P4 · Detalhe · dev-backend.** Finalizar com o nome A, reabrir, cancelar, reabrir e finalizar com o nome B: quem só tinha preenchido o papel fica com o título e o impacto de A, e os demais com os de B. O cancelamento apaga o nome e o impacto usados na comparação.

### Também conferido

- **Permissões, na API:** sem sessão, 401 em criar, participantes, finalizar e reabrir. Pessoa de outro projeto, 404. IC e manager mexendo na entrega de outra pessoa, 403. O IC não vê as Entregas de outra pessoa.
- **Dados antigos, com `deliveryDate` nulo:** abertas e encerradas passam ao marcar, finalizar, reabrir e cancelar.
- **Banco:** só acréscimo de coluna opcional, igual em `schema.prisma` e `schema.sql`.
- **`renomearEntregas` e `soltarEntregas`:** nenhuma tela as usa ainda. Rodei direto no banco e fizeram o esperado.
- **Console:** sem erros. **Teclado:** Enter abre a carta, Esc fecha e o foco volta.
- **Roteiro do dev-backend:** prova o que diz, pela API. Faltavam a tela, os ciclos e o caso de P1.

### Não testado

- Renomear e excluir a iniciativa pela interface: as telas são de outra entrega.
- Virada do dia. Pela leitura do código, a data segue o horário universal: depois das 21h em Brasília, a carta mostra o dia seguinte. A tela já fazia assim.
- Banco com dados reais, leitor de tela e outros navegadores além do Chromium.
