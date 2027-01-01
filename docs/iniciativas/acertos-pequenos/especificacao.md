# Acertos pequenos

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-9q1bbl · PR: (a abrir)

## Pedido

"Pacote de acertos pequenos: textos, mensagens de erro e detalhes de tela, juntos em uma entrega." O Gabriel respondeu "Sim" à proposta de pôr na fila. São as linhas 9, 13, 16, 18, 26, 28, 29, 30, 31, 32 e 34 de `docs/SUGESTOES.md`, conferidas no código da `main` (bd65549).

## Problema e objetivo

Em onze pontos a plataforma diz algo que não é verdade, esconde a explicação ou mostra algo que não funciona. Cada um é pequeno; juntos, tiram a confiança.

- **Necessidade:** confiar no que a tela diz e entender o que fazer quando algo não dá certo.
- **Como saber que deu certo:** os critérios abaixo. A plataforma não mede isso.

| # | Item | Hoje, na `main` | Onde |
|---|---|---|---|
| A (9) | Foco na lista de espera da landing | Com a lista aberta, Tab sai dela. É um `dialog` nativo: reproduzir antes de corrigir | `components/landing/WishlistSheet.tsx`, `components/ds/trapTab.ts` |
| B (16) | Erro da lista junto do campo | O foco vai ao campo, mas a mensagem fica no fim do formulário, fora da tela em 390 px. Vale para e-mail, papel e aceite | `WishlistSheet.tsx`, `styles/landing.css`, `styles/landing-filtro.css` |
| C (13) | "Avisar o manager" diz quem recebe | A confirmação é "O manager foi avisado". O pedido vai a quem é dono do projeto, que pode não ser a liderança mostrada no cabeçalho | `components/alerts/AlertCenter.tsx`, `app/api/projects/[id]/alerts/notify/route.ts` |
| D (18) | Nova liderança sem convite | O botão diz "Adicionar e enviar convite" e a primeira carta diz "A pessoa recebe um convite". Nada é enviado: o manager passa o e-mail e a senha provisória. Ver também "Não precisa de convite." | `components/admin/LeadershipDeck.tsx` |
| E (26) | Limite de itens do check-in | A mensagem já sai em português ("São aceitos até 20 itens."), mas só ao enviar, no fim do deck, e sem dizer qual das quatro listas passou | `lib/validation.ts` (`items`), `components/person/EventDeck.tsx`, `ListEditor` |
| F (28) | Teclas ← e → na aba "Conversa" | As setas não decidem ali, mas os botões ainda mostram as teclas | `momento/MomentoClient.tsx`, `.s11-key` |
| G (29) | Agir no instante da exclusão | Abrir a mesa, reabrir dúvida, salvar carta de contexto e enviar arquivo às vezes dão erro 500 genérico. Um rascunho de iniciativa já excluída pode ficar no banco | rotas `table`, `doubts/[doubtId]/resolve`, `context/[kind]`, `attachments`, `drafts` |
| H (30) | Dúvida já respondida | Se alguém preenche o problema em "Editar" enquanto outra pessoa responde a essa dúvida, ela lê "Dúvida não encontrada" | rotas `doubts/[doubtId]/messages` e `resolve`, `ConfereClient.tsx` |
| I (31) | Registro aberto sem espaço vazio | Para quem não pode arquivar, sobram uma sombra e um vão abaixo de Comentários | `eventos/EventosClient.tsx` |
| J (32) | "1 skill", no singular | "1 skills do projeto", nas duas versões do texto (manager e própria pessoa) | `components/ds/EmptyDeckCard.tsx` |
| K (34) | "Estudando" com o mesmo número | O perfil conta também o que está na fila (0%); o Brain gym separa os dois | `pessoas/[personId]/page.tsx`, `ProfileClient.tsx` |

## O que fica de fora

- Enviar e-mail de convite: depende da escolha do serviço de envio.
- Mudar quem recebe o pedido, o limite de 20 itens ou o que as setas fazem: são regras do produto.
- Como o registro abre: é da thread "Padronizar abertura de detalhes". Aqui só sai o vão.
- `docs/ATIVIDADES.md` e `docs/SUGESTOES.md`: outra thread cuida dos dois.

## Critérios de aceite

1. (A) Com a lista de espera aberta, Tab e Shift+Tab dão a volta dentro dela, nos três estados (formulário, inscrito, fora da lista). Esc fecha e o foco volta ao botão que a abriu.
2. (B) Em 390 e 1280 px, enviar sem e-mail, sem papel ou sem aceite mostra a mensagem junto do campo, visível na tela com o foco nele, e ligada a ele para leitor de tela. Corrigir o campo tira a mensagem. Erro do servidor ou de conexão aparece perto do botão de enviar. Vale também na versão escura.
3. (C) Ao avisar, a confirmação traz o nome de quem recebeu de fato (a pessoa dona do projeto), também quando a liderança do cabeçalho é outra. Se falhar, a mensagem de erro de hoje continua.
4. (D) Em nenhum passo de "Nova liderança" a tela diz que um convite é enviado. Fica claro que o manager passa o e-mail e a senha provisória. Editar liderança e "Eu serei a liderança" seguem corretos.
5. (E) Nas quatro listas do check-in, a pessoa descobre o limite de 20 na própria lista, antes de enviar, sem perder o que escreveu. A API continua recusando 21, com a mensagem em português e o nome da lista.
6. (F) Com a aba "Conversa" aberta, as teclas ← e → não aparecem nos botões "Descartar" e "Para a mesa"; nas outras abas, aparecem. Os botões não mudam de tamanho nem de lugar.
7. (G) Nas quatro rotas, com a exclusão acontecendo entre a leitura e a gravação, a resposta é 404 "Iniciativa não encontrada. Ela pode ter sido excluída.", nunca 500. Rascunho de iniciativa que não existe mais não é gravado, e excluir continua apagando os rascunhos dela. Os outros rascunhos seguem iguais.
8. (H) Responder, resolver ou reabrir uma dúvida que já saiu, com a iniciativa ainda aberta, explica o que aconteceu, e a pessoa consegue seguir. Nada do que ela escreveu some sem aviso.
9. (I) Quem não pode arquivar abre um registro e não vê sombra nem vão abaixo de Comentários. Com "Comentar" aberto, "Publicar" aparece como hoje. Quem pode arquivar não vê mudança.
10. (J) Com uma skill, os dois textos ficam no singular; com duas ou mais, no plural.
11. (K) O número de "Estudando" no perfil é igual ao do filtro "Estudando" do Brain gym, com itens na fila, em andamento e concluídos. Com tudo na fila, a carta do perfil continua fazendo sentido.
12. Em 390 e 1280 px nada é cortado, não há rolagem lateral, e o que for tocável tem ao menos 44 px.

## Design

(designer)

## Contrato

- `POST /api/projects/[id]/alerts/notify` → `{ ok: true, to: string }`, `to` = nome de quem recebeu (dono do projeto). Erros como hoje.
- `table`, `doubts/[doubtId]/resolve` (POST e DELETE), `context/[kind]` (PUT) e `attachments` (POST): 404 `NAO_ENCONTRADA` quando a iniciativa some no meio. Dentro da transação usar `travar`, e devolver `closedFail()` se ela foi encerrada no meio, como em `messages`.
- Dúvida que não existe mais, em `messages` e `resolve`, com a iniciativa aberta: 404 com `code: 'DOUBT_GONE'` e a frase da seção "Design".
- `PUT /api/drafts`: nos escopos cujo `entityId` é uma iniciativa, se ela não existe (ou a pessoa não tem acesso), 404 `NAO_ENCONTRADA` e nada é gravado. O cliente para de tentar ao receber 404.
- `studySummary.active`: só `0 < progress < total`. Se o design precisar do total na fila, acrescentar `queued: number`.
- Banco: sem mudança.

## Decisões

- 01/01/2027 (PM): correções com causa conhecida: sem discovery nem protótipo. O designer define textos e comportamento antes do desenvolvimento e revê o resultado.
- 01/01/2027 (PM): o item E mudou desde a sugestão: o inglês já foi corrigido. O que resta é avisar na própria lista e dizer qual passou.
