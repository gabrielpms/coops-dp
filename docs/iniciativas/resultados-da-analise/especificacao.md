# Resultados da análise das iniciativas (estudo)

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-kvd1ca · PR: ainda não há

## Pedido

"Outra coisa coloque na fila um estudo seu e do designer para melhorar a vosualizacso dos resultados de analise das iniciativas" e, no mesmo dia, "Pode comecar antes".

É só estudo: nada muda na plataforma até o Gabriel escolher.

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
- **Como saber que deu certo:** a pessoa diz as três prioridades sem abrir nada. A plataforma não mede isso; o sinal mais simples é observar alguém usando.
- **Estratégia:** partir da decisão e deixar as frentes como evidência. Deixamos de dar às quatro skills o mesmo destaque.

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

1. Sem clicar, em 1280 px, a pessoa vê o que resolver primeiro e por quê. Em 390 px, a primeira prioridade aparece na primeira tela.
2. Nenhum conteúdo do parecer atual se perde: cada campo tem um lugar, e o protótipo mostra qual.
3. Detalhe abre na carta em foco (`FocusCard`), a partir do elemento tocado. Nada abre em dropdown, nem expande dentro da carta.
4. Funciona com 1 e com 10 prioridades, com 15 achados, sem telas, com frente desligada e com imagem removida.
5. Manager e IC veem o mesmo parecer.
6. Alvos de toque de 44 px e texto de 11 px ou mais no celular. Cor nunca é o único sinal de gravidade.
7. Parece parte da Coops e reaproveita as peças do design system.

## Design

Protótipo: [`prototipo.html`](prototipo.html), com `#cheio`, `#sem-telas` e `#limite` (10 prioridades, 15 achados, métricas desligadas, imagem removida). Exploração e comparação: [`opcoes.html`](opcoes.html).

### Solução escolhida

**B · A fila de prioridades.** A tela é organizada pelo que resolver, e as frentes viram evidência. Venceu a A (quatro cartas com o topo refeito), porque nela só três prioridades ficam à vista e o porquê se resume a selos. Venceu a C (tela por tela), porque nela as prioridades se espalham por abas e a ideia deixa de existir sem telas. Da C ficou a carta larga da tela, com a imagem ao lado do que foi encontrado.

O que se perde: as notas saem do topo, e as quatro leituras deixam de ser a primeira coisa da página.

### O que muda e onde

Tudo em `app/p/[projectId]/iniciativas/[id]/analise/AnaliseClient.tsx`, de cima para baixo:

1. **Topo.** Título "O que resolver primeiro", o maior risco em até três linhas e os links "Ler o resumo do parecer" e "Ver ferramentas do momento". Saem o resumo, as notas, a core action e as suposições.
2. **Prioridades 1 a 3.** A primeira em carta lilás grande: texto inteiro, tipo, impacto e esforço com medidor, frentes, o item mais grave da mesma tela e a imagem da tela. A segunda e a terceira em cartas menores e mais claras, com até quatro linhas.
3. **Na sequência.** Da quarta em diante, uma linha por prioridade: número, texto em até duas linhas, tela, impacto e esforço. A linha inteira é tocável.
4. **Telas analisadas.** Uma tira com a miniatura, a quantidade de itens e a maior gravidade. No celular, duas por linha.
5. **Quatro cartas.** Próximos passos (no lugar de "Resumo e prioridades"), Usabilidade, Tagueamento e Leitura estratégica.
6. **Rodapé.** As frentes que não rodaram, em uma linha de texto por motivo, as suposições, a data e o modelo.

### Peças que já existem

| Peça | Caminho | Uso |
|---|---|---|
| Carta | `components/ds/Card.tsx`, `styles/card.css` | Prioridades 1 a 3 (`size="free"`) e as quatro cartas (`size="low"`) |
| Carta com ícone e número | `AdminCard`, em `components/admin/AdminBanner.tsx` | As quatro cartas. Precisa aceitar `size` |
| Carta em foco | `components/ds/FocusCard.tsx` | Todo detalhe. `width`: 560 (resumo, passos, suposições), 720 (prioridade e frentes), 960 (tela) |
| Pílula de aba | `components/ds/FilterPill.tsx`, `tone="card"` | As partes de cada leitura, dentro da carta em foco |
| Medidor de três segmentos | `bars`, em `momento/MomentoClient.tsx` | Impacto e esforço. Hoje é local: mover para `components/ds/` e usar nas duas telas |
| Ícones | `components/ds/icons/AdminIcons.tsx` | Os mesmos de hoje |
| Selos e itens | `Pill`, `Item`, `Sec`, `Bullets`, em `AnaliseClient.tsx` | O conteúdo das cartas em foco |

### Peças novas

- **Linha de lista tocável** (`.lin` no protótipo): número, texto e dados curtos. É nova porque cartas ocupam altura demais para itens de peso menor. Serve a outras listas ordenadas.
- **Miniatura da tela** (`.tl`): imagem pequena, nome e dois fatos. Serve também aos anexos da mesa.
- **Arranjo deitado da carta no celular:** ícone, título e número na mesma linha e o rodapé embaixo. É só CSS, e fica restrito a estas quatro cartas.

Nenhum token novo.

### Comportamento

- **Ordem:** a da análise, com ordenação estável por impacto. No empate, vale a ordem em que a análise escreveu. No desenvolvimento, o pedido de consolidação (`lib/agent/prompts.ts`) passa a exigir a ordem de importância.
- **O porquê é feito de fatos do parecer.** "Mais grave na Tela 2" mostra o achado ou gap mais grave que cita aquela tela. Sem tela, mostra o gap mais grave do parecer. A carta em foco lista o que as frentes da prioridade disseram da mesma tela e avisa que a análise não liga cada achado a uma prioridade.
- **Abrir:** todo gatilho é um botão com `aria-haspopup="dialog"`, sem `aria-expanded`. A carta nasce do elemento tocado. Esc, o X e o clique fora fecham, e o foco volta para o gatilho.
- **Anterior e próxima**, na carta da prioridade, trocam o conteúdo sem fechar. Ao fechar, o foco vai para a prioridade que estava aberta.
- **Abas da carta em foco:** setas do teclado trocam de aba, e uma parte sem conteúdo não aparece. A lista de achados segue por gravidade.
- **Número do achado e do gap:** continua à vista, porque o texto da estratégia cita "heurística #3".
- **Campo `tela`:** "Tela 2" e "Telas 2 e 3" encontram as imagens. Com mais de uma tela, a carta mostra a primeira. Texto que não casa aparece como selo, sem imagem.
- **De onde vem a imagem:** dos anexos em `AgentRun.input`, na mesma ordem em que foram enviados à análise. **Só vale quando todas as telas são imagens.** Com PDF ou apresentação, "Tela 3" pode ser uma página, e a miniatura seria a errada: nesse caso a tira some e as prioridades ficam sem imagem.
- **Imagem removida da mesa:** o lugar dela mostra um ícone de imagem riscada e, na carta em foco, o texto "Imagem removida da mesa". O que foi encontrado continua lá.
- **Sem telas:** a tira some e a primeira carta ocupa a largura com o texto.
- **Poucas prioridades:** com uma, a primeira carta ocupa a linha inteira; com até três, "Na sequência" não aparece. Sem nenhuma, ou sem a consolidação, o título volta a ser "Parecer da iniciativa", com o resumo, e a tela segue direto para as telas e as cartas.
- **Sem próximos passos:** a carta não aparece.
- **Movimento:** entrada escalonada das cartas e abertura a partir do toque, como no resto da plataforma. Os ícones mantêm o gesto de `styles/motion.css`, que o protótipo não reproduz. A primeira carta inclina menos ao passar o mouse, porque é larga. Com `prefers-reduced-motion`, nada se move.
- **Celular:** a página cheia tem cerca de 2.850 px em 390 px de largura, e a prioridade 1 aparece na primeira tela.

### Onde foi parar cada campo

| Campo | Hoje | Na tela nova |
|---|---|---|
| Prioridades: item, tipo, frentes, impacto, esforço, tela | Carta Resumo | Na tela, todas. Da quarta em diante, tipo e frentes ficam na carta em foco, com o texto inteiro |
| Maior risco | Carta Resumo | Topo, e inteiro na carta do resumo |
| Recomendação principal | Carta Resumo | Cartas do resumo e dos próximos passos |
| Próximos passos e donos | Carta Resumo | Carta Próximos passos; o primeiro aparece no rodapé dela |
| Resumo | Topo e carta Resumo | Carta do resumo, pelo link do topo |
| Notas de usabilidade e maturidade | Topo e cartas | Cartas das frentes e carta do resumo |
| Momento | Topo | Carta do resumo e link das ferramentas |
| Ver ferramentas do momento | Topo | Topo, ao lado do resumo |
| Core action | Topo e Métricas | Carta Tagueamento, com "a confirmar", e carta do resumo |
| Heurística: resumo, achados, princípio, recomendação, acertos, perguntas | Carta Usabilidade | A mesma carta, em abas. Os achados também nas cartas da tela e da prioridade |
| Métricas: pontos por camada, porquê, pergunta, gatilho, atributos, métrica, lacunas | Carta Tagueamento | A mesma carta, uma aba por camada. Os pontos também na carta da tela |
| Estratégia: problema, gaps, fonte, cenários, horizontes, dicas, provocações, acertos, leituras | Carta Leitura estratégica | A mesma carta: o problema no topo e o resto em abas |
| Suposições do agente | Drop down no topo | Carta em foco, pelo link do rodapé |
| Frente que não rodou e o motivo | Uma caixa por frente | Uma linha no rodapé, agrupada por motivo |
| Data e modelo | Topo | Rodapé |

## Decisões

- 01/01/2027: o estudo vai até o protótipo da recomendada, sem desenvolvimento (Gabriel pediu um estudo).
- 01/01/2027: a regra "nada abre em drop down" (Gabriel, 01/01/2027) vale para todas as opções. A thread "Padronizar abertura de detalhes" troca o drop down das suposições na tela atual; aqui se decide onde elas moram na tela nova.
- 01/01/2027: o link das ferramentas do momento fica no topo, porque é o caminho que a pessoa segue depois da análise (PM).
- 01/01/2027: com PDF ou apresentação entre as telas, a tira de miniaturas some, para não mostrar a imagem errada (PM e designer).
- 01/01/2027: a ligação exata entre prioridade e achados e um "porquê" escrito pela análise dariam o maior ganho, mas pedem um campo novo no resultado. Fica como segundo passo, se o Gabriel quiser (PM).
