# QA: Toque e leitura no celular

## Rodada 1 · 01/01/2027 · REPROVADO

Um critério falha, em um botão só: "Editar" do impacto, na entrega aberta. O texto de baixo cobre 5 px dele e sobram 39 dos 44 px. A correção é de uma linha. O resto passou, sem regressão.

Base: `npm run typecheck` sem erros; `npm test` com 880 testes passando; `JUNTOS=4 node e2e/rodar.mjs` com os 40 roteiros passando, sem repetir nenhum. O build não foi refeito: usei o que já estava na porta 3000.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | **Falhou** | Medidor em 390 px nas telas, no convite, nas perguntas de saúde e nos decks: todo controle tem caixa de 44, fora os blocos do Brain gym (exceção aceita). Com `elementFromPoint` no centro e a 2 px de cada borda, títulos-botão, blocos, linhas do deck de posição, traços, calendário e editor de avatar não se cobrem. Só falha o "Editar" do impacto (problema 1) |
| 2 | Passou | Nenhum texto abaixo de 11 px em 390, 360 e 1280 px |
| 3 | Passou | "Voltar", marcadores e "Próxima" dentro da tela em 390 e 360 px, em decks de 3 a 7 cartas. Nenhum deck de 8 cartas foi aberto |
| 4 | Passou | Nenhuma rolagem lateral nem botão fora da borda em 390 e 360 px. O balão de informação cabe de 360 a 1280 px, no perfil e no Time |
| 5 | Passou | Conferido pelo roteiro novo, com descrição de 900 caracteres, em indicador e em dimensão |
| 6 | Passou | 16 telas em 1280 px comparadas com a `main` rodando ao lado, 8 delas olhando as imagens. A página cresce até 5 px, pelo cabeçalho e pelas peças que mudaram |
| 7 | Passou | Nas mesmas 16 telas, os controles têm os mesmos nomes, estados e ordem de tabulação da `main`. Contorno de 3 px em opções, calendário, blocos, posição e títulos. Enter marca o bloco, o foco fica nele e o progresso continua depois de recarregar. Enter abre a carta pelo título e Esc fecha o balão |
| 8 | Passou | Cópia temporária do roteiro com CSS injetado. Sem CSS, passa. Falha com opção de 40 px (13 falhas), marcador de 28 px (36), selo de 10 px (2) e "Próxima" fora da borda (39) |

### Problemas

1. **Importante (critério 1) · `dev-frontend` · "Editar" do impacto tem 39 px tocáveis.** Entrar como a própria pessoa, abrir Entregas, abrir uma entrega com impacto preenchido e tocar nos 5 px de baixo do "Editar". Esperado: abre a edição. Obtido: o toque cai no texto do impacto. A margem de `-10px`, que veio do `design.md`, põe o texto por cima do botão. Com `position: 'relative'` no botão, a medição sobe para 44 (`EntregasClient.tsx`, linha 109). Acontece também em 1280 px.
2. **Detalhe · `designer` · Abas do painel do cadastro.** Com 44 px no mínimo por aba, o traço da aba ativa encolheu: de 120 para 70 px em 390 e de 105 para 44 em 360, onde fica do tamanho dos outros. Só a cor marca a aba ativa.
3. **Detalhe · PM · Blocos do Brain gym em 360 px.** Medem 22 px de largura na lista e 21 na carta aberta, abaixo dos 24 do próprio roteiro. A exceção em "Decisões" fala em 25 px, que é a medida de 390. Os botões − e + têm 44. Falta registrar a medida de 360.
4. **Detalhe · `dev-frontend` · O roteiro novo não vê um alvo coberto.** Ele lê a caixa do elemento, por isso não acusou o problema 1. Também não abre convite, momento, perguntas de saúde, nem os decks de estudo, jornada, evento, power up, squad, iniciativa e projeto. Nesta rodada, as cartas abertas nessas telas passaram na conferência manual.

Já era assim na `main`: no cadastro em 360 px, os traços das abas passam por cima da última linha do texto.

### Escopo

Diff completo contra a `origin/main`: só tamanhos, textos, estilos, documentos e roteiros. Nada em `prisma/`, API, `lib/` ou dependências. A mudança em `e2e/sugerir-conteudo.mjs` só passa a medir o desenho do bloco, que agora é um `<span>`.

### Não testado

- Aparelho real, Safari e leitor de tela: só Chromium com tela simulada.
- Deck de 8 cartas em 360 px, com marcadores de 41 px.
- Deck de projeto depois da carta 5 de 7 e deck de jornada depois da carta 3 de 5, porque meu roteiro não preencheu a resposta obrigatória. Em 360 px, produto, power up, squad, iniciativa, estudo, jornada e evento só em uma carta cada.
- Tela de análise com resultado: sem análise pronta, ela volta para a mesa.
- Permissões direto na API: nenhuma rota mudou; os roteiros de permissão passaram.
