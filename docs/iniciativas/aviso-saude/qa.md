# QA · Aviso de quem vê a saúde

## Rodada 1 · 27/12/2026 · APROVADO

Testado sobre e02c229, no build de produção, com banco descartável. A página `/ds` foi vista em desenvolvimento.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck`, `npm test`, `next build`, `e2e/convites.mjs` | Não repeti: o PM informou que passaram com este código |
| `e2e/aviso-saude.mjs` (ampliado de 16 para 38 checagens) | Passou. As novas precisam do ambiente de `scripts/ambiente-teste.sh`; sem ele, o roteiro avisa que as pulou |
| `e2e/novidades.mjs` | Passou |

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 | Passou | Só quem foi afetado recebe, com o nome de quem vê agora e de quem mudou |
| 2 | Passou | Liderança criada, editada e encerrada; entrar, sair e mudar de squad, pelo squad, pela pessoa e em Usuários; liderança removida do projeto. Liderança sem conta: ganha conta por "criar acesso", pelo cadastro com convite e pelo aceite com conta existente; é excluída; sai ao editar o projeto. Também revi todas as rotas que mexem em pessoas, squads e lideranças: nenhuma que muda quem vê ficou sem aviso |
| 3 | Passou | Nome e cargo da liderança; quem criou o projeto vira liderança; criar squad com a pessoa; entrar em squad já tendo liderança direta; liderança muda de squad; editar o projeto sem mexer no time |
| 4 | Passou | Quem fez a mudança e quem acabou de entrar não recebem |
| 5 | Passou | Uma carta só, com a situação atual, também em 12 rodadas de duas mudanças simultâneas |
| 6 | Passou | Leitura do código: a novidade recebe só nomes e o endereço da tela |
| 7 | Passou | Com a tabela de novidades indisponível, a mudança responde 200 e fica salva |
| 8 | Passou | 1280 e 390 px, sem rolagem lateral, com nome de 103 caracteres. O toque e o teclado abrem a saúde. Em `/ds`, a carta aparece com rótulo, cor e ícone certos |

### Problemas

1. **Detalhe · `dev-frontend`** — Com liderança ainda sem conta, a novidade e a tela que ela abre dizem coisas diferentes.
   Passos: ligar a pessoa a uma liderança cuja carta não tem conta e tocar na novidade.
   Esperado: o mesmo texto. Obtido: a carta diz "Agora só você vê as suas respostas de saúde", e a tela, "Só você e Lia veem". O texto da tela é anterior a esta demanda, e o caso só existe em lideranças antigas: hoje toda liderança nova já nasce com conta.

### Não testado

- Leitor de tela e navegadores além do Chromium.
- Avatar da liderança no critério 3: conferi só no código.
- Falha ao ler quem vê a saúde antes da mudança: conferi só no código.

## Rodada 2 · 27/12/2026 · APROVADO

Testado sobre b0add95, no build de produção, com banco descartável. Conferi só o que mudou: o critério 5 reescrito, os textos novos e as telas com liderança sem conta. O problema da rodada 1 foi corrigido.

### Base

`npm run typecheck`, `npm test`, `next build`, `e2e/aviso-saude.mjs` e `e2e/senhas-e-saude.mjs`: não repeti, porque o PM informou que passaram com este código.

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 5 | Passou | Ligar e desligar a pessoa de uma liderança deixa duas cartas, a mais recente primeiro. Repetir a mudança traz a carta para o topo, sem criar outra, também com seis mudanças simultâneas. Depois de lidas, uma mudança nova gera cartas novas |
| 8 | Passou | Texto novo com nome de 103 caracteres em 1280 e 390 px: a carta mostra o nome inteiro, sem rolagem lateral nem erro no console. Em 390 px, o toque abre a saúde |
| 1 a 4, 6 e 7 | Valem da rodada 1 | As checagens deles estão em `e2e/aviso-saude.mjs` |

### Liderança sem conta

| Tela | A pessoa lê | Outro manager e quem criou o projeto leem |
|---|---|---|
| Novidade | "As suas respostas de saúde ficaram só com você" | Não recebem |
| Perfil | "Só você vê" | "Respostas reservadas" e "Só Ana vê" |
| Saúde | "Só você vê as respostas" | "Só Ana vê" e "Este deck é reservado" |
| Ciclos | As próprias respostas | "As respostas são reservadas: só Ana vê" |

Conferi os textos em 1280 px e as imagens também em 390 px.

### Problemas

1. **Detalhe · `dev-frontend`** — Com liderança sem conta, alguns textos fixos ainda citam a liderança.
   Passos: ligar a pessoa a uma liderança sem conta. Abrir o perfil dela com outro manager e a tela de saúde com a própria pessoa.
   Esperado: textos de acordo com "Só Ana vê" e "Só você vê". Obtido: o rodapé da carta no perfil diz "A liderança direta acompanha", e a tela da pessoa pergunta "Quer contar algo para o manager?".

### Não testado

- Leitor de tela e navegadores além do Chromium.
