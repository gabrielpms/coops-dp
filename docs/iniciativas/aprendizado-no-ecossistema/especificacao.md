# Aprendizado da iniciativa no Ecossistema

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-rcpv1q · PR:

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

A resolver pelo designer: onde mora a escolha do produto na criação, como os aprendizados aparecem ali sem pesar, como são lidos inteiros a partir de uma folha já aberta, o encerramento, a carta em Insights (face e foco) e o lugar do produto na mesa.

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
