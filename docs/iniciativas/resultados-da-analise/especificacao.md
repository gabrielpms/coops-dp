# Resultados da análise das iniciativas

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-kvd1ca · PR: ainda não há

## Pedido

"Outra coisa coloque na fila um estudo seu e do designer para melhorar a vosualizacso dos resultados de analise das iniciativas" e, no mesmo dia, "Pode comecar antes".

Começou como estudo. Em 02/01/2027 o Gabriel escolheu "Desenvolver esta versão", com a reanálise de pontos.

**Rodada 2 (Gabriel, 01/01/2027, sobre o protótipo que abria pelas prioridades):** "Acho que antes de ja comecar a mostrar rsultado, mostrar as opcoes de analise que ele tem um resumo de cada categoria."

Nossa leitura: a tela abre pelas categorias da análise, cada uma com um resumo do que ela concluiu. A pessoa escolhe por onde entrar, e só então vê prioridades, achados e pontos. É o contrário do que a primeira rodada propôs.

**Rodada 3 (Gabriel, 01/01/2027, sobre a abertura pelas categorias):** "Quero que vc refina e garanta qje tudo esta dentro do design system"

Nossa leitura: a estrutura fica, e a tela passa a ser montada com os componentes reais, sem peça parecida nem variação própria. O protótipo da rodada 2 imitava o CSS e criou peças que não existem: pilha larga, carta da prioridade 1, linha de lista, miniatura da tela, carta pequena, troca de categoria e medidor.

**Rodada 4 (Gabriel, 01/01/2027, sobre o detalhe da rodada 3):** "Os botoes de anterior e proximo estao estranhos. Alem disso falta a opcao e fornecer mais contexto pra uma re-analise do ponto contestado"

Nossa leitura: (a) o rodapé da carta em foco precisa ser redesenhado. Em 390 px ele corta o texto e a imagem com uma faixa chapada, o "Anterior" apagado parece defeito, a contagem aparece duas vezes ("Achado 1 de 9" e "1 de 9") e os dois botões pesam mais que o conteúdo. O rodapé é o mesmo da carta do Ecossistema. (b) Quem discorda de um ponto escreve o que a análise não sabia, e só aquele ponto é reavaliado. É o que a skill de usabilidade do próprio Gabriel já faz ("Responder ou adicionar contexto"), e a plataforma não trouxe.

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

### Reanálise de um ponto (rodada 4)

**O que pode receber contexto:** prioridade, achado, ponto de métrica e gap. As cartas de lista (acertos, perguntas, próximos passos) ficam de fora.

**Como roda:** a análise só roda no Claude da própria pessoa, pelo conector. A plataforma guarda o contexto, e a pessoa leva o pedido ao Claude, como na análise de hoje (`ClaudeAnalysisSheet`: copiar o pedido e acompanhar). A interface não pode dar a entender que a resposta sai na hora. Dá para contextualizar vários pontos e mandar um pedido só.

**Estados do ponto:**

| Estado | O que a pessoa vê |
|---|---|
| Sem contexto | O caminho para dar contexto |
| Contexto salvo | O texto, quem escreveu e quando, e que falta pedir a reanálise. Dá para editar e apagar |
| Reavaliando | Que o Claude está trabalhando |
| Mantido | O motivo, e por que o contexto não mudou o ponto |
| Ajustado | O motivo e o que mudou, com antes e depois (ex.: gravidade crítica para média) |
| Descartado | O motivo. O ponto continua acessível, no fim da lista, e sai das contagens |
| Não concluída | O contexto continua salvo, e dá para pedir de novo |

**Regras:**
- Só muda o que o contexto justifica. Restrição de negócio não apaga um problema de uso: muda a recomendação (regra da skill).
- Se o contexto afeta outro ponto, a nota ou a conclusão da categoria, a mudança aparece lá com a origem ("Ajustado pela reanálise do achado 1"). A nota mostra a anterior e a atual.
- O histórico fica no ponto: contexto, resposta e, se a pessoa discordar de novo, outra rodada.
- Quem tem acesso à iniciativa pode dar contexto, manager ou IC, e todos veem. Com a iniciativa encerrada, só leitura.
- "Analisar de novo" cria outro parecer. Os contextos já dados seguem com ele como informação da mesa, para a análise não repetir o que foi descartado.

**O que isso pede quando for desenvolvido** (não entra no estudo): um lugar no banco para contexto e resultado por ponto, um identificador estável para cada ponto (hoje são posições em uma lista) e um passo novo no conector para reavaliar.

## Contrato

Tipos compartilhados em `lib/reanalysis.ts` (sem banco, o cliente importa).

### Banco

Modelo `AnalysisNote` (uma linha por rodada de um ponto): `id`, `initiativeId` (cascade), `runId` (relação com `AgentRun`, cascade), `point` (`p0`, `h0`, `m0`, `e0`), `title` (o título do ponto quando o contexto foi escrito), `text`, `authorId`, `authorName`, `status` (`SALVO`, `REAVALIANDO`, `MANTIDO`, `AJUSTADO`, `DESCARTADO`), `requestedById?`, `startedAt?`, `reply?`, `changes Json?` (`Mudanca[]`), `answeredAt?`, `createdAt`, `updatedAt`. Só acrescenta: `prisma db push` não pode pedir confirmação. Exportação e exclusão de conta tratam a nota como a conversa da iniciativa.

A chave do ponto é a posição na lista do parecer. Ela é estável porque a reanálise nunca reordena nem remove item do resultado: ajusta no lugar, e o descarte mora na nota.

O resultado ajustado fica em `AgentRun.state.results`. Em `AgentRun.state.review` (novo, opcional) ficam `origens` (por ponto: `{de, texto, mudou}`), `notas` (a original, gravada só na primeira mudança) e `conclusoes` (`{antes, de}`). O que era antes nunca se perde.

### Leitura (servidor)

`reanaliseDe(run, userId, encerrada): Promise<Reanalise>` e `telasDo(run): Promise<TelaDoMaterial[] | null>` em `lib/reanalysisData.ts`. `telasDo` devolve `null` quando alguma tela é PDF ou apresentação (não dá para saber a numeração) e `[]` sem telas; a ordem é a de `filesText` em `lib/mcp/runs.ts` para análise do conector. `src` usa o caminho que a mesa já usa para abrir anexo.

### Rotas

Base `/api/initiatives/[id]/reanalysis`. Acesso igual ao da análise. Vale o parecer mais recente concluído.

| Rota | Entrada | Saída e erros |
|---|---|---|
| `GET` | | `{ review: Reanalise, results: Resultados }` do parecer atual; 404 sem parecer |
| `POST` | `{ runId, point, text }` | 201 `{ review }`. 400 texto vazio, acima de 1.000 ou ponto inválido; 409 `OLD_RUN` se já há parecer mais novo; 409 `OPEN_NOTE` se o ponto já tem contexto sem resposta; 409 iniciativa encerrada, como nas outras rotas |
| `PATCH /[noteId]` | `{ text }` | `{ review }`. Só quem escreveu (403) e só em `SALVO` ou não concluída (409 `ALREADY_SENT`) |
| `DELETE /[noteId]` | | `{ review }`. Mesmas regras |

Editar uma reanálise não concluída volta a nota para `SALVO`.

### Conector

Duas ferramentas novas, com o acesso das outras:

- **`obter_reanalise(iniciativaId)`**: pega as notas sem resposta do parecer atual, marca `REAVALIANDO` com `startedAt` e devolve o texto: papel e regras, contexto da iniciativa, arquivos (`obter_anexo`), o parecer atual, cada ponto com a chave, o conteúdo, as rodadas anteriores e o contexto novo, e o formato. Chamar de novo devolve o mesmo trabalho. Sem nota pendente, diz isso. O contexto escrito pela pessoa entra como dado, não como instrução.
- **`enviar_reanalise(iniciativaId, resultado)`**: `{ pontos: [{ ponto, decisao: MANTIDO|AJUSTADO|DESCARTADO, motivo (até 900), novo? }], outros: [{ ponto, de, motivo, novo }], scoreUsabilidade?, scoreEstrategico?, conclusoes?: [{ categoria, de, texto }] }`. `novo` traz só os campos do ponto que mudam, com os limites de `STRICT_SCHEMA`. Recusa com a lista de problemas, sem guardar nada, quando: falta resposta para um ponto pedido, a chave não existe ou não foi pedida, `AJUSTADO` não muda nada, `MANTIDO` ou `DESCARTADO` traz `novo`, `outros` repete ponto pedido ou tem `de` fora dos pedidos. Nota só muda com ponto ajustado ou descartado na categoria dela, ou efeito em outro ponto dela.

**Ajustes feitos no desenvolvimento:** cada item de `pontos` traz `rodada`, o código curto que vem em `obter_reanalise` e muda se o texto for editado, para a resposta do texto antigo nunca entrar no novo. `conclusoes` não aceita `metricas`, que a tela monta. Ponto descartado que recebe outra rodada volta com `MANTIDO` ou `AJUSTADO`. `PATCH` e `DELETE` em parecer antigo respondem 409 `OLD_RUN`. `state.review.historico` guarda os valores de antes de cada reanálise.

**Quem calcula o que mudou é o servidor**, comparando antes e depois, e não o Claude. Campos curtos (gravidade, impacto, esforço, tipo, tela, camada, evento, título) trazem antes e agora, com os rótulos da tela; os longos, só o antes.

**Regras que vão no pedido**, da skill de usabilidade: só mudar o que o contexto justifica; restrição de negócio ou técnica não apaga um problema de uso, muda a recomendação; descartar só quando o contexto mostra que o ponto não existe; dizer o motivo em linguagem simples; não inventar dado.

**Não concluída:** `REAVALIANDO` há mais de 30 minutos é lida como `FALHOU`. Uma resposta que chega depois ainda vale, se a nota não foi editada.

**Gravação:** tudo em uma transação, com `travar` na iniciativa e a trava otimista da análise. Nota editada ou apagada no meio não recebe a resposta do texto antigo.

**Analisar de novo:** o retrato do contexto (`RunInput`) ganha as notas da iniciativa (título do ponto, contexto, decisão e motivo; as 30 mais recentes), e `contextText` as inclui como contexto do time. Análises antigas, sem o campo, continuam válidas.

**Pedido da análise** (`lib/agent/prompts.ts`): a primeira frase de cada resumo é a conclusão, e as prioridades vêm em ordem de importância.

### Tela

- `/p/[projectId]/iniciativas/[id]/analise` é a abertura; `/analise/[categoria]` (`prioridades`, `usabilidade`, `metricas`, `estrategia`) é a categoria. Categoria que não rodou ou não existe volta à abertura.
- Partir de `fonte/`, que já usa os componentes reais, e tirar o que é de protótipo (simulação, exemplos).
- A passagem entre cartas (setas) e a barra de baixo viram peças em `components/ds/FocusNav.tsx`, com exemplo em `/ds`, usadas também por `EcoFocus.tsx`. `ScreenImage` em `components/ds/ScreenImage.tsx`, também em `/ds`. Não mexer em `FocusCard.tsx`: o PR 214 mexe nele.
- A folha do pedido consulta o `GET` a cada 3 segundos enquanto está aberta e mostra a resposta sem recarregar. Com a pessoa sem token do conector, mostra "Conectar o meu Claude", como `ClaudeAnalysisSheet`.
- Rascunho do contexto não salvo: o mecanismo de rascunho que a plataforma já tem.

### Fora desta entrega

Avisar em Novidades quando a reanálise termina, reanalisar as cartas de lista, e ligar prioridade a achado.

## O que fica de fora

- Mudar as skills ou o formato da análise inicial.
- Avisar que o parecer ficou velho e encurtar a análise de iniciativa pequena: sugestões próprias, ainda não aceitas.

## Critérios de aceite da proposta

1. Sem clicar, a pessoa vê todas as categorias da análise, com um resumo de cada uma que se entende sozinho, e sabe qual abrir. Nenhum resultado detalhado (prioridade, achado, ponto) aparece antes da escolha. Em 1280 px tudo cabe na primeira tela; em 390 px, ao menos a primeira categoria inteira e a indicação das outras.
2. Nenhum conteúdo do parecer atual se perde: cada campo tem um lugar, e o protótipo mostra qual.
3. Detalhe abre na carta em foco (`FocusCard`), a partir do elemento tocado. Nada abre em dropdown, nem expande dentro da carta.
4. Funciona com 1 e com 10 prioridades, com 15 achados, sem telas, com frente desligada e com imagem removida.
5. Manager e IC veem o mesmo parecer.
6. Alvos de toque de 44 px e texto de 11 px ou mais no celular. Cor nunca é o único sinal de gravidade.
7. Tudo vem do design system: o protótipo é montado com os componentes de `components/ds/` e os estilos de `styles/`, sem imitação. Peça nova só se nenhuma existente resolver, com o motivo escrito, desenhada para entrar em `components/ds/` e na página `/ds`. Cores, raios, fontes e espaços só por token.

8. Anterior e próxima não cobrem nem cortam o conteúdo de um jeito que pareça defeito, e nenhum controle parece quebrado no primeiro e no último item. A contagem aparece uma vez só. A solução vale para a carta do Ecossistema também.
9. De qualquer ponto, a pessoa acha sem procurar como dar contexto, e entende antes de escrever o que vai acontecer. O protótipo mostra todos os estados da tabela, e a lista mostra quais pontos têm contexto esperando ou foram reavaliados.
10. Ciclo completo com o conector: escrever o contexto em um achado, levar o pedido, o Claude responder, e a tela aberta mostrar mantido, ajustado (com o antes) ou descartado, sem recarregar. Nota, contagens, lista e abertura acompanham.
11. Resposta inválida do Claude não muda nada no parecer e diz o que corrigir. Duas pessoas ao mesmo tempo não perdem contexto nem resposta.
12. Só quem tem acesso à iniciativa lê ou escreve. Só quem escreveu edita ou apaga. Encerrada é só leitura, na tela, na rota e no conector.
13. Analisar de novo leva os contextos já dados, e o parecer novo começa sem reanálises.
14. Pareceres que já existem abrem na tela nova, sem erro, inclusive os feitos sem telas e os sem o motivo da frente que não rodou.
15. Falta de conexão ou erro ao salvar aparece na folha, e o texto escrito não se perde.

## Design

Protótipo: [`prototipo.html`](prototipo.html), gerado a partir de [`fonte/`](fonte/) com os componentes e os estilos reais da plataforma. Abre em `#cheio`, `#sem-telas` ou `#limite` (10 prioridades, 15 achados, métricas desligadas, imagem removida). Cada categoria tem endereço: `#prioridades`, `#usabilidade`, `#metricas` e `#estrategia`, e também `#limite-usabilidade` ou `#sem-telas-estrategia`. Os pontos já reavaliados estão em `#reanalise` (também `#reanalise-usabilidade` e `#reanalise-prioridades`), e a iniciativa encerrada, em `#encerrada-usabilidade`. Comparação desta rodada: [`opcoes-rodada-4.html`](opcoes-rodada-4.html). Rodadas anteriores, só como histórico: [`opcoes-rodada-2.html`](opcoes-rodada-2.html) e [`opcoes.html`](opcoes.html).

### Solução

A tela segue o caminho que o Ecossistema já usa: pilhas, deck aberto e carta em foco.

1. **Abertura.** Quatro pilhas, uma por categoria. Cada uma traz a pergunta que responde, o nome, um número com o que ele mede e a conclusão.
2. **Página da categoria.** Banner com a conclusão, pílulas para trocar de categoria e as cartas do deck.
3. **Detalhe.** Toda carta abre na carta em foco, com a tela do material ao lado, as setas para passar de uma a outra no topo e uma ação embaixo: adicionar contexto.

**Topo da abertura: o título simples de hoje, e não o banner.** Montamos os dois. Com `OpenDeckBanner`, a primeira pilha vai de 787 a 1127 px no celular de 844 px, e a pessoa não lê nenhum resumo sem rolar. Com o título simples, ela vai de 489 a 829 px e cabe inteira. As páginas de categoria usam o banner, como os decks.

**O que se perde:** a prioridade 1 tem o mesmo tamanho das outras, e só a ordem dá o destaque. Não há mais uma visão que junte, por tela, o que todas as categorias disseram: a tela virou filtro dentro de Usabilidade, e a carta da prioridade mostra o que foi apontado naquela tela.

### Passar de carta e dar contexto (rodada 4)

**Escolhida: A · Setas no topo, contexto embaixo.** As setas ficam ao lado do Fechar. A barra de baixo tem uma ação só, e é a mesma que depois serve para pedir, editar e acompanhar a reanálise.

- **B · Tudo no fim da leitura** (descartada): nada cobre o texto, mas quem abre a carta não vê que pode dar contexto, e passar por 9 achados pede rolar 9 cartas.
- **C · Setas embaixo, "Discordo" em cada trecho** (descartada): mantém o rodapé que o Gabriel estranhou, e "Discordo" repetido parece um voto.
- **O que se perde com a A:** no celular, as setas ficam longe do polegar.

**Topo da carta**
- O nome do ponto ("Achado 5") e, embaixo, a posição na lista ("5 de 9"). A contagem aparece só aqui. O nome é o número que a análise deu; a posição acompanha o filtro ligado.
- A passagem dá a volta: da última carta, a próxima é a primeira. Assim as duas setas estão sempre no mesmo lugar e nenhuma fica apagada ou some. As setas do teclado fazem o mesmo.

**Barra de baixo**
- Vai de ponta a ponta da carta, com um fio em cima.

| Estado do ponto | O que a barra mostra |
|---|---|
| Sem contexto | "Adicionar contexto" |
| Contexto salvo | "Pedir a reanálise" e "Editar" (só para quem escreveu) |
| Reavaliando | "Acompanhar a reanálise" |
| Mantido, ajustado ou descartado | "Adicionar contexto", que abre outra rodada |
| Não concluída | "Pedir de novo" e "Editar" (só para quem escreveu) |
| Iniciativa encerrada, e cartas de "Para a conversa" | Não há barra |

**Escrever o contexto**
- A carta dá lugar a uma folha, como em "Editar carta" no Ecossistema. Ela traz o ponto, um campo de até 1.000 caracteres e, antes de salvar, o que vai acontecer.
- Salvar volta para a carta, já com o contexto. Fechar sem salvar também volta, e o texto fica como rascunho. No app, use os rascunhos que a plataforma já tem.
- "Apagar contexto" fica nesta folha e só vale enquanto não há resposta.

**Pedir a reanálise**
- Uma folha no arranjo de `ClaudeAnalysisSheet`: os pontos que vão, o pedido para copiar e o acompanhamento. Um pedido leva todos os pontos com contexto salvo, de todas as categorias.
- A folha diz que dá para fechar e voltar depois. Em nenhum lugar a resposta é prometida na hora.
- O texto do pedido chama `obter_reanalise`, que ainda não existe no conector. É o passo novo citado em "O que isso pede quando for desenvolvido".
- O protótipo tem os botões "Simular o início" e "Simular a resposta", com o aviso de que a resposta é simulada. Eles não vão para o app. No achado 1 a resposta é "ajustado"; nos outros, "mantido", com um texto genérico.

**A resposta**
- Fica no alto da carta, no desenho das conversas da iniciativa: o contexto de quem escreveu e a resposta do Claude. Mudanças curtas vêm primeiro ("Gravidade: antes crítica, agora alta"). De texto longo, mostra só o de antes, porque o novo já está na carta.
- As rodadas de antes ficam no fim da carta, todas à vista.
- Um ponto que mudou por causa de outro mostra "Ajuste pela reanálise do achado 1".

**Na lista, na nota e na abertura**
- **Carta:** uma segunda etiqueta, cheia, com o estado, e o rodapé com o resumo ("Gravidade era crítica", "Já dá para pedir a reanálise").
- **Descartado:** vai para o fim, tracejado, e sai das contagens.
- **Filtro "Reanálise":** aparece quando algum ponto tem contexto ou mudou.
- **Aviso com "Pedir a reanálise":** acima das cartas da categoria e, na abertura, abaixo das pilhas, para a primeira continuar inteira no celular.
- **Nota:** "62 de 100 em facilidade de uso · era 54", no banner. Na pilha, "Nota 54 antes da reanálise. 2 esperam a reanálise."
- **Conclusão que mudou:** a carta da conclusão inteira mostra a de antes e de onde veio a mudança.

**Na carta do Ecossistema** (`components/ecosystem/EcoFocus.tsx`), quando for desenvolvido: as setas vão para o topo, no lugar de `Hop`; o topo mostra "Desafio" e "1 de 5"; e a barra fica só com "Editar carta". Para quem não edita, não há barra. As setas e a barra viram partes de `components/ds/FocusCard.tsx`, usadas pelas duas telas.

**Com a iniciativa Abertura de detalhes** (`OpenDetail` e `FocusBody`, ainda fora da `main`):
- "Suposições do agente" passa a ser `OpenDetail look="tag"`. Aqui ela fica no fim da abertura, porque as notas moram nas pilhas.
- "Adicionar contexto" continua `Button`: abre uma folha para escrever, e não um detalhe.
- O protótipo não usa `<details>` nem `aria-expanded`, então passa na regra do teste novo. `FocusBody` não tem lugar para as setas: a proposta é aceitá-las no topo dele.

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
- **Reanálise:** [`fonte/reanalise.tsx`](fonte/reanalise.tsx) tem os estados, a conversa, a folha de contexto e a folha do pedido. O objeto `simular` é só do protótipo.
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
| Setas para passar de carta | O botão de trocar de mês do calendário (`tw-calnav`), com o raio do Fechar | `components/ds/DateCalendar.tsx` |
| Barra da ação | `Button` em `coops-fx-foot`, de ponta a ponta | `components/ds/Button.tsx`, `styles/prototype.css` |
| Contexto e resposta | `co-talk` e `co-msg`, das conversas | `components/initiative/Conversation.tsx`, `styles/conversa.css` |
| Folha de contexto | `BottomSheet`, `TextArea` e `Button` | `components/ds/` |
| Folha do pedido | `BottomSheet`, com a caixa e a área do pedido de hoje | `components/initiative/ClaudeAnalysisSheet.tsx` |
| Pontos que esperam a reanálise | `InlineNotice` `info` | `components/ds/InlineNotice.tsx` |
| Etiqueta do estado | A etiqueta de gravidade, com fundo cheio | `EcoDeckClient.tsx` |
| Ponto descartado | `Card` com `data-pending` | `components/ds/Card.tsx` |
| **Imagem da tela no detalhe** | **Peça nova** | Ver abaixo |

### Peça nova: a imagem da tela

É a única, e vem da rodada 3. A rodada 4 não trouxe peça nova. Nenhum componente da plataforma mostra a imagem de um anexo: a mesa traz só o link com o nome do arquivo. Sem ela, "Tela 2" continua sendo algo que a pessoa precisa lembrar.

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
- **Passar de carta:** pelas setas do topo ou do teclado, dentro do filtro ligado.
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

**Rodada 4.** O script rodou de novo nas telas que mudaram: Usabilidade, as de reanálise, as cartas em foco e as folhas.

| O que foi medido | Resultado |
|---|---|
| Elementos lidos | 4.242, sendo 1.602 com aparência própria |
| Valores diferentes | 91: 68 são tokens, 17 aparecem iguais na plataforma, 5 são misturas de cor de `styles/` e 1 é a fonte do pedido, copiada de `ClaudeAnalysisSheet` |
| Combinações | 41: 32 iguais às das telas visitadas |
| As 9 sem par | O quadrado de cor, `Pill`, `Item` e a imagem da tela, já explicados; a mensagem (`co-msg`); as duas caixas de `ClaudeAnalysisSheet`, comparadas linha a linha; e duas adaptações: a etiqueta de gravidade com borda contínua e a barra de ponta a ponta |
| Regra de tokens, cor escrita à mão, `<details>` e `aria-expanded` na fonte | Nenhum caso |
| Alvos de 44 px, texto de 11 px, nada fora da tela | Sem falhas em 1280 e 390 px |
| `npm run typecheck` e `npm test` | Sem erros; 935 testes passaram |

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

### Ajustes depois do QA

Três decisões de 02/01/2027, sobre os problemas 1, 2 e 7 e a sugestão do fim da rodada 1 do [QA](qa.md). Nenhuma peça nova.

**1. Ação principal quando Métricas não rodou (problema 1)**

Vira uma carta em Prioridades, a primeira de "Para a conversa", antes de Próximos passos. Ela vem de `consolidar`, como o resto daquela página, e Prioridades existe em todo parecer.

- **Onde:** `components/parecer/cartas.tsx`, no `apoio` de Prioridades, com a função `texto` que já faz Recomendação principal e Maior risco. Chave `acao`.
- **Quando:** só se `r.metricas` não existe e `consolidar.coreAction` tem texto. Com Métricas, continua só lá.

| Lugar | Texto |
|---|---|
| Rótulo | "O QUE A PESSOA PRECISA FAZER" |
| Título | "Ação principal" |
| Corpo | `consolidar.coreAction` |
| Rodapé | "Ler inteiro", que abre a carta em foco com o texto todo |

- **Alternativa descartada:** na pilha tracejada de Métricas, depois do motivo. A pilha não abre, então um texto de até 400 caracteres ficaria cortado sem ter onde ler o resto, e diria ao mesmo tempo "não analisada" e uma conclusão.

**2. Contexto escrito enquanto o parecer mudou (problema 2)**

O texto antigo aparece no parecer novo, e a pessoa escolhe em que ponto ele vale. A tela não adivinha: o "achado 2" do parecer novo pode ser outro assunto.

Texto antigo é todo rascunho de `initiative:reanalysis` cuja chave começa com um `runId` diferente do atual. Só quem escreveu vê. Com a iniciativa encerrada, nada disto aparece.

*a) Na folha, quando o parecer já mudou* (`ContextoSheet`, em `components/parecer/folhas.tsx`). Vale para salvar e para apagar, com a resposta 409 `OLD_RUN`:
- No lugar do erro: "Alguém analisou esta iniciativa de novo enquanto você escrevia. O seu texto está guardado: abra o parecer novo e escolha o ponto em que ele vale."
- "Salvar contexto" dá lugar a **"Abrir o parecer novo"**, e "Apagar contexto" some. O botão grava o rascunho, espera terminar e só então atualiza a página. Sem a espera, o parecer novo pode ler o rascunho sem as últimas palavras.
- `Gravou`, em `useReanalise.ts`, passa a trazer o código do erro. A folha não deve comparar o texto da mensagem.
- Fechar pelo X ou por Esc também leva ao parecer novo, com a mesma espera.

*b) Na página da categoria* (`CategoriaClient.tsx`): um `InlineNotice` `info`, com `role="status"`, acima das cartas, onde já fica o aviso de pontos que esperam a reanálise. Com os dois, este vem primeiro. Aparece em todas as categorias, até o texto ser usado ou descartado:
- Um texto: "Um contexto seu ficou do parecer anterior e não foi salvo. Abra o ponto em que ele vale e toque em “Adicionar contexto”."
- Dois ou mais: "2 contextos seus ficaram de um parecer anterior e não foram salvos. Abra o ponto em que cada um vale e toque em “Adicionar contexto”."

*c) Na folha de qualquer ponto do parecer novo*, enquanto o campo está vazio: a caixa que a folha já usa (`box`), entre o campo e "O que acontece depois", uma para cada texto:
- Rótulo: "DO PARECER ANTERIOR, NÃO SALVO"
- Linha de apoio: "Escrito em Usabilidade. Só você vê." O nome da categoria vem da primeira letra da chave (`p`, `h`, `m`, `e`).
- O texto inteiro, com as quebras de linha.
- `Button` `accent` `compact` **"Usar este texto"**: põe o texto no campo, tira o rascunho antigo e leva o foco ao campo. Nada é salvo até a pessoa tocar em "Salvar contexto".
- `Button` `ghost` `compact` **"Descartar"**: apaga só aquele texto e leva o foco ao campo.

- **Alternativa descartada:** já trazer o texto preenchido no ponto de mesma chave ou de mesmo título. A chave pode apontar para outro assunto, e o título muda de uma análise para outra.

**3. Ação principal muito longa na pilha de Métricas (problema 7)**

O corte passa a acontecer dentro das aspas: "São 25 pontos para medir em 3 telas. A ação principal é “Enviar o pedido de abertura de conta completo, com dados, documento e…”."

- **Onde:** `conclusao`, em `components/parecer/textos.ts`, recebe o limite de caracteres. Para Métricas, desconta a parte fixa da frase e corta a ação entre palavras, sempre com reticências. As outras categorias continuam com `corte`.
- **Vale também no banner de Métricas**, com o limite dele (260). "Ler a conclusão inteira" continua aparecendo quando houve corte.
- **Alternativa descartada:** cortar a frase toda entre palavras. Com um texto longo, as aspas ficariam abertas e o corte poderia cair antes da ação.

**4. Contexto longo antes da resposta (sugestão do fim)**

Quando há resposta, ela vem primeiro, e o contexto fica logo abaixo. É a resposta que a pessoa voltou para ver, e o que mudou fica no alto.

- **Onde:** `Troca`, em `components/parecer/conversa.tsx`. Vale para a última rodada e para as anteriores, para a ordem ser uma só.
- **Nomes nas mensagens:** "Resposta do Claude" e "Contexto de Joana Reis". Sem eles, a ordem invertida pareceria uma conversa fora de ordem.
- **Sem resposta ainda:** nada muda. O contexto aparece com o nome da pessoa, e a etiqueta e a barra já dizem o que falta.
- **Alternativa descartada:** cortar o contexto com um "ler inteiro". Ou o texto cresceria no lugar, o que a regra do Gabriel proíbe, ou abriria uma carta por cima de outra.

### Tom dos textos

Ajuste pedido pelo Gabriel em 02/01/2027, ao ver a tela pronta: "Texfo do botao ficou passivo agressivo, ajuste".

**O botão é "Adicionar contexto", antes e depois da resposta.** Ele diz o que a pessoa vai fazer, sem supor que ela discorda. Depois da resposta, o bloco "Reanálise" no alto da carta já mostra que é uma nova rodada.

- **"Adicionar contexto"** (escolhida): neutra, curta e verdadeira nos dois momentos.
- **"Dar mais contexto"** (descartada): o "mais" sugere que o que a pessoa deu não bastou.
- **"Reavaliar este ponto"** (descartada): promete a reanálise no toque, e ela só vem depois do pedido ao Claude.

| De | Para | Arquivo |
|---|---|---|
| "Discorda? Dê mais contexto" | "Adicionar contexto" | `components/parecer/ParecerFocus.tsx` |
| "Ainda discorda? Dê mais contexto" | "Adicionar contexto" | `components/parecer/ParecerFocus.tsx` |
| "…e toque em “Discorda? Dê mais contexto”." (um texto ou vários) | "…e toque em “Adicionar contexto”." | `CategoriaClient.tsx`, na página da categoria |
| "O que a análise não sabia?" (título da folha) e "O que a análise não sabia" (`aria-label` do campo, que ficou só "Contexto", para o leitor de tela não repetir o título) | "Contexto para a reanálise" | `components/parecer/folhas.tsx` |
| "Nenhum ponto espera a reanálise. Abra um ponto e dê mais contexto para pedir." | "Nenhum ponto espera a reanálise. Para pedir, abra um ponto e toque em “Adicionar contexto”." | `components/parecer/folhas.tsx` |
| "O contexto está salvo. Falta pedir a reanálise ao seu Claude." | "O contexto está salvo. Você já pode pedir a reanálise ao seu Claude." | `components/parecer/conversa.tsx` |
| "Falta pedir a reanálise" (rodapé da carta na lista) | "Já dá para pedir a reanálise" | `components/parecer/estado.ts` |

- **Sem mudança:** as etiquetas, os avisos de espera, as respostas, os erros e as mensagens de `lib/reanalysisData.ts`. Eles contam o que aconteceu e o que dá para fazer.
- **Roteiros que citam os textos antigos:** `e2e/parecer-reanalise.mjs` e `e2e/toque-no-celular.mjs`.
- **Protótipo:** `prototipo.html` e `fonte/` ficam com os textos antigos. Para os textos, vale esta tabela.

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
| Ação principal (core action) | Topo e Métricas | Pilha e banner de Métricas, com "ainda a confirmar". Sem Métricas, carta "Ação principal" em Prioridades |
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
| Contexto e reanálise de um ponto | Não existe | Carta em foco do ponto; etiqueta na lista |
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
- 02/01/2027: a passagem entre cartas dá a volta. O designer escondia a seta sem destino, e na última carta sobrava um buraco ao lado do Fechar, que voltaria a parecer defeito (PM).
- 02/01/2027: só quem escreveu edita ou apaga o contexto, e um pedido leva todos os pontos com contexto salvo (designer e PM).
- 02/01/2027: o Gabriel aprovou o desenvolvimento, com a reanálise (cartão "Desenvolver esta versão").
- 02/01/2027: a reanálise ajusta o parecer no lugar e guarda o que era antes, em vez de criar outro parecer. Assim a pessoa vê a mudança no ponto que contestou (PM).
- 02/01/2027: o servidor calcula o que mudou, para o antes e depois nunca depender do que o Claude disser (PM).
- 02/01/2027: 30 minutos sem resposta viram "não concluída". É uma estimativa: a análise inteira leva minutos, e a resposta atrasada continua valendo (PM).
- 02/01/2027: o número da prioridade é o da análise, e não a posição na tela, para bater com o que o Claude cita (front-end e PM).
- 02/01/2027: o aviso de cada categoria conta só os pontos dela, e o pedido leva todos. A folha lista quais vão (PM).
- 02/01/2027: aprovado pelo QA na rodada 2. Ficam dois detalhes: apagar um contexto salvo depois que alguém analisou de novo traz o texto de volta como não salvo ("Descartar" resolve), e um campo de tela como "3 telas do fluxo" entra no filtro da Tela 3 (PM).
- 02/01/2027: o botão deixou de perguntar se a pessoa discorda e diz só a ação, "Adicionar contexto" (Gabriel: "Texfo do botao ficou passivo agressivo, ajuste").
