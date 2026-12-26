# Refino visual da landing

Status: design
Pedido em: 26/12/2026
Pull request: 

## Pedido

> "eu to pensando que a nossa landing page ainda da para melhorar, eu gostei dos blocos, gostei das interatividaes, mas eu to achando que ta faltando refino de design, to achando meio poluido. Pode fazer um discovery olhando para sites de plataformas de tecnologia e boas práticas e trazer algo qeu seja interativo, mas mais organizado e menos poluido"

## Problema e objetivo

A página conta a história certa, mas mostra coisas demais ao mesmo tempo. O Gabriel quer a mesma história e as mesmas interações com mais calma, hierarquia e acabamento.

**Fica:** os sete blocos, a ordem, uma interação diferente por bloco, a linha do tempo que anda com o mouse em cima ou é arrastada, as cartas largas do Ecossistema, saúde, power ups, brain gym e promoções à vista, e a identidade da Coops (cartas, avatares, lilás, tinta escura).

**Pode mudar:** composição, espaço, quantidade de elementos visíveis, uso de cor, bordas, rotações, sombras, tamanhos de texto, moldura dos palcos, textos de apoio (mais curtos) e o ritmo entre os blocos.

**Por onde começar:** pela abertura ("Pode começar pela hero", Gabriel, 26/12). Ela define as regras visuais, e os outros blocos seguem o que ele aprovar ali.

## Perguntas para o discovery

1. O que, exatamente, faz a página parecer poluída? Medir por bloco: elementos visíveis, cores, tamanhos de texto, bordas, rotações, molduras dentro de molduras.
2. Como páginas de plataformas de tecnologia mostram produto e interação sem poluir?
3. O que dá para tirar sem perder o que o Gabriel gosta?
4. Qual o menor conjunto de regras que deixa todos os blocos organizados?

## Limites

- Nada de número de resultado, depoimento, cliente ou preço: não existem.
- A lista de espera funciona como hoje.
- A página publicada só muda depois de o Gabriel aprovar o protótipo.

## Critérios de aceite da hero

1. A estrutura é a da página no ar: título grande à esquerda, apoio e ação à direita, as cinco pessoas em fila embaixo com cartas acima delas, a do meio maior.
2. Cada pessoa tem **uma** carta, como na hero anterior ao PR 149. Com o mouse em cima, a pessoa e a carta sobem, as outras recuam e o conteúdo da carta troca sozinho pelos registros dela. Ao sair, tudo volta ao começo. Nunca abrem três cartas.
3. Toque e teclado chegam aos mesmos registros. Com movimento reduzido, os registros trocam por ação da pessoa.
4. Em repouso, a cena tem menos cores, tamanhos de texto e enfeites que a de hoje, e cada carta se lê em uma olhada.
5. Em 390 px, as cinco pessoas aparecem, sem rolagem horizontal, com título e ação acima da dobra.

## Critérios de aceite dos outros blocos

A fechar com a hero aprovada.

## Design

Protótipo da hero: [prototipo.html](prototipo.html). Mesma estrutura da página no ar, com uma carta por pessoa.

**O que saiu:** linhas, ícones, bordas, sombras, crachá, pista com ícone, amarelo fixo da Nina, fonte mono e o botão repetido no topo. Em repouso, em 1280 px, a cena de hoje tem 10 bordas, 7 fundos, 8 tamanhos de texto, 6 giros, 7 sombras e 102 palavras. A nova tem 0, 3, 4, 0, 0 e 68.

**Grade:** cinco colunas, com vão de 20 a 44 px. O título ocupa três; o apoio e a ação começam na mesma linha vertical da quarta carta; a primeira e a última carta encostam nas margens. Os rostos entram 18 px no bloco escuro (13% do rosto menor na tela estreita), de propósito, e não rente a ele.

**Decisões, comparadas com e sem:**
- Linhas: fora. A carta logo acima do rosto e o nome dentro dela já fazem a ligação.
- Giro: fora em repouso, porque desalinhava o texto e a margem. A carta escolhida inclina até 2 graus ao subir.
- Ícone: fora. A cor e o nome do tipo bastam, e só aparecem na carta escolhida.

**Usar o que existe:** `Boneco`, `setas` e `semMovimento` (`components/landing/pecas.tsx`), `Topo` (`components/landing/Topo.tsx`, sem o botão enquanto o da hero estiver visível), as pessoas de `components/landing/data.ts` e a tela em `components/landing/Abertura.tsx`. Nenhum componente nem token novo.

**Cores dos registros:** Conversa e Feedback `--deck-saude`, Habilidade `--deck-skills`, Estudo `--deck-brain`, Objetivo `--deck-jornada`, Projeto `--deck-agente`. Conversa e Feedback eram papel; mudaram para a carta escolhida nunca parecer em repouso.

**Comportamento:**
- Mouse: a carta sobe 14 px e o rosto 8 px, com mola de 320 ms; os outros vão a 50%. O registro troca a cada 1,2 s: o texto sai em 180 ms, muda e volta. A carta não muda de tamanho. Uma folga de 80 ms na saída evita piscar entre vizinhos.
- Clique com o mouse: passa ao próximo registro e reinicia a contagem.
- Toque: escolhe e dá uma volta nos registros, depois para (nada anda sozinho por mais de 5 s). Tocar de novo passa ao próximo e encerra a troca automática. Tocar fora volta ao repouso.
- Teclado: o grupo é uma parada do Tab; setas, Home e End escolhem; Enter ou espaço passa o registro; Esc volta. Com teclado, nada troca sozinho.
- Leitor de tela: cada pessoa é um botão com nome e papel, descrito por todos os registros. A troca automática não é anunciada; só a pedida pelo teclado.
- Movimento reduzido: sem transição nem troca automática; clique, toque e Enter passam o registro.
- Até 900 px: cinco rostos lado a lado, levemente sobrepostos, e só a carta da pessoa maior, que é a Nina em repouso. A carta acompanha a escolhida. "Toque para ver mais" ocupa o lugar do tipo e some no primeiro uso.

## Decisões

- 26/12: discovery antes do protótipo, porque o incômodo chegou sem solução definida (PM).
- 26/12: o discovery ([discovery.md](discovery.md)) concluiu que o problema é ênfase demais, não conteúdo demais, e propôs seis regras visuais. Há três direções navegáveis para a hero ([hero-opcoes.html](hero-opcoes.html)); o PM recomenda a C, "A mesa". Espera a escolha do Gabriel, e os outros blocos vêm depois dela (PM).
- 26/12: nenhuma das três direções vale como estava. O Gabriel quer "a estrutura da hero (...) a mesma, só que (...) menos poluído" e, "ao invés de 3 cards abrirem, manter como tava na versão original". A versão original é a hero anterior ao PR 149: uma carta por pessoa, que troca de conteúdo.
