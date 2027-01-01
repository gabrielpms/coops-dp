# Resultados da análise das iniciativas (estudo)

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-kvd1ca · PR: ainda não há

## Pedido

"Outra coisa coloque na fila um estudo seu e do designer para melhorar a vosualizacso dos resultados de analise das iniciativas" e, no mesmo dia, "Pode comecar antes".

É só estudo: nada muda na plataforma até o Gabriel escolher.

**Rodada 2 (Gabriel, 01/01/2027, sobre o protótipo que abria pelas prioridades):** "Acho que antes de ja comecar a mostrar rsultado, mostrar as opcoes de analise que ele tem um resumo de cada categoria."

Nossa leitura: a tela abre pelas categorias da análise, cada uma com um resumo do que ela concluiu. A pessoa escolhe por onde entrar, e só então vê prioridades, achados e pontos. É o contrário do que a primeira rodada propôs.

## Problema e objetivo

A tela de hoje (`AnaliseClient.tsx`) abre com título, resumo, três notas, core action, suposições e, abaixo, quatro cartas grandes: Resumo, Usabilidade, Tagueamento e Leitura estratégica. Tudo o que é útil mora dentro delas.

| # | O que atrapalha | Evidência |
|---|---|---|
| 1 | **A tela não diz o que fazer.** As prioridades e os próximos passos só aparecem depois de abrir a primeira carta. De fora se veem notas e contagens. | `parecer.png`, `34-resumo.png` |
| 2 | **Está organizada pelas skills, e não pela decisão.** O mesmo problema aparece na heurística, nas métricas e na estratégia, e quem lê junta as partes sozinho. | Quatro `body` separados no código |
| 3 | **Cada carta é uma lista corrida.** Os limites permitem 15 achados, 25 pontos de métrica e 12 gaps, com até 1.800 caracteres de descrição e recomendação cada. Tudo tem o mesmo peso, sem filtro nem ordem por gravidade. | `lib/agent/schemas.ts` |
| 4 | **As telas analisadas não aparecem.** O parecer diz "Tela 2", e a pessoa precisa lembrar qual é. | Nenhuma imagem em `AnaliseClient.tsx` |
| 5 | **Repetição no topo.** Notas, resumo e core action aparecem no topo e de novo nas cartas. No celular, a primeira carta começa depois de uma tela inteira. | `35-parecer-390.png` |
| 6 | **Nada se leva adiante.** O parecer termina em leitura: não há caminho de um achado para a conversa ou para a mesa. | Código |

- **Necessidade:** quem conduz a iniciativa precisa sair da análise sabendo o que resolver primeiro e por quê, e conseguir mostrar isso ao time.
- **Quem olha e quando:** o IC, logo depois que a análise termina, para decidir o próximo passo, e de novo enquanto refaz as telas, para conferir um achado. O manager, em poucos minutos, para saber se está no caminho certo e qual é o risco.
- **Como saber que deu certo:** ao abrir a tela, a pessoa diz o que cada categoria concluiu e escolhe uma sem hesitar; depois de um toque, diz as três prioridades. A plataforma não mede isso; o sinal mais simples é observar alguém usando.
- **Estratégia:** do resumo para o detalhe, em três passos: a conclusão de cada categoria, os resultados dela e um item por vez. Deixamos de mostrar resultado antes de a pessoa saber o que foi analisado.

## O que os dados permitem hoje

- `consolidar.prioridades[]`: item, tipo (correção, decisão, lacuna), frentes, impacto, esforço e tela. Até 10.
- Achados, gaps e pontos de métrica trazem `tela` em texto livre ("Tela 2"). O retrato do material guardado em `AgentRun.input` tem os anexos na ordem em que foram numerados, então dá para achar a imagem, se ela não foi removida da mesa. Quando o texto não casar, não há imagem.
- **Não existe:** a posição do achado dentro da tela, nem a ligação exata entre uma prioridade e os achados que a sustentam. Só dá para aproximar por frente e tela. Solução que dependa disso precisa dizer que pede um campo novo da análise, e como fica nos pareceres antigos.
- Uma análise sem telas não tem heurística nem métricas, e uma frente pode estar desligada.

## O que entra

- Pelo menos três soluções de fato diferentes, na tela real, em 1280 e 390 px, com um parecer cheio e um sem telas.
- A comparação, uma recomendação e um protótipo dela.

## O que fica de fora

- Mudar a plataforma, as skills ou o formato da análise.
- Avisar que o parecer ficou velho e encurtar a análise de iniciativa pequena: sugestões próprias, ainda não aceitas.

## Critérios de aceite da proposta

1. Sem clicar, a pessoa vê todas as categorias da análise, com um resumo de cada uma que se entende sozinho, e sabe qual abrir. Nenhum resultado detalhado (prioridade, achado, ponto) aparece antes da escolha. Em 1280 px tudo cabe na primeira tela; em 390 px, ao menos a primeira categoria inteira e a indicação das outras.
2. Nenhum conteúdo do parecer atual se perde: cada campo tem um lugar, e o protótipo mostra qual.
3. Detalhe abre na carta em foco (`FocusCard`), a partir do elemento tocado. Nada abre em dropdown, nem expande dentro da carta.
4. Funciona com 1 e com 10 prioridades, com 15 achados, sem telas, com frente desligada e com imagem removida.
5. Manager e IC veem o mesmo parecer.
6. Alvos de toque de 44 px e texto de 11 px ou mais no celular. Cor nunca é o único sinal de gravidade.
7. Parece parte da Coops e reaproveita as peças do design system.

## Design

Protótipo: [`prototipo.html`](prototipo.html). Abre em `#cheio`, `#sem-telas` ou `#limite` (10 prioridades, 15 achados, métricas desligadas, imagem removida). Cada categoria tem endereço: `#prioridades`, `#usabilidade`, `#metricas` e `#estrategia`, e também `#limite-usabilidade` ou `#sem-telas-estrategia`. Comparação desta rodada: [`opcoes-rodada-2.html`](opcoes-rodada-2.html). Primeira rodada, só como histórico: [`opcoes.html`](opcoes.html).

### Solução escolhida

**B · Pilhas largas.** A tela abre com quatro categorias em pilhas de carta, duas por linha. Cada uma traz o nome, a pergunta que responde, o número com o que ele mede e a conclusão em frases inteiras. Tocar na pilha abre a página da categoria, e só lá aparecem prioridades, achados e pontos.

- **Venceu a A** (banner e quatro pilhas de hoje), porque a pilha estreita reduz o nome a um rótulo, corta a conclusão em cerca de 125 caracteres e não mostra a primeira categoria inteira no celular.
- **Venceu a C** (perguntas em linhas, resultado na carta em foco), porque o resultado inteiro vira uma lista longa dentro de uma carta, sem lugar para abrir um achado ao lado da tela.

**O que se perde:** a prioridade 1 fica a um toque de distância, e comparar duas categorias pede trocar de página.

### As categorias

| Categoria | Pergunta | Número | De onde vem o resumo |
|---|---|---|---|
| Prioridades | O que fazer primeiro? | Quantidade de prioridades | `consolidar.resumo` |
| Usabilidade | É fácil de usar? | Nota de 0 a 100. O rodapé diz "a nota mede a facilidade de uso" | `heuristica.resumo` |
| Métricas | O que medir? | Quantidade de pontos | Frase montada com a ação principal, a quantidade de pontos e a de telas |
| Estratégia | Resolve o problema certo? | Nota de 0 a 100. O rodapé diz "a nota mede a maturidade da proposta" | `estrategia.problema.justificativa` |

- **Telas são um recorte, e não uma categoria.** A análise não conclui nada por tela, e o que se diz delas já está nas categorias. "Por tela" é um bloco de Usabilidade. Se Usabilidade não rodou, o bloco vai para Métricas.
- **Nenhum campo novo.** Recomendamos só ajustar o pedido à análise (`lib/agent/prompts.ts`): a primeira frase de cada resumo precisa ser a conclusão. Os pareceres antigos usam o mesmo corte e continuam funcionando, mas podem começar por uma frase de contexto.

### O que muda e onde

**1. Abertura**, em `app/p/[projectId]/iniciativas/[id]/analise/AnaliseClient.tsx`, de cima para baixo:
- Título "Parecer da iniciativa", uma frase com o que a análise leu e o link "Ver ferramentas do momento".
- As quatro pilhas, sempre nesta ordem: Prioridades, Usabilidade, Métricas e Estratégia.
- Rodapé com as suposições do agente, a data e o modelo.

**2. Página da categoria**, rota nova `app/p/[projectId]/iniciativas/[id]/analise/[categoria]/`, no mesmo padrão de `squads/[squadId]/[deck]`. Todas têm o Voltar para o parecer, o banner na cor da categoria e os links para as outras categorias. Abaixo:
- **Prioridades:** a conclusão; a prioridade 1 em carta grande, com a imagem da tela; a 2 e a 3 em cartas menores; da quarta em diante, linhas; e três cartas: próximos passos, recomendação principal e maior risco.
- **Usabilidade:** a conclusão; até seis achados críticos e altos em cartas; os outros em linhas; "Por tela"; e as cartas do que já funciona e das perguntas para o time.
- **Métricas:** a ação principal, com "a confirmar" quando for o caso; os pontos em linhas, por camada (Negócio, Produto e Experiência); e a carta do que ainda não tem tela.
- **Estratégia:** a conclusão; os gaps, como os achados; e as cartas do que pode dar errado, dos prazos, das dicas, das provocações, do que já funciona e das leituras usadas.

**3. Detalhe:** todo item abre na carta em foco.

### Peças que já existem

| Peça | Caminho | Uso |
|---|---|---|
| Carta, com topo, título e rodapé | `components/ds/Card.tsx`, `styles/card.css` | Pilhas, prioridades, achados e cartas de apoio |
| Banner do deck | `components/ds/OpenDeckBanner.tsx` | Topo de cada categoria |
| Pílula | `components/ds/FilterPill.tsx` | Trocar de categoria, como link, e abas da carta da tela (`tone="card"`) |
| Carta em foco | `components/ds/FocusCard.tsx` | Todo detalhe. `width`: 560 (listas), 720 (prioridade, achado, gap, ponto e conclusão) e 960 (tela) |
| Voltar | `components/ds/BackLink.tsx` | Da categoria para o parecer, e do parecer para a mesa |
| Medidor de três segmentos | `bars`, em `momento/MomentoClient.tsx` | Impacto e esforço. Hoje é local: mover para `components/ds/` e usar nas duas telas |
| Ícones | `components/ds/icons/AdminIcons.tsx` | Os mesmos de hoje, um por categoria |
| Selos e itens | `Pill`, `Item`, `Sec`, `Bullets`, em `AnaliseClient.tsx` | O conteúdo das cartas em foco |

### Peças novas

- **Pilha larga** (`.larga` no protótipo), como variação de `DeckPile`: a altura acompanha o texto, e as camadas de trás giram menos, porque a carta é larga. É nova porque a pilha de hoje tem 340 px fixos e foi feita para nome e contagem.
- **Pilha apagada** (`.apagada`): contorno tracejado, sem camadas e sem link, para a categoria que não rodou. Usa o visual de carta pendente que já está em `styles/card.css`.
- **Linha de lista tocável** (`.lin`): número, texto e dados curtos. É nova porque cartas ocupam altura demais para itens de peso menor.
- **Miniatura da tela** (`.tl`): imagem pequena, nome e dois fatos.

Nenhum token novo. As quatro peças entram na página `/ds`.

### Comportamento

**Abertura**
- **Corte do resumo:** até 220 caracteres, sempre no fim de uma frase. Se a primeira frase não couber, o corte é entre palavras, com reticências.
- **Dentro da categoria:** a conclusão aparece inteira até 420 caracteres. Quando é maior, mostra o começo e o link "Ler a conclusão inteira", que abre a carta em foco. Em Métricas não há conclusão para repetir: a página começa pela ação principal.
- **Categoria que não rodou:** fica no mesmo lugar, apagada, com o motivo (estava desligada em Integrações ou não havia telas). Não é tocável e não aparece nos links de troca. O endereço dela leva de volta à abertura. Escondê-la faria parecer que não havia problema ali.
- **Tamanho:** em 1280 x 900 px, as quatro pilhas cabem na primeira tela. Em 390 x 844 px, cabe a primeira inteira, e a segunda já começa.

**Navegação**
- **Entrar e voltar:** o foco do teclado vai para o título da categoria ao entrar e volta para a pilha de onde a pessoa saiu. O botão de voltar do navegador faz o mesmo.
- **Detalhe:** todo gatilho é um botão com `aria-haspopup="dialog"`, sem `aria-expanded`. A carta nasce do elemento tocado. Esc, o X e o clique fora fecham, e o foco volta para o gatilho. Esc não sai da página da categoria, como no resto da plataforma.
- **Anterior e próximo**, na carta de prioridade, achado, gap e ponto, trocam o conteúdo sem fechar. Ao fechar, o foco vai para o item que estava aberto.
- **Nada abre em drop down nem cresce no lugar.** Por isso, `LongText` não serve aqui.

**Conteúdo**
- **Ordem das prioridades:** por impacto e, no empate, a ordem em que a análise escreveu. O pedido de consolidação passa a exigir a ordem de importância.
- **Achados e gaps:** críticos e altos primeiro, em até seis cartas. Sem nenhum grave, todos aparecem em cartas, com o título "O que foi encontrado". O número de cada um é o da análise, porque o texto da estratégia cita "heurística #3".
- **O porquê da prioridade é feito de fatos do parecer.** "Mais grave na Tela 2" mostra o achado ou gap mais grave que cita aquela tela; sem tela, o gap mais grave do parecer. A carta em foco avisa que a análise não liga cada achado a uma prioridade.
- **Campo `tela`:** "Tela 2" e "Telas 2 e 3" encontram as imagens. Com mais de uma tela, a carta mostra a primeira. Texto que não casa aparece como selo, sem imagem.
- **De onde vem a imagem:** dos anexos em `AgentRun.input`, na ordem em que foram enviados à análise. **Só vale quando todas as telas são imagens.** Com PDF ou apresentação, "Tela 3" pode ser uma página: nesse caso, "Por tela" some, e as cartas ficam sem imagem.
- **Imagem removida da mesa:** o lugar dela mostra um ícone de imagem riscada e, na carta em foco, o texto "Imagem removida da mesa". O que foi encontrado continua lá.
- **Poucas prioridades:** com uma, a carta ocupa a linha inteira; com até três, "Na sequência" não aparece.
- **Parte sem conteúdo:** o bloco ou a carta não aparece.

**Movimento:** entrada escalonada das pilhas e abertura a partir do toque, como no resto da plataforma. Os ícones mantêm o gesto de `styles/motion.css`, que o protótipo não reproduz. Com `prefers-reduced-motion`, nada se move.

### Onde foi parar cada campo

| Campo | Hoje | Na tela nova |
|---|---|---|
| Resumo do parecer | Topo e carta Resumo | Pilha Prioridades, cortado; inteiro na página Prioridades |
| Prioridades: item, tipo, frentes, impacto, esforço, tela | Carta Resumo | Página Prioridades. Da quarta em diante, tipo e frentes ficam na carta em foco |
| Próximos passos e donos | Carta Resumo | Página Prioridades, carta Próximos passos. A pilha diz quantos são |
| Recomendação principal | Carta Resumo | Página Prioridades, em carta própria e na carta em foco dos próximos passos |
| Maior risco | Carta Resumo | Página Prioridades, em carta própria |
| Momento | Topo | Link das ferramentas, na abertura, e banner de Prioridades |
| Ver ferramentas do momento | Topo | Topo da abertura e carta em foco dos próximos passos |
| Notas de usabilidade e maturidade | Topo e cartas | Pilhas e banners das duas categorias, sempre com o que medem |
| Ação principal (core action) | Topo e Métricas | Pilha Métricas e topo da página Métricas, com "a confirmar" |
| Heurística: resumo | Carta Usabilidade | Pilha Usabilidade, cortado; inteiro na página |
| Heurística: achados, gravidade, tela, princípio, recomendação | Carta Usabilidade | Página Usabilidade. Descrição inteira, princípio e recomendação na carta em foco |
| Heurística: o que já funciona, perguntas | Carta Usabilidade | Página Usabilidade, duas cartas |
| Métricas: evento, pergunta, camada, tela | Carta Tagueamento | Página Métricas, em linhas por camada |
| Métricas: porquê, gatilho, atributos, métrica | Carta Tagueamento | Carta em foco do ponto |
| Métricas: lacunas de design | Carta Tagueamento | Página Métricas, carta "O que ainda não tem tela" |
| Estratégia: veredito e justificativa do problema | Carta Leitura estratégica | Justificativa na pilha, cortada, e inteira na página; veredito no banner |
| Estratégia: gaps, gravidade, tela, recomendação, fonte | Carta Leitura estratégica | Página Estratégia. Descrição inteira, recomendação e fonte na carta em foco |
| Estratégia: cenários, horizontes, dicas, provocações, acertos, leituras | Carta Leitura estratégica | Página Estratégia, uma carta para cada |
| Suposições do agente | Drop down no topo | Carta em foco, pelo link do rodapé da abertura |
| Frente que não rodou e o motivo | Uma caixa por frente | A própria pilha, apagada, com o motivo |
| Data e modelo | Topo | Rodapé da abertura |

## Decisões

- 01/01/2027: o estudo vai até o protótipo da recomendada, sem desenvolvimento (Gabriel pediu um estudo).
- 01/01/2027: a regra "nada abre em drop down" (Gabriel, 01/01/2027) vale para todas as opções. A thread "Padronizar abertura de detalhes" troca o drop down das suposições na tela atual; aqui se decide onde elas moram na tela nova.
- 01/01/2027: o link das ferramentas do momento fica no topo, porque é o caminho que a pessoa segue depois da análise (PM).
- 01/01/2027: com PDF ou apresentação entre as telas, a tira de miniaturas some, para não mostrar a imagem errada (PM e designer).
- 01/01/2027: a ligação exata entre prioridade e achados e um "porquê" escrito pela análise dariam o maior ganho, mas pedem um campo novo no resultado. Fica como segundo passo, se o Gabriel quiser (PM).
- 01/01/2027: a abertura pelas prioridades caiu. A tela abre pelas categorias com um resumo de cada uma, e os resultados vêm depois da escolha (Gabriel, rodada 2). As prioridades continuam, dentro de uma das categorias (PM).
