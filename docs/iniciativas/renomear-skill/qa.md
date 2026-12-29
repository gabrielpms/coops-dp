# QA: renomear uma skill sem perder as notas

## Rodada 1 · 29/12/2026 · APROVADO

Os 11 critérios passaram, sem regressão, falha de permissão ou perda de nota. Há um problema importante, que não bloqueia: uma aba antiga traz de volta, vazia, uma skill já renomeada (problema 1).

Base: `npm run typecheck` e `npx next build` sem erros; `npm test` com 499 testes passando. Tudo no servidor de produção, com o banco descartável.

### O defeito original

A `main` rodou ao lado da branch, no mesmo banco, com uma skill com 3 notas (duas pessoas, dois ciclos).

| Situação | `main` | Branch |
|---|---|---|
| Mudar o nome em "Ajustar o projeto" (na `main`, tirar e escrever a nova) | 3 notas → 0, sem aviso | 3 → 3 |
| Aba aberta antes de outra skill ser criada e receber nota | a skill nova some; 4 notas → 3 | 4 → 4 |
| `PATCH` só com a lista de nomes, sem a antiga | 3 → 0 | 3 → 3, a antiga fica |

### Critérios de aceite

"Roteiro" é `e2e/renomear-skill.mjs`, que ganhou nesta rodada os dois ciclos, os textos que citam a skill, a troca de nomes, a aba e o rascunho antigos e as rotas.

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro: notas idênticas no banco antes e depois; nome novo no deck de Skills e em Ciclos, nos dois ciclos e nas duas pessoas; nome antigo ausente |
| 2 | Passou | Roteiro, em 1280 e 390 px: mesmo `id`, mesmas notas, na mesma categoria |
| 3 | Passou | Roteiro: perfil, Time, Jornada e Ciclos com o nome novo e os mesmos níveis; um foco novo grava a nota na mesma skill; objetivo com o mesmo texto e outro projeto não mudam |
| 4 | Passou | Roteiro: confirmação com 1 e 2 pessoas, cancelar, confirmar e salvar, e saída direta sem notas |
| 5 | Passou | Roteiro: 409, e nome, skills e categoria intactos. Em 40 disputas entre dar nota e tirar a skill, nenhuma nota gravada se perdeu |
| 6 | Passou | Roteiro: aba aberta antes e rascunho no formato antigo |
| 7 | Passou | Roteiro: vazio, repetido e longo, na tela e nas duas rotas; só maiúsculas ou acento é aceito |
| 8 | Passou | Roteiro: escrever de volta mantém `id` e notas; fechar com o nome em edição guarda o rascunho |
| 9 | Passou | Roteiro, nas duas rotas: IC 403, manager e IC de fora 404, sem sessão 401; `id` de outro projeto 409 |
| 10 | Passou | Roteiro, em 390 px e pelo teclado; alvos medidos; imagens conferidas |
| 11 | Passou | `marco1-flow` e `admin-flow` |

Também conferidos: troca de nomes entre duas skills, pela tela (com um nome provisório) e pela rota da categoria; clique duplo em salvar (um só envio); falha de rede; nome de 158 letras em 390 px; projeto que já tem "Visual" e "visual"; a peça na página do design system; duas renomeações simultâneas para o mesmo nome (uma passa, a outra recebe 409).

Regressão: `marco1-flow`, `admin-flow`, `segmento-livre`, `person-flow`, `jornada-saude`, `virada-ciclo`, `convites` e `renomear-skill` passaram.

Diff: sem mudança no banco e sem alteração fora do escopo, além do status de `testes-de-fluxo`.

### Problemas

1. **Importante, não bloqueia · PM decide, `dev-backend` e `dev-frontend`.** Uma aba antiga traz de volta o nome antigo, como skill vazia.
   - Passos: abrir "Ajustar o projeto" na aba A; na aba B, renomear "Pesquisa" para "Entrevistas"; salvar a aba A sem mexer nas skills.
   - Esperado: só "Entrevistas", ou o aviso para recarregar a página.
   - Obtido: "Entrevistas" com as notas e uma "Pesquisa" vazia, sem aviso. Em "Editar categoria" é pior: a "Pesquisa" vazia fica na categoria e "Entrevistas", com as notas, sai dela.
   - Nenhuma nota se perde. A decisão de 28/12 aceita isso para o rascunho antigo, porque a skill aparece como nova na lista; aqui ela aparece como se fosse a skill salva. O servidor segue o contrato, que não distingue nome novo de nome antigo.
2. **Detalhe · `dev-backend`.** Se a skill é apagada no mesmo instante em que alguém dá nota nela, a nota recebe erro 500 em vez de uma mensagem (1 em 40 tentativas simultâneas). Nada fica inconsistente.
3. **Detalhe, já existia na `main` · `dev-frontend`.** Em 390 px, no deck do projeto, "Próxima" e "Salvar alterações" ficam cortados: começam em 341 px e passam da borda. Ainda dá para tocar na parte visível.

### Não testado

- Leitor de tela real: só a marcação e o foco.
- Navegadores além do Chromium e aparelho real.
- Os roteiros de áreas que a mudança não toca.
- Conteúdo do Brain gym ligado à skill, na tela: a ligação é pelo `id`, que não muda.
