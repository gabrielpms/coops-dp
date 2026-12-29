# QA · Iniciativas sem perder texto e com encerramento de verdade

## Rodada 1 · 29/12/2026 · APROVADO

Base: `npm run typecheck`, `npm test` (559 testes) e `npm run build` passam. Testado no commit 4c7b463, com build de produção (`next start`), banco descartável e armazenamento falso.
Teste novo: `e2e/iniciativas-textos-trava.mjs` (cerca de 40 s), sem falhas nem erros no console, duas vezes seguidas.

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Resposta de 2.000 caracteres inteira | Passou | Tela: "Entendi assim" e mesa com "Ver tudo". Conector: `obter_briefing` com token de IC traz o texto idêntico |
| 2 | Várias mensagens valem juntas, em ordem | Passou | Tela: duas mensagens, resolver, recarregar, reabrir e explicar de novo. As três na mesa (imagem) e no briefing |
| 3 | Resumos antigos cortados | Passou | Banco com o resumo gravado pela regra de `5ba071a`. Conferência, mesa e briefing mostram a última resposta inteira, com parágrafos. Resumo próprio terminado em "…" não muda. O banco segue igual |
| 4 | "Ver tudo" e "Ver menos" | Passou | Enter e Espaço, foco e `aria-expanded`. Sem rolagem lateral em 1280 e 390 px, também com 2.000 letras sem espaço. Texto curto não tem botão |
| 5 | Decidir com a API fora | Passou | Sem rede e com erro 500: aviso no deck, volta a pendente ou a "na mesa" conforme estava, e "Tentar de novo" grava |
| 6 | Nota com a API fora | Passou | Trocar de carta e de aba, fechar e reabrir, recarregar. "Tentar de novo" e sair do campo gravam. Em 390 px o aviso fica à vista |
| 7 | "Revisar de novo" | Passou | Com a API fora avisa e mantém as decisões. Com sucesso, zera e mantém a nota salva e a não salva |
| 8 | 409 em todas as rotas da tabela | Passou | 17 chamadas como manager e como IC: texto e `code` certos, e o retrato da iniciativa no banco é idêntico antes e depois |
| 9 | Leitura e reabertura | Passou | Mesa, deck jogado, parecer (tela) e anexo abrem; reabrir devolve a gravação |
| 10 | Abas antigas | Passou | Mesa: carta, finalizar e pedir análise. Deck: nota, decisão e "Revisar de novo". Aviso, modo encerrada e texto mantido; depois de reabrir, o texto está lá e grava |
| 11 | 404 e 401 na encerrada | Passou | As mesmas 17 chamadas, mais reabrir |
| 12 | Duas finalizações juntas | Passou | Uma recebe 200 e a outra, 409; ficam o resultado e o aprendizado da primeira |

### Escolhas além da especificação

- **Notas não salvas em `sessionStorage`:** adequado. A chave tem iniciativa e e-mail: outra pessoa que entra na mesma aba não vê a nota, e ela volta para quem escreveu. O texto continua na aba depois de sair da conta (detalhe 1).
- **Cartas do deck revisado que voltam a abrir:** adequado. Dá para mudar a decisão e há "Voltar ao resumo". As setas não mudam uma carta já decidida.
- **Encerrada com a mesa fechada abre na mesa:** adequado, porque é onde está "Reabrir". Depois de reabrir, volta às dúvidas.

Diff: dentro do escopo, sem mudança em `prisma/schema.prisma`.

### Problemas (detalhes, não impedem)

1. Detalhe · `dev-frontend` · Deixe uma nota sem salvar, saia da conta e olhe o `sessionStorage`. Esperado: nada legível de quem saiu. Obtido: o texto e o e-mail seguem lá até a aba fechar. Nenhuma tela mostra.
2. Detalhe · `dev-frontend` · Na conferência, com uma resposta digitada, outra pessoa encerra; clique em "Enviar". Aparece o aviso e o texto fica, mas a tela não passa a encerrada nem oferece "Reabrir". O critério 10 só cita mesa e deck.
3. Detalhe · `dev-frontend` · Na conferência, abra "Ver tudo" em uma resposta de 2.000 caracteres com o mouse na carta. A inclinação do hover, feita para cartas baixas, entorta o texto e leva a carta para perto da borda em 390 px. As cartas da mesma linha esticam junto.
4. Detalhe · `dev-backend` · Só pela leitura do código: fora do `close`, a trava confere e depois grava. Uma importação do Figma em andamento, por exemplo, pode terminar logo depois do encerramento.

### Regressão

`iniciativas-flow`, `mcp-flow`, `ecossistema-flow` e `novidades` passam. `iniciativas-ic` falhou por dois defeitos do próprio roteiro, corrigidos nele, e passa: porta 3199 fixa no retorno do OAuth e leitura do endereço antes de o redirecionamento terminar (a tela sem sessão leva a `/cadastro`).

### Não testado

- Conector real do Claude, armazenamento real e importação do Figma com sucesso (exigem contas reais).
- Leitor de tela real: só papéis, nomes e foco.
- Os demais roteiros de `e2e/`, fora das áreas tocadas.
