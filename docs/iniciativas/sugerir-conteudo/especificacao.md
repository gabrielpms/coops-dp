# Manager sugere conteúdo no Brain gym

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-8t96y8 · PR: https://github.com/gabrielpms/coops-dp/pull/197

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
4. No Brain gym dela, as sugestões sem resposta entram na própria lista de conteúdos, primeiro, com a tag "Sugestão", quem sugeriu e duas ações: "Pôr na fila" e "Agora não". O motivo inteiro e o link abrem ao tocar na carta. Os filtros ganham "Sugestões · N".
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
4. A pessoa vê a sugestão na lista de conteúdos, com a tag "Sugestão" e quem sugeriu; o motivo inteiro e o link abrem ao tocar na carta. Ela aparece em "Todos", antes dos conteúdos, e em "Sugestões", que só existe quando há sugestão; nunca em "Na fila", "Estudando" ou "Concluídos". O número de cada filtro é o de cartas que ele mostra. Sem resposta, a sugestão não conta como conteúdo no total do deck, no perfil, em Skills nem no histórico de ciclos.
5. "Pôr na fila": a sugestão some dali e o conteúdo aparece com 0%, mesma skill, link e tamanho, e "Sugerido por <nome>". A carta aberta mostra também o motivo. Persiste ao recarregar. Duas respostas simultâneas criam um conteúdo só.
6. "Agora não": some para a pessoa, nada é criado, e quem sugeriu vê a situação. Os outros managers não veem a recusa.
7. Quem sugeriu retira uma sugestão sem resposta, e ela some dos dois lados. Outro manager não retira.
8. Novidades: a pessoa, ao receber a sugestão; quem sugeriu, quando ela põe na fila. "Agora não" e retirar não geram. Uma sugestão retirada não deixa Novidade não lida.
9. Na API: IC não sugere a ninguém; manager não sugere a si mesmo, nem responde pela pessoa; fora do projeto dá 404; sem sessão dá 401; skill de outro projeto dá 400. O motivo e as sugestões de uma pessoa nunca chegam a outro IC.
10. O perfil da pessoa avisa que há sugestão à espera, com o deck vazio e com conteúdos.
11. "Baixar meus dados" traz as sugestões recebidas. A exclusão da conta as apaga, e a de quem sugeriu tira o nome dela.
12. Funciona em 1280 px e 390 px, sem rolagem lateral, por teclado, com leitor de tela e `prefers-reduced-motion`.
13. Pessoa ainda sem conta: o manager pode sugerir, e a sugestão espera por ela.

## Design

Protótipo: [prototipo.html](prototipo.html). A barra no topo troca a tela e simula falha do servidor, falta de conexão e 409; ela não faz parte da plataforma.

### Decisões

- **Uma lista, uma carta.** Sugestão e conteúdo dividem a mesma grade e o mesmo formato: ícone e situação no topo; título logo abaixo, sempre na mesma altura, em até 4 linhas; tipo e skill; tag; "Sugerido por"; e o pé sempre embaixo. Tocar no título abre a carta.
- **O que é só da sugestão.** A tag em pílula "SUGESTÃO", no lugar e no desenho de "VEM DE UM POWER UP"; o motivo em 2 linhas; "À espera" e há quanto tempo, no lugar da porcentagem; e as respostas no pé, no lugar do progresso. Continua escura, com contorno tracejado rosa: ao lado das cartas cheias, mostra o que ainda não é do deck. A `AddCard` não se confunde com ela: é cinza, sem ícone de conteúdo, e fica no fim.
- **Filtro.** "Sugestões · N" vem logo depois de "Todos", na ordem do caminho: sugestão, fila, estudando, concluído. Só existe quando há sugestão para mostrar.
- **Ordem.** Em "Todos", as sugestões à espera, da mais nova para a mais antiga, e depois os conteúdos. Todas aparecem, sem limite.
- **"Agora não" do manager.** Só em "Sugestões", depois das que estão à espera, para quem sugeriu: carta cinza, "Agora não" · "SÓ VOCÊ VÊ", sem ação. Conta no número desse filtro e nunca no de "Todos".
- **Retirar.** No pé da carta e na carta aberta, só para quem sugeriu e enquanto está à espera, com `window.confirm`. Sem ação possível, a carta não tem pé.
- **Carta aberta.** A mesma `FocusCard` rosa do conteúdo, sem progresso nem anotações: skill, tamanho, link, quem sugeriu e quando, o motivo inteiro e as mesmas ações. A de "Agora não" é cinza.
- **`AddCard`.** No fim, em todos os filtros. Para a pessoa, some em "Sugestões", porque o conteúdo novo não entraria ali. "N conteúdos no deck." conta só conteúdos.
- **Progresso.** Com 20 blocos, duas linhas de 10, de 14 px cada. Botões − e + com 44 px.
- **Aviso no perfil.** Com conteúdos, o selo `badge` da pilha: "1 SUGESTÃO" ou "N SUGESTÕES". Os números da carta não mudam. Com o deck vazio, a carta vazia troca título, apoio e botão, como a da Jornada faz com `carry`.
- **Conteúdo aceito.** Linha "Sugerido por <nome>", no mesmo lugar que tinha na sugestão. Sem `suggestedBy`, a linha não aparece.

### Componentes

| Uso | Componente |
|---|---|
| Carta de sugestão e de conteúdo | `components/ds/Card.tsx`: `Card` `as="article"` `size="grow"`, `CardTop` (`big` e `bigLabel`), `CardTitle` `lines={4}`, `CardTag`, e `CardFoot` `dashed` na sugestão |
| Filtro | `FilterPill`, na linha que já existe |
| Carta aberta | `FocusCard` e `FocusClose`, com a estrutura da carta aberta do conteúdo |
| Ações | `components/ds/Button.tsx`: na lista, `accent` com `var(--deck-brain)` e `ghost`, `compact`; na carta aberta, `dark` e `outline`, `md` |
| Sugerir | `OpenDeckBanner` (`cta` "+ Sugerir conteúdo") e `AddCard`, no fim do deck; os dois abrem o `TypePicker` |
| Perguntas | `TypePicker` e `StudyDeck` (`components/person/StudyDecks.tsx`), com uma variação para sugestão: textos, escopo `study-suggestion`, rota e a carta do motivo |
| Avisos | `InlineNotice`, onde o `warn` já aparece: `info` com `role="status"` no que deu certo, `warn` no 409 |
| Perfil | `DeckPile` (`badge`) e `EmptyDeckCard` (propriedade nova com o número de sugestões) |

**Novo, um só:** `SuggestionCard`, em `components/person/`, para os dois papéis. O contorno tracejado entra como `data-pending` em `styles/card.css` e serve a qualquer carta ainda não aceita. O CSS a levar está marcado como "NOVO" no protótipo.
Até 620 px, a altura das cartas da lista segue o conteúdo, em vez do mínimo de 340 px: sem carta ao lado para alinhar, a sobra seria só vazio.
**Sai:** a grade separada, "Ver as N sugestões", "Ver “Agora não”" (`.sg-grid`, `.sg-more`) e o tom `desk` do `LongText`, que fica sem uso.

### Textos

`Ana` é o primeiro nome da pessoa; `Marina`, o de quem sugeriu.

| Onde | Texto |
|---|---|
| Banner da pessoa, com sugestão | "Uma sugestão espera a sua resposta." ou "N sugestões esperam a sua resposta." + "Só entra no deck o que você puser na fila, e “Agora não” aparece só para quem sugeriu." |
| Banner do manager | "O que Ana está estudando, com o progresso de cada conteúdo. Você sugere, e Ana escolhe o que entra no deck." |
| `AddCard` do manager | "Sugerir conteúdo" · "Livro, curso, vídeo, artigo, podcast ou link. Ana escolhe se põe na fila." |
| Deck vazio, manager | "Ana ainda não adicionou conteúdos ao Brain gym." (já existe) |
| Filtro | "Sugestões · N" |
| Carta, à espera | "À espera" · "há 2 h" · "SUGESTÃO" · "Sugerido por Marina Duarte", ou "Sugerido por você" para quem sugeriu |
| Ações | "Pôr na fila" e "Agora não", para a pessoa · "Retirar", para quem sugeriu |
| Carta, "Agora não" | "Agora não" · "SÓ VOCÊ VÊ" |
| Carta aberta | "BRAIN GYM › SUGESTÃO › LIVRO" · "**Skill** Pesquisa com usuários · 10 capítulos · abrir conteúdo ↗" · "Sugerido por Marina Duarte · há 2 h" · "POR QUE MARINA SUGERIU" ou "POR QUE VOCÊ SUGERIU"; com a conta excluída, "MOTIVO DA SUGESTÃO" |
| Carta aberta, "Agora não" | "Sugerido por você · 18 dez. Ficou para “Agora não”, e só você vê." |
| Perfil vazio, pessoa | "Uma sugestão espera você" ou "N sugestões esperam você" · "Veja o que foi sugerido e escolha o que entra no deck." · "Ver sugestão" ou "Ver sugestões" |
| Perfil vazio, manager | "Nada em estudo" · "Indique um livro, curso ou vídeo. Ana escolhe se entra no deck." · "Sugerir conteúdo" |
| Escolha do tipo | "O que você quer sugerir?" |
| Carta 1 | A pergunta do tipo, que já existe · "Vira o título da sugestão." |
| Carta 2 | "Quer completar a sugestão?" · "Tudo aqui é opcional. Dá para pular." · "LIGADA A UMA SKILL" |
| Carta 3, opcional | "Por que esta sugestão?" · "Ana lê junto com a sugestão. Conte o que chamou a sua atenção ou por onde começar." · "N de 500" |
| Resumo | "Confere a sugestão?" · "Ana vê no Brain gym e escolhe se põe na fila." · botão "Enviar" / "Enviando…" |
| Título vazio · link inválido | "Dê um título ao conteúdo para seguir." · "Confira o link: ele não parece um endereço. Ou deixe em branco." |
| Falha ao enviar | "Não deu para enviar. O que você escreveu continua aqui. Tente de novo." |
| Falha ao responder · ao retirar | "Não deu para salvar. Tente de novo." · "Não deu para retirar. Tente de novo." |
| Sem conexão | "Sem conexão. Tente de novo." |
| Enviou | "Sugestão enviada. “Título” espera a resposta de Ana." |
| Pôs na fila | "“Título” está na sua fila." |
| Agora não | "“Título” saiu daqui. Só Marina vê que ficou para “Agora não”." Com a conta excluída, "Só quem sugeriu vê…" |
| 409 ao responder | "Esta sugestão não está mais à espera: foi retirada ou já teve resposta." |
| Confirmar e retirar | "Retirar “Título”? A sugestão some daqui e do Brain gym de Ana." · "Sugestão retirada." |
| 409 ao retirar | "Esta sugestão não está mais à espera: foi retirada ou já teve resposta." |

No `TypePicker`, quatro apoios ficam neutros, para valer a quem estuda e a quem sugere: Livro "Um livro, capítulo a capítulo."; Curso "Um curso com módulos."; Podcast "Episódios para ouvir aos poucos."; Link "Qualquer outro material que vale guardar."

### O que a imagem não mostra

- **Filtro ao abrir.** "Sugestões" não é gravado em `coops.filter.braingym`. Se a pessoa tem sugestão à espera, a tela abre em "Todos", sem apagar a preferência: com "Estudando" gravado, ela chegaria pela Novidade e não veria a sugestão. O manager abre no filtro gravado.
- **Filtro que some.** Quando não há mais o que mostrar em "Sugestões", a tela volta a "Todos". O mesmo vale para um valor gravado que não exista.
- **Responder.** Na lista ou na carta aberta, os botões daquela sugestão travam, e o da fila mostra "Pondo na fila…". O botão que não foi tocado fica a 55%. Em erro, a carta fica como está, aberta ou não, com a mensagem em `role="alert"` acima dos botões e o foco no botão tocado. Em sucesso ou 409, a carta aberta fecha e a sugestão sai da lista.
- **Depois de responder ou retirar.** O filtro não muda, para a pessoa seguir respondendo, a não ser que "Sugestões" suma. O foco vai para a mesma ação da próxima sugestão ("Pôr na fila" ou "Retirar") ou, se era a última, para o filtro ativo. O aviso rola para a área visível, com `scroll-margin-top` de `--sp-20`.
- **Pôr na fila.** Em "Todos", o conteúdo entra como o primeiro depois das sugestões, com `useDeckEntry`, anel e selo "NOVA". Em "Sugestões", ele não aparece ali: o aviso "está na sua fila" confirma.
- **Enviar.** A sugestão nova entra do mesmo jeito, no topo. Se o filtro não era "Sugestões", muda para "Todos", sem gravar. Link inválido volta para a carta 2, e título vazio, para a 1.
- **Conteúdo novo da pessoa.** Criado pelo banner com "Sugestões" ativo, o filtro muda para "Todos", sem gravar.
- **Título.** O "›" fica preso à última palavra. Com mais de 18 letras, a palavra pode quebrar, para não passar da carta.
- **Nomes acessíveis.** Os botões levam o título ("Pôr na fila: Título", "Abrir a sugestão Título"). A carta tem `aria-label` "Sugestão: Título". O `aria-label` da pilha do perfil inclui "N sugestões à espera", porque o selo é `aria-hidden`.
- **`prefers-reduced-motion`.** Sem voo, sem entrada e sem pulso no selo.

Na carta aberta do conteúdo aceito, acima de "Anotações": o rótulo "POR QUE MARINA SUGERIU" e o motivo inteiro. Sem motivo, nada aparece.

## Contrato

### Banco (só acrescenta)

- `StudySuggestion`: `id`, `personId` (Person, cascade), `type StudyType`, `title`, `url?`, `skillId?` (Skill, SetNull), `total Int @default(10)`, `reason?`, `status String @default("PENDENTE")` (`PENDENTE | ACEITA | RECUSADA | RETIRADA`), `createdById?`, `createdAt`, `answeredAt?`. Índice em `[personId, status]`.
- `StudyItem.suggestedById String?`: quem sugeriu o conteúdo aceito. `StudyItem.suggestionId String?`: a sugestão de origem.
- Nomes saem da conta, na leitura; sem a conta, `GONE_NAME`. Ao excluir uma conta, `createdById` e `suggestedById` ficam nulos, e a tela mostra "Conta excluída".

### Rotas

- `POST /api/people/[personId]/suggestions` com `{ type, title, url?, skillId?, total?, reason? }` (reason até 500) → 201 `{ suggestion: { id } }`. Só manager do projeto e nunca para si (403). Apaga o rascunho `study-suggestion` dessa pessoa.
- `PATCH /api/people/[personId]/suggestions/[id]` com `{ answer: "ACEITAR" | "RECUSAR" }` → `{ ok: true, itemId? }`. Só a própria pessoa. Já respondida ou retirada: 409 com mensagem em português.
- `DELETE /api/people/[personId]/suggestions/[id]` → `{ ok: true }`. Só quem criou, e só se `PENDENTE`; senão 403 ou 409.
- Resposta e retirada são atômicas: o `updateMany` condicionado a `PENDENTE` decide quem ganha, na mesma transação que cria o conteúdo.

### Leitura

- `lib/suggestions.ts`, `loadSuggestions(personId, viewer)` → `SuggestionView[]`: `{ id, type, title, url, skillName, total, reason, status: 'PENDENTE' | 'RECUSADA', authorName, isMine, createdAt }` (`createdAt` em ISO). Regra de visibilidade do item 7, aplicada no servidor.
- `brain-gym/page.tsx` passa `suggestions: SuggestionView[]` e, em cada item, `suggestedBy: string | null` e `suggestedReason: string` (da sugestão de origem, vazio sem motivo). Para o manager, o rascunho vem do escopo `study-suggestion`, com `entityId` da pessoa.
- `page.tsx` do perfil passa `studySummary.pendingSuggestions: number`, só para a própria pessoa (0 para os demais).

### Novidades

- Tipo `SUGESTAO`. Ao sugerir: para a pessoa, `groupKey: sugestao:<personId>`, `item` = id, título "`<ator>` sugeriu um conteúdo para você" ou "N sugestões novas no seu Brain gym". Ao aceitar: `meta.kind: 'ACEITA'`, para quem sugeriu, se ainda é manager ativo do projeto, "`<ator>` pôs na fila a sua sugestão". Os dois abrem o Brain gym da pessoa.

## Decisões

- 01/01/2027: a pessoa aceita antes de entrar no deck, porque pelo PRD ela mantém os próprios decks (PM; o Gabriel pode mudar).
- 01/01/2027: todo manager do projeto pode sugerir, como já ocorre com power up e nota de skill (PM).
- 01/01/2027: "Agora não" é discreto, sem Novidade e visível só a quem sugeriu, para a recusa não pesar (PM).
- 01/01/2027: tabela própria em vez de um estado em `StudyItem`, para nenhuma contagem existente incluir sugestão por engano (PM).
- 01/01/2027: sem discovery, porque o pedido e a lacuna são claros (PM).
- 01/01/2027: parte do PR 196, que mexe na mesma carta vazia e já está na `main` (PM).
- 01/01/2027: o motivo continua visível na carta aberta do conteúdo aceito, para servir durante o estudo, e não só na hora da escolha (PM, apontado pelo designer).
- 01/01/2027: "Agora não" não pede confirmação nem tem desfazer; o manager vê a recusa e pode sugerir de novo (PM).
- 01/01/2027: sugestão retirada não entra em "Baixar meus dados", porque quem a enviou voltou atrás e ela já não aparece para ninguém (PM).
- 01/01/2027: aceites não lidos da mesma pessoa viram uma Novidade só, como nos outros tipos (PM).
- 01/01/2027: o 409 ao retirar usa o mesmo texto do 409 ao responder, porque a sugestão também pode ter sido retirada em outra aba (PM).
- 01/01/2027: as sugestões entram na lista, e não em uma área separada: "Para mim eles tinha que entrar na lista com uma tag de sugestao ali nas pilulas" (Gabriel). "Pílulas" pode ser o filtro ou a tag da carta; entram os dois (PM).
- 01/01/2027: sugestão e conteúdo usam a mesma carta, com o título no mesmo lugar, porque agora dividem a lista (PM, da proposta do designer).
