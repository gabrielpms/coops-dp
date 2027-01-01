# Aprendizado da iniciativa no Ecossistema

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-rcpv1q · PR: https://github.com/gabrielpms/coops-dp/pull/217

## Pedido

Sugestão 24, que o Gabriel aceitou em 01/01/2027: "o que se aprendeu chega a quem começa a próxima". O aprendizado de uma iniciativa encerrada chega, pelo produto do Ecossistema, a quem vai começar outra.

## Problema e objetivo

Ao finalizar, a plataforma pergunta "O que ficou de aprendizado?". A resposta (`Initiative.closeNote`) só aparece na mesa daquela iniciativa encerrada. Quem abre a próxima sobre o mesmo produto não sabe que ela existe. A causa é que a iniciativa guarda o produto como texto livre (`Initiative.product`, que na prática é o nome dela), sem ligação com o produto do Ecossistema (`EcoProduct`). Isso é fato, está no código. Que times repitam erros por causa disso é hipótese.

- **Necessidade:** começar uma iniciativa sabendo o que o time já aprendeu sobre aquele produto, sem precisar lembrar nem procurar.
- **Objetivo:** todo aprendizado escrito no encerramento de uma iniciativa ligada a um produto aparece no produto e no momento de abrir a próxima.
- **Como saber que deu certo:** parte das iniciativas novas ligadas a um produto e parte das encerradas ligadas que têm aprendizado. Dá para consultar no banco; não há painel.
- **Estratégia:** ligar o que já é escrito ao lugar onde vai ser usado, sem pedir registro novo além de um toque para escolher o produto. Deixamos de lado a curadoria: ninguém aprova nem reescreve o aprendizado.
- **Troca entre produtos:** Iniciativas alimenta o Ecossistema com aprendizado; o Ecossistema devolve contexto a quem começa. Pessoas não entra.

Base: *Estratégia Jungle*, caps. 3 e 8; *UX Estratégico*, cap. 4.

## O que entra

1. **Ligar:** ao criar uma iniciativa, a pessoa pode escolher um dos produtos do Ecossistema. É opcional. O nome da iniciativa continua sendo texto livre.
2. **Receber:** com o produto escolhido, quem está criando vê ali mesmo o que já se aprendeu nele, antes de escrever o problema.
3. **Mudar a ligação:** em "Editar iniciativa" e ao finalizar, para servir às iniciativas que já existem. Ao finalizar, a pessoa sabe para onde o aprendizado vai.
4. **Aparecer no produto:** cada aprendizado vira uma carta de leitura no deck Insights do produto, com a origem, como terminou, o resultado e o caminho para a mesa da iniciativa.
5. **Na mesa**, o produto ligado aparece e leva ao produto no Ecossistema.

## O que fica de fora

- **Mandar os aprendizados ao Claude na análise:** é o próximo passo natural, mas muda o material da análise e pede teste próprio.
- **Ligar a mais de um produto**, e ligar iniciativas encerradas em lote ou adivinhar a ligação pelo nome: uma ligação errada leva o aprendizado ao lugar errado. Quem quiser reabre e finaliza de novo.
- **Editar o aprendizado pelo Ecossistema** ou copiá-lo como carta comum.
- **Filtrar a lista de Iniciativas por produto.**
- **Novidade avisando do aprendizado:** o "N novas" da pilha já avisa.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Ninguém liga o produto | Iniciativas novas sem ligação em projetos com produtos | Rever o lugar da escolha; lembrar ao finalizar (já entra aqui) |
| O aprendizado é vago ("foi bom") e vira ruído | Cartas de poucas palavras | Melhorar a pergunta do encerramento |
| Muitos aprendizados pesam o começo da iniciativa | Produto com mais de 5 | À vista só os mais recentes, e o resto a um toque |

Depois: o Claude lê os aprendizados do produto na análise.

## Critérios de aceite

1. Dado um projeto com produtos, ao criar uma iniciativa dá para escolher um produto, trocar e desmarcar. Sem escolher, tudo funciona como hoje.
2. Dado um projeto sem produtos, a criação, a edição e o encerramento ficam iguais aos de hoje, sem pergunta vazia. Só muda o nome da primeira pergunta, que vale para todos (ver Decisões).
3. Dado um produto com aprendizados, quando é escolhido na criação, então os mais recentes aparecem na pergunta do problema (dois; um em 390 px), com o nome da iniciativa de origem e como ela terminou, e dá para ler cada um inteiro sem perder o que já foi escrito. Sem aprendizados, a tela não promete nada que não existe.
4. Dada uma iniciativa ligada a um produto, quando é finalizada com aprendizado (Entregue, Em parte ou Cancelada), então ele aparece no deck Insights do produto para manager e IC, com o texto inteiro, a origem, como terminou e o resultado (quando houver), e um caminho para a mesa.
5. Finalizada sem aprendizado, ou sem produto, nada aparece no Ecossistema e nada dá erro.
6. Ao finalizar, a pessoa vê em qual produto o aprendizado vai aparecer, e pode escolher ou trocar o produto ali.
7. Contar ou mudar o resultado depois muda a carta. Reabrir tira a carta do produto; finalizar de novo a traz, atualizada e sem repetir. Excluir a iniciativa tira a carta, e a confirmação de exclusão diz isso.
8. A carta de aprendizado não tem "Editar" nem para o manager, e a tela diz de onde ela vem. As cartas comuns não mudam.
9. Totais do Ecossistema (lista, produto, deck, filtro) contam o aprendizado e batem entre si; "N novas" conta o que foi finalizado depois da última visita.
10. Com o deck Insights desligado, o aprendizado não aparece no produto, mas continua aparecendo a quem cria uma iniciativa nele.
11. Produto removido: a iniciativa volta a valer como sem produto, sem erro em nenhuma tela. Se ele for removido com o deck de criação aberto, a mensagem diz isso, a pessoa volta à escolha e nada do que escreveu se perde.
12. IC e manager ligam o produto onde já podem criar, editar e finalizar. Produto de outro projeto é recusado (400) sem gravar nada. Iniciativa encerrada não muda de produto pela edição (409, como hoje).
13. O rascunho guarda o produto escolhido. Rascunhos e abas antigas, sem o campo, continuam funcionando e não desligam um produto já ligado.
14. Nada abre em drop down. Detalhe abre na carta em foco (FocusCard); nada empurra a página.
15. Em 390 px: sem rolagem lateral, alvos de 44 px, textos de 11 px ou mais, com 12 produtos de nome longo e aprendizado de 1000 caracteres. Por teclado, a escolha tem nome e estado, e o foco é visível.

## Design

Protótipo: [`prototipo.html`](prototipo.html), navegável da criação até Insights, em 1280 e 390 px, com manager e IC, 4 ou 12 produtos, projeto sem produtos e produto removido. Exploração: [`opcoes.html`](opcoes.html). Solução C, com os ajustes do PM.

**O que muda e onde**

| Tela | Mudança |
|---|---|
| Nova iniciativa, 1ª pergunta (`InitiativeDeck.tsx`) | Título "Como se chama a iniciativa?", ajuda "É o nome que aparece na carta.", exemplo "Ex.: Selfie sem erro" e erro "Dê um nome à iniciativa para seguir.", em todos os projetos. Abaixo do campo, a escolha do produto. |
| Nova iniciativa, pergunta do problema | Abaixo do campo, "N APRENDIZADOS EM {PRODUTO}" e os mais recentes: dois, ou um até 680 px de largura. |
| Resumo do deck | PRODUTO vira INICIATIVA. PRODUTO passa a ser o do Ecossistema e só aparece se houver um. |
| "Confere se entendi?" (`ConfereClient.tsx`) | A carta PRODUTO vira INICIATIVA, com "Produto: {nome}" em link abaixo do nome, se houver. |
| Editar | As mesmas perguntas. Se o produto foi desligado, o resumo diz "Nenhum. Deixa de ser de {produto}". |
| Finalizar, 1ª pergunta (`CloseDeck.tsx`) | A escolha do produto abaixo do aprendizado, com a frase do destino. No resumo, a linha ONDE O APRENDIZADO APARECE, só quando há texto e o projeto tem produtos. |
| Mesa, aberta e encerrada (`MesaClient.tsx`) | "Produto: {nome}" na carta lilás, antes de "Problema", em link para o produto no Ecossistema. Sem produto, a linha não existe. |
| Insights, face (`EcoDeckClient.tsx`) | Foguete, tag de como terminou, "INSIGHT · INICIATIVA", nome, até 3 linhas do aprendizado e, no pé, o resultado e o ciclo. Filtro "Iniciativa", por último. |
| Insights, em foco (`EcoFocus.tsx`) | Pílulas INICIATIVA e como terminou, Ciclo na linha de dados (como nas outras cartas do Ecossistema), APRENDIZADO inteiro e RESULTADO (se houver). Sem Fonte e sem Produto. No lugar de "Editar carta", "Ver a mesa da iniciativa", para manager e IC. Linha de apoio: "Veio do encerramento da iniciativa. Para mudar o texto, reabra a iniciativa na mesa." |
| Excluir (`DeleteInitiative.tsx`) | Uma frase a mais, só quando há aprendizado ligado a um produto. |

**Escolha do produto.** Rótulo "DE QUAL PRODUTO? · OPCIONAL", a frase e as pílulas (`RadioPills`). "Sem produto" é sempre a última, vem marcada quando nada foi escolhido e serve para desmarcar. Ao editar e finalizar, o produto já ligado vem primeiro; a ordem não muda ao tocar. Nome do grupo para leitor de tela: "De qual produto do Ecossistema?". Projeto sem produtos: nada disso aparece.

**Frases.** A frase fica entre o rótulo e as pílulas, é `role="status"` e só troca quando o sentido muda.

| Situação | Texto |
|---|---|
| Criar ou editar, produto com N | "{Produto} já tem N aprendizados. Veja na próxima pergunta." (1: "já tem 1 aprendizado.") |
| Criar ou editar, sem aprendizados ou sem produto | nenhuma frase |
| Finalizar, com texto e produto | "O aprendizado vira uma carta em Insights de {produto}, para todo o time." |
| Cancelada, com texto e produto | "Mesmo cancelada, o aprendizado vira uma carta em Insights de {produto}, para todo o time." |
| Com texto, Insights desligado (`insights: false`), inclusive em Cancelada | "O deck Insights está desligado em {produto}. O aprendizado aparece só para quem começar uma iniciativa nesse produto." |
| Sem texto, com produto, inclusive em Cancelada | "Sem aprendizado escrito, nada aparece em {produto}." |
| Com texto, sem produto | "Sem produto, o aprendizado fica só na mesa desta iniciativa." |
| Sem texto e sem produto | "Com um produto, o aprendizado chega a quem começar a próxima." |
| Resumo do encerramento | "Insights de {produto}", "Para quem começar uma iniciativa em {produto}" ou "Só na mesa desta iniciativa" |
| Excluir | "O aprendizado também sai de Insights de {produto}." Com Insights desligado: "O aprendizado deixa de aparecer para quem começar uma iniciativa em {produto}." |

**Aprendizados na pergunta do problema.** Cada item é um botão com até 2 linhas do texto e, embaixo, a iniciativa e como terminou. Tocar abre aquele item em foco. "Ler todos os N" abre no primeiro; com 2, o texto é "Ler os dois" e o botão só aparece no celular. Com 1, não há botão. O campo do problema tem 130 px de altura, e 104 px até 680 px de largura, para "Próxima" caber em 390 × 844.

**Componentes que já existem:** `BottomSheet`, `QuestionDeck`, `RadioPills`, `FocusCard`, `Button`, `Card`, `EcoIcon`, `InitiativeIcon`, `SummaryRow`, `Help`, `Err`.

**Componentes novos**, em `components/initiative/`:
- `ProductField`: rótulo, frase, erro e pílulas. É o mesmo ao criar, editar e finalizar; só a frase muda.
- `Learnings`: a lista na pergunta do problema.
- `LearningBody`: o miolo da carta em foco, usado na criação e em `EcoFocus`, para as duas não se afastarem. Na criação o topo diz "{PRODUTO} › APRENDIZADO" e não há "Ver a mesa", que tiraria a pessoa do deck.

**Comportamento que a imagem não mostra**
- **Carta em foco sobre a folha.** Ela é irmã da `BottomSheet`, fora das cartas do deck, que têm `transform`. Como a folha e a `FocusCard` usam as mesmas camadas (90 e 100), envolva a carta em um elemento com `position: relative; z-index: 110`.
- **Esc fecha só a de cima.** O Esc da `BottomSheet` precisa ignorar a tecla quando o foco está em outra janela, com `inAnotherDialog`, como a `FocusCard` já faz. O foco volta ao item tocado, e a folha, o texto e a rolagem ficam como estavam. As setas passam os aprendizados.
- **Gatilhos:** `aria-haspopup="dialog"`, sem `aria-expanded` e sem seta para baixo.
- **Produto removido com o deck aberto (400, `code: "PRODUCT"`).** Ao criar, editar ou finalizar, o deck volta à primeira pergunta, a lista é buscada de novo, fica marcado e em foco o produto que já estava ligado, ou "Sem produto". A mensagem da API aparece no lugar da frase (com um produto já ligado, "Esse produto não está mais no Ecossistema. Continua valendo {produto}."), com `role="alert"`, e some na próxima escolha. Nada do que foi escrito se perde. Um rascunho com produto que não existe mais abre do mesmo jeito. Hoje o 400 leva à pergunta das pessoas: teste o `code` antes.
- **IC:** igual ao manager em todas as telas desta entrega. Em Insights, continua sem "+ Insight".
- **Insights desligado:** muda só a frase do encerramento, o resumo e a da exclusão. Quem cria continua vendo os aprendizados.
- **Movimento:** o da plataforma. A carta em foco nasce do item tocado e volta para ele; com `prefers-reduced-motion`, aparece sem animação.

## Contrato

**Banco**, só acréscimo, também em `prisma/schema.sql`: `Initiative.ecoProductId String?`, relação com `EcoProduct` (`onDelete: SetNull`), `@@index([ecoProductId])`. Não há cópia do aprendizado: a carta é lida da iniciativa encerrada.

**Tipos** em `lib/ecosystem.ts`:

```ts
export type EcoOrigin = { initiativeId: string; outcome: 'ENTREGUE' | 'PARCIAL' | 'CANCELADA'; result: 'VEIO' | 'PARTE' | 'NAO' | 'CEDO' | null; impact: string; closedAt: string };
// EcoCardView ganha:
origin: EcoOrigin | null; // null nas cartas comuns
/** Produto como opção de escolha, com o que já se aprendeu nele, do mais novo ao mais antigo. */
export type EcoLearning = { initiativeId: string; name: string; text: string } & Omit<EcoOrigin, 'initiativeId'>;
export type EcoChoice = { id: string; name: string; color: EcoColor; insights: boolean /* o deck está ligado */; learnings: EcoLearning[] };
```

Carta de aprendizado: `id: 'iniciativa-<id>'`, `deck: 'insights'`, `kind: 'Iniciativa'`, `title` = nome da iniciativa, `description` = aprendizado, `cycle` = ciclo de `closedAt`. O tipo `Iniciativa` não entra em `ECO_RULES.insights.kinds`: não pode ser escolhido ao criar carta, e a API o recusa.

**Servidor**, em `lib/ecosystemData.ts`:
- Vale como aprendizado: `status ENCERRADA`, `closeNote` com texto, `ecoProductId` de produto não removido.
- `loadEcosystem` e `loadProduct` juntam os aprendizados às cartas de Insights, se o deck está ligado, pela data (`closedAt` ou `createdAt`). `ecoUnseen` conta os de `closedAt` depois de `seenAt`.
- `ecoChoices(projectId): Promise<EcoChoice[]>`, por nome. As páginas `iniciativas`, `iniciativas/[id]` e `iniciativas/[id]/mesa` passam `products: EcoChoice[]` ao cliente, e as duas últimas também `initiative.ecoProductId: string | null` (nulo se o produto foi removido).

**Rotas**, todas com o campo opcional `ecoProductId?: string (uuid) | null`:

| Rota | Ausente | `null` |
|---|---|---|
| `POST /api/projects/[id]/initiatives` | sem produto | sem produto |
| `PATCH /api/initiatives/[id]` | não muda | desliga |
| `POST /api/initiatives/[id]/close` | não muda | desliga |

- Produto que não existe, foi removido ou é de outro projeto: 400 `{ error: "Esse produto não está mais no Ecossistema. Escolha outro ou siga sem produto.", code: "PRODUCT" }`, conferido dentro da transação, sem gravar nada.
- No `PATCH`, só `ecoProductId` já conta como mudança.
- 401, 403, 404 e 409 não mudam.
- Os dados pessoais exportados não mudam.

## Decisões

- 01/01/2027 (PM): a carta é lida da iniciativa, não copiada. Assim reabrir, excluir e contar o resultado valem na hora, e o IC, que finaliza mas não edita o Ecossistema, não ganha permissão nova.
- 01/01/2027 (PM): vai para Insights, que já reúne o que se aprendeu por pesquisa, dados e experimento. Um deck novo repetiria o assunto.
- 01/01/2027 (PM): iniciativa cancelada também ensina, então entra.
- 01/01/2027 (PM): sem discovery, porque o problema e a causa estão claros. A exploração de interface acontece na etapa de design.
- 01/01/2027 (PM): é iniciativa, não aposta; não pede a análise estratégica completa.
- 01/01/2027 (PM e designer): entre quatro soluções, vence a que mostra os aprendizados na pergunta do problema, abaixo do campo: a leitura fica junto do que ela deve mudar, sem passo nem área nova. Perde-se a garantia de que todos leem, que uma carta própria no deck daria.
- 01/01/2027 (PM): a primeira pergunta passa de "Qual é o produto?" para "Como se chama a iniciativa?", em todos os projetos. O campo sempre foi o nome, e com a escolha do produto haveria duas perguntas com a mesma palavra. O resumo do deck e a tela "Confere se entendi?" seguem o mesmo nome. Nada muda no banco.
- 01/01/2027 (PM): em 390 px aparece um aprendizado, e não dois, para "Próxima" não sair da tela. O botão diz "Ler todos os N", que serve às duas larguras.
- 01/01/2027 (PM): desafios abertos do produto na mesma pergunta e preencher "Tentativas anteriores" ficam como sugestão.
- 01/01/2027 (PM): ao editar ou finalizar, se o produto escolhido foi removido, volta a valer o que já estava ligado, e não "Sem produto": senão a pessoa desligaria o atual sem querer.
- 01/01/2027 (PM, QA problema 2): com um produto já ligado, a mensagem de produto removido diz qual continua valendo.
- 01/01/2027 (PM, QA problema 1): se o produto já ligado é removido enquanto a pessoa finaliza, o aprendizado fica só na mesa, sem aviso. Aceito: é raro, nada se perde, e recusar o encerramento por causa disso atrapalharia mais.
