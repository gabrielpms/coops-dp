# Versão escura da landing

Status: pronto para merge (falta o ok do Gabriel)
Pedido em: 26/12/2026 · Branch: `claude/project-thread-q71ddr` · PR: #172

## Pedido

> "Olha como estao as cores no mobile" (com uma captura da landing recolorida pelo celular)
> "Vamos desenhar uma versao tela escuera nossa"

## Problema e objetivo

Com o modo escuro do Android ligado, o navegador recolore a landing por conta própria: o lilás vira azul forte, as cartas ficam quase pretas e o cabelo preto das pessoas vira cinza. Declarar que a página é só clara (PR 171) não resolveu no aparelho do Gabriel. Quem usa o celular no escuro precisa ver uma Coops desenhada para o escuro, não uma Coops filtrada.

## O que se sabe do filtro

- Na captura: fundo de papel vira preto, `--lilac-300` vira azul-escuro saturado, cor clara de fundo vira a mesma cor bem escura, preto em SVG vira cinza, texto escuro vira claro.
- Um [teste independente](https://www.ctrl.blog/entry/samsung-internet-night-mode.html), antigo, mediu que o Samsung Internet altera fundos, textos, bordas e SVG, escurece imagens em cerca de 30% e não mexe em **canvas** nem em vídeo.
- A [Samsung](https://developer.samsung.com/internet/blog/en/2020/12/15/dark-mode-in-samsung-internet) descreve uma opção, experimental em 2020, que respeita o tema escuro do site quando ele declara `color-scheme: light dark`.
- Não está confirmado: qual navegador e versão o Gabriel usa, se ele informa à página que o modo escuro está ligado (`prefers-color-scheme`) e se deixa em paz uma página escura. Só o aparelho dele responde.

## O que entra

- A landing inteira, os sete blocos, o menu, a barra, o rodapé e a lista de espera, em versão escura.
- Ela entra sozinha quando o aparelho está no escuro. Um botão pequeno no topo troca entre claro e escuro, porque o navegador pode não avisar a página.
- Uma página de teste curta para o Gabriel abrir no celular antes do desenvolvimento.

## O que fica de fora

- A plataforma depois do login: já é escura. Avaliar depois se precisa declarar isso ao navegador.
- Qualquer mudança na versão clara, nos textos, na ordem ou nas interações.

## Critérios de aceite

1. A versão clara continua igual à que está no ar.
2. Na escura, os sete blocos mantêm composição, textos e interações, e continuam se distinguindo pelo fundo: a abertura e o convite são reconhecíveis como o lilás da Coops.
3. As pessoas mantêm pele, cabelo preto e a cor de cada uma. O cabelo não some no fundo escuro.
4. A cor continua significando a mesma coisa: pessoa, item escolhido e pontos da linha do tempo.
5. Texto com contraste de pelo menos 4,5:1 (3:1 a partir de 24 px), e botões e campos distinguíveis do fundo.
6. Nada de fundo claro grande: só a cor da pessoa, a carta escolhida e o botão principal acendem.
7. No bloco 2, as três cartas do Davi ficam agrupadas depois de viradas, por qualquer caminho: uma a uma, pelo botão, com mouse ou toque.
8. Funciona de 320 a 1440 px, com mouse, toque, teclado e movimento reduzido.

## Design

Protótipo: [prototipo.html](prototipo.html). Abre no escuro; o botão de sol e lua troca, e `?tema=claro` abre na clara.

Direção: a mesma mesa, com a luz da sala apagada. O fundo escurece e as pessoas ficam acesas. Só acendem a cor da pessoa, a carta escolhida e o botão principal. Composição, textos, tamanhos e interações são os da clara.

### Paleta

Todas as cores que mudam estão em um bloco de variáveis no topo do protótipo. Na clara, elas apontam para os tokens de hoje. As cores fixas da coluna da direita são novas e só existem no escuro.

| Variável | Onde | Clara | Escura |
|---|---|---|---|
| `--fundo-lilas` | Abertura e convite | `--lilac-300` | `#301C62` |
| `--fundo-papel`, `--fundo-lista` | Pessoas, acompanhamento e lista de espera | `--paper` | `#1C1730` |
| (sem variável) | Problema, produto, barra e rodapé | `--ink-900` | `--ink-900` |
| `--texto` | Títulos e texto | `--ink-900` | `--paper` |
| `--texto-apoio` | Apoio em pessoas, cartas e lista | `--ink-500` | `#C3BCD6` |
| `--texto-lilas` | Apoio no convite | `--ink-900` | `--lilac-100` |
| `--carta` | Carta da abertura | `--paper` | `#4B368F` |
| `--carta-quieta` | Carta das outras pessoas quando há uma escolhida | `--lilac-200` | `#3B2873` |
| `--registro`, `--verso` | Cartas dos blocos 3 e 4, papel virado | `--lilac-200`, `--paper` | `#33295A` |
| `--registro-falta` | Carta que ainda não aconteceu | `--lilac-100` | `#251E41` |
| `--ficha` | Carta do pedido | `--paper` | `#241D40` |
| `--botao`, `--botao-texto` | Botão principal | `--ink-900`, `--paper` | `--lilac-300`, `--ink-900` |
| `--botao-2` | Botão secundário e papéis do convite | `--lilac-200` | `#4B368F` |
| `--opcao` | Respostas da carta do pedido | `--lilac-200` | `#3D3169` |
| `--campo`, `--campo-sobre`, `--campo-dica` | Campos e chips, mouse em cima, texto de exemplo | `--lilac-100`, `--lilac-200`, `--ink-400` | `#33295A`, `#43386F`, `#B3ABC9` |
| `--trilha`, `--trilha-feita` | Linha do tempo | `--lilac-200`, `--ink-900` | `#43386F`, `--lilac-300` |
| `--linha` | Divisórias | tinta a 14% | papel a 16% |
| `--foco-base` | Contorno do teclado | `--ink-900` | `--lilac-300` |

Os três papéis do bloco 2 têm variáveis próprias (`--msg`, `--balao`, `--balao-eu`, `--plan`, `--plan-linha`, `--plan-cel`, `--cad`, `--cad-linha`, `--cad-riscado`): mensagem esverdeada, planilha com o cabeçalho verde de hoje e caderno pardo com pauta. `--seta` é a seta do campo de seleção.

O que acende na cor da pessoa ou do deck sempre usa texto `--ink-900`, nas duas versões.

### Pessoas

O círculo é sempre redondo. Na clara, o cabelo preto passa do círculo em cima; no escuro ele sumiria no fundo, então o desenho é ampliado 1,08 em vez de 1,24, a partir da mesma base, e o cabelo fica dentro. Pele, cabelo, cor e movimento não mudam. Os círculos têm o mesmo tamanho nas duas versões, menos o do Theo na carta do pedido: na clara ele é cortado embaixo pela divisória; no escuro fica um pouco menor (128 px, 112 até 1180 px) e inteiro.

No bloco 3, a pessoa escolhida mantém o anel de papel da clara, que separa o círculo do botão da mesma cor.

### Onde mexer

- `styles/tokens.css`: as variáveis novas. `styles/landing.css`: trocar as cores fixas por elas, sem mudar medidas.
- `components/avatar/expressoes.ts` (`desenhoVivo`): a ampliação lê a variável `--avatar-escala` (1,24 por padrão; 1,08 na landing escura).
- `components/landing/Topo.tsx` e a barra: o botão de troca. `WishlistSheet.tsx`: só as cores.
- `app/layout.tsx`: declarar claro e escuro ao navegador, e aplicar a versão antes da primeira pintura, para a página não piscar na cor errada.

### Comportamento

- Sem escolha salva, segue o aparelho. Com o filtro do navegador ligado, é sempre a escura (ver "Filtro do Samsung Internet"). O botão troca na hora, sem animação, e a escolha fica salva no navegador. No protótipo, o padrão é sempre o escuro.
- O botão tem 44 px e fica ao lado do menu no celular, no fim dos links no computador e na barra que desce. O nome diz o que ele faz: "Usar a versão clara" ou "Usar a versão escura".
- `color-scheme` acompanha a versão, para barra de rolagem e caixas de marcar.

### Filtro do Samsung Internet

O navegador da Samsung, no modo escuro, diz à página que está no claro e recolore tudo o que é pintado por CSS ou SVG. Cor pintada direto em canvas e cor posta por `filter` (`feFlood`) saem intactas, medido no aparelho do Gabriel.

- **Perceber:** a página desenha no canvas uma imagem SVG com um `path` em `#0E0E12` e lê o pixel. Com o filtro, volta `130,130,134`; sem ele, `14,14,18`. Um valor acima de 40 quer dizer filtro ligado. Vale para qualquer navegador e é refeito quando a aba volta a aparecer.
- **Com o filtro ligado:** a landing usa a versão escura e o modo resistente, mesmo com a clara salva, e o botão de sol e lua some, porque a clara seria recolorida. A escolha salva não é apagada.
- **Modo resistente:** as superfícies que o filtro estragaria são pintadas por `feFlood`; o texto e os ícones escuros sobre superfície acesa também. As pessoas são pintadas em canvas, com a mesma animação. Texto claro e fundos `--ink-900` ficam como estão, porque o filtro quase não os muda.
- **Sem o filtro:** nada disso é aplicado. A página é a mesma de antes, inclusive no Samsung Internet no modo claro.
- **Primeira pintura:** só no Samsung Internet, a página espera a resposta por no máximo 150 ms antes de aparecer.

## Decisões

- 26/12: começar pela landing, que é onde o problema apareceu e a única parte clara (PM).
- 26/12: além de seguir o aparelho, ter um botão de troca (PM), porque há navegador que escurece a página sem avisá-la.
- 26/12: protótipo e teste no aparelho antes do desenvolvimento (PM).
- 26/12: `public/teste-escuro.html` é temporária, só para o teste no celular do Gabriel. Sai antes do merge.
- 26/12: o teste mostra a mesma pessoa em SVG, imagem e canvas. Se só o canvas escapar do filtro, os avatares da landing passam a ser pintados nele (PM).
- 27/12: o Gabriel viu o protótipo e pediu círculos redondos ("So os circulos dos avatares que nao tao redondo"). O contorno que acompanhava a cabeça saiu, e o cabelo passou a caber no círculo.
- 27/12: começar o desenvolvimento na branch com o visual do protótipo, porque o Gabriel só apontou os círculos (PM). O merge continua dependendo do ok dele. A forma de pintar os avatares (SVG ou canvas) espera o teste no aparelho e fica isolada em `components/avatar/`.
- 27/12: o Gabriel viu a terceira carta do Davi fora do deck no celular ("Os cards nao tao ficando os 3 agrupados"). O efeito de passar o mouse ficava preso na última carta tocada e a tirava do lugar. O defeito já existe na versão clara no ar e se corrige aqui para as duas.
- 27/12: aprovado pelo QA. Depois do parecer, o círculo do Theo no bloco 5 passou a ser inteiro no escuro, e o caso das cartas no e2e passou a repousar o cursor na última carta (achados 1 e 2 do QA). Achados 3 e 4 já existem no ar e ficam como sugestão.
- 27/12: na captura do Gabriel, a prévia abriu na clara e recolorida: o navegador disse "claro" com o modo escuro ligado. É um comportamento [relatado no Samsung Internet](https://github.com/mdn/browser-compat-data/issues/17408), sem opção para o site desligar. Sem escolha salva, ele passa a abrir na escura (PM). Custo: quem usa esse navegador no modo claro também vê a escura, até tocar no botão.
- 27/12: outro time [relata](https://github.com/stanjhae/3d-playground/pull/583) que canvas não é recolorido. O teste no aparelho ganhou seis formas de pintar o lilás, para decidir como desenhar pessoas e botões.
- 27/12: medido na captura do Gabriel (SamsungBrowser 31.0, que diz não estar no escuro). O filtro também recolore a página escura: `#301C62` vira `#0A003C`, `#B7A6FF` vira `#170760`, `#F3D36B` vira `#3B1C00`, preto em SVG vira `#828186`. Só a cor pintada direto em canvas saiu intacta (`#B6A6FF`). SVG como imagem ou copiado para o canvas também é recolorido.
- 27/12: segundo teste em `public/teste-escuro.html`. A é CSS comum; B pinta superfícies em canvas e escurece o texto com `filter`; C usa só filtros CSS (`feFlood`). As pessoas são desenhadas forma por forma em canvas nas três. No modo escuro forçado do Chromium, A quebra e B e C resistem. O teste também vê se a página consegue perceber o filtro sozinha.
- 27/12: na captura do Teste 2, B e C saíram com as cores certas e a página percebeu o filtro. Adotado o jeito C (filtros CSS) para superfícies e texto, que segue as variáveis e os estados de hoje sem criar elementos, e canvas para as pessoas. Cai a regra de abrir na escura só pelo nome do navegador (PM).
- 27/12: com o filtro ligado, o botão de troca some (PM), porque a versão clara voltaria a sair com as cores erradas.
