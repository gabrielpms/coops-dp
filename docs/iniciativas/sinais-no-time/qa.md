# QA: Sinais no Time

## Rodada 1 · 30/12/2026 · APROVADO

Tipos, 828 testes e build passaram. Roteiro novo: `e2e/sinais-no-time.mjs`. Regressão, 12 roteiros sem falha: time-flow, person-flow, squad-flow, eventos-flow, fechar-o-ciclo, dados-da-pessoa, aviso-saude, jornada-saude, senhas-e-saude, senhas-e-saude-telas, virada-ciclo e landing-tema.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Dias sem check-in | Passou | 29, 30 e 42 dias; check-in novo; arquivar o último |
| 2. Nenhum check-in | Passou | 29 e 30 dias de Coops |
| 3. Nota baixa e ciclo | Passou | Ciclo atual, anterior e mais antigo; última resposta sem nota baixa. Virada: com o servidor em 04/01/2027, a resposta do Q4 2026 vale e a do Q3 não |
| 4. Sigilo | Passou | Para quem criou o projeto e para outro manager, a tela desenhada e a resposta RSC são iguais antes e depois da nota baixa. Nada também em perfil, saúde, ciclos, iniciativas, administração, hub, Novidades e avisos |
| 5. Troca de liderança | Passou | Direta, do squad e sem liderança (vê quem criou o projeto), recarregando a tela |
| 6. Acordo | Passou | `healthConsentAt` vazio com respostas antigas; retirar o acordo |
| 7. Própria carta | Passou | Sem sinal e fora da contagem; os outros veem |
| 8. Filtro | Passou | Ordem, N, volta para "Todos" e "+ Membro" até a carta nova aparecer |
| 9. Abrir o perfil e nome acessível | Passou | Enter na carta; nome conferido com e sem sinais |
| 10. IC | Passou | Vai para o próprio perfil. IC, manager de fora e visitante não recebem dado do time |
| 11. Telas e teclado | Passou | 1280 e 390 px, nome e cargo longos com os dois sinais; Tab por filtros, "i" e cartas; Esc fecha o balão |

### Problemas

- **Importante, PM decide:** quem já concordou com a saúde não fica sabendo do uso novo. O texto sobre Time só aparece na tela de acordo, que não volta depois do "Concordo". Passos: concordar antes desta versão, atualizar e abrir Saúde. O sinal passa a valer sem aviso. Nenhum critério cobre isso, por isso não reprova.
- **Detalhe, designer:** em 390 px, o "i" fica na ponta direita da última linha de filtros, longe de "Precisam de atenção".
- **Detalhe, PM:** o acordo de quem ainda não tem liderança com conta não fala do sinal em Time, que passa a valer se a pessoa ganhar uma.

### Não testado

Rodada completa dos roteiros (fica para o GitHub, no pull request), leitor de tela real, navegadores além do Chromium e fuso diferente de UTC. O contador de dias muda à meia-noite UTC, 21h em Brasília.

### Depois do parecer · 30/12/2026 (PM)

O problema importante foi corrigido: quem já concordou lê, no topo do próprio check-in de saúde, que uma nota 1 ou 2 aparece em Time só para a liderança direta. Vale também para quem ganhar uma liderança depois. O roteiro novo confere o texto. Tipos, testes, build e os roteiros sinais-no-time, senhas-e-saude-telas, dados-da-pessoa e jornada-saude passaram de novo. O QA não fez uma segunda rodada, porque só um texto mudou.

## Rodada 2 · 30/12/2026 · REPROVADO

Ícones com hint no lugar do texto. Tipos, 828 testes, build e os roteiros sinais-no-time, time-flow, person-flow, squad-flow e senhas-e-saude-telas passaram. Um ponto do critério 11 falhou.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1 a 3, 5 a 7 e 10 | Passou | `e2e/sinais-no-time.mjs` |
| 4. Sigilo | Passou | No `next start`, quem criou o projeto e outro manager recebem o mesmo antes e depois da nota baixa. No `next dev`, as três comparações falham também sem mudar dado nenhum: mudam horários, durações e códigos de depuração. A lista de pessoas é igual nas duas leituras |
| 8. Filtro | Passou | Roteiro. A carta com sinais também entra animada em um squad, com os ícones, e fica clicável |
| 9. Abrir o perfil | Passou | Mouse, toque e Enter na carta; nome acessível conferido |
| 11. Ícones e hint | **Falhou** | Falha perto do topo da tela (abaixo). Passaram: posição igual sem data de entrada; mouse, toque e foco sem abrir o perfil; Esc, sair e tocar fora; hint inteiro em todas as colunas, de 320 a 1440 px, com espaço acima |
| 12. Telas e teclado | Passou | Nome e cargo longos com os dois sinais em 390 px; um Tab por ícone |

Também conferidos: o "i" de Power ups e o dos filtros seguem como antes, o AddToSquadSheet não mostra sinais, e o aviso no topo do check-in de saúde aparece para quem já concordou.

### Problemas

- **Importante, `dev-frontend`:** o hint sai da tela quando o ícone está perto do topo. Passos: em 390 px, rolar Time até um ícone ficar a cerca de 10 px do topo e tocar nele. Esperado: hint inteiro. Obtido: ele abre de -62 px a 0 px, todo fora da tela, e o toque parece não fazer nada. O hint sempre sobe, em qualquer largura. Sugestão: abrir para baixo quando não houver espaço acima.
- **Detalhe da rodada 1 ainda aberto, designer:** em 390 px, o "i" fica longe de "Precisam de atenção".

### Não testado

Leitor de tela real, aparelho físico (o toque foi simulado no Chromium), outros navegadores e a rodada completa, que fica para o GitHub.

## Rodada 3 · 30/12/2026 · APROVADO

Só reteste do ponto reprovado. Build, `sinais-no-time` e `person-flow` passaram. Tipos e testes de unidade foram rodados antes, fora desta rodada.

- **Critério 11 passou.** Com o ícone de -10 a 112 px do topo, em 390 e 1280 px, o hint sobe ou desce e fica sempre inteiro, no toque e no mouse. A virada, perto dos 104 px, não corta nada. No teclado, também inteiro, com o ícone perto do topo.
- **Ícone de baixo:** com o hint aberto para baixo, mouse e teclado chegam direto a ele.
- **Detalhe, `dev-frontend`:** no toque, o hint que desce cobre o ícone de baixo. O primeiro toque ali fecha o hint e o segundo abre o do ícone. Não reprova.
- **Detalhe da rodada 1 ainda aberto, designer:** em 390 px, o "i" fica longe de "Precisam de atenção".

## Rodada 4 · 30/12/2026 · REPROVADO

Ícones só no traço, alinhados aos anos (opção A). `sinais-no-time`, `time-flow` e `person-flow` passaram. Tipos, testes de unidade e build foram rodados antes, fora desta rodada. Um ponto do critério 11 falhou.

**Sigilo (critério 4): passou.** Depois da nota baixa, 60 leituras de quem criou o projeto e 60 de outro manager, com mais de 700 leituras em paralelo, deram zero diferença nos dados, mesmo com a resposta chegando em até três formas. A comparação muda para a liderança direta e acusou os sete vazamentos simulados: sinal, nome acessível, lista de pessoas, contagem, número e sim/não fora das pessoas, e atributo no HTML. Números, sim/não e atributos estavam fora da comparação e entraram no roteiro. Ficam fora só os cabeçalhos e o conteúdo de `<script>`, que repete a resposta RSC e ainda passa pela busca de palavras da saúde.

**Ícones: o que passou.** Cinco fundos, "11m", sem data (mesma posição), coroa em carta de 196 px sem encostar, foco visível, alvos de 44 px. O hint fica inteiro e não cobre os anos nem os ícones, perto do topo ou não, em 390 e 1280 px, com mouse, toque e teclado. No toque, o outro ícone abre com um toque só, o que resolve o detalhe da rodada 3. O `InfoTip` sem `icon` segue igual nos filtros e em Power ups.

### Problemas

- **Importante, `dev-frontend`:** mirar o coração com o mouse abre o hint errado. Passos: em 1280 px, carta com os dois sinais, levar o mouse de fora da carta até o centro do coração, ou abaixo dele, e parar. Esperado: hint da saúde. Obtido: "Sem check-in há 50 dias", em todas as 36 tentativas no centro e na base, de três direções e em três velocidades. No topo do coração, abre o certo. A carta sobe 8 px no hover, e o centro do coração está a 8 px do fim do alvo dele, então o ponteiro cai no alvo do check-in. Com um sinal só, a base do coração não abre hint nenhum.
- **Importante, designer:** o alinhamento com o ano ainda não é exato. O traço do coração termina 2 px antes do fim do ano, e o do balão, 2,5 px. A caixa do ícone está quase no lugar (1 px), mas o desenho tem folga dentro dela. Foi o ponto que o Gabriel apontou.
- **Detalhe da rodada 1 ainda aberto, designer:** em 390 px, o "i" fica longe de "Precisam de atenção".

O roteiro ainda não cobre o hint errado: ele espera a carta parar antes de apontar. Vale incluir junto com a correção.

## Rodada 5 · 30/12/2026 · APROVADO

Só reteste dos dois pontos da rodada 4. Tipos, testes de unidade, build e `sinais-no-time` foram rodados antes, fora desta rodada.

- **Alinhamento: passou.** Medido na captura, com "2a", "11m" e "<1m": o traço dos dois ícones termina de 0,25 a 0,75 px do fim do traço do ano, em 1280 e 390 px. O `left` de 14 px ficou como estava.
- **Mouse nos ícones: passou.** Com os dois sinais, 72 de 72 tentativas no coração e 72 de 72 no balão abriram o hint certo, no topo, no centro e na base, de três direções e em três velocidades, com e sem movimento reduzido. Com um sinal só, 54 de 54 em cada ícone.
- **Detalhe, `dev-frontend`:** no último pixel da ponta do coração (6 px abaixo do centro), com os dois sinais, ainda abre o hint do check-in.
- **Detalhe, `dev-frontend`:** com o mouse mexendo no último pixel da borda de baixo, a carta treme. As cartas sem sinal já tremem ali e também na borda direita. Nas outras bordas da carta com sinais, não há tremor.
- **Detalhe da rodada 1 ainda aberto, designer:** em 390 px, o "i" fica longe de "Precisam de atenção".
