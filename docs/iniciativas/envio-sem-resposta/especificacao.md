# Envio que fica sem resposta

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-emqa2x · PR:

## Pedido

O Claude contou o defeito ("a tela pode parar em 'Finalizando…', sem avisar nem deixar tentar de novo") e propôs mostrar "Sem conexão. Tente de novo." depois de alguns segundos e conferir os outros decks. Gabriel: "Quero".

## Problema e objetivo

Quem finaliza uma iniciativa (manager ou IC) e perde a conexão nesse instante fica preso: o botão segue girando e nada avisa. Há duas causas:

1. **Espera pelo rascunho, sem limite.** Antes de enviar, `hold()` (`components/wizard/useDeckDraft.ts`) espera os rascunhos a caminho (`draftsSettled`, em `draftWrites.ts`). Se um deles nunca responde, o envio nem começa. Vale para os quatro lugares que esperam: finalizar, editar e excluir iniciativa, e novo conteúdo ou sugestão no Brain gym.
2. **Envio sem limite.** Quase nenhum `fetch` das telas tem tempo máximo. O `catch` com "Sem conexão. Tente de novo." já existe, mas só roda quando o navegador desiste, o que pode levar minutos ou não acontecer. Só `useCardSaves` (20 s) e `newsStore` (10 s) se protegem.

- **Necessidade:** saber que não foi e poder tentar de novo, sem perder o que escreveu.
- **Objetivo:** nenhum deck ou folha fica travado esperando a rede.
- **Como saber que deu certo:** o roteiro de e2e abaixo, e o fim da falha ocasional de `fechar-o-ciclo` (bloco E15) no GitHub.

## O que entra

- Espera do rascunho com limite de 8 s. Passado o limite, o rascunho parado é cancelado, nada é enviado, e a pessoa vê "Sem conexão. Tente de novo.".
- Todo envio que trava um botão ou uma folha passa a ter limite de 20 s, o mesmo de `useCardSaves`.
- Se o navegador avisar que ficou sem rede (evento `offline`), o que está a caminho é cancelado na hora, e o aviso aparece sem esperar o limite.
- Em todos os casos o botão volta, o texto digitado fica e o rascunho volta a ser guardado.

## O que fica de fora

- Reenvio automático e modo offline.
- Gravações que não travam a tela (marcar como visto, rascunho ao digitar).
- Evitar registro repetido quando o servidor gravou, mas a resposta se perdeu. Já pode acontecer hoje, quando a rede cai. Ao finalizar não se repete: a segunda tentativa recebe "já encerrada".

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Servidor lento, mas vivo, passa de 20 s e a pessoa repete uma criação | Registros duplicados | Chave de envio único nas rotas de criação |

## Critérios de aceite

1. Dado um rascunho que nunca responde, quando a pessoa toca em "Finalizar e registrar no perfil", então em até cerca de 8 s aparece "Sem conexão. Tente de novo.", o botão volta, e nada foi finalizado.
2. Com a rede de volta, tocar de novo finaliza, uma vez só, e o rascunho não reaparece.
3. Dado um envio de finalizar que nunca responde, o aviso aparece em até cerca de 20 s e o botão volta.
4. Se o navegador fica offline com o rascunho ou o envio a caminho, o aviso aparece em até 2 s.
5. 1 a 4 valem para editar iniciativa, excluir iniciativa e novo conteúdo ou sugestão do Brain gym. Ao excluir, a folha volta a poder ser fechada.
6. Os demais decks e folhas que travam o botão ao salvar mostram o aviso em até cerca de 20 s e voltam a responder. O QA confere uma amostra na tela e o restante no código.
7. O que a pessoa digitou continua no deck depois do aviso e depois de fechar e reabrir.
8. Importar do Figma e enviar arquivo grande não são cortados por 20 s.
9. O aviso é lido por leitor de tela (`role="alert"`) e visível em 1280 px e 390 px.
10. Depois de 10 s de espera, o botão passa a dizer "Ainda tentando…", nos decks e nas folhas de excluir e de resultado.
11. Nos decks, quando o aviso surge, ele e o botão ficam à vista em 390 px, mesmo com a carta longa.
12. Enquanto finaliza, edita ou salva o resultado, a folha não fecha. Com a resposta ou o aviso, volta a fechar.

## Design

Conferido na plataforma rodando, em 1280 × 900, 390 × 844 e 390 × 664, com envio abortado e textos longos. Sem protótipo e sem componente visual novo.

**1. O aviso.** O texto, a cor e o lugar atuais ficam. O que falta é trazê-lo à vista:

- No `QuestionDeck`, o aviso entra acima dos botões e os empurra 34 px. Em 390 × 844, ao finalizar com 14 pessoas, o aviso aparece, mas o botão de tentar de novo fica cortado embaixo.
- Se a pessoa rolou a carta enquanto esperava, o aviso surge fora da tela: ao editar com textos longos, 490 px abaixo da dobra em 390 × 844.
- **Mudança:** a rolagem de `StudyDecks.tsx` passa para o `QuestionDeck` e sai de lá. Quando `error` aparece, `.wz-nav` rola com `scrollIntoView({ block: 'nearest' })`, sem animação. Com isso, aviso e botões ficaram inteiros nas medidas de finalizar. Vale para todos os decks e para qualquer erro do servidor. No `EventDeck`, o aviso de check-in novo continua levando ao topo.
- Folhas de excluir e de resultado: aviso e botão já ficam inteiros nas três medidas. Não precisam de rolagem.

**2. A espera.** Até 10 s, o botão com "Finalizando…" e o spinner bastam; o limite do rascunho (8 s) cabe aí. Depois disso, a pessoa tende a [perder a atenção e precisa de retorno](https://www.nngroup.com/articles/response-times-3-important-limits/), e o envio pode ir a 20 s (28 s, se somar a espera do rascunho).

| Solução | A favor | Contra |
|---|---|---|
| A. Só o botão atual | Nada a fazer | De 10 s em diante, parece travado |
| **B. O rótulo do botão muda aos 10 s (recomendada)** | Está onde a pessoa tocou, não move a tela, serve a todos os decks | Não diz quanto falta |
| C. Linha acima dos botões: "Está demorando mais que o normal. Ainda estamos tentando." | Explica melhor | Ocupa duas linhas em 390 px, empurra os botões e pode nascer fora da tela |
| D. Barra com o tempo e "Parar" | Mostra o fim e dá saída | O tempo é o do nosso limite, não o do envio; "Parar" sugere que nada foi gravado, o que não dá para garantir |

- Conta 10 s desde o toque, não desde o envio. Se o rascunho para, o aviso chega antes e o rótulo não muda.
- No `QuestionDeck`, o texto oculto com `role="status"` muda junto.
- Nas folhas de excluir e de resultado, o botão ganha o `Spinner` (`components/ds/ScreenLoader.tsx`), que hoje só os decks têm, e a mesma troca de rótulo, também num `role="status"`.
- Importar do Figma e enviar arquivo ficam como estão.

**3. Textos finais.**

| Quando | Texto |
|---|---|
| Espera, até 10 s | O rótulo de hoje: "Finalizando…", "Excluindo…", "Salvando…" etc. |
| Espera, depois de 10 s | "Ainda tentando…" |
| Limite passou ou ficou sem rede | "Sem conexão. Tente de novo." |
| O servidor respondeu com erro | O texto de hoje |

**4. Para o PM decidir: fechar durante a espera.** Hoje dá para fechar o deck de finalizar no meio do envio, e aí o aviso não aparece em lugar nenhum (conferido). O código do deck de editar e da folha de resultado também permite fechar. Brain gym e excluir já seguram a folha até a resposta. Recomendo o mesmo nos três: com o limite novo, a folha fica presa no máximo 28 s, e a pessoa sempre sabe se foi.

## Contrato

Sem mudança no servidor nem no banco. No cliente:

- `components/net/request.ts`: `request(url, init?, waitMs = 20_000)`, no lugar de `fetch`. Cancela no limite ou no evento `offline`, inclusive a leitura do corpo, e rejeita como uma falha de rede, para os `catch` atuais servirem. `waitMs: null` mantém só o `offline`. Sem `AbortSignal.any`, que navegadores mais antigos não têm.
- `draftsSettled()` e `hold()` devolvem `Promise<boolean>`: `false` quando o limite passou. Nesse caso os rascunhos parados são cancelados e saem da espera, para a próxima tentativa não parar neles.
- Figma: limite de 120 s. Arquivo direto ao armazenamento: `waitMs: null`.

## Decisões

- 01/01/2027 (PM): discovery e protótipo dispensados: a mensagem e o lugar dela já existem nos decks. O designer revisa antes do desenvolvimento, pela regra do Gabriel para toda mudança de tela.
- 01/01/2027 (PM): passado o limite do rascunho, não enviamos assim mesmo. Uma conexão parada por 8 s levaria a mais 20 s de espera, e parar antes de enviar garante que nada foi gravado.
- 01/01/2027 (PM): aceita a proposta do designer de segurar a folha durante o envio em finalizar, editar e resultado, como já fazem a exclusão e o Brain gym. Fechada no meio, a falha não avisava em lugar nenhum.
- 01/01/2027 (PM): o foco do teclado que se perde quando o botão desliga durante o envio fica para `docs/SUGESTOES.md`: já era assim e vale para todos os decks.
- 02/01/2027 (PM): incluída a correção de um defeito que já estava na `main` e derrubou o teste deste PR: reabrir uma iniciativa encerrada ainda nas dúvidas deixava a tela em branco em 2 a 3% das vezes. A mesa agora vai às dúvidas por conta própria, sem depender do redirecionamento do servidor. Zero em 450 reaberturas depois disso.
