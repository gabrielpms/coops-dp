# Manager sugere conteúdo no Brain gym

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-8t96y8 · PR: a abrir

## Pedido

"Ah eu gosto da ideia do managwr poder sugerir conteudo pro liderado. Vamos implementar?" (Gabriel, 01/01/2027)

## Problema e objetivo

A carta vazia do Brain gym prometia "Sugerir conteúdo" ao manager e abria uma tela sem ação. O PR 196 tirou a promessa; esta entrega a cumpre. Hoje o manager vê a nota baixa de uma skill e não tem onde indicar um livro: a indicação vai para outro lugar e se perde, sem ligação com a skill nem com o progresso. O único caminho, o curso como power up, entra direto no deck da pessoa, sem ela escolher.

- **Necessidade:** a pessoa saber o que estudar para evoluir, e o manager poder ajudar sem decidir por ela.
- **Objetivo:** a indicação do manager vira uma carta no Brain gym, que a pessoa aceita ou não com um toque.
- **Como saber que deu certo:** parte das sugestões aceitas que saem de 0%. A plataforma não mostra esse número, mas os dados ficam no banco.
- **Estratégia:** sugestão, e não tarefa. O deck continua da pessoa: nada entra nele sem ela aceitar. Deixamos de fazer prazo, cobrança e envio para várias pessoas.

## O que entra

1. No Brain gym de outra pessoa, o manager tem "+ Sugerir conteúdo", com ou sem conteúdos no deck. A carta vazia do perfil volta a ter "Sugerir conteúdo", que leva a essa tela.
2. Ele escolhe o tipo e responde ao mesmo deck de perguntas do conteúdo (título, tamanho, link, skill), mais uma pergunta opcional: por que esta sugestão. O rascunho é dele e separado do rascunho de conteúdo da pessoa.
3. A pessoa recebe uma Novidade que abre o Brain gym.
4. No Brain gym dela, as sugestões sem resposta aparecem antes dos conteúdos, à parte, com quem sugeriu, o motivo, o link, e duas ações: "Pôr na fila" e "Agora não".
5. "Pôr na fila" cria o conteúdo com 0%. Ele passa a ser um conteúdo comum, com "Sugerido por <nome>".
6. "Agora não" tira a sugestão da tela da pessoa, sem pedir motivo.
7. Os managers do projeto veem no Brain gym da pessoa as sugestões à espera de resposta. Quem sugeriu também vê as suas que ficaram para "Agora não", e pode retirar uma que ainda espera resposta.
8. Quem sugeriu recebe uma Novidade quando a pessoa põe na fila. "Agora não" não gera Novidade.
9. No perfil, o deck de Brain gym avisa a pessoa quando há sugestão à espera, também com o deck vazio.

## O que fica de fora

- Prazo, obrigatoriedade e cobrança: mudariam sugestão em tarefa.
- Sugerir para o squad inteiro ou de IC para IC.
- Sugestão automática a partir da nota da skill.
- Editar uma sugestão enviada: retirar e enviar outra resolve.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A pessoa sentir a sugestão como ordem | Tudo aceito e nada sai de 0% | Rever os textos e o destaque |
| Sugestões acumuladas sem resposta | Várias à espera na mesma pessoa | Retomá-las no check-in |
| Sugestão contada como estudo | Números do perfil sobem sem a pessoa agir | Por isso fica em tabela própria |

Abre depois: sugerir direto da skill com nota baixa, e retomar as sugestões no check-in.

## Critérios de aceite

1. Manager, no Brain gym de outra pessoa, vê "+ Sugerir conteúdo" com o deck vazio e com conteúdos. A carta vazia do perfil tem "Sugerir conteúdo" e leva a essa tela.
2. Ele envia uma sugestão só com título; com link, skill e motivo, tudo aparece para a pessoa. Título vazio, link inválido e falha do servidor mostram erro sem perder o que foi escrito. Clique duplo cria uma só.
3. Fechar e reabrir recupera o rascunho do manager. Ele não se mistura com outra pessoa nem com o rascunho de conteúdo próprio.
4. A pessoa vê a sugestão com quem sugeriu, motivo e link, separada dos conteúdos, em qualquer filtro. Sem resposta, ela não conta no perfil, nos filtros, em Skills nem no histórico de ciclos.
5. "Pôr na fila": a sugestão some dali e o conteúdo aparece com 0%, mesma skill, link e tamanho, e "Sugerido por <nome>". Persiste ao recarregar. Duas respostas simultâneas criam um conteúdo só.
6. "Agora não": some para a pessoa, nada é criado, e quem sugeriu vê a situação. Os outros managers não veem a recusa.
7. Quem sugeriu retira uma sugestão sem resposta, e ela some dos dois lados. Outro manager não retira.
8. Novidades: a pessoa, ao receber a sugestão; quem sugeriu, quando ela põe na fila. "Agora não" e retirar não geram. Uma sugestão retirada não deixa Novidade não lida.
9. Na API: IC não sugere a ninguém; manager não sugere a si mesmo, nem responde pela pessoa; fora do projeto dá 404; sem sessão dá 401; skill de outro projeto dá 400. O motivo e as sugestões de uma pessoa nunca chegam a outro IC.
10. O perfil da pessoa avisa que há sugestão à espera, com o deck vazio e com conteúdos.
11. "Baixar meus dados" traz as sugestões recebidas. A exclusão da conta as apaga, e a de quem sugeriu tira o nome dela.
12. Funciona em 1280 px e 390 px, sem rolagem lateral, por teclado, com leitor de tela e `prefers-reduced-motion`.
13. Pessoa ainda sem conta: o manager pode sugerir, e a sugestão espera por ela.

## Design

O protótipo precisa mostrar: Brain gym do manager (vazio, com conteúdos, com sugestões à espera e "agora não"), o deck de perguntas da sugestão, Brain gym da pessoa com uma e com várias sugestões, o conteúdo aceito, e o aviso no perfil. Reaproveitar `Card`, `AddCard`, `OpenDeckBanner`, `EmptyDeckCard`, `TypePicker`, `StudyDeck`, `FocusCard`, `Button` e `InlineNotice`.

## Contrato

### Banco (só acrescenta)

- `StudySuggestion`: `id`, `personId` (Person, cascade), `type StudyType`, `title`, `url?`, `skillId?` (Skill, SetNull), `total Int @default(10)`, `reason?`, `status String @default("PENDENTE")` (`PENDENTE | ACEITA | RECUSADA | RETIRADA`), `createdById?`, `createdAt`, `answeredAt?`. Índice em `[personId, status]`.
- `StudyItem.suggestedById String?`: quem sugeriu o conteúdo aceito.
- Nomes saem da conta, na leitura; sem a conta, `GONE_NAME`. Ao excluir uma conta, `createdById` e `suggestedById` ficam nulos, e a tela mostra "Conta excluída".

### Rotas

- `POST /api/people/[personId]/suggestions` com `{ type, title, url?, skillId?, total?, reason? }` (reason até 500) → 201 `{ suggestion: { id } }`. Só manager do projeto e nunca para si (403). Apaga o rascunho `study-suggestion` dessa pessoa.
- `PATCH /api/people/[personId]/suggestions/[id]` com `{ answer: "ACEITAR" | "RECUSAR" }` → `{ ok: true, itemId? }`. Só a própria pessoa. Já respondida ou retirada: 409 com mensagem em português.
- `DELETE /api/people/[personId]/suggestions/[id]` → `{ ok: true }`. Só quem criou, e só se `PENDENTE`; senão 403 ou 409.
- Resposta e retirada são atômicas: o `updateMany` condicionado a `PENDENTE` decide quem ganha, na mesma transação que cria o conteúdo.

### Leitura

- `lib/suggestions.ts`, `loadSuggestions(personId, viewer)` → `SuggestionView[]`: `{ id, type, title, url, skillName, total, reason, status: 'PENDENTE' | 'RECUSADA', authorName, isMine, createdAt }` (`createdAt` em ISO). Regra de visibilidade do item 7, aplicada no servidor.
- `brain-gym/page.tsx` passa `suggestions: SuggestionView[]` e, em cada item, `suggestedBy: string | null`. Para o manager, o rascunho vem do escopo `study-suggestion`, com `entityId` da pessoa.
- `page.tsx` do perfil passa `studySummary.pendingSuggestions: number`, só para a própria pessoa (0 para os demais).

### Novidades

- Tipo `SUGESTAO`. Ao sugerir: para a pessoa, `groupKey: sugestao:<personId>`, `item` = id, título "`<ator>` sugeriu um conteúdo para você" ou "N sugestões novas no seu Brain gym". Ao aceitar: `meta.kind: 'ACEITA'`, para quem sugeriu, se ainda é manager ativo do projeto, "`<ator>` pôs na fila a sua sugestão". Os dois abrem o Brain gym da pessoa.

## Decisões

- 01/01/2027: a pessoa aceita antes de entrar no deck, porque pelo PRD ela mantém os próprios decks (PM; o Gabriel pode mudar).
- 01/01/2027: todo manager do projeto pode sugerir, como já ocorre com power up e nota de skill (PM).
- 01/01/2027: "Agora não" é discreto, sem Novidade e visível só a quem sugeriu, para a recusa não pesar (PM).
- 01/01/2027: tabela própria em vez de um estado em `StudyItem`, para nenhuma contagem existente incluir sugestão por engano (PM).
- 01/01/2027: sem discovery, porque o pedido e a lacuna são claros (PM).
- 01/01/2027: parte do PR 196, que mexe na mesma carta vazia; ele entra na `main` antes deste (PM).
