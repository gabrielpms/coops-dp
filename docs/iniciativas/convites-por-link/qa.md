# QA · Convites por link e gestão de contas

## Rodada 1 · 26/12/2026 · REPROVADO

Testado sobre 8e3dadc, com as mudanças ainda sem commit. Os 12 critérios então existentes passaram. A reprovação vem do problema 1.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck` | Passou |
| `npm test` | Passou, 399 testes |
| `npm run build` | Passou |
| `e2e/convites.mjs` | Passou |
| `e2e/convites-telas.mjs` (novo) | Passou em 1280 e 390 px |
| `e2e/novidades.mjs` | Passou, 133 checagens |
| `e2e/marco1-flow.mjs` | Passou |
| `e2e/admin-flow.mjs` e `e2e/time-flow.mjs` | Param no mesmo ponto e com o mesmo erro na `main`: os testes estão desatualizados |

### Critérios de aceite

| # | Critério | Resultado | Como verifiquei |
|---|---|---|---|
| 1 | Manager vê e copia o link | Passou | Cinco convites criados pelo deck, cinco links diferentes lidos da área de transferência. Com a cópia recusada pelo navegador, o link aparece num campo |
| 2 | Pessoa sem conta | Passou | Projeto, quem convidou e papel na tela; e-mail preenchido e fixo; cadastro por teclado; hub com o projeto, também depois de recarregar |
| 3 | Cadastro sem o link | Passou | Conta criada sem projeto; o link continuou valendo |
| 4 | Conta certa confirma | Passou | "Agora não" não mudou nada; a confirmação entrou no projeto com o papel do convite. Clique duplo entra uma vez |
| 5 | Conta com outro e-mail | Passou | A tela mostra os dois e-mails; ao sair, abre o cadastro do convite |
| 6 | Link que não vale mais | Passou | Usado, cancelado, alterado e de pessoa removida |
| 7 | Papel diferente | Passou | Explicação na tela; projetos e papel da conta iguais aos de antes |
| 8 | Conta usada em outro projeto | Passou | A tela não oferece e-mail, senha, papel nem bloqueio, e a API responde 403. Nome, cargo e squad mudaram só na carta |
| 9 | Conta criada pela própria pessoa | Passou | Papel e bloqueio funcionam e persistem; e-mail e senha fixos na tela e 403 na API |
| 10 | Conta cadastrada pelo manager | Passou | Papel, bloqueio, e-mail e senha seguem editáveis; a senha nova entra |
| 11 | IC não recebe links | Passou | API de projetos, alertas, novidades, rascunhos e conta, e páginas de hub, time e administração |
| 12 | 390 px e teclado | Passou | Todas as telas em 390 px, com a ressalva do problema 3. Cadastro, aceite, cópia do link e fechar o deck só com o teclado |

Permissões na API: IC recebe 403, manager de outro projeto recebe 404 e pessoa sem sessão recebe 401 ao editar ou remover pessoas.

### Problemas

1. **Importante · `dev-backend`** — `/entrar` com o parâmetro `next` repetido. Passos: abrir `/entrar?next=/a&next=/b`. Esperado: a tela de login. Obtido: "Não deu para abrir esta tela". Na `main`, o login abre.
2. **Detalhe · `dev-frontend`** — Em "Este convite não vale mais", o texto do botão "Ir para a Coops" fica no canto superior esquerdo, não centralizado (1280 e 390 px).
3. **Detalhe · `dev-frontend`** — No cadastro pelo convite, em 390 px, um nome de projeto com uma palavra de uns 20 caracteres ou mais (ex.: "GrupoFinanceiroNacional") alarga a página e cria rolagem lateral. A tela de quem já tem conta quebra a palavra corretamente.
4. **Detalhe · `dev-frontend`** — "Link copiado ✓" muda só o texto do botão, sem região de anúncio para leitor de tela.

Já existia na `main`: em 390 px, o botão "Criar projeto" do resumo do deck fica cortado à direita.

### Não testado

- `e2e/admin-flow.mjs` e `e2e/time-flow.mjs` depois do ponto em que param. As telas de Usuários e Time foram conferidas pelo teste novo; o restante da administração, não.
- Leitor de tela e navegadores além do Chromium.
- As telas no build de produção: ele compila, mas elas rodaram no servidor de desenvolvimento.
- A junção com a `main` atual, que avançou depois da base desta branch. Os arquivos alterados não coincidem.

## Rodada 2 · 26/12/2026 · REPROVADO

Testado sobre 49451af (`main` atual), com as mudanças ainda sem commit. Os problemas da rodada 1 foram corrigidos e os critérios novos, 13 e 14, passaram. A reprovação vem do problema 1 abaixo, que também afeta o critério 6.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck` | Passou |
| `npm test` | Passou, 428 testes |
| `npm run build` | Passou |
| `e2e/convites.mjs` | Passou |
| `e2e/convites-telas.mjs` (ampliado com os critérios 13 e 14) | Passou em 1280 e 390 px |
| `e2e/novidades.mjs` | Passou, 133 checagens |
| `e2e/marco1-flow.mjs` | Passou |

### Problemas da rodada 1

| # | Problema | Resultado |
|---|---|---|
| 1 | `/entrar` com `next` repetido | Corrigido: abre a tela de login |
| 2 | Botão "Ir para a Coops" | Corrigido: texto centralizado |
| 3 | Palavra longa em 390 px | Corrigido: a palavra quebra, sem rolagem lateral |
| 4 | Anúncio de "Link copiado" | Corrigido na marcação (`aria-live`); não ouvi com leitor de tela |

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 a 5 e 7 a 12 | Passou | Repeti os fluxos nas telas e na API, em 1280 e 390 px |
| 6 | Falhou em um caso | Link usado, cancelado, alterado e de pessoa removida mostram "Este convite não vale mais", exceto na situação do problema 1 |
| 13 | Passou | O campo aparece só para quem tem senha criada por um manager. Vazia, curta e igual à recebida são recusadas, e nada muda. Com a senha nova, a pessoa entra e só essa senha vale. Três envios juntos: um só entra |
| 14 | Passou | A tela avisa que a conta continua; a pessoa segue com a conta, sem o projeto, e volta por um link diferente. Conta criada pelo manager e só daquele projeto é apagada, e a tela avisa |

Também conferi: "Criar conta" no login volta ao convite; o aceite avisa a mudança de papel; editar uma liderança muda nome e cargo, mas não o avatar de conta usada em outro projeto.

### Problemas

1. **Importante · `dev-backend`** — Carta repetida depois que a pessoa troca o e-mail. Passos: a pessoa entra pelo convite e troca o e-mail em "Meus dados"; o manager salva "Ajustar o projeto" sem mexer nos convites. Esperado: nada muda no time. Obtido: surge uma segunda carta, com convite pendente para o e-mail antigo.
2. **Detalhe · `dev-frontend`** — No aceite com senha nova, Enter no campo de senha não envia. No cadastro e no login, envia. Com Tab até o botão, funciona.
3. **Detalhe, novo nesta rodada · `dev-frontend`** — O botão "Mostrar" do campo de senha quebra em duas linhas ("Mostr / ar"), em 1280 e 390 px, no aceite e no cadastro. Na rodada 1 cabia em uma linha. Vem da quebra de palavras longas (`overflowWrap: 'anywhere'`), que o botão herdou.

### Não testado

- Leitor de tela e navegadores além do Chromium.
- As telas no build de produção: ele compila, mas elas rodaram no servidor de desenvolvimento.
- `e2e/admin-flow.mjs` e `e2e/time-flow.mjs`: não repeti, porque já param na `main`.

## Rodada 3 · 26/12/2026 · APROVADO

Testado sobre 49451af (`main` atual), com as mudanças ainda sem commit. Os três problemas da rodada 2 foram corrigidos e os 15 critérios passaram.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck`, `npm test` e `e2e/convites.mjs` | Não repeti: o PM informou que passaram com o código atual (428 testes) |
| `npm run build` | Passou |
| `e2e/convites-telas.mjs` (ampliado com o critério 15) | Passou em 1280 e 390 px, 66 checagens em cada |
| `e2e/novidades.mjs` | Passou, 133 checagens |
| `e2e/marco1-flow.mjs` | Passou |

### Problemas da rodada 2

| # | Problema | Resultado |
|---|---|---|
| 1 | Carta repetida depois da troca de e-mail | Corrigido: salvar "Ajustar o projeto" não muda o time, com a pessoa no projeto ou fora dele. Convidada de novo, pelo mesmo e-mail ou pelo novo, ela recebe um link diferente e volta |
| 2 | Enter no campo de senha | Corrigido: envia o aceite |
| 3 | Botão "Mostrar" em duas linhas | Corrigido, também com "Ocultar", em 1280 e 390 px |

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 a 14 | Passou | `convites-telas.mjs` nas duas larguras; o critério 6 também na API, com a situação do problema 1 da rodada 2 |
| 15 | Passou | Duas sessões da mesma conta: ao trocar a senha em "Meus dados" ou no aceite, a atual continua, inclusive ao recarregar, e a outra pede login. Quando a liderança troca a senha pelo deck Usuários, as sessões da pessoa caem e a do manager continua |

Também conferi: cadastro, login e sair; mudar nome ou aceitar convite sem trocar a senha mantém todas as sessões; o manager não edita a própria conta pelo deck Usuários (400); no aceite com senha nova, as conexões do Claude daquela conta são encerradas e a pessoa pode criar outra.

### Problemas

1. **Detalhe · `dev-backend`** — Quem saiu do projeto antes desta versão e é convidado de novo pelo mesmo e-mail não ganha carta nem link: "Ajustar o projeto" salva sem aviso. Simulei esse dado antigo no banco. Quem sai a partir desta versão não passa por isso.

### Não testado

- Leitor de tela e navegadores além do Chromium.
- As telas no build de produção: ele compila, mas elas rodaram no servidor de desenvolvimento.
- `e2e/admin-flow.mjs` e `e2e/time-flow.mjs`: não repeti, porque já param na `main`.
