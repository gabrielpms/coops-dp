# Aviso de quem vê a saúde

Status: pronto para merge
Pedido em: 27/12/2026 · Branch: claude/project-thread-180ijs · PR: https://github.com/gabrielpms/coops-dp/pull/174

## Pedido

"Avisar a pessoa quando mudar quem vê a saúde dela." O Gabriel aprovou a sugestão em 27/12/2026.

## Problema e objetivo

Só a pessoa e a liderança direta veem as respostas de saúde. Quando a liderança muda, a pessoa precisa saber, sem ter de abrir o perfil para conferir.

## O que entra

Uma novidade para a pessoa sempre que muda quem vê as respostas dela, por qualquer caminho: liderança criada, editada ou encerrada; pessoa que entra, sai ou muda de squad; liderança que sai do projeto ou ganha conta.

| Situação | Título | Detalhe |
|---|---|---|
| Outra pessoa passa a ver | `<nome>` passou a ver as suas respostas de saúde | Inclui as que você já deu. Mudança feita por `<ator>`. |
| A liderança ainda não tem conta | As suas respostas de saúde ficaram só com você | Mudança feita por `<ator>`. |

A carta abre a tela de saúde da pessoa. Usa o rótulo SAÚDE, a cor `--deck-saude` e o ícone de coração.

## O que fica de fora

- Avisar a liderança de que ela passou a ver.
- Avisar quem já teve mudança antes desta versão.

## Critérios de aceite

1. Quando muda quem vê a saúde, só as pessoas afetadas recebem a novidade, com o nome de quem passou a ver e de quem fez a mudança.
2. Vale para todos os caminhos de "O que entra".
3. Editar nome, cargo ou avatar, ou qualquer mudança em que quem vê continua a mesma pessoa, não avisa.
4. Quem fez a mudança não recebe. Quem entrou no projeto na mesma ação também não.
5. Cada pessoa que passou a ver tem a sua carta, mesmo que deixe de ver antes de a novidade ser lida. Repetir a mesma mudança atualiza a carta, sem criar outra.
6. A novidade nunca traz respostas nem notas de saúde.
7. Se a novidade falhar, a mudança é salva do mesmo jeito.
8. A carta funciona em 1280 px e 390 px, e o toque abre a tela de saúde da pessoa.

## Contrato

- `lib/healthAccess.ts`: `healthViewers(projectId)` devolve quem vê as respostas de cada pessoa com conta, pela mesma regra de `healthAccess`.
- `lib/notifications/healthChange.ts`: `watchHealthAccess(projectId)` guarda a situação antes da mudança e devolve a função que compara e avisa depois. **Toda rota nova que mexa em liderança, squad ou conta deve usá-la.**
- Tipo novo `SAUDE` em `Notification.type`, que já é texto livre: não muda o banco.

## Decisões

- 27/12/2026: depois da rodada 1 do QA, cada mudança tem a sua carta, e a tela passa a dizer "Só você vê" quando a liderança não tem conta (PM).
- 27/12/2026: o nome é o da carta da pessoa no projeto, como já aparece no perfil (PM).
- 27/12/2026: sem protótipo próprio, porque usa a carta de Novidades que já existe (PM).
