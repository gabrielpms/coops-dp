# Abrir a Jornada pelo próprio perfil

Status: pronto para merge
Pedido em: 28/12/2026 (fila de atividades) · Branch: claude/project-thread-8d82fd · PR: https://github.com/gabrielpms/coops-dp/pull/180

## Pedido

"Abrir a Jornada pelo próprio perfil", de `docs/ATIVIDADES.md`. O Gabriel aprovou em 28/12/2026. O defeito foi achado em `docs/iniciativas/testes-de-fluxo/especificacao.md`, achado 1.

## Problema e objetivo

Sem carta no ciclo, a Jornada do próprio perfil diz "O objetivo é definido junto com seu manager" e mostra "Vem do seu manager" no lugar do botão. Vale para o IC e para o manager que olha o próprio perfil. A tela, a API e o PRD (seção 7) já deixam a pessoa criar as próprias cartas: a trava está só na carta do perfil, herdada do protótipo Coops16.

- **Necessidade:** a pessoa consegue dizer aonde quer chegar no ciclo sem depender de outra para começar.
- **Como saber que deu certo:** pessoas com o primeiro objetivo criado por elas mesmas. O banco guarda quem criou cada carta; nenhuma tela mostra isso.

## O que entra

- A carta Jornada vazia, no próprio perfil, ganha o botão "Definir objetivo", que abre a tela da Jornada.
- Texto da carta no próprio perfil: "Escreva aonde você quer chegar no ciclo. O check-in é um bom momento para alinhar."
- A trava "Vem do seu manager" sai do componente, porque nenhum caso a usa mais.

## O que fica de fora

- A carta que o manager vê no perfil de outra pessoa e a carta com pendências do ciclo anterior ("Decidir o que continua"): não mudam.
- A tela da Jornada, a API e o banco: não mudam.

## Critérios de aceite

1. Dado um IC sem carta no ciclo e sem pendências, quando abre o próprio perfil, então a carta Jornada mostra "Sem objetivo no ciclo", o texto novo e o botão "Definir objetivo", sem "Vem do seu manager".
2. Quando ele toca no botão, então abre a própria Jornada; ali cria o primeiro objetivo, e ao voltar o perfil mostra a pilha com esse objetivo, também depois de recarregar.
3. Um manager no próprio perfil vê e faz o mesmo.
4. No perfil de outra pessoa, o manager continua vendo "Defina com a pessoa o objetivo, os sinais e o foco do ciclo." e o botão "Definir objetivo".
5. Com cartas pendentes do ciclo anterior, a carta continua "N cartas ficaram do…", com "Decidir o que continua".
6. Um IC continua sem abrir o perfil ou criar carta na Jornada de outra pessoa.
7. Em 390 px, a carta não cria rolagem lateral, e o botão tem ao menos 44 px de altura e funciona pelo teclado.

## Design

Sem protótipo: reaproveita `components/ds/EmptyDeckCard.tsx`, igual aos outros decks vazios.

## Decisões

- 28/12/2026 (PM): correção com causa conhecida, sem discovery nem protótipo. Só front-end e QA.
- 28/12/2026 (PM): substitui a decisão de `virada-do-ciclo` de manter a trava quando não há pendências, e se afasta do protótipo Coops16, porque o PRD dá essa permissão à pessoa.
- 28/12/2026 (PM): o texto não cita "seu manager", porque quem criou o projeto também vê a carta e pode não ter um.
