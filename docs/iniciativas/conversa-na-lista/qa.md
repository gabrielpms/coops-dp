# QA · Conversa na lista

## Rodada 2 · 01/01/2027 · APROVADO

O P1 está corrigido nos dois casos, os 7 critérios passam e não há regressão nos fluxos testados. Nenhum problema aberto.

**Base:** tipos sem erro, 883 testes de unidade e build passaram. No build de produção passaram `conversa-na-lista` (41 conferências), `decidir-em-conjunto` e `editar-excluir-iniciativa`.

| O que foi retestado | Resultado | Como foi verificado |
|---|---|---|
| P1, caso 1: voltar sem conexão | Passou | Roteiro: a lista guardada continua na tela |
| P1, caso 2: busca com erro 500 ou conexão caindo, com "Nova iniciativa" aberta | Passou | Roteiro: a página não recarrega, a folha segue aberta com o texto e o número guardado fica |
| Critérios 1, 2, 3, 5, 6 e 7 | Passou | Roteiro, de novo inteiro |
| Critério 4, com a rota nova | Passou | Roteiro: mesa e deck do `/momento`, pelo navegador e pelo botão. Uma busca por volta, sem laço |
| Aba "Encerradas" e "Nova iniciativa" com a busca lenta | Passou | Roteiro: nenhuma das duas se perde |
| Permissões de `GET /api/projects/[id]/initiatives/comments` | Passou | Roteiro, direto na API: sem sessão, 401; IC pedindo outro projeto ou um que não existe, 404; IC e manager do projeto recebem o mesmo, só deste projeto. QA: manager de fora, 404 |
| Criar a partir da lista guardada | Passou | QA: a carta nova entra, os totais passam a ser os da lista nova, e voltar de novo mantém tudo |
| Excluir e voltar | Passou | `editar-excluir-iniciativa`. QA: aviso uma vez só, a carta excluída não volta, e os totais seguem certos nas voltas seguintes |

**Roteiro:** passou a observar a rota dos totais e ganhou as permissões e os dois casos do P1. A prova com defeitos plantados é da rodada 1 e não foi repetida; as conferências do número são as mesmas.

### Não testado

- Os demais roteiros de `e2e/`: rodam no GitHub, no pull request.
- Apagar e voltar pelo botão da tela (só pelo navegador), outros navegadores além do Chromium e leitor de tela real.
- As capturas são da rodada 1: a aparência não mudou.

## Rodada 1 · 01/01/2027 · REPROVADO

Os 7 critérios passam. Reprova por uma regressão: a busca nova da volta, quando falha, tira a pessoa da lista que na `main` continuava na tela (P1). Nenhuma perda de dado gravado nem falha de permissão.

**Base:** tipos sem erro, 880 testes de unidade e build passaram. No build de produção (`next start`, banco descartável) passaram `iniciativas-flow`, `iniciativas-ic`, `iniciativas-acabamento`, `decidir-em-conjunto`, `editar-excluir-iniciativa`, `editar-excluir-bordas`, `iniciativa-como-entrega-telas`, `fechar-o-ciclo` e `novidades`.

**Roteiro novo:** `e2e/conversa-na-lista.mjs`, também incluído na fila `ANEXOS` de `e2e/rodar.mjs`, porque usa a porta do armazenamento falso. Hoje ele **falha em uma conferência, a do P1** ("voltar sem conexão mantém a lista"), que passa na `main`. Prova de que ele pega defeitos: numa cópia sem a busca da volta e contando só a conversa geral, 10 conferências falharam.

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro: "1 comentário"; depois, 5 somando geral, carta na mesa, carta tirada da mesa, caminho pendente e descartado |
| 2 | Passou | Roteiro: a linha só tem "Aberta por". Imagem: "Recuperação de senha" em `lista-1280.png` |
| 3 | Passou | Roteiro: as duas abas |
| 4 | Passou | Roteiro: comentar e voltar pelo navegador e pelo botão, na mesa e no deck do `/momento`; apagar e voltar pelo navegador. QA: recarregar na mesa e voltar, e sair para o hub e voltar. Apagar e voltar pelo botão não foi repetido à parte |
| 5 | Passou | Roteiro: IC e manager veem 5; outra iniciativa e outro projeto não contam; o texto do comentário não está na página |
| 6 | Passou | Roteiro: o nome do link termina em "Aberta por Marina Alves 1 comentário", sem outro alvo na carta; clicar abre a iniciativa |
| 7 | Passou | Roteiro em 1280, 390 e 320 px, com 1.234 comentários, e imagens. Contraste medido: 9,09:1 em andamento e 7,58:1 encerrada |

### A busca ao voltar

| Dúvida | Resultado |
|---|---|
| Repete em laço? | Não. Uma busca por volta; 5 idas e voltas deram 5; chegada direta, nenhuma |
| Fecha "Nova iniciativa" aberta? | Não, se a busca dá certo: segue aberta, com o texto. Se a busca falha, fecha (P1) |
| Perde a aba "Encerradas"? | Não. Quem troca de aba antes de a busca chegar continua nela |
| Atrapalha `?excluida=1`? | Não. O aviso aparece uma vez, com uma busca só, e a carta excluída não volta |

### Problemas

**P1 · Importante · dev-frontend · Falha na busca da volta derruba a lista.** Quando `router.refresh()` não consegue buscar, o Next recarrega a página inteira. Na `main` não havia essa busca.

1. Abra a lista, entre numa iniciativa, fique sem conexão e use o voltar do navegador. Esperado, como na `main`: a lista guardada continua na tela. Obtido: página de erro do navegador.
2. Volte para a lista com a resposta da busca caindo ou dando erro 500 depois de 2,5 s, e abra "Nova iniciativa" nesse meio-tempo. Esperado, como na `main`: ela segue aberta. Obtido: a página recarrega e ela fecha.

Conferir `navigator.onLine` antes da busca resolve só o passo 1. O passo 2 pede que uma falha da busca não recarregue a página.

### Não testado

- Os demais roteiros de `e2e/`: rodam no GitHub, no pull request.
- Se o que foi digitado em "Nova iniciativa" volta como rascunho depois da recarga do P1.
- Outros navegadores além do Chromium e leitor de tela real (o nome foi conferido pela árvore de acessibilidade).
- Acesso de quem é de fora do projeto: não há rota nova, e a checagem da página não mudou.
