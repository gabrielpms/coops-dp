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

A preencher pelo designer.

## Decisões

- 01/01/2027: o estudo vai até o protótipo da recomendada, sem desenvolvimento (Gabriel pediu um estudo).
- 01/01/2027: a regra "nada abre em drop down" (Gabriel, 01/01/2027) vale para todas as opções. A thread "Padronizar abertura de detalhes" troca o drop down das suposições na tela atual; aqui se decide onde elas moram na tela nova.
