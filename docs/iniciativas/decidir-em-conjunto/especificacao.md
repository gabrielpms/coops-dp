# Decidir em conjunto

Status: pronto para merge
Pedido em: 29/12/2026 · Branch: claude/project-thread-fvrpig · PR:

## Pedido

O Gabriel escolheu a nova ordem da fila, que começa por "Decidir em conjunto": participantes e comentários na iniciativa, desde o começo dela.

## Problema e objetivo

Hoje a iniciativa é de uma pessoa só na tela. Qualquer um do projeto pode mexer nela, mas ninguém vê quem está nela até o encerramento, quando a pergunta "Quem participou?" chega tarde. Também não há onde discordar: a carta da mesa se edita por cima, e o caminho do deck de ferramentas vai para a mesa ou é descartado por quem abriu primeiro, sem registro de quem decidiu. Isso está no código. Que por isso o time decida em outro lugar, ou sozinho, é hipótese.

- **Necessidade:** quem lidera e quem faz precisam entrar na decisão enquanto ela ainda está aberta, e saber quem está junto.
- **Objetivo:** a iniciativa mostra quem participa desde o primeiro dia, e a conversa acontece na carta de que ela trata.
- **Como saber que deu certo:** parte das iniciativas abertas com mais de um participante, e parte delas com comentários de duas pessoas ou mais. Não há painel, mas os dados gravados permitem a consulta.
- **Estratégia:** pôr a conversa ao lado do que se decide, em vez de criar um chat, uma votação ou um papel de aprovação. Se falhar, dá para saber onde: gente chamada que não comenta é problema da conversa; ninguém chamado é problema do caminho.
- **Troca entre produtos:** quem participa já chega marcado ao encerramento, e a entrega vai ao perfil certo. Nada do perfil da pessoa aparece na iniciativa além do nome e do avatar.

Base: guia *Estratégia para Product Designers*, itens 12 a 15 e 20; *Estratégia Jungle*, cap. 6 (o que é construído por uma pessoa só não é incorporado pelas outras) e 8 (mecanismos de troca).

## O que entra

1. **Ao criar:** o deck "Nova iniciativa" ganha a pergunta opcional "Quem participa?", com as pessoas do projeto. Quem cria já vem marcado.
2. **Faixa de participantes** no "Confere se entendi?" e na mesa: avatares e nomes, "Editar participantes" e "Conversa da iniciativa". Quem é chamado recebe uma Novidade.
3. **Conversa por carta:** cada carta de contexto e cada caminho na mesa tem "Comentar". A conversa abre em uma folha.
4. **Conversa antes de decidir:** no deck de ferramentas, a carta aberta ganha a aba "Conversa", ao lado de "Suas notas". É a mesma conversa que segue com o caminho para a mesa.
5. **Quem decidiu:** o caminho na mesa e a carta decidida no deck dizem quem escolheu.
6. **Novidade de comentário** para quem participa, que abre a conversa certa.
7. **Lista de iniciativas:** a carta mostra quem está na mesa.
8. **Encerramento:** "Quem participou?" vem com os participantes. Cancelar não apaga quem participou.

## O que fica de fora

- **Votar ou aprovar:** transforma conversa em placar, e exige regra sobre quem decide. Só depois de ver a conversa ser usada.
- **Papel de cada participante, menção com @ e resposta em cadeia.**
- **Restringir quem edita:** todos do projeto continuam conduzindo a iniciativa, por decisão do Gabriel em 26/12/2026. Participar é estar junto, não ter permissão.
- **Levar a conversa para a análise do Claude:** a conversa é do time. Pode entrar depois, por escolha explícita.
- **Comentar o parecer da análise e as dúvidas do agente:** para isso há a conversa da iniciativa.
- **Marcar participantes nas iniciativas que já existem:** a faixa aparece vazia, e o time completa.
- **Atualização ao vivo:** a conversa se atualiza ao abrir e ao enviar.
- **E-mail:** depende do serviço de envio.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Todo mundo é marcado, e as Novidades viram ruído | Iniciativas com o projeto inteiro marcado; novidades de comentário sem abrir | Os comentários de uma iniciativa já se juntam em uma carta só. Depois, deixar silenciar |
| Conversa e nota do caminho se confundem | Notas com nomes de pessoas ou respostas | A nota segue como registro da decisão. Se confundir, juntar as duas |
| Conversa sem decisão | Caminhos com muitos comentários e sem escolha | Aí sim, discutir uma forma de fechar a decisão |

Abre depois: partir de um desafio do Ecossistema, e sugerir quem já passou por algo parecido.

## Critérios de aceite

1. Dado o deck "Nova iniciativa", quando a pessoa chega à pergunta "Quem participa?", então vê as pessoas ativas do projeto, com ela já marcada, e pode seguir sem mexer. O resumo mostra os nomes. Se quem cria não é uma pessoa do projeto, ninguém vem marcado.
2. Dado que Ana cria com Bruno marcado, então a faixa do "Confere se entendi?" e a da mesa mostram Ana e Bruno, e Bruno recebe "Ana chamou você para uma iniciativa", que abre a iniciativa. Se Bruno é também quem receberia "abriu uma iniciativa", recebe só a primeira.
3. Em "Editar participantes", marcar e desmarcar pede "Salvar". Quem entrou recebe a Novidade; quem já estava, não. Quem salva não recebe nada.
4. Duas pessoas editando ao mesmo tempo não desfazem uma à outra: só muda o que cada uma marcou ou desmarcou.
5. Sem participantes, como nas iniciativas antigas, a faixa diz "Ninguém marcado ainda." e convida a marcar.
6. Dado um comentário em uma carta de contexto, então o botão dela passa a "1 comentário", e a folha mostra autor, data e texto, do mais antigo ao mais novo. O mesmo vale para a conversa da iniciativa e para cada caminho.
7. Dado um comentário na aba "Conversa" de um caminho ainda não decidido, quando ele vai para a mesa, então a mesma conversa aparece lá. "Revisar de novo" e descartar não apagam a conversa.
8. As setas ← e → não decidem a carta enquanto a pessoa escreve na conversa.
9. Os participantes, quem abriu a iniciativa sem ser uma pessoa do projeto e quem já comentou naquela conversa recebem "Ana comentou em uma iniciativa", com o nome do produto. Vários não lidos viram uma carta: "3 comentários novos em uma iniciativa". Quem escreveu não recebe. Quem perdeu o acesso ao projeto não recebe. A Novidade nunca traz o texto do comentário.
10. A Novidade de comentário abre a conversa do último comentário: na mesa, no "Confere" se a mesa ainda não abriu, ou no deck, na aba "Conversa", se o caminho não está na mesa.
11. A pessoa apaga o próprio comentário, com confirmação. Não vê essa opção nos outros, e a tentativa direta recebe 403.
12. Comentário vazio não é enviado e diz por quê. Até 1.000 caracteres. Com erro ou sem conexão, a mensagem aparece e o texto não se perde. Fechar a folha com texto não enviado e reabrir mantém o texto.
13. O caminho na mesa diz "Escolhido por Bruno", e a carta decidida no deck diz quem escolheu ou descartou. Decisões anteriores a esta entrega não mostram nada.
14. Na lista, a carta mostra os participantes em uma linha, como "Na mesa: Ana, Bruno e mais 2". Primeiros nomes iguais ganham a inicial do sobrenome. Sem participantes, a linha não aparece.
15. Com participantes marcados, "Quem participou?" no encerramento vem com eles e com mais ninguém. Sem nenhum, vale a sugestão de hoje: quem abriu e quem finaliza. Um rascunho aberto antes de alguém entrar ou sair da mesa mostra a mudança, sem perder o resto.
16. Participantes marcados desde o começo recebem a entrega ao finalizar, com as regras de "Fechar o ciclo": não repete para quem já tem a sua nem devolve a quem tirou.
17. Finalizar como Cancelada mantém os participantes, não cria entrega e tira a de um encerramento anterior só se intocada. Ao reabrir, eles continuam na faixa.
18. Tirar da faixa alguém que recebeu a entrega em um encerramento anterior tira a entrega do perfil só se ela está intocada.
19. Com a iniciativa encerrada, a faixa diz "PARTICIPARAM" e não se edita, e as conversas com comentários se leem, sem campo nem "Apagar". Tentar gravar por uma aba aberta antes mostra "Esta iniciativa foi encerrada. Reabra para fazer mudanças." e mantém o texto. Os nomes não aparecem duas vezes na mesa. Uma carta de contexto tirada da mesa que tem comentários continua à vista, com "FORA DA MESA" e o botão da conversa, na aberta e na encerrada.
20. IC e manager do projeto fazem tudo isso. Quem é de outro projeto recebe 404; sem sessão, 401; marcar alguém de outro projeto, 400 sem gravar nada; comentar em carta de outra iniciativa, 400.
21. A folha da conversa diz "A conversa fica com o time. Não vai para a análise do Claude.", e o pedido de análise de fato não a leva.
22. Em 390 px, com 30 pessoas, nomes longos e 50 comentários de 1.000 caracteres, tudo se lê sem rolagem lateral, com alvos de 44 px. Por teclado, o foco é visível, entra na folha e volta ao botão que a abriu.
23. Texto com HTML ou links aparece como texto.

## Design

Sem protótipo: cabe em peças que já existem. Textos finais aqui.

- **`components/initiative/PeoplePicker.tsx`:** tirar o `PeoplePicker` de `CloseDeck.tsx` e usar nos três lugares (novo, editar, encerrar), com o rótulo do grupo por propriedade.
- **`InitiativeDeck.tsx`:** quarta pergunta antes do resumo, fundo `var(--deck-agente)`. "Quem participa?" Apoio: "Opcional. Quem você marcar é avisado e entra na conversa." No resumo, linha "QUEM PARTICIPA". O rascunho antigo, sem o campo, abre com quem cria marcado.
- **`components/initiative/InitiativeTeam.tsx`, a faixa:** em uma linha que quebra, rótulo "NA MESA · N" (encerrada: "PARTICIPARAM · N"), avatares pequenos (componente `Avatar`) com os nomes, até 6 e "e mais N"; botões `ghost` `sm` "Editar participantes" (sem ninguém: "Marcar quem participa") e "Conversa da iniciativa · N" (sem comentários: "Conversa da iniciativa"). Na mesa, dentro da seção do topo, abaixo do título ou do `ClosedSummary`, que perde a linha PARTICIPARAM. No "Confere", logo abaixo do banner.
- **Editar participantes:** `BottomSheet` "INICIATIVA · PARTICIPANTES", título "Quem participa?", com o `PeoplePicker` em carta `var(--deck-agente)` e "Salvar".
- **`components/initiative/Conversation.tsx`:** o corpo da conversa, usado na folha e na aba. Referência: comentários de `EventosClient.tsx`. Lista com `role="log"`, nome, data curta e texto `pre-line`; "Apagar" nos próprios, com confirmação no lugar ("Apagar este comentário?", "Apagar", "Cancelar"). Vazia: "Ninguém comentou ainda." Campo "Escreva um comentário" e botão "Comentar". Carregando e erro ("Não deu para abrir a conversa.", "Tentar de novo"). O texto não enviado fica por conversa, com `useKeptDrafts`.
- **Folha:** `BottomSheet` "MESA · CONVERSA", título com o nome da carta ("Conversa da iniciativa" na geral).
- **Botão nas cartas:** "Comentar", "1 comentário", "N comentários"; na de contexto, ao lado de "Editar". Na encerrada, só aparece se há comentários. A carta de caminho hoje é inteira um link: passa a `article`, com o link no título e o botão fora dele. Nome acessível com o título da carta.
- **Aba no deck (`MomentoClient.tsx`):** terceira aba "Conversa" ou "Conversa · N". Quem decidiu: "ESCOLHIDO POR {NOME}" ou "DESCARTADO POR {NOME}" junto da etiqueta de estado. Logo após decidir, antes de recarregar, vale o nome de quem está vendo.
- **Lista (`IniciativasClient.tsx`):** linha com os participantes no rodapé, em uma linha com reticências e `title` completo; "Aberta por" continua.
- **Fechar a folha:** a contagem do botão se atualiza sem recarregar a página toda à vista.

## Contrato

### Banco (só acréscimos, também em `prisma/schema.sql`)

```prisma
model InitiativeComment {
  id           String     @id @default(uuid())
  initiativeId String
  initiative   Initiative @relation(fields: [initiativeId], references: [id], onDelete: Cascade)
  thread       String // INICIATIVA | CONTEXTO:<ContextCard.kind> | CAMINHO:<ResponseCard.id>
  authorId     String
  authorName   String
  text         String
  createdAt    DateTime   @default(now())
  @@index([initiativeId, thread])
}
// ResponseCard ganha: decidedById String?  (nulo: pendente, ou decidida antes disto)
```

`InitiativeParticipant` não muda. A linha passa a existir desde o começo; `deliveryId` nulo quer dizer que ainda não há entrega do encerramento.

### Rotas

- **`POST /api/projects/[id]/initiatives`** ganha `participants?: string[]` (ids de `Person`, até 100, sem repetir). Ausente, como em uma aba antiga: a pessoa de quem cria, se houver. `[]` é respeitado. Iniciativa e linhas na mesma gravação. 400 "Alguém da lista não está mais no projeto. Confira quem participa."
- **`PATCH /api/initiatives/[id]/participants`** `{ add: string[]; remove: string[] }`, até 100 cada, sem id nas duas listas. 200 `{ ok: true }`. Em transação que bloqueia a iniciativa (`FOR UPDATE`) e confere de novo se está aberta. `add` ignora quem já está e só avisa quem entrou; `remove` ignora quem não está e aplica a regra do critério 18.
- **`GET /api/initiatives/[id]/comments?thread=…`** → `{ comments: { id, author, mine, text, createdAt }[] }`, em ordem. Vale na encerrada. Nunca devolve id nem e-mail do autor.
- **`POST /api/initiatives/[id]/comments`** `{ thread, text }`, texto de 1 a 1.000 → 201 `{ comment }`, no mesmo formato. 400 se a conversa não é desta iniciativa. `CONTEXTO` vale para qualquer tipo de `CONTEXT_KINDS`, mesmo com a carta fora da mesa: a conversa volta com ela.
- **`DELETE /api/initiatives/[id]/comments/[commentId]`** → 200; 403 se é de outra pessoa; 404 se não existe.
- Todas usam `initiativeAccess` ou `openInitiativeAccess`: 401, 404 e 409 `CLOSED` como nas outras.
- **`PATCH /api/response-cards/[id]`** grava `decidedById` quando `decision` vem no pedido (nulo se volta a pendente). **`DELETE /api/plays/[id]`** zera.

### Encerramento (`lib/initiativeClose.ts`)

- `decidir`: marcada, **com linha e `deliveryId` nulo**, segue a mesma escolha de quem não tem linha (própria → nada; tirada pela pessoa → guarda o id dela; senão cria), atualizando a linha em vez de criar outra.
- Cancelada: nenhuma linha sai. A entrega intocada de um encerramento anterior sai do perfil e `deliveryId` volta a nulo; a que a pessoa mexeu fica como está, com a linha.
- A regra de tirar uma pessoa fica em uma função só, usada pelo encerramento e pela rota de participantes.

### Novidades (tipo `INICIATIVA`)

- `meta.kind: 'PARTICIPANTE'`, grupo `mesa:<id>`: "{quem} chamou você para uma iniciativa", detalhe com o produto, abre `/iniciativas/<id>`.
- `meta.kind: 'COMENTARIO'`, grupo `comentario-iniciativa:<id>`, `meta.thread` com a última conversa: título do critério 9, detalhe com o produto (em grupo, "O mais recente é de {quem} · {produto}"). Abre `/iniciativas/<id>/mesa?conversa=<thread>`.
- `mesa/page.tsx` resolve `?conversa=`: sem mesa aberta, vai ao "Confere" com o mesmo parâmetro; caminho fora da mesa, vai a `momento?deck=<toolId>&carta=<id>&aba=conversa`; conversa desconhecida é ignorada.
- Gravadas depois da ação, em grupos de 5, e nunca a derrubam.

### Dados para as telas

Em `lib/initiativeTeam.ts` (servidor) e tipos em `lib/initiativeThreads.ts` (sem banco, usado pelos dois lados):

```ts
export type Participante = { id: string; name: string; avatar: AvatarConfig | null }; // id de Person
export type Contagens = Record<string, number>; // thread → comentários
export type Comentario = { id: string; author: string; mine: boolean; text: string; createdAt: string }; // o da API
export const CONVERSA_GERAL = 'INICIATIVA';
export const conversaDoContexto = (kind: string) => string; // CONTEXTO:<kind>
export const conversaDoCaminho = (cardId: string) => string; // CAMINHO:<id>
export function lerConversa(thread: unknown): Conversa | null; // { tipo, kind? , cardId? }
export function participantesDe(initiativeId: string): Promise<Participante[]>; // por nome; inclui quem saiu do projeto
export function contagensDe(initiativeId: string): Promise<Contagens>;
```

- `ConfereClient` e `MesaClient`: `team: Participante[]`, `people: { id; name }[]`, `counts: Contagens`, `openThread: string | null`; `ConfereClient` também `closed: boolean`.
- `MomentoClient`: `counts`, `initialFacet: 'how' | 'notes' | 'talk'` ("Como seguir", "Suas notas", "Conversa"), e em cada carta `decidedBy: string | null` (nome). `MesaPath` também ganha `decidedBy`.
- `IniciativasClient`: `people`, `me: string | null` (Person de quem vê) e, por item, `team: string[]` (nomes).

O back-end cuida do banco, `lib/`, `app/api/` e dos `page.tsx`; o front-end, de `components/` e dos `*Client.tsx`.

## Decisões

- 29/12/2026 (Gabriel): começar por esta iniciativa, na nova ordem da fila.
- 29/12/2026 (PM): sem discovery nem protótipo. O pedido tem forma conhecida e cabe em cartas, folhas e abas que já existem.
- 29/12/2026 (PM): a conversa fica em cada carta, e não só em um lugar da iniciativa, porque a decisão acontece na carta. A conversa geral atende o que não cabe em nenhuma.
- 29/12/2026 (PM): a aba "Conversa" no deck de ferramentas e o nome de quem decidiu vão além de "participantes e comentários". Sem eles, o time só comentaria depois da decisão. São pequenos e fáceis de tirar. O nome também cumpre o PRD §6, item 8.
- 29/12/2026 (PM): com participantes marcados, quem finaliza não entra mais sozinho em "Quem participou?". Muda o critério E1 de "Fechar o ciclo", para ninguém receber no perfil o que não fez.
- 29/12/2026 (PM): comentar não torna ninguém participante. Quem comenta passa a receber as respostas daquela conversa.
- 29/12/2026 (PM): apagar o comentário não deixa marca. Editar fica de fora.
- 29/12/2026 (PM): se alguém entra na mesa enquanto outra pessoa já está com o encerramento aberto, vale a lista que quem finaliza viu no resumo. Tocar em "Finalizar" busca a situação atual, e reabrir corrige.
- 29/12/2026 (PM): "e mais N" abre a lista toda, para os nomes se lerem também na encerrada.
- 29/12/2026 (Gabriel): editar e excluir iniciativas, e a entrega no perfil desde a criação, vêm logo depois, em entregas próprias que partem desta.
- 29/12/2026 (PM), depois da rodada 1 do QA: a conversa de uma carta tirada da mesa não some da tela. Com a aba "Conversa" aberta, as setas não decidem a carta. Se na mesa só há quem saiu do projeto, vale a sugestão de quem abriu e quem finaliza. O limite de 1.000 caracteres corta o texto colado, como em todos os campos da plataforma.
- 29/12/2026 (PM): a cortina que ficava 12 s ao tocar em um link para a própria tela já existia; entra aqui porque o mesmo arquivo mudou e o ajuste é pequeno.
