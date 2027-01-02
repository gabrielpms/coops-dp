# Avatares animados na plataforma

Status: no ar
Pedido em: 26/12/2026 · Branch: claude/project-thread-o15m0x · PR: https://github.com/gabrielpms/coops-dp/pull/210

## Pedido

Depois de aprovar a hero da landing ("ficou ótimo, adorei a animação dos avatares"), o Gabriel pediu um estudo para levar a mesma animação aos avatares da plataforma quando o mouse passa por cima: olhar, sorriso e leve movimento da cabeça. Sai com um protótipo para ele escolher.

## Problema e objetivo

Na landing as pessoas parecem vivas. Dentro da plataforma o mesmo time vira figura parada, e o que se mexe é a carta inteira.

- **Necessidade:** sentir que as cartas são pessoas, sem atrapalhar quem usa a tela para trabalhar.
- **Objetivo:** decidir onde o avatar reage, quanto reage e onde fica parado.
- **Como saber que deu certo:** o Gabriel escolhe uma opção olhando as telas dele. Depois, no beta, ninguém reclama de distração ou lentidão. A plataforma não mede isso.
- **Estratégia:** o movimento responde a quem a pessoa aponta. Ele não informa nada, e por isso não pode parecer que informa.

## O que o código mostrou

1. **O motor já existe.** `components/avatar/vida.ts`, `expressoes.ts` e `AvatarVivo.tsx` animam a landing com um laço só para a página, que para quando nada se mexe. O desenho já sai em camadas (`avatarCamadas`).
2. **O avatar vivo troca o rosto da pessoa.** Ele ignora os olhos, as sobrancelhas e a boca escolhidos no editor e desenha os da landing. Na plataforma isso mudaria a cara de quem montou o próprio avatar. Parado, o avatar precisa ser idêntico ao de hoje.
3. **O enquadramento é outro.** Na landing o desenho é 1,24 vez maior e o cabelo sai do círculo. Na plataforma ele fica dentro do círculo, com o fundo escolhido pela pessoa, e a coroa por cima.
4. **Já há movimento no hover.** A carta do Time, o banner dos decks, o avatar do cabeçalho e o do perfil já se mexem (`styles/motion.css`, `banner.css`, `profile.css`). Os dois movimentos precisam ser vistos juntos.

## O que entra no estudo

- Três opções de intensidade, comparáveis nas mesmas telas: **discreta**, **quem você aponta** e **o time inteiro**.
- As telas: cabeçalho, cartas do Time, carta de squad (mesa), perfil da pessoa, banner de deck e listas com muita gente.
- Uma recomendação por lugar: onde ajuda e onde atrapalha.
- Celular (sem mouse), teclado, movimento reduzido e o peso em telas cheias.

## O que fica de fora

- As opções 1 e 3 e o "como é hoje": só existem no protótipo.
- Mudar o desenho do avatar ou o editor.

## Riscos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O sorriso parece dizer como a pessoa está. Em Time, uma pessoa com a saúde em baixa sorriria ao lado do sinal de atenção. | O Gabriel lê o sorriso como humor | O gesto é igual para todos, é um "oi", e fica fora de saúde e de exclusão de conta |
| Distrai em telas de trabalho | Movimento longe do mouse chama o olho | Só se mexe quem está sendo apontado |
| Tela cheia fica lenta em celular simples | Quadros perdidos com 40 pessoas | Parado, usa o avatar de hoje; só liga o motor na carta apontada |

## Critérios de aceite do protótipo

1. Abre direto no navegador, e dá para trocar de opção e de tela sem recarregar.
2. Parado, cada avatar é igual ao de hoje, com olhos, sobrancelhas, boca, óculos, peças de cabeça e coroa escolhidos.
3. Mostra rostos difíceis: olhos fechados, óculos escuros, boca de surpresa, barba cheia, chapéu e coroa.
4. Passar o mouse ou focar com Tab em qualquer parte da carta faz a pessoa reagir. Ao sair, ela volta ao rosto de sempre.
5. No celular, a reação acontece ao tocar, sem atrasar a abertura da carta. Nada se mexe sozinho.
6. Com movimento reduzido, nada se mexe. O protótipo tem um controle para ver isso.
7. Uma lista com 40 pessoas permite sentir o peso.
8. Funciona em 1280 px e 390 px.

## Critérios de aceite da construção (opção 2)

1. Em Time, apontar qualquer parte da carta faz só aquela pessoa olhar para o mouse, sorrir e inclinar a cabeça. Ao sair, ela volta ao rosto de sempre. As outras não se mexem.
2. Parado, e depois do gesto, o avatar é o mesmo `avatarSvg` de hoje, com tudo que a pessoa escolheu.
3. Reagem: carta de pessoa em Time, carta do squad, banner do perfil, banner dos decks e o avatar do cabeçalho. Na carta do squad, a mesa olha e sorri quem está mais perto do mouse; no teclado, a primeira pessoa.
4. Ficam parados: listas e escolhas de 28 a 40 px, administração, editor de avatar, cadastro, celebração, o banner do deck de saúde e o do histórico de ciclos (que também lista respostas de saúde), a mesa grande da página do squad, a barra fixa do perfil, e quem tem convite pendente, em qualquer tela.
5. Em Time, o gesto é igual com ou sem sinal de atenção, e o rosto volta ao repouso enquanto se lê o ícone do sinal.
6. Foco por teclado dispara o mesmo gesto. No toque, ele dura 0,8 s, é cancelado na rolagem e não atrasa a abertura da carta.
7. Com movimento reduzido, nenhum rosto se mexe, a carta não salta no hover, e mudar a preferência com a página aberta vale na hora.
8. No perfil, o balanço em laço do círculo (`h06Wave`) sai. Os outros movimentos do banner continuam.
9. Trocar o avatar, filtrar o time, navegar entre telas ou salvar não deixa rosto preso no meio do gesto nem com o desenho antigo.
10. Em repouso não há laço rodando. Com a aba oculta, também não.
11. A landing e os avatares que ficam parados não mudam.

## Design

Protótipo: [`prototipo.html`](prototipo.html). Abre direto, sem rede. Recomendação: **opção 2, quem você aponta**. A 1 quase não se nota ao lado do movimento que a carta já faz, e a 3 mexe rostos longe do mouse enquanto a pessoa lê.

**Onde reage**

| Lugar | Recomendação |
|---|---|
| Cartas de pessoa no Time (150 px) e perfil (168 px) | Reage |
| Carta do squad (38 a 58 px) | Reage: a mesa olha para o mouse e sorri quem está mais perto; no teclado, a referência |
| Banner dos decks (82 px) | Reage, menos no de saúde |
| Avatar do cabeçalho (44 px) | Só quando apontado |
| Listas e escolhas (28 a 40 px) | Parado: o olho anda menos de 1 px |
| Administração (52 px) | Parado: tela de tarefa, e o ícone já se mexe |
| Saúde, excluir ou remover alguém, convite pendente | Parado, pelo tom |

**Comportamento que a imagem não mostra**

- Parado, a tela tem o texto exato de `avatarSvg`. As camadas entram no começo do gesto e saem quando a mola assenta.
- Cada boca sorri a partir da escolhida. Olhos fechados não abrem; neles e nos óculos escuros a cabeça vira mais. Com chapéu, o olho quase não sobe. Na barba cheia, o sorriso fica dentro da abertura. A sobrancelha franzida relaxa. A coroa acompanha a cabeça.
- A inclinação vai para o lado por onde o mouse entrou na carta e não troca no meio.
- Dispara na carta inteira, por mouse ou foco de teclado. No toque, começa no `pointerdown`, dura 0,8 s e é cancelado se o dedo rolar a tela. Ninguém pisca nem se mexe sozinho.
- Em Time, o gesto é igual para todos, com ou sem sinal de atenção. Enquanto o mouse ou o foco está no ícone do sinal, o rosto volta ao repouso.
- Com movimento reduzido, nada se mexe. Hoje, nesse modo, a carta ainda salta 8 px no hover; o protótipo tira esse salto.
- No perfil, a recomendação é tirar o balanço em laço do círculo (`h06Wave`), que briga com o gesto. O protótipo tem a chave para comparar.

**Componentes existentes:** `components/avatar/Avatar.tsx`, `avatarSvg.ts` (`avatarSvg`, `avatarCamadas`), `expressoes.ts` (`alvo`, `pintura`), as molas de `vida.ts`, `PersonCard`, `SquadTableCard`, `AppHeader`, `OpenDeckBanner`.

**Novo:** um avatar que reage com o rosto da própria pessoa. `AvatarVivo` não serve, porque troca as feições e o enquadramento. Ele usa uma escuta de ponteiro para a página e um laço que para em repouso. Nenhum token novo.

**Construção**

- `components/avatar/gesto.ts`: as contas e o desenho em camadas, sem navegador, com testes de unidade. `components/avatar/reage.ts`: o motor. A base dos dois está no protótipo; sai dela tudo que só serve às opções 1 e 3.
- `Avatar` ganha uma forma explícita de reagir, que cada tela liga. O padrão é ficar parado. A área que dispara e o "parado" são marcados no código da tela, nunca deduzidos do texto da carta.
- Uma escuta só para a página, ligada com o primeiro avatar que reage e desligada com o último.

**Medido** (Chromium sem tela; falta conferir em celular de verdade, Safari e Firefox): com 40 pessoas, as três opções ficam em 16,7 ms por quadro. Com o processador 6 vezes mais lento, a mediana é 33 ms nas três, contra 16,7 ms hoje. Em repouso, o laço para.

## Decisões

- 01/01/2027: o estudo traz a atividade para antes, a pedido do Gabriel. (Gabriel)
- 01/01/2027: sem discovery separado. O problema e as perguntas já vieram na atividade, e o protótipo responde a elas. (PM)
- 01/01/2027: recomendação da opção 2. (PM)
- 01/01/2027: opção 2 escolhida ("Apontada aprovada"). (Gabriel)
- 01/01/2027: no perfil, o gesto do rosto entra no lugar do balanço do círculo. Foi proposto ao Gabriel junto com as opções, e ele não pediu para manter. (PM)
- 01/01/2027: convite pendente fica parado em todas as telas, como dito ao Gabriel, e não só na carta de Time. O histórico de ciclos entra na regra da saúde. (PM)
- 01/01/2027: o detalhe do QA na borda de baixo da carta fica como está. A carta já oscilava ali antes, e o acerto é da carta, não do rosto. (PM)
- 02/01/2027: construção aprovada, com merge na main. (Gabriel)
