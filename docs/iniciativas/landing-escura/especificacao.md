# Versão escura da landing

Status: design
Pedido em: 26/12/2026 · Branch: `claude/project-thread-q71ddr` · PR:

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
7. Funciona de 320 a 1440 px, com mouse, toque, teclado e movimento reduzido.

## Design

Direção: a mesma mesa, com a luz da sala apagada. O fundo escurece e as pessoas ficam acesas, então são elas e a carta escolhida que trazem a cor.

O que o protótipo precisa mostrar: a página inteira navegável, abrindo no escuro, com o botão que volta para a clara, em 1280 e 390 px.

## Decisões

- 26/12: começar pela landing, que é onde o problema apareceu e a única parte clara (PM).
- 26/12: além de seguir o aparelho, ter um botão de troca (PM), porque há navegador que escurece a página sem avisá-la.
- 26/12: protótipo e teste no aparelho antes do desenvolvimento (PM).
