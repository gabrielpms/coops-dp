# QA: hero do perfil

## Rodada 2 · 01/01/2027 · APROVADO

Commit `5bb79e3`, em modo produção. Conferido só o que mudou desde `bc2dff4`; os outros critérios valem pela rodada 1. Os 12 passam. **O merge espera o GitHub ficar verde:** o roteiro `avatares-reagem` falhou de novo, por um defeito do próprio roteiro.

| O que | Resultado | Como foi conferido |
| --- | --- | --- |
| Problema 1, champion de outro squad (critério 3) | Resolvido | Pessoa no squad da frente, mudada para outro pelo lápis, sem squad e de volta. Fora do squad, a pessoa vê a mesma carta sem link, seta nem foco, e tocar não sai da página. De volta, abre. O manager abre sempre. Imagem em 390 px conferida |
| Problema 4, nome sem espaço (critério 8) | Resolvido | 25 e 120 letras, com e sem posição, em 360, 390 e 1280 px, como manager e pessoa: a carta não rola para o lado |
| `hero-do-perfil` | Passou | 184 checagens, sem erro no console |
| `avatares-reagem` | Passou 5 de 5 aqui, **falhou no GitHub** | Problema 6 |
| Diff desde `bc2dff4` | Sem achados | Só a carta, o CSS, os roteiros e a especificação. `canOpen` segue a mesma regra de `loadSquadPage` e vem do servidor |

### Problema novo

**Importante, antes do merge**

6. **`avatares-reagem` para no meio no GitHub.** Responsável: `dev-frontend`, no roteiro.
   - Obtido: `response.text: Protocol error (Network.getResponseBody): No data found for resource with given identifier`, na linha 73. O roteiro morre ali e não chega ao resto. Não é erro da plataforma.
   - Causa: a checagem nova lê o corpo da resposta RSC pelo navegador, que às vezes já o descartou.
   - Sugestão: ler o corpo sem depender do navegador, com `page.route` e `route.fetch()`, ou com um `fetch` da página com o cabeçalho `RSC: 1`.
   - **A verificação não ficou frouxa:** ainda exige que o servidor mande o avatar novo no primeiro pedido, que ele apareça com o mouse em cima e que continue reagindo. Só deixou de exigir que um único `router.refresh()` direto baste, o que a plataforma não usa sozinho.

Seguem abertos, sem reprovar, os detalhes 3 e 5 da rodada 1. Não foram repetidos os demais itens, a pedido do PM.

## Rodada 1 · 01/01/2027 · REPROVADO

Commit `bc2dff4` (PR 200), em modo produção (`next build` e `next start`), com banco descartável. Um problema segura: a pessoa que é champion de uma frente de outro squad toca na carta e cai no hub, sem aviso. O resto passou.

### Critérios

| # | Resultado | Como foi conferido |
| --- | --- | --- |
| 1 | Passou | 360, 390, 768, 901, 1024 e 1280 px, como manager, própria pessoa e manager no próprio perfil. Em 390: 444 px para o manager e 438 para a pessoa. Duas linhas até 900 px, uma de 901 em diante, sem rolagem lateral |
| 2 | Passou | Todos os estados da tag e da carta, em texto e nas imagens |
| 3 | **Falhou em um caso** | Zero, uma e duas frentes, progresso mudado, champion trocado, frente encerrada ou removida e squad excluído: certos. Falha o toque da pessoa que não está no squad da frente (problema 1) |
| 4 | Passou | Colocar, mudar, tirar, dois squads, teclado, clique duplo e toque fora. O foco volta sempre ao botão. IC na API: 403 |
| 5 | Passou | Sem data, 1º mês, meses, anos e 29/02. Nenhum tempo de Coops |
| 6 | Passou | Abaixo, em "Data de entrada" |
| 7 | Passou | 401, 403 (IC, também no próprio perfil), 404 (manager de fora, pessoa de outro projeto, removida) e 403 (manager em si, também ao tirar). Nada foi gravado |
| 8 | Passou | Frases de 80 caracteres em nome, cargo, skill, squad e frente, e 40 no nível, nas seis larguras: cortam na tag e aparecem inteiras na carta. Sem nenhum espaço no nome, ver problema 4 |
| 9 | Passou | Foco preso na carta, Esc, toque fora, uma janela por vez, 44 px, 11 px. Com movimento reduzido, nenhuma animação roda |
| 10 | Passou | 486 respostas cruas (HTML, RSC, pré-carga e API, sem seguir redirecionamento), lidas por outro IC, manager de fora e sem sessão: nenhum nome, texto ou id de posição ou nível. A mesma busca acha os nomes no perfil da própria pessoa |
| 11 | Passou | Roteiro e imagens, com textos curtos e longos |
| 12 | Passou | Power up adicionado e removido pela tela, com champion junto. Cadastro com data pela tela. Roteiros do GitHub, com a ressalva do problema 2 |

### Data de entrada

- **Fusos:** navegador em Tóquio, Los Angeles e São Paulo, às 23h20 de Brasília, quando em UTC e em Tóquio já era o dia seguinte. Hoje pode, amanhã não, e o dia escolhido é o que aparece e o que está no banco. Sem erro no console.
- **API:** recusa 29/02 de ano comum, 31/04, amanhã, formato errado, vazio e data antes de 1950. Aceita hoje e 29/02/2024.
- **Falhas:** resposta lenta, Esc durante a gravação, erro 500 ao tirar, sem rede e nova tentativa: tela e banco iguais. Folha aberta de quem já saiu do projeto: "Pessoa não encontrada neste projeto.".
- **Dois managers:** vale a última gravação; 20 ao mesmo tempo, todas 200.
- **Dados da pessoa:** o JSON baixado traz data, posição e nível. A exclusão que guarda registros limpa os três, a skill e o champion.

### Problemas

**Bloqueia**

1. **Champion de outro squad: a pessoa toca na carta e cai no hub.** Responsável: PM, para decidir a regra; depois, `dev-backend` ou `dev-frontend`.
   - Passos: Marina está em Pagamentos e é champion de "Checkout em um passo". O manager usa o lápis e a muda para Cadastro. Marina abre o próprio perfil e toca na carta "CHAMPION · PAGAMENTOS".
   - Esperado: abrir a frente (critério 3; o nome lido da carta termina em "Abrir a frente"). Obtido: `/hub`, sem explicação. O manager abre normalmente.
   - Causa: `placeInSquad` tira a pessoa do squad e mantém `championPersonId`; `loadSquadPage` manda para o hub o IC que não é do squad.
   - Já acontece na `main`, com a caixa antiga do hero: não é regressão. Pesa mais agora porque o critério promete o toque, e o lápis leva a esse estado.
   - Saídas possíveis: a pessoa deixar de ser champion ao sair do squad; o champion poder abrir as frentes; ou a carta não ser link para ela.

**Importante**

2. **O GitHub está vermelho neste commit.** Typecheck, testes, build e duas das três partes dos roteiros passaram. Na parte 1, falhou só `avatares-reagem`: "avatar novo com o mouse em cima: aparece; no desenho novo". A mudança não toca no avatar nem no roteiro, e ele passou 4 de 4 aqui. Causa provável, sem confirmação: o roteiro atualiza a página com `window.next.router.refresh()`, sem o reforço que `useCoopsRouter` tem para o React mostrar a página nova. Rodar de novo antes do merge. Responsável: `dev-frontend`, no roteiro.

**Detalhes**

3. **Ano errado no calendário antes de 1987.** O calendário oferece 41 anos no seletor. Com a data salva em 10/06/1986, ou voltando pelas setas, o mês é o certo, mas o seletor mostra 1987. A API aceita desde 1950. Já era assim no cadastro. Responsável: `dev-frontend`.
4. **Primeiro nome enorme sem espaço faz a carta do papel rolar para o lado.** Em 390 px, 25 letras "W" passam 5 px e 80 passam 694; "Maximilianofernandes" cabe. O texto que passa é "Só … e os managers do projeto veem" (`.pn-see`, sem `overflow-wrap`). O título "Decks de …", abaixo, já tem o mesmo problema na `main`. Responsável: `dev-frontend`.
5. **O cadastro de pessoa pela API aceita data futura e 31/02.** A tela não deixa, e a nova rota recusa. Já era assim na `main`. Responsável: `dev-backend`.

### `time-flow`

Seis rodadas seguidas aqui e a do GitHub, todas certas. O "erro de página" não apareceu e segue sem causa conhecida.

### O que não foi testado

- Safari, Firefox, aparelho físico e leitor de tela de verdade.
- Deploy na Vercel e banco de produção. O schema só acrescenta duas colunas opcionais, índices e vínculos.
- A suíte inteira aqui: valeu a do GitHub. Rodaram aqui `hero-do-perfil`, `pessoa-posicao-acesso`, `dados-da-pessoa`, `time-flow` e `avatares-reagem`.

### Atritos de uso

- Quem está em dois squads e usa o lápis fica em um só. A folha avisa, mas só o primeiro vem marcado.
- Fechar a folha da data enquanto ela salva não cancela: a data é gravada e a tag muda depois.
