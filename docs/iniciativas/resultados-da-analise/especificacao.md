# Resultados da análise das iniciativas (estudo)

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-kvd1ca · PR: ainda não há

## Pedido

"Outra coisa coloque na fila um estudo seu e do designer para melhorar a vosualizacso dos resultados de analise das iniciativas" e, no mesmo dia, "Pode comecar antes".

É só estudo: nada muda na plataforma até o Gabriel escolher.

**Rodada 2 (Gabriel, 01/01/2027, sobre o protótipo que abria pelas prioridades):** "Acho que antes de ja comecar a mostrar rsultado, mostrar as opcoes de analise que ele tem um resumo de cada categoria."

Nossa leitura: a tela abre pelas categorias da análise, cada uma com um resumo do que ela concluiu. A pessoa escolhe por onde entrar, e só então vê prioridades, achados e pontos. É o contrário do que a primeira rodada propôs.

**Rodada 3 (Gabriel, 01/01/2027, sobre a abertura pelas categorias):** "Quero que vc refina e garanta qje tudo esta dentro do design system"

Nossa leitura: a estrutura fica, e a tela passa a ser montada com os componentes reais, sem peça parecida nem variação própria. O protótipo da rodada 2 imitava o CSS e criou peças que não existem: pilha larga, carta da prioridade 1, linha de lista, miniatura da tela, carta pequena, troca de categoria e medidor.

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
7. Tudo vem do design system: o protótipo é montado com os componentes de `components/ds/` e os estilos de `styles/`, sem imitação. Peça nova só se nenhuma existente resolver, com o motivo escrito, desenhada para entrar em `components/ds/` e na página `/ds`. Cores, raios, fontes e espaços só por token.

## Design

Protótipo: [`prototipo.html`](prototipo.html), gerado a partir de [`fonte/`](fonte/) com os componentes e os estilos reais da plataforma. Abre em `#cheio`, `#sem-telas` ou `#limite` (10 prioridades, 15 achados, métricas desligadas, imagem removida). Cada categoria tem endereço: `#prioridades`, `#usabilidade`, `#metricas` e `#estrategia`, e também `#limite-usabilidade` ou `#sem-telas-estrategia`. Rodadas anteriores, só como histórico: [`opcoes-rodada-2.html`](opcoes-rodada-2.html) e [`opcoes.html`](opcoes.html).

### Solução

A tela segue o caminho que o Ecossistema já usa: pilhas, deck aberto e carta em foco.

1. **Abertura.** Quatro pilhas, uma por categoria. Cada uma traz a pergunta que responde, o nome, um número com o que ele mede e a conclusão.
2. **Página da categoria.** Banner com a conclusão, pílulas para trocar de categoria e as cartas do deck.
3. **Detalhe.** Toda carta abre na carta em foco, com a tela do material ao lado e a passagem para a anterior e a próxima.

**Topo da abertura: o título simples de hoje, e não o banner.** Montamos os dois. Com `OpenDeckBanner`, a primeira pilha vai de 787 a 1127 px no celular de 844 px, e a pessoa não lê nenhum resumo sem rolar. Com o título simples, ela vai de 489 a 829 px e cabe inteira. As páginas de categoria usam o banner, como os decks.

**O que se perde:** a prioridade 1 tem o mesmo tamanho das outras, e só a ordem dá o destaque. Não há mais uma visão que junte, por tela, o que todas as categorias disseram: a tela virou filtro dentro de Usabilidade, e a carta da prioridade mostra o que foi apontado naquela tela.

### As categorias

| Categoria | Pergunta | Número | De onde vem o resumo |
|---|---|---|---|
| Prioridades | O que fazer primeiro? | Quantidade de prioridades | `consolidar.resumo` |
| Usabilidade | É fácil de usar? | Nota, com "facilidade / 100" | `heuristica.resumo` |
| Métricas | O que medir? | Quantidade de pontos | Frase montada com a ação principal, a quantidade de pontos e a de telas |
| Estratégia | Resolve o problema certo? | Nota, com "maturidade / 100" | `estrategia.problema.justificativa` |

**Nenhum campo novo.** Recomendamos só ajustar o pedido à análise (`lib/agent/prompts.ts`): a primeira frase de cada resumo precisa ser a conclusão, e as prioridades precisam vir em ordem de importância. Os pareceres antigos continuam funcionando, mas podem começar por uma frase de contexto.

### O que muda e onde

- **Abertura:** `app/p/[projectId]/iniciativas/[id]/analise/AnaliseClient.tsx`. Base: `ParecerClient`, em [`fonte/AnaliseClient.tsx`](fonte/AnaliseClient.tsx).
- **Página da categoria:** rota nova `app/p/[projectId]/iniciativas/[id]/analise/[categoria]/`, como a de `ecossistema/[productId]/[deck]`. Base: `CategoriaClient`, no mesmo arquivo.
- **Textos e regras:** [`fonte/textos.ts`](fonte/textos.ts) já usa os tipos de `lib/agent/schemas.ts`. `exemplos.ts`, `stubs.tsx`, `app.tsx` e `build.cjs` só servem ao protótipo e não vão para o app.

### De onde vem cada elemento

| Elemento na tela | Componente ou classe | Arquivo |
|---|---|---|
| Cabeçalho | `AppHeader` | `components/ds/AppHeader.tsx` |
| Largura, margens e espaço entre blocos | `pageStyle`, `columnStyle` | `components/ecosystem/parts.tsx` |
| Voltar | `BackLink` | `components/ds/BackLink.tsx` |
| Título da abertura | O mesmo de hoje | `analise/AnaliseClient.tsx` |
| Link das ferramentas do momento | `CoopsLink` | `components/nav/useCoopsRouter.tsx` |
| Grade de pilhas e de cartas | `gridStyle` | `components/ecosystem/parts.tsx` |
| Pilha da categoria | `DeckPile`, cores de `ECO_PILE` | `components/ds/Card.tsx`, `styles/card.css` |
| Ícone e número, pergunta, nome, conclusão | `CardTop`, `CardKicker`, `CardTitle`, `CardFoot` com `lines={7}` | `components/ds/Card.tsx` |
| Categoria que não rodou | `Card` com `data-pending`, a carta tracejada dos decks vazios do perfil | `components/ds/Card.tsx`, `styles/card.css` |
| Suposições do agente | `Button` `ghost` `compact` | `components/ds/Button.tsx` |
| Topo da categoria | `OpenDeckBanner`, com `stats` | `components/ds/OpenDeckBanner.tsx`, `styles/banner.css` |
| Troca de categoria | `FilterPill` com `href` e o quadrado de cor dos decks do squad | `components/ds/FilterPill.tsx`, `SquadDeckClient.tsx` |
| Filtro por tela ou por camada | `FilterPill as="toggle"` | `components/ds/FilterPill.tsx` |
| Prioridade, achado, ponto e gap | `Card`, no arranjo da carta do Ecossistema | `components/ds/Card.tsx`, `EcoDeckClient.tsx` |
| Etiqueta tracejada de gravidade, impacto ou tela | A etiqueta da carta do Ecossistema | `EcoDeckClient.tsx` |
| Título "Para a conversa" | `SectionHead` | `components/ecosystem/parts.tsx` |
| Ícones | `EcoIcon`: `k-check`, `k-eye`, `indicadores`, `k-route` e `k-talk` | `components/ds/icons/EcosystemIcons.tsx` |
| Carta em foco e o X | `FocusCard` (760 px) e `FocusClose` | `components/ds/FocusCard.tsx` |
| Topo, título, pílulas, dados e blocos do detalhe | Classes `eco-fx-*` | `components/ecosystem/EcoFocus.tsx` e os estilos dele em `styles/` |
| Selos e itens das listas do detalhe | `Pill`, `Pills`, `Item` e `Linha`, sem mudança | `analise/AnaliseClient.tsx`, de hoje |
| Anterior e Próxima | `Button` `outline` em `coops-fx-foot` | `components/ecosystem/EcoFocus.tsx` |
| **Imagem da tela no detalhe** | **Peça nova** | Ver abaixo |

### Peça nova: a imagem da tela

É a única. Nenhum componente da plataforma mostra a imagem de um anexo: a mesa traz só o link com o nome do arquivo. Sem ela, "Tela 2" continua sendo algo que a pessoa precisa lembrar.

- **Nome e lugar:** `ScreenImage`, em `components/ds/ScreenImage.tsx`, com exemplo na página `/ds`.
- **Forma:** imagem inteira, sem corte, com até 320 px de altura, raio `--r-12`, borda de 1,5 px em `--ink-900` e legenda em `--fs-13`. Só usa tokens e a borda que a carta em foco já tem.
- **Estados:** com imagem ("Tela 2 · Seus dados") e sem imagem ("Tela 2 · imagem removida da mesa").

### Comportamento

**Abertura**
- **Conclusão na pilha:** até 200 caracteres, sempre no fim de uma frase. Se a primeira frase não couber, o corte é entre palavras, com reticências.
- **Categoria que não rodou:** fica no mesmo lugar, tracejada, com o motivo (estava desligada em Integrações ou não havia telas). Não é tocável e não aparece na troca. O endereço dela leva de volta à abertura.
- **Tamanho:** em 1280 x 900 px, a abertura inteira cabe na primeira tela. Em 390 x 844 px, cabe a primeira pilha inteira, e a segunda começa logo abaixo da dobra: a ponta dela aparece em telas a partir de 860 px. A frase do topo diz quantas categorias há.

**Categoria**
- **Conclusão no banner:** até 260 caracteres. Quando é maior, aparece o botão "Ler a conclusão inteira", que abre a carta em foco.
- **Ordem:** prioridades por impacto e, no empate, na ordem da análise. Achados e gaps por gravidade, com o número que a análise deu. Pontos na ordem da análise.
- **Filtros:** por tela em Usabilidade e por camada em Métricas. Só aparecem quando há mais de uma opção. Com filtro ligado, as cartas de "Para a conversa" somem.
- **Parte sem conteúdo:** a carta não aparece.

**Detalhe**
- **Abre e fecha:** a carta nasce do elemento tocado. Esc, o X e o clique fora fecham, e o foco volta para a carta. Nada abre em drop down nem cresce no lugar.
- **Anterior e Próxima:** pelos botões ou pelas setas do teclado, dentro do filtro ligado.
- **Prioridade:** mostra o que as frentes dela apontaram na mesma tela, com o aviso de que a análise não liga cada achado a uma prioridade.
- **Campo `tela`:** "Tela 2" e "Telas 2 e 3" encontram as imagens; com mais de uma, aparece a primeira. Texto que não casa vira selo, sem imagem.
- **De onde vem a imagem:** dos anexos em `AgentRun.input`, na ordem em que foram enviados. **Só vale quando todas as telas são imagens.** Com PDF ou apresentação, "Tela 3" pode ser uma página: nesse caso, o filtro por tela e as imagens não aparecem. O protótipo não traz esse caso.

**Movimento:** a entrada das cartas, o leque da pilha e o gesto dos ícones são os da plataforma. Com `prefers-reduced-motion`, nada se move.

### Auditoria

Feita em 01/01/2027, em 1280 e 390 px, com [`fonte/auditoria.cjs`](fonte/auditoria.cjs). O script lê os estilos calculados de dez telas do protótipo e de suas cartas em foco, e compara com os tokens e com a plataforma rodando (Ecossistema, produto, deck, perfil, Iniciativas e `/ds`).

| O que foi medido | Resultado |
|---|---|
| Elementos lidos | 4.132, sendo 1.596 com fundo, borda ou sombra próprios |
| Valores diferentes de fonte, raio, cor, fundo, espaço e margem interna | 92: 62 são tokens, 22 não são, mas aparecem iguais na plataforma, e 8 são misturas de cor |
| As 8 misturas | `styles/banner.css` e `styles/card.css` as calculam a partir da cor do deck. As telas reais visitadas só não tinham essas cores |
| Combinações de raio, borda, margem interna e fonte | 33: 29 iguais às da plataforma |
| As 4 sem par nas telas visitadas | O quadrado de cor (do deck do squad), `Pill` e `Item` (da tela de análise de hoje, comparados linha a linha) e a imagem da tela, que é a peça nova |
| Regra de `tests/tokens-escala.test.ts` aplicada à fonte | 0 valores soltos e nenhuma cor escrita à mão |
| `npm run typecheck`, `npm test` e `next build` | Sem erros; 935 testes passaram |

**Lado a lado com o perfil e o Ecossistema:** medidas iguais nas duas larguras.

| Medida | Plataforma e protótipo |
|---|---|
| Cabeçalho | 1216 x 54 px a 24 px do topo; 326 x 111 px no celular |
| Grade | Quatro colunas de 283 px e uma de 326 px, com 28 px de intervalo |
| Carta | 340 px de altura, raio 22 px, margem interna 20 px |
| Pilha | 380 px, com camadas a 5 e 2,5 graus |
| Movimento | Mesmas transições e mesma entrada das cartas |

**Diferenças que ficam**
- O título da abertura tem 48 px, como o da tela de análise de hoje; o dos banners tem 52 px.
- Etiquetas, pílulas e itens têm margem interna escrita em pixels (`3px 8px`, `6px 12px`, `2px 8px` e `10px 12px`), copiada das telas de onde vieram. O teste de tokens não pega esse formato. Trocar por token pede mudar as telas atuais também.
- As páginas de categoria são longas no celular (de 4.800 a 5.800 px, e 7.500 com 15 achados), porque cada carta ocupa uma linha, como em todo deck.

### Onde foi parar cada campo

| Campo | Hoje | Na tela nova |
|---|---|---|
| Resumo do parecer | Topo e carta Resumo | Pilha e banner de Prioridades; inteiro na carta em foco |
| Prioridades: item, impacto, esforço, tela | Carta Resumo | Carta da prioridade |
| Prioridades: tipo e frentes | Carta Resumo | Carta em foco |
| Próximos passos e donos | Carta Resumo | Prioridades, carta Próximos passos |
| Recomendação principal e maior risco | Carta Resumo | Prioridades, uma carta para cada |
| Momento e ferramentas do momento | Topo | Link no topo da abertura |
| Notas de usabilidade e maturidade | Topo e cartas | Pilhas e banners das duas categorias |
| Ação principal (core action) | Topo e Métricas | Pilha e banner de Métricas, com "ainda a confirmar" |
| Heurística: resumo | Carta Usabilidade | Pilha e banner de Usabilidade; inteiro na carta em foco |
| Heurística: achado, gravidade, tela, princípio | Carta Usabilidade | Carta do achado |
| Heurística: descrição inteira e recomendação | Carta Usabilidade | Carta em foco do achado |
| Heurística: o que já funciona, perguntas | Carta Usabilidade | Usabilidade, duas cartas |
| Métricas: evento, pergunta, camada, tela, métrica | Carta Tagueamento | Carta do ponto |
| Métricas: porquê, gatilho, atributos | Carta Tagueamento | Carta em foco do ponto |
| Métricas: lacunas de design | Carta Tagueamento | Métricas, carta "O que ainda não tem tela" |
| Estratégia: veredito e justificativa | Carta Leitura estratégica | Pilha (justificativa) e banner (os dois) |
| Estratégia: gap, gravidade, tela, fonte | Carta Leitura estratégica | Carta do gap |
| Estratégia: descrição inteira e recomendação | Carta Leitura estratégica | Carta em foco do gap |
| Estratégia: cenários, horizontes, dicas, provocações, acertos, leituras | Carta Leitura estratégica | Estratégia, uma carta para cada |
| Suposições do agente | Drop down no topo | Carta em foco, pelo botão no fim da abertura |
| Frente que não rodou e o motivo | Uma caixa por frente | A própria pilha, tracejada, com o motivo |
| Data e modelo | Topo | Fim da abertura |

## Decisões

- 01/01/2027: o estudo vai até o protótipo da recomendada, sem desenvolvimento (Gabriel pediu um estudo).
- 01/01/2027: a regra "nada abre em drop down" (Gabriel, 01/01/2027) vale para todas as opções. A thread "Padronizar abertura de detalhes" troca o drop down das suposições na tela atual; aqui se decide onde elas moram na tela nova.
- 01/01/2027: o link das ferramentas do momento fica no topo, porque é o caminho que a pessoa segue depois da análise (PM).
- 01/01/2027: com PDF ou apresentação entre as telas, a tira de miniaturas some, para não mostrar a imagem errada (PM e designer).
- 01/01/2027: a ligação exata entre prioridade e achados e um "porquê" escrito pela análise dariam o maior ganho, mas pedem um campo novo no resultado. Fica como segundo passo, se o Gabriel quiser (PM).
- 01/01/2027: a abertura pelas prioridades caiu. A tela abre pelas categorias com um resumo de cada uma, e os resultados vêm depois da escolha (Gabriel, rodada 2). As prioridades continuam, dentro de uma das categorias (PM).
- 01/01/2027: rodada 3, a pedido do Gabriel: mesma estrutura, refeita só com componentes do design system. A única peça nova é a imagem da tela no detalhe (PM e designer).
