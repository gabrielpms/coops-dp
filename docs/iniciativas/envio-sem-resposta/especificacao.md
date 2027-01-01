# Envio que fica sem resposta

Status: design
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

## Design

A definir pelo designer: se o aviso existente basta, onde ele aparece em 390 px e se a espera precisa de algum sinal antes do limite.

## Contrato

Sem mudança no servidor nem no banco. No cliente:

- `components/net/request.ts`: `request(url, init?, waitMs = 20_000)`, no lugar de `fetch`. Cancela no limite ou no evento `offline`, inclusive a leitura do corpo, e rejeita como uma falha de rede, para os `catch` atuais servirem. `waitMs: null` mantém só o `offline`. Sem `AbortSignal.any`, que navegadores mais antigos não têm.
- `draftsSettled()` e `hold()` devolvem `Promise<boolean>`: `false` quando o limite passou. Nesse caso os rascunhos parados são cancelados e saem da espera, para a próxima tentativa não parar neles.
- Figma: limite de 120 s. Arquivo direto ao armazenamento: `waitMs: null`.

## Decisões

- 01/01/2027 (PM): discovery e protótipo dispensados: a mensagem e o lugar dela já existem nos decks. O designer revisa antes do desenvolvimento, pela regra do Gabriel para toda mudança de tela.
- 01/01/2027 (PM): passado o limite do rascunho, não enviamos assim mesmo. Uma conexão parada por 8 s levaria a mais 20 s de espera, e parar antes de enviar garante que nada foi gravado.
