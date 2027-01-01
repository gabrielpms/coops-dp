# QA: Toque e leitura no celular

## Rodada 4 · 01/01/2027 · APROVADO

Os dois problemas da rodada 3 estão resolvidos em `0d18c89`. Conferi só a troca de carta e o foco, como manager e como IC, em 390 × 844 e 1280 × 900, sempre com a carta rolada até o fim antes de trocar.

| Ponto | Resultado | Como foi verificado |
|---|---|---|
| A carta seguinte abre do topo | Passou | "Próxima" e "Anterior" por clique, "Próxima" por Enter e as setas do teclado: rolagem em 0, com título, valor e meta à vista |
| O foco fica na carta | Passou | Com o foco em "Fechar", a seta leva o foco para a carta, e não para o corpo da página. Com o foco em "Próxima" ou "Anterior", ele continua no botão. Esc fecha e devolve o foco à carta da lista |
| Page Down em seguida | Passou | Rola a carta depois de cada uma dessas trocas |

Problemas: nenhum novo. Não testado: 360 px nesta rodada, aparelho real, Safari e a fala do leitor de tela. Não repeti os roteiros, tipos e `npm test` que o PM rodou neste código.

## Rodada 3 · 01/01/2027 · REPROVADO

Carta aberta do Ecossistema sem dropdown, em `509a2c1`. A forma nova está certa, mas passar de carta depois de rolar abre a seguinte no fim do texto, sem título, valor nem meta à vista (critério 5).

Conferi 17 cartas nos 8 decks, como manager e como IC, em 360 × 800, 390 × 844 e 1280 × 900. Rodei também `editar-excluir-bordas`, `fechar-o-ciclo` e `landing-flow`, que passaram. Typecheck, `npm test`, build, `ecossistema-flow`, `iniciativas-acabamento` e `toque-no-celular` são do PM; não repeti.

| Ponto | Resultado | Como foi verificado |
|---|---|---|
| Nada se perdeu da ficha | Passou | Tipo, frequência, status, fonte, impacto, confiança e adoção estão na pílula; métrica, melhora, produto e ciclo, na linha. Funcionalidade sem adoção e carta sem nível ficam só com a primeira pílula; antes a ficha também não trazia essas linhas. Experimento sem métrica diz "Sem métrica definida"; ciclo passado aparece como "Q3 2026" |
| Nada expande | Passou | Nenhum `details`, `summary` ou `aria-expanded` na carta |
| Descrição de 2000 caracteres | Passou | Texto inteiro, sem corte. Seta para baixo, Page Down e End rolam logo ao abrir, e o fim do texto fica acima do rodapé |
| Valor, meta e barra sem rolar | **Falhou ao passar de carta** | Ao abrir pela lista, valor e dados ficam à vista nas três larguras, também com título de 4 linhas. Ao passar de uma carta rolada, não (problema 1) |
| Nomes longos | Passou | Produto e métrica sem espaços quebram dentro da carta. Nada passa da borda, fica coberto ou abaixo do mínimo |
| Passar carta | **Falhou** | A carta troca, e o contador também, mas a rolagem fica onde estava |

### Problemas

1. **Importante (critério 5) · `dev-frontend` · A carta seguinte abre no fim.** Abrir um indicador com descrição longa, rolar até o fim e tocar em "Próxima" ou apertar →. Esperado: a carta seguinte abre do topo. Obtido: abre no fim do texto, com título, valor e meta escondidos, em 360, 390 e 1280 px. Falta voltar a rolagem da carta a 0 quando `card.id` muda (`EcoFocus.tsx`). O código da `main` também não volta ao topo, mas lá a descrição recolhida quase não deixa a carta rolar.
2. **Detalhe, vem da rodada 2 · `dev-frontend` · O foco sai da carta ao trocar com a seta.** Com o foco em "Fechar", → leva o foco ao corpo da página. Agora pesa mais: Page Down e seta para baixo deixam de rolar a carta até o próximo Tab. Dá para resolver junto com o 1, devolvendo o foco à carta.

### Não testado

- Aparelho real, Safari e a fala do leitor de tela.
- Os roteiros que o PM já tinha rodado neste commit.

## Rodada 2 · 01/01/2027 · APROVADO

Os 8 critérios passaram em `7e357d0`. O commit precisa levar também `e2e/iniciativas-acabamento.mjs`, ajustado nesta rodada: sem ele, a conferência do GitHub falha.

Base: `npm test` com 883 testes passando, rodado de novo; `typecheck` e build não repeti, são os do PM. `JUNTOS=4 node e2e/rodar.mjs`: 40 de 41 roteiros passaram. O `iniciativas-acabamento` falhou, e falhou de novo sozinho, porque esperava que a carta aberta do Ecossistema rolasse, e agora ela cabe inteira. O roteiro passou a tocar em "Ver tudo" antes de rolar e, sozinho, passou: nada aparece por cima do topo fixo.

| Ponto | Resultado | Como foi verificado |
|---|---|---|
| "Editar" do impacto | Passou | Todos os pontos de 44 × 44 respondem em 360, 390 e 1280 px. Um clique a 2 px da borda de baixo, o ponto que falhou, abre a edição |
| Carta nova: conteúdo | Passou | 15 cartas nos 8 decks, como manager e como IC, em 360, 390 e 1280 px: valor longo, sem direção, meta atingida, sem meta, sem descrição, nome sem espaços e dimensão com alvo batido. Valor, meta e barra sempre à vista sem rolar. Só o manager vê "Editar carta" e a dica de direção |
| Carta nova: toque | Passou | Fechada, com o texto aberto e com a ficha aberta: nada abaixo de 44 px ou 11 px, nenhum alvo coberto, nada passa da borda. A ficha aberta aparece inteira acima do rodapé |
| Carta nova: teclado e leitor de tela | Passou, com um detalhe | Tab percorre Fechar, Ver tudo, Ficha, Anterior, Próxima e Editar com contorno de 3 px e não sai da carta. Enter e Espaço abrem e fecham a ficha. Setas passam as cartas. Esc fecha e o foco volta à carta. Título, botões e "VALOR DE HOJE" têm nome na árvore de acessibilidade |
| Abas do cadastro | Passou, com um detalhe | Alvo de 44 px. Traço ativo e inativo: 70 e 30 px em 390, 44 e 30 em 360, 234 e 45 em 1280 |
| Total de comentários em Iniciativas | Passou | "2 comentários" em 12 px, como manager e como IC, nas três larguras, sem nada pequeno nem coberto |

### Problemas

1. **Detalhe · `dev-frontend` · O foco sai da carta ao trocar com a seta.** Abrir um indicador, levar o foco até "Ficha da carta" e apertar →. Esperado: o foco continua na carta aberta. Obtido: vai para o corpo da página. O Tab seguinte volta para "Fechar" e as setas seguem funcionando. Com o foco em "Próxima", não acontece. Na `main`, pelo código, já valia para "Fechar"; a ficha e "Ver tudo" abrem mais dois caminhos.
2. **Detalhe · `designer` · Abas do cadastro em 360 px.** A ativa tem 44 px e as outras 30: dá para distinguir, mas menos que em 390.

Da rodada 1, estão resolvidos os problemas 1, 2 e 3. O 4 (o roteiro não vê alvo coberto e não abre algumas telas) continua como sugestão.

Já era assim na `main`: em 360 px, "Próxima" cai sozinha para a segunda linha do rodapé da carta.

### Não testado

- Aparelho real, Safari e leitor de tela: conferi os nomes, não a fala.
- Rodada completa depois do ajuste no roteiro: repeti só ele.
- As telas da rodada 1 que não mudaram foram conferidas agora só pelos roteiros.
- Deck de 8 cartas em 360 px e análise com resultado em 360 px.

## Rodada 1 · 01/01/2027 · REPROVADO

Um critério falha, em um botão só: "Editar" do impacto, na entrega aberta. O texto de baixo cobre 5 px dele e sobram 39 dos 44 px. A correção é de uma linha. O resto passou, sem regressão.

Base: `npm run typecheck` sem erros; `npm test` com 880 testes passando; `JUNTOS=4 node e2e/rodar.mjs` com os 40 roteiros passando, sem repetir nenhum. O build não foi refeito: usei o que já estava na porta 3000.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | **Falhou** | Medidor em 390 px nas telas, no convite, nas perguntas de saúde e nos decks: todo controle tem caixa de 44, fora os blocos do Brain gym (exceção aceita). Com `elementFromPoint` no centro e a 2 px de cada borda, títulos-botão, blocos, linhas do deck de posição, traços, calendário e editor de avatar não se cobrem. Só falha o "Editar" do impacto (problema 1) |
| 2 | Passou | Nenhum texto abaixo de 11 px em 390, 360 e 1280 px |
| 3 | Passou | "Voltar", marcadores e "Próxima" dentro da tela em 390 e 360 px, em decks de 3 a 7 cartas. Nenhum deck de 8 cartas foi aberto |
| 4 | Passou | Nenhuma rolagem lateral nem botão fora da borda em 390 e 360 px. O balão de informação cabe de 360 a 1280 px, no perfil e no Time |
| 5 | Passou | Conferido pelo roteiro novo, com descrição de 900 caracteres, em indicador e em dimensão |
| 6 | Passou | 16 telas em 1280 px comparadas com a `main` rodando ao lado, 8 delas olhando as imagens. A página cresce até 5 px, pelo cabeçalho e pelas peças que mudaram |
| 7 | Passou | Nas mesmas 16 telas, os controles têm os mesmos nomes, estados e ordem de tabulação da `main`. Contorno de 3 px em opções, calendário, blocos, posição e títulos. Enter marca o bloco, o foco fica nele e o progresso continua depois de recarregar. Enter abre a carta pelo título e Esc fecha o balão |
| 8 | Passou | Cópia temporária do roteiro com CSS injetado. Sem CSS, passa. Falha com opção de 40 px (13 falhas), marcador de 28 px (36), selo de 10 px (2) e "Próxima" fora da borda (39) |

### Problemas

1. **Importante (critério 1) · `dev-frontend` · "Editar" do impacto tem 39 px tocáveis.** Entrar como a própria pessoa, abrir Entregas, abrir uma entrega com impacto preenchido e tocar nos 5 px de baixo do "Editar". Esperado: abre a edição. Obtido: o toque cai no texto do impacto. A margem de `-10px`, que veio do `design.md`, põe o texto por cima do botão. Com `position: 'relative'` no botão, a medição sobe para 44 (`EntregasClient.tsx`, linha 109). Acontece também em 1280 px.
2. **Detalhe · `designer` · Abas do painel do cadastro.** Com 44 px no mínimo por aba, o traço da aba ativa encolheu: de 120 para 70 px em 390 e de 105 para 44 em 360, onde fica do tamanho dos outros. Só a cor marca a aba ativa.
3. **Detalhe · PM · Blocos do Brain gym em 360 px.** Medem 22 px de largura na lista e 21 na carta aberta, abaixo dos 24 do próprio roteiro. A exceção em "Decisões" fala em 25 px, que é a medida de 390. Os botões − e + têm 44. Falta registrar a medida de 360.
4. **Detalhe · `dev-frontend` · O roteiro novo não vê um alvo coberto.** Ele lê a caixa do elemento, por isso não acusou o problema 1. Também não abre convite, momento, perguntas de saúde, nem os decks de estudo, jornada, evento, power up, squad, iniciativa e projeto. Nesta rodada, as cartas abertas nessas telas passaram na conferência manual.

Já era assim na `main`: no cadastro em 360 px, os traços das abas passam por cima da última linha do texto.

### Escopo

Diff completo contra a `origin/main`: só tamanhos, textos, estilos, documentos e roteiros. Nada em `prisma/`, API, `lib/` ou dependências. A mudança em `e2e/sugerir-conteudo.mjs` só passa a medir o desenho do bloco, que agora é um `<span>`.

### Não testado

- Aparelho real, Safari e leitor de tela: só Chromium com tela simulada.
- Deck de 8 cartas em 360 px, com marcadores de 41 px.
- Deck de projeto depois da carta 5 de 7 e deck de jornada depois da carta 3 de 5, porque meu roteiro não preencheu a resposta obrigatória. Em 360 px, produto, power up, squad, iniciativa, estudo, jornada e evento só em uma carta cada.
- Tela de análise com resultado: sem análise pronta, ela volta para a mesa.
- Permissões direto na API: nenhuma rota mudou; os roteiros de permissão passaram.
