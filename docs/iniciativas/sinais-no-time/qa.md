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
