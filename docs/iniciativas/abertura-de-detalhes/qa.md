# QA · Abertura de detalhes

## Rodada 1 · 01/01/2027 · commit e3137ad · **REPROVADO**

Os 8 critérios da especificação passam. Reprova por uma regressão em outra iniciativa: em 390 px, o sinal novo derruba "Meu ano" para uma linha própria no perfil, e o roteiro `linha-do-tempo` falha aqui e no GitHub.

### Critérios de aceite

Testados como manager e IC, em 1280 px com mouse e teclado e em 390 px com toque, em servidor de produção com banco descartável.

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | passou | Suposições, "Ver tudo" (mesa e confere) e "e mais N": nada muda de lugar; Esc, Fechar e clique fora fecham; o foco volta ao botão |
| 2 | passou | Texto inteiro comparado com o do banco, 8 suposições na ordem, 8 participantes; conteúdo longo rola com o Fechar à vista |
| 3 | passou | Texto curto sem "Ver tudo"; 6 participantes sem "e mais", 8 com "e mais 2" |
| 4 | passou | Vazio e só espaços não gravam, avisam e devolvem o foco; clique duplo grava um; continua ao recarregar; erro 500 guarda o texto |
| 5 | passou | Manager e IC iguais; encerrada abre suposições e participantes |
| 6 | passou | Nada vaza nas cartas novas em 390 px; tag e "e mais" com 44 px medidos no toque |
| 7 | passou | No endereço longo do design system: cinco exemplos abrem e devolvem o foco; menu sempre aberto; a busca filtra e volta. 390 px sem rolagem lateral |
| 8 | passou | Em uma cópia: `<details>`, `aria-expanded` novo e um segundo `aria-expanded` em arquivo de exceção fazem o teste falhar |

### FocusCard no `body`

Conferidos Skills, Entregas, Jornada, Brain gym (estudo e sugestão), Registros (feedback, check-in e promoção), deck de squad (Desafios), Ecossistema, etiqueta da conversa e parecer: manager e IC, 1280 e 390 px. Abre, prende o foco, rola, fecha por Esc e clique fora, devolve o foco, não move a página e não perde fonte nem cor. As setas do Ecossistema continuam trocando a carta. "Editar" em Entregas, squad e Ecossistema fecha a carta e sobe o painel, com foco nele; Esc libera a rolagem da página. Nenhum erro no console.

### Problemas

1. **Importante, regressão · `dev-frontend`** · `components/person/YearTag.tsx`, `styles/year-tag.css`. Entrar como IC, abrir o próprio perfil em 390 px. Esperado (critério 14 de linha-do-tempo): "Meu ano" ao lado de "menos de 1 mês no Coops". Obtido: linha própria. O sinal leva a etiqueta de 86 para 110 px; as duas pedem 317 px e há 306. Em 400 px também cai; em 412 volta a caber. Em 360 e 375 já caía sem o sinal. Faltam 11 px.
2. **Importante, só no roteiro · corrigido pelo QA** · `e2e/abertura-de-detalhes.mjs` abria `/ds`, que é vazio em produção, e falhava no GitHub. Agora usa o endereço longo, lido da pasta `app/ds-*`. Passou inteiro aqui; falta entrar no commit.
3. **Importante, já existia · `dev-frontend`, o PM decide se entra agora** · `SquadDeckClient.tsx`. A carta aberta dos decks de squad não tem o botão Fechar nem topo preso. Em 390 px, com texto longo, só resta tocar na margem de 16 px. Contraria a regra agora escrita no design system.
4. **Detalhe · `designer`** · Na seção do `/ds` em 1280 px, o quinto sinal e o exemplo de Card ficam sozinhos em uma segunda linha; no `opcoes.html` cabem em uma.
5. **Detalhe · `designer`** · Registro curto aberto pelo manager: a sombra do rodapé preso vira um risco esfumado entre "Publicar" e "Arquivar".
6. **Detalhe, já existia** · `FocusClose` de Skills, Entregas, Jornada, Brain gym e Registros fecha sem a animação de volta. A especificação deixou de fora.
7. **Detalhe, já existia** · Promoção aberta em 390 px corta os dois avatares na borda do quadro, e o brilho (`.ev-promo::after`) deixa a carta rolar alguns px para o lado.

### Outros pontos que abrem ou cortam no lugar, e que o teste não pega

Busca no código de `app/` e `components/`. Nenhum outro detalhe abre no lugar em uma tela.

| Ponto | Gravidade | O que acontece |
|---|---|---|
| `EntregasClient.tsx`, Impacto (`impOpen`) | detalhe, PM decide | Na carta aberta, tocar no impacto pendente ou em "Editar" mostra o campo no lugar e empurra o resto. É o mesmo padrão do "Comentar" que saiu do registro |
| `BrainGymClient.tsx`, Anotações | detalhe | O manager lê notas longas dentro de uma caixa de 4 linhas com rolagem própria, e não "tudo à vista" |
| `IniciativasClient.tsx`, "Na mesa" e "Aberta por" | detalhe | Cortados em uma linha, com o resto em `title`, que não existe no toque. A lista completa está na mesa |
| `AdminUserDeck.tsx` (excluir), `ecosystem/parts.tsx` (remover), `MesaClient.tsx` ("Tirar da mesa") | sem ação | Confirmação de ação no lugar, não informação |
| Cortes em Entregas, Jornada, Ecossistema, sugestão, novidades e caminhos da mesa | sem ação | Tocar leva ao texto inteiro |

O teste procura só `<details>`, `<summary>` e `aria-expanded`. Um botão que mostra conteúdo por estado, sem `aria-expanded`, passa; a regra no `CLAUDE.md` e a revisão cobrem isso.

### Roteiros

- Aqui: `toque-no-celular` e `iniciativas-textos-trava` passaram; `abertura-de-detalhes` passou depois da correção 2; `linha-do-tempo` falhou só no problema 1.
- GitHub, PR 214: tipos, testes e build passaram; partes 2/3 e 3/3 passaram; a 1/3 falhou em `abertura-de-detalhes` (problema 2) e `linha-do-tempo` (problema 1).

### Não testado

- Safari e leitor de tela reais: só Chromium. O foco no Safari foi conferido apenas no código.
- `linha-do-tempo` na `main`: a causa foi isolada escondendo o sinal na mesma tela, e "Meu ano" voltou ao lugar.
- `/ds` no servidor de desenvolvimento: conferido pelo endereço longo, com o mesmo componente.
- Permissões direto na API: a mudança não toca em rotas.
- Cartas em foco dos decks de squad além de Desafios, e dos decks do Ecossistema além de Indicadores: usam o mesmo componente.

## Rodada 2 · 01/01/2027 · commit aacfff0 · **REPROVADO**

As três correções funcionam. Reprova por uma regressão que a correção da carta do squad trouxe: a etiqueta do tipo de evidência quebra letra por letra.

### Problemas

1. **Importante, regressão · `dev-frontend`** · `SquadDeckClient.tsx`, linha de EVIDÊNCIAS. Abrir um desafio com evidência de uma frase comum. Esperado: "PESQUISA" em uma linha, como antes. Obtido: em 390 px, com 60 letras, vira "PESQ/UISA"; com 130, "PE/SQ/UI/SA"; em 1280 px também quebra a partir de 60. Causa: a `FocusBody` usa `overflow-wrap: anywhere`, que deixa a etiqueta encolher ao lado do texto; sem ele, ela volta a 76 × 20 px. Falta `flex: none` nessa etiqueta, e vale pôr na "H1, H2, H3" da Estratégia, que tem o mesmo desenho: ela também quebra, 25 × 34 px.

### O que foi conferido

| Ponto | Resultado |
|---|---|
| Carta do squad, manager e time, 1280 e 390 px, ativa e encerrada | Cabe; Fechar de 44 px preso no topo ao rolar; Fechar, Esc e clique fora animam a volta e devolvem o foco; encerrada diz "ENCERRADA" no topo |
| Ações da carta | Manager marca, grava, a carta continua aberta e o dado permanece ao recarregar; para o time, só leitura |
| Frentes, Estratégia, Indicadores e Alavancas | Cabem, com Fechar, em 1280 e 390 px (manager) |
| "Meu ano" em 390 px | Ao lado do tempo de casa; 46 px de toque; sinal de 14 px legível. Em 360 px continua em linha própria, como antes do sinal |
| Etiqueta da conversa com três ícones de novidade, 360, 390 e 1280 px | Cabe em uma linha, 46 px de toque, sinal legível, sem rolagem lateral |
| `/ds` pela rota longa | 1280 px: cinco sinais em uma linha e quatro exemplos em outra. 390 px: sem rolagem lateral. Os exemplos abrem e fecham |
| Console | Limpo |

- **Detalhe · `designer`**: no `/ds` em 1280 px, com as colunas mais estreitas, "Suposições do agente · 3" quebra em duas linhas dentro da etiqueta.
- **GitHub, PR 214**: tipos, testes e build passaram. As três partes dos roteiros ainda rodavam na terceira e última consulta: **resultado não conferido**.
- Impacto de Entregas: fica como está, por decisão do PM.

## Rodada 3 · 01/01/2027 · commit a686506 · **APROVADO**

A regressão da rodada 2 foi corrigida, e nenhum problema que reprove ficou aberto. Os 8 critérios passaram na rodada 1. Conferido aqui só o que mudou, como manager, no servidor de produção com o banco descartável, medindo e olhando as capturas:

| Ponto | Resultado |
|---|---|
| Desafio com evidências longas dos quatro tipos, 390 e 1280 px | Etiquetas em uma linha, inclusive "FALA DE USUÁRIO" (127 × 20 px); link comprido quebra dentro da carta; nada vaza |
| Estratégia com H1, H2 e H3 longos, 390 e 1280 px | Etiquetas em uma linha (33 × 20 px); nada vaza |
| `/ds`, "Suposições · 3" | Uma linha em 390 e 1280 px |
| Console | Limpo |

- **GitHub, PR 214: não conferido pelo QA.** O PM confere antes de juntar; a aprovação supõe os roteiros verdes neste commit.
- Continuam abertos, sem reprovar, os detalhes 5, 6 e 7 da rodada 1 e os cortes listados nela.
