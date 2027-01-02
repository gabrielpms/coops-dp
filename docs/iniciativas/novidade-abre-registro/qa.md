# QA: a novidade abre o registro certo

## Rodada 1 · 01/01/2027 · REPROVADO

O fluxo pedido funciona para IC e manager, em 1280 e 390 px. Reprova por dois pontos pequenos de corrigir: um endereço inventado abre a tela de erro (critério 9) e a página fica sem rolagem quando a pessoa abre um novo registro antes de a novidade terminar de chegar.

Ambiente: build de produção da branch, banco descartável. Roteiros: `novidade-abre-registro` e `novidades`, sem falha e sem erro no console. O restante é teste exploratório próprio, com Playwright e imagens conferidas.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro e exploração: IC e manager, 1280 e 390 px; registro curto, longo, com título longo e comentário de 480 letras sem espaço |
| 2 | Passou | Três novos; seis comentários simultâneos de dois managers (seis selos); novidade lida e depois outro comentário (só o segundo com selo); manager não vê selo no comentário de outro manager |
| 3 | Passou | Abre do começo, sem selo, com o foco na carta |
| 4 | Passou | Filtro de outro tipo salvo: abre, a carta está na lista e o filtro salvo volta ao recarregar |
| 5 | Passou | Arquivado antes, e também arquivado depois da chegada: abre, e fecha em "Arquivados" |
| 6 | Passou | X, Esc e toque fora; recarregar não abre; a mesma novidade abre de novo. Ver o problema 3, sobre o Voltar do navegador |
| 7 | Passou | Outra novidade, já em Registros |
| 8 | Passou | Resposta de `/api/notifications` com promoção e mérito: sem tipo, título nem identificador do registro |
| 9 | **Falhou** | De outra pessoa, de outro perfil, inexistente, vazia, repetida (`a&novidade=b`), com marcação HTML e com 3.000 letras: lista normal. Com `%00`: tela de erro (problema 1). Sem sessão, IC de outro perfil e manager de outro projeto: nada é revelado |
| 10 | Passou | Pelo perfil, a lista abre no filtro salvo |
| 11 | Passou | Foco no comentário novo, com anel visível pelo teclado; "NOVO" é texto e vem antes do nome; Tab e Shift+Tab presos na carta; com movimento reduzido, nenhuma animação corre, inclusive na promoção. Sem leitor de tela real |

### Problemas

1. **Importante · `dev-backend` · endereço inventado abre a tela de erro.** Abrir `/p/<projeto>/pessoas/<pessoa>/eventos?novidade=%00`. Esperado: lista normal (critério 9). Obtido: "Não deu para abrir esta tela". Causa provável: o PostgreSQL recusa o caractere nulo na consulta de `arrivalOf`. Nada é revelado, e ninguém chega a esse endereço pela plataforma. `%00` no lugar da pessoa abre "Página não encontrada", sem esse erro.
2. **Importante · `dev-frontend` · a página fica sem rolagem.** Em Registros, com rede lenta (reproduzido com 1,5 s, 2,5 s e 4,5 s de atraso na resposta): tocar em uma novidade, tocar em "+ Registro" antes de ela chegar e, com o registro aberto por cima, apertar Esc. Esperado: fecha só a carta do registro, e o deck continua. Obtido: fecham os dois, e a página não rola mais até recarregar (`body` fica com `overflow: hidden`, sem nenhuma janela aberta). Fechando pelo X, o deck continua aberto. O rascunho do novo registro não se perde. Causa provável: `BottomSheet` e `FocusCard` guardam e devolvem o `overflow` um do outro, e os dois ouvem o Esc.
3. **Detalhe · `dev-frontend` ou PM · Voltar do navegador reabre o registro já fechado.** Tocar na novidade, fechar a carta, ir ao perfil pelo link e usar o Voltar: o registro abre de novo, com o selo. O mesmo ao tocar em uma segunda novidade dentro de Registros, fechar e voltar. O critério 6 só fala em recarregar. Decidir se é o desejado.

### Outras telas que usam `FocusCard` e `trapTab`

Skills (carta em foco) e folha de Novidades: o Tab não sai, e o foco volta a quem abriu. O botão de Novidades não é alcançável por clique com um deck de novo registro aberto; o encontro dos dois só acontece no caso do problema 2.

### Observações

- Depois de arquivar pela carta, o foco do teclado vai para o começo da página, porque a carta sai da lista. O trecho que arquiva não mudou nesta entrega; não comparei com a `main`.

### Não testado

- Leitor de tela real, Safari e Firefox, aparelho físico.
- Carta em foco de Entregas, Jornada e Brain gym: o teste não chegou a abri-las.
- Tipos, build, testes de unidade e os demais roteiros: não rodei aqui, por orientação do PM (rodam à parte).

## Rodada 2 · 01/01/2027 · APROVADO

Código: 91b893d, já junto da main. Os três problemas da rodada 1 estão corrigidos, e os 11 critérios passam. Os critérios 1 a 8, 10 e 11 foram refeitos pelo roteiro `novidade-abre-registro`; o 9, pelo roteiro e por teste próprio.

| Reteste | Resultado | Como foi verificado |
|---|---|---|
| Problema 1, critério 9 | Passou | Dez endereços, entre eles `%00`, identificador válido seguido de `%00`, `%E0%A4%A`, marcação HTML, 3.000 letras, repetido e novidade de outra pessoa: lista normal |
| Problema 2 | Passou | Resposta atrasada em 4 s, na escolha do tipo e no deck de feedback; 1280, 390 px e movimento reduzido; Esc e X. O deck fecha, só o registro fica, o foco volta à carta e a página destrava. O rascunho está lá ao reabrir e ao recarregar, inclusive o digitado no instante da troca |
| Problema 3 | Passou | Voltar não reabre: depois de ir ao perfil, depois de uma segunda novidade e com Avançar. Tocar de novo na mesma novidade reabre, com o selo |
| `?novo=1` e `?novo=checkin` | Passou | Abrem o deck, limpam o endereço e a página rola ao fechar. Pela etiqueta do ano no perfil também. Para o IC, `novo=1` abre o feedback e `novo=checkin` não abre nada |

Roteiros, ao mesmo tempo: `novidade-abre-registro` e `jornada-vazia`, sem falha e sem erro no console.

Não testado: o mesmo da rodada 1. Em 390 px, a rolagem foi conferida pela trava da página, sem arrastar. `novidades` não rodou aqui nesta rodada; roda no GitHub.
