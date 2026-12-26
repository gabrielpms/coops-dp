# QA · Iniciativas para ICs

## Rodada 1 · 26/12/2026 · APROVADO

Base: `npm run typecheck`, `npm test` (200 testes) e `npm run build` passam. Testado no commit 860a8ba, com banco descartável e armazenamento falso.
Teste novo: `e2e/iniciativas-ic.mjs`, sem falhas nem erros no console.

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Estado vazio e criação pelo deck | Passou | Tela, até o botão final. Produto vazio, clique duplo (cria uma só), teclado e erro 500 da API (mostra mensagem e deixa tentar de novo) |
| 2 | Carta tracejada e rascunho | Passou | Tela: fechar no meio, reabrir e recarregar |
| 3 | Dúvidas e abrir a mesa | Passou | Tela: responder, resolver, reabrir e recarregar. Nenhum texto passa a tarefa ao manager |
| 4 | Cartas e anexos | Passou, com ressalva no Figma | Tela: adicionar, editar e tirar carta; enviar e remover anexo; arquivo não aceito. Figma: ver "Não testado" |
| 5 | Ferramentas, finalizar e reabrir | Passou | Tela: jogar, decidir (botão e seta), anotar, revisar de novo, finalizar, reabrir. Encerrada fica só para leitura |
| 6 | IC e manager conduzem a do outro | Passou | Tela, com duas sessões: o manager põe carta, decide e finaliza na do IC; o IC resolve dúvidas, abre a mesa e põe carta na do manager |
| 7 | Conectar o Claude | Passou | Tela: pelo aviso, por Meus dados e pela mesa |
| 8 | Token, análise, revogação e OAuth | Passou | MCP com token do IC, os 5 passos até o parecer na tela; revogado responde 401; OAuth autoriza e renova. O cliente MCP foi simulado |
| 9 | O que o IC não pode | Passou | API: 403 em 13 ações (Anthropic, skills do motor, Figma, projeto, squad, pessoa, liderança, categoria) |
| 10 | Pessoas de fora | Passou | 22 rotas: 404 para IC e manager de outro projeto, 401 sem sessão. As 5 telas não mostram nada do projeto. MCP: "não encontrada". Conta bloqueada perde MCP, renovação e sessão |
| 11 | Manager igual e 390 px | Passou | `e2e/mcp-flow.mjs` inteiro e criação pelo deck como manager. Sem rolagem lateral em 390 px nas 5 telas, para IC e manager. A mesa também em 600, 621, 640, 768 e 1280 px |

Diff: dentro do escopo; em `prisma/schema.prisma` só muda um comentário.

### Problemas (detalhes, já existiam na main)

1. Detalhe · `dev-frontend` · Crie uma iniciativa cujo produto seja uma palavra de 160 letras sem espaço. Esperado: o texto quebra na carta. Obtido: a lista e a mesa rolam para o lado (2221 e 2292 px). Igual na main.
2. Detalhe · `dev-frontend` · Textos antigos: a mesa diz "O deck de ferramentas do momento entra no próximo passo" e a tela de ferramentas, "o agente de IA entra no M9". Agora o IC também os lê.

### Regressão

`iniciativas-flow.mjs`, `admin-flow.mjs` e `time-flow.mjs` falham no mesmo ponto na main e na branch: estão desatualizados. O `iniciativas-flow.mjs` não foi alterado porque não é só o rótulo: corrigido o botão, ele para de novo, nas duas versões, ao esperar a mesa fechar o deck.

### Não testado

- Importar telas do Figma com sucesso, porque exige um token real. IC e manager recebem a mesma resposta sem token.
- Conector real do Claude e armazenamento real: ambos simulados.
- Tela Administração › Integrações do manager: só revisão do código, que não mudou para ele.
