# A novidade abre o registro certo

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-44kmvq · PR:

## Pedido

Sugestão 12 de `docs/SUGESTOES.md`, aceita pelo Gabriel em 01/01/2027: "A novidade abre o registro certo: hoje quem recebe um comentário cai na lista e precisa procurar."

## Problema e objetivo

Quem recebe "Ana comentou em um check-in" toca na carta e cai na lista de Registros. A novidade sabe qual é o registro (`targetId`), mas o endereço dela leva só ao deck. Três coisas pioram a busca: o filtro salvo no navegador pode esconder o registro; registros de promoção e mérito chegam sem tipo nem título, de propósito, e a pessoa não sabe o que procurar; e um registro arquivado nem aparece em "Todos".

- **Necessidade:** ler o que me disseram e responder, sem procurar.
- **Objetivo:** da novidade ao comentário em um toque.
- **Como saber que deu certo:** mais respostas a comentários depois de uma novidade lida. A plataforma não mede isso hoje.
- **Estratégia:** usar a carta em foco que já existe, aberta na chegada, em vez de uma tela nova para o registro.

## O que entra

- Tocar em uma novidade de comentário abre Registros com o registro comentado já em foco, no ponto do comentário novo.
- O mesmo para a novidade de um registro novo ("Ana registrou um check-in"): é o mesmo endereço e a mesma causa.
- O filtro salvo não esconde o registro. A escolha da pessoa continua guardada para a próxima visita.
- Fechar volta para a lista, e recarregar não abre de novo.

## O que fica de fora

- Novidades de Skills, Jornada, Entregas e Brain gym, que continuam abrindo o deck. São outras telas, e nenhuma traz uma conversa. Viram sugestão.
- O botão "Comentar" e o campo do comentário: mudam na iniciativa "Padronizar abertura de detalhes".
- Os textos das cartas de Novidades.

## Critérios de aceite

1. Dado um comentário novo, quando a pessoa toca na novidade, então Registros abre com aquele registro em foco e o comentário novo à vista, sem outro toque, em 1280 px e 390 px. Vale para o IC e para o manager.
2. Dada uma novidade que junta vários comentários, então todos os novos se distinguem dos que a pessoa já tinha lido.
3. Dada a novidade de um registro novo, então ele abre em foco, a partir do começo.
4. Dado um filtro salvo que esconde o registro, então ele abre mesmo assim; ao fechar, a carta dele está na lista; na próxima visita, o filtro salvo é o de antes.
5. Dado um registro arquivado, então ele abre, e ao fechar a pessoa o encontra na lista de arquivados.
6. Ao fechar (X, Esc ou toque fora), a lista aparece com a carta do registro à vista e com o foco do teclado. Recarregar não abre de novo. Tocar na mesma novidade outra vez abre de novo.
7. Se a pessoa já está em Registros e toca em outra novidade, o registro certo abre.
8. Promoção e mérito continuam sem tipo, título nem identificador do registro na resposta de `/api/notifications`, inclusive no endereço da carta.
9. Um endereço com a novidade de outra pessoa, de outro perfil, ou que não existe abre a lista normal, sem erro e sem revelar nada.
10. Abrir Registros pelo perfil segue como hoje.
11. Com leitor de tela e teclado: o foco entra na carta ao abrir, e "novo" não é dito só pela cor. Com movimento reduzido, nada desliza.

## Design

O designer resolve: como a carta abre na chegada, já que nenhuma carta foi tocada; onde ela para quando o registro é longo e o comentário está no fim; como o comentário novo se distingue dos demais; e o que aparece ao fechar.

## Contrato

O endereço leva o identificador da **novidade**, e não o do registro, para o critério 8 valer.

- `present()` recebe também `id` (opcional) e devolve, em `EVENTO` e `COMENTARIO`, `/p/<projeto>/pessoas/<pessoa>/eventos?novidade=<id da novidade>`. Sem `id`, o endereço de hoje. Os outros tipos não mudam. A cópia dos dados da pessoa (`lib/privacy/export.ts`) não mostra o endereço.
- `lib/notifications/arrival.ts`: `arrivalOf(userId, personId, id)` devolve `{ id, eventId, newComments: string[] } | null`. `id` é o da novidade, para a tela perceber uma segunda chegada. Nulo quando a novidade não existe, não é de `userId`, não é de `personId`, não é `EVENTO` nem `COMENTARIO`, ou quando o registro não é dessa pessoa.
- `newComments`: em `COMENTARIO`, os últimos `count` comentários do registro que não são de `userId`, até `lastAt`; em `EVENTO`, vazio. O comentário é gravado antes de a novidade atualizar `lastAt`, então um comentário dela nunca fica depois.
- A página de Registros lê `searchParams.novidade` (ignora o que não for um texto só) e passa `arrival` ao `EventosClient`.

## Decisões

- 01/01/2027: sem discovery, porque o problema e a causa são conhecidos (PM).
- 01/01/2027: a novidade de registro novo entra junto, porque tem a mesma causa e a mesma solução (PM).
- 01/01/2027: promoção e mérito também abrem em foco. A caixa continua sem dizer o que é; quem toca já ia ver o registro na lista (PM).
