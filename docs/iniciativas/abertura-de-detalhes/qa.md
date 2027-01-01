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
