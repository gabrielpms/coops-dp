# QA: dados da pessoa

## Rodada 1 · 29/12/2026 · REPROVADO

Tipos, 808 testes, build e os 36 roteiros de tela passaram. Critérios 1 a 6 e 8 a 11 passaram, com mais de 200 cruzamentos simultâneos e um banco com 1.502 linhas atualizado sem perda. Falharam:

- **7:** com duas pessoas de mesmo nome no projeto, a exclusão de uma podia levar o convite aceito da outra.
- **12:** no tema escuro, o erro ao sair da lista de espera ficava ilegível.

Detalhes: erro 500 em cruzamentos raros e nome longo passando da tela no arquivo baixado.

## Rodada 2 · 29/12/2026 · conferida pelo PM

Os pontos acima foram corrigidos. Passaram: tipos, 810 testes, os roteiros de cruzamentos do QA, `dados-da-pessoa` em 390 px e `decidir-em-conjunto`. A correção de cor do critério 12 não foi vista de novo na tela. Os demais roteiros rodam no GitHub com o pull request.

## Não testado

Armazenamento de produção, leitor de tela, navegadores além do Chromium e banco com o volume de produção.
