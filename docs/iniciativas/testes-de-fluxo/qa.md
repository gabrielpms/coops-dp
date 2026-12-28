# QA · Testes de fluxo de volta

## Rodada 3 · 28/12/2026 · APROVADO

Testado sobre 663bf95. Os problemas 7, 8 e 9 estão resolvidos. Só mudaram `iniciativas-flow`, `posicoes-flow` e `person-flow`.

| Item | Resultado |
|---|---|
| `next dev` recém-aberto, `iniciativas-flow` | Passou (48 s), mesmo com a primeira gravação levando 839 ms, acima dos 800 ms que o roteiro esperava antes |
| Build e `next start`, os três roteiros juntos | Passaram: 20, 26 e 34 s |
| Diff | Nenhuma conferência ficou mais fraca. `person-flow` ganhou "impacto persistiu após recarregar" |
| Impacto com 200 sem gravar | `person-flow` agora falha, com código 1 |
| `posicoes-flow` com o rascunho atrasado em 1,5 s | "rascunho volta na pergunta 4" passa, e antes falhava. Com esse atraso o roteiro para mais adiante, pelo achado 3 |

Critérios: 1 a 5 atendidos. Os outros 20 roteiros, o typecheck e o `npm test` valem pela rodada do PM sobre dfb23df: não foram repetidos aqui.

### Achado novo da plataforma, fora do escopo

**3. Detalhe · rascunho que volta depois de criar (`dev-frontend`).** Com a gravação do rascunho atrasada em 1,5 s de propósito, criar uma posição e abrir "Nova posição" de novo abre no resumo da posição que acabou de ser criada, já preenchido, em vez de vazio. Só foi visto com esse atraso forçado. O provável motivo é o rascunho atrasado chegar depois de a criação apagá-lo. Já existia antes desta mudança.

## Rodada 2 · 28/12/2026 · REPROVADO

Testado sobre dfb23df. Falta um acerto, no roteiro `iniciativas-flow`. Os problemas 1 a 5 da rodada 1 estão resolvidos; o 6, não (é detalhe). Nenhuma falha veio da plataforma.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 · produção | Passou, segundo o PM | O QA não repetiu os 23: leu a saída da rodada do PM, "TODOS OS 23 PASSARAM" |
| 1 · `next dev`, um por vez | **Falhou** | `JUNTOS=1` com os 9 roteiros, duas vezes, sempre com o servidor recém-aberto (7 a 8 min cada). 8 passaram nas duas; `iniciativas-flow` falhou nas duas |
| 2 | Passou | Gravações barradas de propósito, abaixo |
| 3 | Passou | Diff da correção lido por inteiro: nenhuma conferência ficou mais fraca, fora a espera do problema 8 |
| 4 | Passou | O diff da correção não toca na plataforma |
| 5 | Passou, segundo o PM | Não repetido pelo QA. O ajuste em `tests/validation.test.ts` só esvazia as `S3_*` naquele teste |

### Problema 3 da rodada 1: resolvido

| Resposta forjada | Resultado |
|---|---|
| 403 em todos os comentários, ou só no do IC | `eventos-flow` para com código 1: "Gravação em /comments: esperava ok, veio 403" |
| 200 sem gravar, só no comentário do IC | Falha em "IC comenta no evento do manager" |
| 403 no impacto | `person-flow` para com código 1 |
| 403 nas ações do squad | `squad-flow` para com código 1 |
| 200 onde se esperava recusa (senha errada) | `admin-flow` para com código 1: "esperava recusa, veio 200" |

### Problemas

**7. Importante, reprova · `e2e/iniciativas-flow.mjs`, linhas 60 a 63 · PM.** Passos: abrir o `next dev` e rodar o roteiro pela primeira vez. Esperado: passa. Obtido: "progresso do deck persiste ← veio false". O roteiro espera 800 ms fixos e recarrega, mas a primeira gravação da decisão leva cerca de 3 s, porque a rota ainda compila. Com a rota já compilada, passou nas duas vezes. Correção testada numa cópia, com o servidor recém-aberto: envolver o clique em `.s11-side-k` e a tecla ← com `gravando(p, '/response-cards/', …)`. Passou na única tentativa.

**8. Detalhe · `e2e/posicoes-flow.mjs`, linha 50 · PM.** A troca de 400 ms por `waitForLoadState('networkidle')` não espera nada: a página já tinha ficado ociosa antes, então a chamada volta na hora. Medido com o rascunho atrasado em 1,5 s: esperou 0 ms, com 3 rascunhos ainda em voo, e "rascunho volta na pergunta 4" falhou. No servidor de produção passou em três tentativas. Esperar a resposta de `/api/drafts`, como em `marco1-flow`, resolve.

**9. Detalhe · `e2e/person-flow.mjs` · PM.** "impacto salvo" não recarrega a página: se a API responder 200 sem gravar, o roteiro passa. Recarregar antes de conferir fecha isso.

### Não testado

- Os 23 em produção, typecheck, `npm test` e build, a pedido do PM.
- `posicoes-flow` e os demais roteiros no `next dev`.

## Rodada 1 · 28/12/2026 · REPROVADO

Testado sobre 98c410a. Reprova porque `node e2e/rodar.mjs` não termina limpo no servidor de desenvolvimento (critério 1) e porque o ambiente de teste novo faz o `npm test` falhar no mesmo terminal (critério 5). Nenhuma falha veio de defeito da plataforma.

### Critérios de aceite

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Todos passam com `next dev` | **Falhou** | Três rodadas completas, todas com código 1. Detalhe abaixo |
| 1 | Todos passam com `next start` | Não repetido por inteiro | O PM relatou os 23. O QA rodou 9 dos adaptados no build de produção, e passaram |
| 2 | Conferência errada dá código 1 e diz o que veio | Passou | Cópia temporária de `eventos-flow`: `FALHA picker com 5 tipos ← veio 5, esperado 6`, código 1. `rodar.mjs`: 1 com falha, 0 sem falha, 1 com nome inexistente |
| 3 | Nenhuma conferência retirada sem equivalente | Passou, com ressalvas | Diff lido linha a linha e gravações quebradas de propósito. Problemas 3, 4 e 5 |
| 4 | Nada da plataforma mudou | Passou | Diff vazio em `app/`, `components/`, `lib/`, `prisma/` e `styles/` |
| 5 | typecheck, testes e build | **Falhou em parte** | typecheck e build passam. `npm test`: 471 passam em terminal limpo; 1 falha depois de `source scripts/ambiente-teste.sh`. Problema 2 |

### `rodar.mjs` no servidor de desenvolvimento

| Rodada | Tempo | Falharam |
|---|---|---|
| 1 · servidor recém-aberto, 3 juntos (padrão) | 17 min 56 s | 5: convites-telas, iniciativas-ic, ecossistema-flow, eventos-flow, posicoes-flow |
| 2 · mesmo servidor, 3 juntos | 19 min 30 s | 8: convites-telas, iniciativas-ic, eventos-flow, iniciativas-flow, ecossistema-flow, posicoes-flow, person-flow, senhas-e-saude-telas |
| 3 · servidor recém-aberto, `JUNTOS=1` | 39 min 41 s | 2: eventos-flow, novidades |

Cada roteiro que falhou na rodada 1 ou na 3 passou ao menos uma vez sozinho, menos `ecossistema-flow`, que sozinho foi derrubado pelo reinício do servidor e passou na rodada 3.

Causas:

- **Compilação lenta com 3 juntos.** O servidor recompila as páginas a toda hora e as respostas chegam a passar de 20 s, mais do que as esperas dos roteiros (15 a 30 s).
- **Limite de 300 s do `rodar.mjs`.** Cortou convites-telas, iniciativas-ic e ecossistema-flow na rodada 1. Sozinhos, eles levam de 145 a 229 s.
- **O `next dev` reinicia por memória** ("approaching the used memory threshold, restarting"). Aconteceu durante ecossistema-flow (`ERR_CONNECTION_RESET`) e durante novidades, na rodada 3.
- **Duas esperas erradas nos roteiros:** problemas 3 e 6.

### Problemas

**1. Importante, reprova · `e2e/rodar.mjs` · PM.** Passos: `source scripts/ambiente-teste.sh`, `npx next dev -p 3000`, `node e2e/rodar.mjs`. Esperado: os 23 passam. Obtido: 5, 8 e 2 falhas. Sugestão: fazer do `next build` + `next start` o caminho do `rodar.mjs` completo e deixar o `next dev` para roteiros avulsos, ajustando o critério e a documentação (`CLAUDE.md`, `qa.md` do agente e o cabeçalho do script). Um roteiro cortado pelo limite também deveria dizer isso: hoje aparece só "FALHA" e um erro de página fechada.

**2. Importante, reprova · `scripts/ambiente-teste.sh` · PM.** Passos: `source scripts/ambiente-teste.sh`, `npm test`. Esperado: 471 passam, como com o ambiente da `main`. Obtido: falha "anexos (M8.3) > sem variáveis, o armazenamento fica desligado", em `tests/validation.test.ts:125`, porque o script agora exporta `S3_*`. Retirando só essas variáveis, tudo passa.

**3. Importante · conferências que passam com a plataforma quebrada · PM.** Já eram assim na `main`, mas agora contam como "ok":
- `eventos-flow`, "IC comenta no evento do manager": com a API de comentários respondendo 403, continua "ok".
- `person-flow`, "impacto salvo": com a gravação do impacto respondendo 403, o roteiro termina em "TUDO CERTO".

Nos dois, `text=…` encontra o texto dentro do próprio campo recém-preenchido. Pela mesma razão, o primeiro comentário de `eventos-flow` recarrega a página antes de a gravação terminar: é a falha "comentário persistiu" das rodadas 1 e 3. Esperar a resposta com `gravando` e conferir o código, ou recarregar e conferir, resolve os três.

**4. Detalhe · trocas fora de "Decisões" · PM.** O anexo em `iniciativas-flow` testava o ambiente sem armazenamento e agora testa o armazenamento fora do ar: a mensagem "ainda não está configurado" ficou sem roteiro. A comparação da saúde com o ciclo anterior está declarada, mas a troca confere outra coisa (a nota continua lá), então essa comparação também ficou sem roteiro.

**5. Detalhe · nomes e expressões · PM.** "mesa do time com os 6 decks" espera 7. "perfil: cartas Jornada e Saúde ativas" confere a Jornada fechada (achado 1) e vai falhar quando ela for corrigida: vale um comentário na linha. Em `person-flow`, "pills" só confere que o texto começa com "Todas". `gravando` devolve o código da resposta, mas ninguém o confere.

**6. Detalhe · `posicoes-flow` · PM.** Espera 400 ms fixos pelo rascunho, que levou até 9 s na rodada 1. As 5 falhas dali vêm disso.

### Gravações quebradas de propósito

Com a gravação barrada ou fingindo sucesso, os roteiros acusaram: comentário do manager, notas de skill, progresso do estudo, atividade da jornada, check-in de saúde, ações do squad, indicador do projeto, Meus dados, rascunho do primeiro acesso e carta de contexto. Não acusaram só os dois casos do problema 3. As mensagens de erro capturadas pelas expressões regulares são as certas.

### Achados da plataforma

1. **Jornada fechada no próprio perfil: confirmado, descrição correta.** Vale para o IC e para quem criou o projeto. A carta diz "O objetivo é definido junto com seu manager no próximo check-in" e "Vem do seu manager", sem link. Em `/jornada`, "+ Carta" abre a criação do objetivo. O PRD, seção 7, dá essa permissão ao IC.
2. **"Adicionar e enviar convite": confirmado, descrição correta.** A primeira pergunta também diz "A pessoa recebe um convite", e o resumo já diz o certo: entra com o e-mail e a senha criada. A rota não envia e-mail, e a pessoa entrou com a senha provisória.

### Não testado

- Os 23 roteiros no servidor de produção.
- Conferências dos roteiros que não mudaram, além de rodá-los.
- 390 px, teclado e permissões novas: nada mudou na plataforma.
