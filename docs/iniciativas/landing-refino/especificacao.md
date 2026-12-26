# Refino visual da landing

Status: desenvolvimento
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

1. Os seis blocos continuam na mesma ordem, com o mesmo conteúdo essencial e a mesma interação de cada um. A linha do tempo anda sozinha com o mouse em cima e também é arrastada; os decks do Ecossistema continuam largos; saúde, power ups, brain gym e promoções continuam visíveis.
2. A página inteira parece uma peça só com a hero: mesma escala de texto, mesmos raios, cartas de papel sem borda nem sombra em repouso, cor nas pessoas e no que está escolhido.
3. Cada bloco se entende em uma olhada: um título, um apoio curto e uma cena. O que repete ou enfeita sai.
4. Texto e cena alinhados à mesma grade, sem coluna solta, buraco ou quebra ruim de linha.
5. As mesmas cinco pessoas e o mesmo jeito de se mexer aparecem nos blocos que têm gente.
6. Funciona por mouse, toque e teclado, com movimento reduzido, de 320 a 1440 px, sem rolagem horizontal.

## Design

Protótipo da página inteira: [prototipo.html](prototipo.html). A hero está aprovada; os outros seis blocos seguem as regras dela.

### Hero

**Composição:** um bloco de texto só, centralizado sobre a Nina, no mesmo eixo da fila. Foram montadas três, em 1280 e 1440 px. À esquerda, o buraco da direita continuou. Em largura total, os botões ficaram longe do título. Centralizada, o texto e as pessoas viram uma figura só.

**Texto:** o título mudou de "Tudo o que seu time de design sabe, na mesma mesa." para "Tudo o que seu time sabe / fica na mesma mesa.", para quebrar em duas linhas parecidas (três na tela estreita). "Design" continua no apoio, que não mudou e quebra na vírgula. "Ver como funciona" ganhou fundo `--lilac-200` e a altura do botão principal. Espaços: 20 px do título ao apoio, 28 até os botões, 56 até as pessoas.

**Carta:** nome em negrito e tipo ao lado, na mesma linha; o registro 6 px abaixo, sempre em duas linhas com quebra escrita à mão. O tipo aparece também em repouso, para o registro fazer sentido sozinho.

**Cor:** é da pessoa, no círculo sempre e na carta quando ela é a escolhida. Lia `--deck-jornada`, Davi `--deck-saude`, Nina `--deck-skills`, Theo `--deck-agente`, Bia `--deck-brain`. Trocar a cor a cada registro separava a carta do rosto. As cartas das outras recuam para `--lilac-200`; os rostos ficam com a cor inteira.

**Avatares:** mesmo traço e mesmas pessoas de `components/landing/data.ts`, em quatro camadas: cabelo de trás, corpo, cabeça e feições. O desenho é ampliado 1,24 a partir da base, e o cabelo passa do círculo em cima. Três ajustes no traço: brilho nos olhos, sobrancelha em arco (a reta deixava todos tristes) e uma fresta de dentes no Davi, porque a boca fechada some na pele escura com barba. Os brincos passaram de amarelo a papel.

| | Em repouso | | Registro | Reação |
|---|---|---|---|---|
| Lia | curiosa | | Conversa | fala, boca aberta |
| Davi | riso aberto | | Habilidade | comemora, olhos fechados de riso |
| Nina | segura | | Objetivo | pensa, olha para cima |
| Theo | intrigado, sobrancelha erguida | | Feedback | ouve, cabeça inclinada |
| Bia | acolhedora | | Estudo | olha para baixo, como quem lê |
| | | | Projeto | foco, sobrancelha baixa |

**Usar o que existe:** `setas` e `semMovimento` (`components/landing/pecas.tsx`), `Topo` (`components/landing/Topo.tsx`, sem o botão enquanto o da hero estiver visível) e a tela em `components/landing/Abertura.tsx`. Nenhum token novo.

**Componente novo:** um avatar com expressão, no lugar do `Boneco` nesta tela. `avatarSvg.ts` devolve o desenho inteiro como texto e não permite mover a cabeça. Vale separar as camadas ali, sem mudar a saída atual, para o avatar do produto poder reagir em outras telas.

**Comportamento:**
- Olhar: os olhos, e um pouco a cabeça, seguem o mouse dentro da hero. Com alguém escolhido, os outros olham para essa pessoa. Ao sair, cada um volta ao seu jeito.
- Escolha: a carta sobe 12 px e o rosto 6 px. A pessoa sorri por 0,6 s e depois reage ao registro da vez.
- Movimento: molas com força 120 e freio 15 (olhos mais rápidos). A conta só roda enquanto algo se mexe. Piscadas a cada 4 a 11 s, cada pessoa no seu tempo, só com a cena à vista.
- Mouse: o registro troca a cada 1,2 s; clicar passa ao próximo. Uma folga de 80 ms na saída evita piscar entre vizinhos. Ao sair, tudo volta ao começo.
- Toque: escolhe e dá uma volta nos registros, depois para. Tocar de novo passa ao próximo; tocar fora volta ao repouso.
- Teclado: o grupo é uma parada do Tab; setas, Home e End escolhem; Enter ou espaço passa o registro; Esc volta. Nada troca sozinho.
- Leitor de tela: cada pessoa é um botão com nome e papel, descrito por todos os registros. Só a troca pedida pelo teclado é anunciada.
- Movimento reduzido: só a expressão da pessoa escolhida muda, sem transição. Ninguém segue o mouse nem pisca, e os registros passam por clique, toque ou Enter.
- Até 980 px: cinco rostos lado a lado e só a carta da pessoa maior, que é a Nina em repouso. "Toque para ver mais" ocupa o lugar do tipo e some no primeiro uso.
- Janela baixa (até 820 px): título de 72 px e espaços menores, para os rostos aparecerem.

### Regras da página

- **Fundos:** `--lilac-300` abre e fecha, `--ink-900` é o problema e o produto (blocos 2, 5 e 6), `--paper` é a pessoa (3 e 4). Blocos de largura inteira, sem moldura.
- **Ritmo:** 128 px entre um conteúdo e outro, também entre blocos da mesma cor (80 px até 980 px). Grade de 1216 px.
- **Texto:** título até 68 px, frase de destaque em 28, apoio em 18, miúdo em 15. Apoios com linhas equilibradas (`text-wrap: balance`); os de duas frases quebram entre elas. A fonte mono não aparece.
- **Carta:** `--lilac-200` ou papel, sem borda nem sombra. Cor só na pessoa, no item escolhido e nos pontos da linha do tempo.
- **Barra no topo:** 60 px, com a marca e "Quero entrar na lista". Entra quando a hero sai e some quando o botão do convite aparece. As âncoras dos blocos 4 e 6 descontam a barra.
- **Vida:** só as cenas à vista animam. O olhar segue o mouse dentro do próprio bloco.

### Blocos

| Bloco | Composição | Interação | O que saiu |
|---|---|---|---|
| 2 Dor | Texto centralizado, três papéis soltos, a frase e um botão | Clicar vira um papel; o botão vira todos. Com os três virados, as cartas se juntam no deck do Davi. "Espalhar de novo" desfaz | A mesa roxa, o anel e as sombras |
| 3 Pessoas | Davi inteiro, na altura das três cartas ao lado. À direita, título, apoio e dois botões com rosto | Gerente ou mentoria trocam as cartas uma a uma. Davi olha para quem foi escolhido e reage à carta com o mouse em cima | O palco com borda, a cor por tipo de carta e as cartas sobre o rosto |
| 4 Acompanhamento | Título em uma linha, trilha de largura inteira, quatro cartas | Anda sozinha com o mouse em cima (1,2 s por mês), para ao sair, e o Davi é arrastado. Setas, Home e End no teclado. A carta do mês ganha cor | Os quatro selos do alto, que repetiam as cartas |
| 5 Iniciativas | Texto à esquerda, carta do pedido à direita com o Theo no alto, dentro dela: o cabelo preto precisa do fundo claro | Uma pergunta por vez. A resposta voa para a linha dela, e o rodapé conta o que falta até "Agora dá para desenhar." | Contornos tracejados e a nota do Claude em destaque, que virou texto miúdo |
| 6 Ecossistema | Oito decks neutros à esquerda, uma carta larga à direita | O deck escolhido ganha cor e a carta voa dele. Setas, Home e End trocam. Em cliques seguidos, o voo anterior acaba na hora | A cor nos decks fechados e as bordas |
| 7 Convite | Em eco com a hero: título, apoio, três papéis e botão no centro, o time junto embaixo, sem cartas | Escolher um papel aumenta a pessoa que faz isso e já preenche a lista | As três portas coloridas |

**Lista de espera:** mesmos campos, regras e textos de `WishlistSheet.tsx`, no visual da página.

**Detalhes que a imagem não mostra:**
- Bloco 3: na pessoa escolhida, um anel de papel separa o círculo do botão da mesma cor. Até 1180 px, as cartas ficam embaixo do Davi e cobrem só o ombro.
- Bloco 4: antes de acontecer, a carta mostra "Mais adiante no ano". O ano recomeça em março depois de dezembro, com confete na promoção. Tocar em um mês também leva o Davi até ele.
- Bloco 5: a carta tem a mesma altura nas três etapas. Pergunta respondida ocupa uma linha só (duas na tela estreita).
- Movimento reduzido: a linha do tempo não anda sozinha, e cartas e decks trocam sem animação.
- Leitor de tela: a linha do tempo diz o mês e o que mudou; os decks são abas; trocas pedidas pela pessoa são anunciadas.

**Usar o que existe:** `Dor.tsx`, `Pessoas.tsx`, `Acompanhamento.tsx`, `Iniciativas.tsx`, `Ecossistema.tsx`, `Convite.tsx` e `WishlistSheet.tsx`, em `components/landing/`. O avatar com expressão da hero serve a todos. Nenhum token novo.

## Decisões

- 26/12: discovery antes do protótipo, porque o incômodo chegou sem solução definida (PM).
- 26/12: o discovery ([discovery.md](discovery.md)) concluiu que o problema é ênfase demais, não conteúdo demais, e propôs seis regras visuais. Há três direções navegáveis para a hero ([hero-opcoes.html](hero-opcoes.html)); o PM recomenda a C, "A mesa". Espera a escolha do Gabriel, e os outros blocos vêm depois dela (PM).
- 26/12: nenhuma das três direções vale como estava. O Gabriel quer "a estrutura da hero (...) a mesma, só que (...) menos poluído" e, "ao invés de 3 cards abrirem, manter como tava na versão original". A versão original é a hero anterior ao PR 149: uma carta por pessoa, que troca de conteúdo.
- 26/12: sobre a hero refinada, o Gabriel disse que "a forma como o texto ta organizado (...) parece mal diagramado" e que achou "os avatares meio sem vida". O arranjo do texto passa a poder mudar; as cinco pessoas e a carta única continuam.
- 26/12: hero aprovada ("ficou ótimo, adorei a animação dos avatares"). Texto de apoio pedido por ele: "Conversas, objetivos, estratégia e iniciativas em um lugar só, para quem gerencia, mentora ou faz o produto acontecer." Ele escreveu "mentora ou e faz"; ficou "ou".
- 26/12: ele pediu uma atividade para estudar a mesma animação nos avatares da plataforma. Está em `docs/ATIVIDADES.md`, fora do escopo daqui.
- 26/12: protótipo da página inteira aprovado pelo Gabriel ("aprovado"). Começa o desenvolvimento; o merge espera o ok dele.
- 26/12: o Gabriel deu o ok para o merge da landing ("ok no merge da lnading page"), com a página igual ao protótipo aprovado e depois do QA.
