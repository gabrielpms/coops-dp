# QA: Contar os sinais de uso

## Rodada 1 · 01/01/2027 · **APROVADO**

Build de produção (`next start`), PostgreSQL descartável, Playwright em 1280 px e 390 px. Os 15 critérios passaram. Há detalhes, que não reprovam, e uma linha a acrescentar fora de `e2e/` para o GitHub testar "Toda a Coops".

**Base:** `npm run typecheck` sem erros, `npm test` com 906 testes passando, `npm run build` completo. Sem mudança em `prisma/schema.prisma`.

**Roteiro novo:** `e2e/sinais-de-uso.mjs`, 108 conferências, cerca de 55 s. `e2e/rodar.mjs` o encontra sozinho. Passou em 01/01/2027 e com o relógio do servidor e do roteiro em 31/01/2027 às 22h de Brasília (já 1º de fevereiro em UTC), 01/03/2027 e 31/07/2027, com a máquina em UTC. Também passou ao lado de outros roteiros no mesmo banco. Antes do resultado final, cinco conferências falharam por erro do próprio roteiro (leitura do texto e o logo contado como alvo); foram corrigidas e repetidas.

### Critérios

| | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Tela: dois check-ins no mês contam uma pessoa; o arquivado não conta |
| 2 | Passou | Tela: quem saiu conta até o mês da saída; quem entrou depois conta no mês do check-in antigo; check-in gravado na dona não muda nada |
| 3 | Passou | 29 e 30 dias, nunca teve com 29 e 30 dias de cadastro, e quem saiu. Time mostra as mesmas duas pessoas |
| 4 | Passou | Check-ins pela API: 2 de 5 no mês da retomada. O detalhe "continuam / não valem mais" só aparece no mês atual: visto ali com 2 e 3 que continuam; o "1 não vale mais" do exemplo está nos testes de unidade. Arquivar tira a retomada |
| 5 | Passou | Veio, Veio em parte e Não veio com duas pessoas contam; uma pessoa, "Ainda é cedo" e sem resposta só no total e na parte; cancelada e aberta fora. Encerrar e reabrir pela API |
| 6 | Passou | Resultado contado pela API: o mês passado foi de 3 para 4 de 7 |
| 7 | Passou | Encerrada às 23h59 de Brasília fica no mês que acabou; "até hoje" só no atual; mais os três relógios acima |
| 8 | Passou | Projeto de outro dono (em que a manager é só pessoa), excluído, inexistente, repetido e `coops` no endereço: os mesmos números de "Todos", e nada do projeto no HTML nem na navegação interna (RSC). IC vai para `/admin` e sem sessão para `/cadastro`, sem receber a tela |
| 9 | Passou | Com a variável: carta sem projeto próprio, opção e soma igual à refeita em SQL (pessoas com check-in, encerradas, projetos). Fora da lista, conta criada pela liderança e variável ausente: nada na tela nem nos dados |
| 10 | Passou | Projeto excluído com check-in, retomada e iniciativa: fora dos recortes e da soma da Coops |
| 11 | Passou | Só a dona, pessoas sem check-in, sem projeto, mês sem total e zero com total |
| 12 | Passou | "Em dezembro: 3 de 4" e "Em dezembro: sem registro" |
| 13 | Passou | Pela tela, navegador em Brasília e em UTC às 22h do último dia: check-in e entrega gravam esse dia, e o check-in conta no mês que acabou |
| 14 | Passou | HTML e RSC de todos os recortes: nenhum nome ou identificador de pessoa, título, pedido ou iniciativa, nem saúde, com respostas de saúde no banco. Só aparecem o nome e o e-mail de quem está logado, no cabeçalho |
| 15 | Passou | Sem rolagem lateral em 1280 e 390 (e 320, 768 e 1024), nome de projeto com 120 letras sem espaço, 44 px, 11 px, Tab e Enter, foco visível, seis valores em texto por carta |

**Fidelidade:** igual ao protótipo em 1280 e 390 px, mais a linha do mês anterior. Barras alinhadas; valor pequeno com 4 px. A página do design system abre com "Barras por mês", sem erro no console.

**Regressão:** `admin-flow`, `dados-da-pessoa`, `eventos-flow`, `person-flow` (entregas), `iniciativa-como-entrega` e `fechar-o-ciclo` passaram.

### Problemas

1. **Importante, não bloqueia a entrega · PM ou `dev-backend` · `COOPS_EQUIPE` não existe no ambiente de teste.** Passo: abrir um pull request. Esperado: o roteiro testa "Toda a Coops". Obtido: o roteiro passa, mas pula a parte da equipe (8 conferências) e escreve "Toda a Coops fora". Correção, em `scripts/ambiente-teste.sh`, junto dos outros `export`: `export COOPS_EQUIPE="${COOPS_EQUIPE:-equipe@coops.test}"`. O workflow não muda: servidor e roteiro carregam esse arquivo no mesmo passo. Testado com esse valor.
2. **Detalhe · `designer` · foco das cartas da Administração.** Com Tab, a carta "Sinais de uso" sobe e inclina, sem contorno. É a regra de todas as cartas (`.coops-card` em `styles/motion.css`), anterior a esta mudança.
3. **Detalhe · `designer` · logo do cabeçalho.** O alvo tem 89 × 34 px, abaixo de 44, em todas as telas. Anterior a esta mudança; o roteiro o deixa fora da conta.

### Não testado

- Leitor de tela de verdade: só a estrutura e os textos.
- Firefox e Safari.
- Tempo de "Toda a Coops" com muitos dados: o cálculo lê todas as pessoas e check-ins de seis meses a cada abertura.
- Os demais roteiros de `e2e/`, que o GitHub roda no pull request.
