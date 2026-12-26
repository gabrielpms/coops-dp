# QA · Senhas, sessões e sigilo da saúde

## Rodada 1 · 26/12/2026 · REPROVADO

Testado com as mudanças ainda sem commit, já com a `main` do PR 168. Dez critérios passaram; o 7 e o 8 precisam de ajuste. As telas rodaram no build de produção, com banco descartável.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck`, `npm test`, `e2e/convites.mjs`, `e2e/senhas-e-saude.mjs` | Não repeti: o PM informou que passaram |
| Compilação (`npm run build` e, depois do PR 168, `next build`) | Passou |
| `e2e/senhas-e-saude-telas.mjs` (novo) | Passou em 1280 e 390 px; em 1280, uma execução parou antes por causa do problema 1 |
| `e2e/convites-telas.mjs` (atualizado para a senha provisória e a senha atual) | Passou em 1280 px. Em 390 px, só acusou no console o 403 que o próprio roteiro provoca; ajustei o filtro e não repeti essa largura |
| `e2e/novidades.mjs` | Passou, 133 checagens |
| `e2e/virada-ciclo.mjs` e `e2e/iniciativas-ic.mjs` (acesso atualizado) | `virada-ciclo` passou. `iniciativas-ic` passou com uma espera a mais em duas checagens, que no build de produção olham a tela antes de ela terminar de carregar |
| `e2e/marco1-flow.mjs`, `e2e/posicoes-flow.mjs`, `e2e/ecossistema-flow.mjs` | Passaram |

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 | Passou | Todas as páginas e rotas com uma conta provisória. Só atendem as públicas, criar a senha, sair e o convite. Senha curta ou igual à provisória é barrada |
| 2 | Passou | Pela tela, com destino guardado: segue para onde ia. A provisória e as sessões abertas com ela deixam de valer. Ver o problema 3 |
| 3 | Passou | Campo vazio ao editar a pessoa, e a tela diz se a provisória já foi trocada |
| 4 | Passou | Nova provisória pelo deck: a sessão e a conexão do Claude caem, e a pessoa cria a dela de novo. Com a conta em dois projetos, a liderança não troca (403) |
| 5 | Passou | Tela e API: sem a senha atual ou com ela errada, nada muda e a mensagem explica. Voltar mantém o que foi escrito |
| 6 | Passou | A sessão atual continua; as conexões do Claude caem, inclusive as que ainda iam ser concluídas |
| 7 | **Falhou em um caso** | Sair encerra a sessão no servidor, mas ver o problema 1 |
| 8 | **Falhou em um caso** | A 11ª tentativa espera e mostra o tempo, também com tentativas simultâneas. Com 10 erros, a pessoa entra de outro endereço. Ver o problema 2 |
| 9 | Passou | Telas, API, novidades e páginas do squad com a pessoa, a liderança direta, outro manager e a dona do projeto |
| 10 | Passou | Liderança direta, depois a do squad, depois quem criou o projeto. A troca muda quem vê na hora |
| 11 | Passou | Leitura do código, que não mudou, e squad com uma resposta: a média não aparece |
| 12 | Passou | 390 px sem rolagem lateral e por teclado; "Mostrar" e "Ocultar" cabem no botão. Ver o problema 4 |

Publicação: com o banco fora do ar, `scripts/build.mjs` termina com erro antes de compilar. `scripts/senhas-provisorias.mjs` marca como provisória só a senha ainda em uso, e rodar de novo não muda nada.

### Problemas

1. **Importante · `dev-backend`** — Sair pode encerrar outro acesso da mesma conta.
   Passos: entrar com a mesma conta em dois aparelhos no mesmo segundo e sair de um deles. Também ocorre ao sair e entrar de novo no mesmo segundo.
   Esperado: o outro acesso continua. Obtido: os dois caem (8 de 8 vezes).
2. **Importante · `dev-backend`** — No critério 8, o acesso de outro endereço precisa continuar liberado também quando as tentativas passam muito de 10.
3. **Detalhe · `dev-frontend`** — Quem já entrou com a provisória e abre um endereço direto, como a autorização do Claude, cai em `/nova-senha` sem o destino e termina em `/hub`. Vindo de `/entrar`, o destino é mantido.
4. **Detalhe · `dev-frontend`** — Em 390 px, o botão "Próxima" do deck "Novo membro" passa 22 px da borda da tela, e "Criar e liberar acesso", 14 px. Dá para tocar. Esta demanda não mexeu no rodapé nem no número de cartas.
5. **Detalhe · `dev-backend`** — Em Meus dados, uma senha nova igual à atual é aceita.

### Não testado

- Leitor de tela e navegadores além do Chromium.
- Publicação real na Vercel e o endereço de rede que ela informa: simulei os dois.
- O deck "+ Adicionar liderança" pela tela: usa o mesmo campo de senha provisória do novo membro, e o cadastro passou pela API.
- `e2e/time-flow.mjs` e `e2e/admin-flow.mjs`: já paravam na `main`.

## Rodada 2 · 26/12/2026 · APROVADO

Testado sobre 98092c1 (`main` com os PRs 167 e 168), com as mudanças ainda sem commit. Os problemas 1, 2, 3 e 5 da rodada 1 foram corrigidos, e os 12 critérios passam.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck`, `npm test`, `e2e/convites.mjs`, `e2e/senhas-e-saude.mjs` | Não repeti: o PM informou que passaram com este código, os dois roteiros antes da junção com o PR 167 |
| `npm run build` | Passou |
| `e2e/senhas-e-saude-telas.mjs` (com a senha nova igual à atual) | Passou em 1280 e 390 px, 28 checagens em cada |
| `e2e/convites-telas.mjs` | Passou em 1280 e 390 px, 66 checagens em cada |
| `e2e/marco1-flow.mjs` | Passou |

### Problemas da rodada 1

| # | Problema | Resultado |
|---|---|---|
| 1 | Sair e o outro aparelho | Corrigido: em 8 pares de acessos seguidos, cada um tem a própria sessão, e sair de um não afeta o outro |
| 2 | Limite de tentativas | Corrigido: depois de 230 tentativas erradas de um endereço, a pessoa entra de outro. Uma colega no mesmo endereço também entra |
| 3 | Destino com a senha provisória | Corrigido: depois de criar a senha, a pessoa volta à autorização do Claude com o pedido completo |
| 4 | Rodapé do deck "Novo membro" em 390 px | Continua. Fora desta demanda |
| 5 | Senha nova igual à atual | Corrigido: 400, e a tela explica |

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 a 6, 9, 10 e 12 | Passou | `senhas-e-saude-telas.mjs` nas duas larguras e as imagens. As partes só de API valem da rodada 1 |
| 7 | Passou | Problema 1 acima |
| 8 | Passou | 10 respostas de senha incorreta e, da 11ª em diante, a espera com o tempo na mensagem; de outro endereço, a pessoa entra |
| 11 | Passou | Rodada 1; o cálculo não mudou |

Publicação: sem endereço de banco em produção, `scripts/build.mjs` termina com erro antes de compilar.

### Problemas

1. **Detalhe · `dev-frontend`** — Fora desta demanda: em 390 px, o botão da direita passa da borda nos decks com mais cartas, como "Novo membro" e "Seu primeiro projeto".

### Não testado

- Leitor de tela e navegadores além do Chromium.
- Publicação real na Vercel e o endereço de rede que ela informa.
- O deck "+ Adicionar liderança" pela tela.
- Os demais roteiros da rodada 1, que não repeti depois do PR 167.
