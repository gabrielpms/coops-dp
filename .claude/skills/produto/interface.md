# Explorar antes de propor uma interface

O Gabriel pediu, em 01/01/2027, que o PM e o designer explorem mais e melhores soluções **antes** de levar a ele uma proposta de interface. Ele não deve ser a primeira pessoa a notar que a novidade caberia melhor em outro lugar.

## O que os comentários dele mostram

É a nossa leitura de pedidos que ele fez, não uma lista escrita por ele. Atualize quando um novo comentário confirmar, corrigir ou acrescentar algo.

| O que ele pediu | O que aprendemos |
|---|---|
| As sugestões de conteúdo entram na própria lista, com uma tag entre as pílulas, e não em uma área separada | **Encaixar onde a pessoa já olha.** Seção nova é o último recurso. |
| A posição fica no hero do perfil, e o próximo nível aparece ao clicar na tag: o nível atual e o que falta | **O essencial à vista, o detalhe ao tocar.** |
| Os sinais em Time viram ícones pequenos abaixo dos anos, com a explicação ao passar o mouse, e sem discos pesados | **Discreto e alinhado ao que já está na tela.** |
| "No mobile precisamos pensar em uma solução melhor", com um círculo em volta das pílulas empilhadas no hero do perfil | **O celular cheio vem primeiro, e o conjunto conta mais que a peça.** O que informa, o que abre e o que é ação têm formas diferentes. |
| No hero do perfil, gostou do bloco do nível e estranhou "as informações em texto" e o "Mudar" do squad; sugeriu juntar papel e nível "numa mesma coisa" | **O que se lê junto fica na mesma peça, e nada fica solto.** O que se toca tem cara de peça, não de link perdido. |
| "A ideia era usar tags para ser uma visão simplificada"; "Desktop e mobile podem ter visualizações diferentes" | **No hero, poucas tags curtas, lidas num relance.** Juntar tudo em um bloco organizado ainda é mostrar demais: o resto vai para a carta. O computador pode mostrar mais que o celular. |
| O "+ Sugerir" na linha da nota da skill "ficou estranho ali"; entre cinco lugares, escolheu a ação só dentro da skill aberta, com a carta como era | **Carta da lista mostra, carta aberta age.** Não somar uma ação a uma carta que já está cheia. |
| "Tem mais alguma informação relevante que poderia estar aqui?" | **Pensar no conteúdo, não só na forma.** O que mais ajuda a pessoa naquele momento, e o que pode sair? |
| Na análise das iniciativas, antes dos resultados, as categorias que existem e um resumo de cada uma | **Situar antes de detalhar.** Primeiro o que há para ver e o que cada parte concluiu; o resultado vem depois da escolha. |
| Na análise, dar mais contexto para reanalisar o ponto de que a pessoa discorda, e botões de passar de carta que não pareçam estranhos | **A pessoa precisa poder responder à análise.** Resultado do agente não é palavra final. E controle apagado, sumido ou sobre o conteúdo parece defeito. |
| O botão "Discorda? Dê mais contexto" ficou passivo agressivo | **O botão diz a ação, e só.** Sem pergunta, sem supor o que a pessoa sente e sem cobrar: "Adicionar contexto". Vale também para títulos, avisos e resumos. |

## Como explorar

Vale para tudo o que põe algo novo na tela. Em ajuste pequeno, basta o designer considerar uma alternativa e dizer em uma frase por que não a escolheu.

1. **Partir da pessoa.** Quem olha, em que momento, o que ela quer saber ou fazer, e qual informação responde a isso. Liste também o que poderia estar ali e ainda não está no pedido.
2. **Abrir pelo menos três soluções de fato diferentes.** Mudar cor ou posição de um botão não conta: elas diferem em onde a novidade mora, no que aparece de cara ou no gesto que abre o resto. Pelo menos uma não cria nenhuma área nova e usa só peças que já existem.
3. **Ver cada uma na tela real.** Rascunho em HTML dentro da tela atual, com dados plausíveis, em 1280 px e 390 px. O caso cheio e o vazio costumam derrubar uma ideia que parecia boa.
4. **Comparar.** Com as mesmas perguntas para todas: a pessoa encontra sem procurar? O essencial se entende sem clique? A tela fica mais leve ou mais pesada? Serve ao manager e ao IC? Funciona no celular e no teclado? Parece parte da Coops?
5. **Criticar e refinar.** O PM questiona a preferida pela tabela acima e pela necessidade da especificação, e o designer faz pelo menos mais uma rodada. Juntar o melhor de duas soluções vale.
6. **Recomendar uma**, com o motivo e o que se perde em relação às outras.

O designer grava a exploração em `docs/iniciativas/<nome>/opcoes.html`, com as soluções lado a lado, a comparação e a recomendada marcada. O `prototipo.html` mostra só a escolhida, pronta.

## Antes de mostrar ao Gabriel

Se uma resposta for "não", volte à exploração:

- A novidade está onde a pessoa já olha? Se criou uma seção, existe um motivo que se explica em uma frase?
- O que está à vista é só o essencial, e o resto aparece ao tocar?
- Já existia uma peça que faria isso?
- Pensamos em que outra informação seria útil ali, e no que poderia sair?
- Algum comentário anterior dele já respondia a isso?

Leve a proposta **antes do desenvolvimento**: a imagem da recomendada, por que ela, e as outras em uma linha cada, com o link para vê-las. Traga também a informação a mais que vocês consideraram, com a sua opinião. Não entregue a escolha em aberto: ele recebe uma recomendação.

Quando ele comentar uma interface, procure o motivo por trás do pedido, aplique-o ao resto da mesma tela e acrescente o aprendizado à tabela.
