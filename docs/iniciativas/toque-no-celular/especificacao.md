# Toque e leitura no celular

Status: no ar
Pedido em: 01/01/2027 · Branch: claude/project-thread-m2eqbn · PR: https://github.com/gabrielpms/coops-dp/pull/203 · Ajuste da carta do Ecossistema: https://github.com/gabrielpms/coops-dp/pull/205

## Pedido

Atividade "Toque e leitura no celular" da fila: botões com no mínimo 44 px e textos com no mínimo 11 px, como pede o PRD (seção 2, item 9), inclusive o botão da direita que passa da borda nos decks com mais cartas. Gabriel, 01/01/2027: "Implemente os pontos 1 e 2 e ja antecipe todos os pontos que estao coml durante beta". Este é o ponto 1.

Na revisão dos indicadores, o designer apontou que no celular é preciso rolar a carta para ver o progresso e sugeriu resolver isso aqui.

## Problema e objetivo

Quem usa a Coops no celular erra o toque em opções pequenas e força a vista em rótulos de 10 px. A causa é uma só: poucas peças compartilhadas (a opção dos decks, os marcadores, os rótulos em mono) nasceram abaixo do mínimo e se repetem em todas as telas.

- **Necessidade:** acertar o que se toca e ler sem aproximar a tela.
- **Objetivo:** nenhum controle da plataforma abaixo de 44 px nem texto abaixo de 11 px em 390 px.
- **Como saber que deu certo:** a medição automática das telas não acha nada fora do mínimo, e um teste impede que volte.
- **Estratégia:** corrigir na peça compartilhada, e não tela a tela. Não redesenhamos telas.

## O que a medição mostrou

Os roteiros de `e2e/` rodaram em 390 px com um medidor que anota, em cada tela aberta, controles menores que 44 px, textos menores que 11 px e o que passa da borda.

| Peça | Hoje | Onde |
|---|---|---|
| Opção dos decks (`chipStyle`, `removableChip`, `Choices` do Ecossistema) | 38 a 40 px de altura | Quase todos os decks de perguntas e o editor de avatar |
| Marcadores do deck de perguntas (`QuestionDeck`) | 28 × 44 | Todos os decks |
| Botão "Próxima" do deck de perguntas | Passa 22 px da borda | Decks com 5 ou 6 cartas e nome de botão curto |
| Calendário (`DateCalendar`) | Dia 31 × 34, setas 31 × 36, mês e ano 21 de altura | Datas |
| Blocos de progresso do Brain gym (`bg-blk`) | 25 × 30 | Carta de estudo |
| Posições e níveis (`pw-mini`, `pw-seg`, `pw-link`) | 36 a 40 | Deck de posição |
| Avisos (`coops-abtn`, `coops-apill`) | 40 e 42 | Folha de avisos e botão ao lado do Voltar |
| Marca "coops." no cabeçalho | 34 de altura | Todas as telas |
| Nota do manager em Skills | 55 × 36 | Carta de skill |
| Nome da carta que abre o detalhe (Skills, Brain gym, Jornada) | 23 a 24 | Cartas em que o título é o botão |
| Links e anexos da mesa, "Abrir o deck →", "Ver todas as cartas", "Suposições do agente", remover link | 16 a 36 | Iniciativas e Ciclos |
| Carta de baralho decorativa do cadastro | 10 | Cadastro e convite |
| Rótulos em mono de 9,5 a 10,5 px | abaixo de 11 | Fichas dos decks, cartas, selos "NOVA", cabeçalho, avisos |
| "Iniciativas" no hub e "+ Adicionar liderança" no projeto | Passam 6 px da borda | Hub e admin |

## O que entra

1. As peças acima com alvo de 44 px ou mais. O desenho pode continuar menor, desde que a área tocável tenha 44 px e não cubra a vizinha.
2. Textos de 11 px ou mais. Os tamanhos abaixo disso saem da escala de `styles/tokens.css`.
3. O que passa da borda volta para dentro.
4. Em 390 px, a carta de indicador aberta mostra valor, meta e barra sem rolar, também com descrição longa.
5. Um roteiro de `e2e/` que mede as telas em 390 px e falha se algo voltar a ficar pequeno.

## O que fica de fora

- Redesenhar telas ou mudar fluxos.
- Ilustrações: texto dentro de desenho decorativo (`aria-hidden`), na landing e na maquete do primeiro acesso, e as cartas decorativas do cadastro, quando o toque nelas não leva a nada.
- Links no meio de uma frase, como o próprio critério de acessibilidade (WCAG 2.5.8) prevê.

## Riscos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Decks ficam mais altos e "Próxima" sai da tela | Editor de avatar e cartas com muitas opções em 390 × 844 | Diminuir o espaço entre opções, nunca o alvo |
| Conflito com as outras seis entregas abertas ao mesmo tempo | Merge da `main` antes do QA e do PR | Mudar a peça, não quem usa |
| Uma entrega paralela traz texto ou botão pequeno | O roteiro novo falha no PR dela | Usar a peça compartilhada |

## Critérios de aceite

1. Em 390 px, todo controle das telas logadas, do cadastro, da entrada e do convite tem área tocável de 44 × 44 px ou mais, sem uma cobrir a outra. Exceções só as listadas em "Decisões", com o motivo.
2. Nenhum texto de leitura abaixo de 11 px, em 390 e em 1280 px.
3. Nos decks de perguntas, com qualquer número de cartas, "Voltar", marcadores e "Próxima" ficam inteiros dentro da tela em 390 e em 360 px.
4. Nenhuma tela rola para o lado em 390 px, e nenhum botão passa da borda.
5. Em 390 × 844, a carta aberta de indicador com descrição longa mostra valor, meta e barra sem rolar.
6. Em 1280 px as telas continuam iguais, fora o tamanho das peças que mudaram e a carta aberta do Ecossistema, que ganhou a mesma ordem do celular (ver "Decisões").
7. Foco visível, teclado e nomes acessíveis continuam como estavam.
8. O roteiro novo mede as telas principais e falha quando um controle ou texto fica abaixo do mínimo.

## Design

Medidas exatas de cada peça: [design.md](design.md). Não há protótipo, porque não há área nova.

- **Opções dos decks:** 44 de altura e largura mínimas, com o mesmo vão e 2 px a menos de respiro de cada lado. O editor de avatar cresce 4%.
- **Marcadores do deck:** 44 × 44, em linha própria até 680 px. Cabem as 8 cartas do maior deck de hoje.
- **Calendário:** no celular, vira uma faixa de ponta a ponta da carta, com dias de 47 × 44.
- **Blocos do Brain gym:** o desenho não muda. A área tocável vai a 44 de altura até 10 blocos e a 24 com 20.
- **Título que abre a carta:** classe nova `.ds-card-open` em `styles/card.css`, que aumenta a área e deixa o nome no lugar.
- **Carta aberta do Ecossistema:** valor, meta e barra (ou as notas) no topo, junto do título e sem caixa. Abaixo, uma linha com os dados e a descrição inteira. Nada expande: se for longa, a carta rola.
- **Textos:** os tamanhos abaixo de 11 px saem da escala e viram `--fs-11`.
- **Exceções:** blocos do Brain gym em 390 px (− e + têm 44); dias do calendário e marcadores de 8 cartas só abaixo de 390 px (41 × 44).

Existentes: `chipStyle` e `removableChip` (`components/ds/tokens.ts`), `Choices` (`components/ecosystem/parts.tsx`), `QuestionDeck`, `DateCalendar`, `styles/avisos.css`, `EcoFocus`. Nenhum componente novo.

## Decisões

- 01/01/2027: sem discovery e sem área nova. O designer define as medidas e revisa as telas prontas, pela regra do Gabriel de 31/12 (PM).
- 01/01/2027: as peças mudam em todas as larguras, e não só no celular, porque tablets e notebooks também têm toque e uma medida só é mais simples de manter (PM).
- 01/01/2027: exceções aceitas ao critério 1 (PM, por proposta do designer). **Blocos do Brain gym:** 25 px de largura com 10 ou 20 blocos, porque não cabem mais largos na carta; os botões − e +, de 44 px, chegam a qualquer valor. **Abaixo de 390 px**, os dias do calendário e os marcadores de um deck com 8 cartas ficam com 41 × 44.
- 01/01/2027: as abas do painel do cadastro trocam o destaque ao toque, então contam como controle e ganham 44 px (designer).
- 01/01/2027: a segunda medição achou três causas de tela que rola ou carta que passa da borda, corrigidas aqui: nome de projeto longo e sem espaço no hub, balão de informação perto da borda e carta de trás da pilha que se abria para fora da tela (PM).
- 01/01/2027: a ficha que aparece atrás da pilha (`coops-peek`) fica quase toda coberta. Já era assim e não depende do tamanho do texto. Fica como sugestão (designer).
- 01/01/2027: a carta aberta teve quatro caminhos comparados na tela real: caixa antes da descrição, valor no topo com o título, valor antes de tudo e valor dentro da pílula. Ficou o **valor no topo com o título**: lê-se nome, número e meta de uma vez, tudo cabe em 390 × 844 sem rolar e o detalhe vem ao toque, como o Gabriel pediu no perfil e no Brain gym. Vale para os 8 decks e também no computador, porque a peça é a mesma (designer e PM; o Gabriel decide no PR).
- 01/01/2027: em 360 px, os blocos do Brain gym têm de 21 a 22 px de largura, pela mesma razão da exceção acima (PM).
- 01/01/2027: nas abas do painel do cadastro, o alvo tem 44 px e o traço das inativas fica com 30 px, para a ativa continuar se destacando (PM).
- 01/01/2027: Gabriel aprovou o PR 203 e definiu a regra "Nada deve abrir em drop down informações adicionais ou detalhadas devem abrir como demais informaçoes na plataforma". A carta aberta já é onde o detalhe abre, então a "Ficha da carta" e o "Ver tudo" saem, e tudo fica à vista. O designer comparou quatro formas; ficou a linha de dados sob o topo, igual à da entrega aberta, porque no fim os dados sumiriam depois de uma descrição longa. Os outros lugares da plataforma são da iniciativa que padroniza a abertura de detalhes (PM e designer).
