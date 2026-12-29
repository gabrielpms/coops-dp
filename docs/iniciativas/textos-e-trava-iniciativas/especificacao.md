# Iniciativas sem perder texto e com encerramento de verdade

Status: pronto para merge
Pedido em: 28/12/2026 · Branch: claude/project-thread-qboo8t · PR: https://github.com/gabrielpms/coops-dp/pull/182

## Pedido

O Gabriel pediu ao QA um teste de Iniciativas e, com o resultado, aprovou começar por três correções: a resposta cortada, a nota que pode se perder e a trava da iniciativa encerrada (que já estava em `docs/ATIVIDADES.md`).

## Problema e objetivo

Quem conduz uma iniciativa precisa confiar que o que escreveu ficou guardado e chega à análise. Hoje:

1. **Resposta a dúvida é cortada.** O campo aceita 2.000 caracteres, mas a resposta fixa do agente (`lib/agentStub.ts`) guarda 277, e é ela que vira o resumo da mesa e da análise. Se a pessoa complementa em outra mensagem, só a última vale.
2. **O deck de resposta não avisa quando não grava.** Decisão volta a pendente sem explicação, a nota fica na tela como se estivesse salva e não é regravada, e "Revisar de novo" não faz nada (`MomentoClient.tsx`).
3. **A trava da encerrada só existe na tela.** Uma aba antiga ou uma chamada direta ainda muda a iniciativa depois de finalizada.

**Como saber que deu certo:** o texto escrito é igual ao que aparece na mesa e no pedido entregue ao Claude. A plataforma não mede isso; o QA confere.

## O que entra

- A resposta inteira vai para a conversa, a mesa e a análise. Se a pessoa explicar em mais de uma mensagem, valem todas, em ordem, e o "Entendi assim" mostra o conjunto antes da confirmação.
- Dúvidas já resolvidas com o texto cortado voltam a aparecer inteiras, porque a mensagem original está guardada. Nada é alterado no banco.
- Na mesa e na conferência, um resumo longo aparece recolhido, com "Ver tudo" e "Ver menos".
- No deck de resposta, toda gravação que falha avisa dentro do deck. A nota que não gravou continua com a pessoa, marcada como não salva, com "Tentar de novo".
- Iniciativa encerrada não muda pelo servidor. Quem estava com a tela antiga vê o aviso e a tela passa a mostrar a situação atual.

## O que fica de fora

- Os demais achados do teste (arquivos que o conector não abre, caminhos que não aparecem na mesa, chave da Anthropic e detalhes).
- Registro no perfil ao finalizar e o que acontece com o aprendizado ao reabrir: são da iniciativa que trata do encerramento.
- Descartar uma explicação errada já enviada. Todas valem, em ordem.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A primeira explicação estava errada e a segunda corrige; as duas vão para o Claude | O "Entendi assim" mostra as duas antes da confirmação | Permitir retirar uma mensagem |
| A trava impede algo que devia funcionar na encerrada, como ler ou reabrir | Critérios 9 e 10 | Tirar a rota da trava |

## Critérios de aceite

1. Dada uma resposta de 2.000 caracteres, quando a dúvida é resolvida, então a mesa ("Ver tudo") e o briefing entregue pelo conector trazem o texto inteiro, até a última palavra.
2. Dadas duas mensagens na mesma dúvida, o "Entendi assim" mostra as duas em ordem, e as duas chegam à mesa e ao briefing. Reabrir a dúvida e explicar de novo mantém o que já foi dito.
3. Dada uma dúvida resolvida antes desta mudança com o resumo cortado, a mesa, a conferência e o briefing mostram a última resposta inteira. Um resumo que termina em "…" escrito pela própria pessoa não muda.
4. Resumo longo aparece recolhido, com "Ver tudo" e "Ver menos" acessíveis por teclado, sem rolagem lateral em 1280 e 390 px. Resumo curto não tem o botão.
5. Com a API fora, decidir uma carta mostra um aviso visível dentro do deck, a carta volta à decisão que tinha antes (não sempre a pendente) e dá para tentar de novo.
6. Com a API fora, a nota continua no campo, marcada como não salva, com "Tentar de novo". Trocar de carta, trocar de aba do deck, ou fechar e reabrir o deck não perde o texto nem o aviso. Quando a conexão volta, "Tentar de novo" ou sair do campo grava, e o aviso some.
7. Com a API fora, "Revisar de novo" avisa e mantém as decisões. Com sucesso, as notas ficam, inclusive as não salvas.
8. Com a iniciativa encerrada, as rotas da tabela do contrato respondem 409 e nada muda no banco, para manager e IC.
9. Com a iniciativa encerrada, continuam funcionando: abrir mesa, momento, decks já jogados, parecer e anexos, e reabrir. Depois de reabrir, tudo volta a gravar.
10. Com uma aba antiga aberta (mesa, deck de resposta), depois que outra pessoa finaliza, tentar mudar mostra "Esta iniciativa foi encerrada. Reabra para fazer mudanças." e a tela passa ao modo encerrada, sem perder o texto digitado naquele momento.
11. Quem é de outro projeto segue recebendo 404 e quem não entrou, 401, também na encerrada.
12. Duas pessoas finalizando ao mesmo tempo: a primeira vale e a segunda recebe o 409.

## Design

Telas existentes. Avisos no padrão de erro que cada tela já usa (`role="alert"`), botões de `components/ds/Button`, cores de `styles/tokens.css`.

## Contrato

**Trava.** Resposta 409: `{ "error": "Esta iniciativa foi encerrada. Reabra para fazer mudanças.", "code": "CLOSED" }`. Ordem: 401, 404, depois 409.

| Rota | Encerrada |
|---|---|
| `PUT` e `DELETE /api/initiatives/[id]/context/[kind]` | 409 |
| `POST /api/initiatives/[id]/attachments` e `/figma`; `PATCH` e `DELETE /api/attachments/[id]` | 409 |
| `POST /api/initiatives/[id]/doubts/[doubtId]/messages`; `POST` e `DELETE .../resolve` | 409 |
| `POST /api/initiatives/[id]/table`, `/moment`, `/analysis` e `/analysis/[runId]/advance` | 409 |
| `POST /api/initiatives/[id]/plays` | 409 para deck novo; deck que já existe segue 200 |
| `DELETE /api/plays/[id]`, `PATCH /api/response-cards/[id]` | 409 |
| `POST /api/initiatives/[id]/close` | 409, decidido no próprio `update` (condição no status) |
| `DELETE /api/initiatives/[id]/close` (reabrir) e todos os `GET` | sem mudança |

O conector já recusa a encerrada e não muda.

**Dúvidas.** `POST .../messages` segue devolvendo `{ reply }`, agora com todas as explicações da dúvida, sem corte. `resolve` grava o resumo inteiro. Ao ler (`mesa/page.tsx`, `[id]/page.tsx` e `loadRunInput`), um resumo cortado pela regra antiga é trocado pela mensagem original. Sem mudança em `prisma/schema.prisma`.

**Divisão.** Back-end: `lib/`, `app/api/`, os `page.tsx` e `tests/`. Front-end: `MomentoClient.tsx`, `MesaClient.tsx`, `ConfereClient.tsx`, componentes e estilos.

## Decisões

- 28/12/2026: começar por estas três correções (Gabriel).
- 29/12/2026: várias explicações na mesma dúvida valem juntas, em vez de só a última (PM). Evita perder texto; a pessoa confere o conjunto antes de confirmar.
- 29/12/2026: recuperar na leitura os resumos já cortados, sem mexer no banco (PM).
