# Avatares animados na plataforma

Status: design
Pedido em: 26/12/2026 · Branch: claude/project-thread-o15m0x · PR: (estudo, ainda sem código do app)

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

- Mudar o código do app. A construção começa depois da escolha do Gabriel.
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

## Design

Protótipo: `prototipo.html` (em elaboração).

## Decisões

- 01/01/2027: o estudo traz a atividade para antes, a pedido do Gabriel. (Gabriel)
- 01/01/2027: sem discovery separado. O problema e as perguntas já vieram na atividade, e o protótipo responde a elas. (PM)
