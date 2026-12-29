# QA: testes a cada pull request

## Rodada 1 · 29/12/2026 · PROVISÓRIO, ainda sem aprovação

Conferido no commit `42c107e`. Os critérios 3, 4 e 5 passaram e nada encontrado bloqueia. O parecer final depende dos critérios 1 e 2 e da resposta ao problema 1.

| Critério | Resultado | Como verifiquei |
|---|---|---|
| 1. Inicia sozinho e passa com a plataforma sã | Pendente | Indício a favor: a rodada 52517622645, deste commit, terminou com os quatro quadros verdes. Fechar junto com o critério 2. |
| 2. Quebras deixam o quadro certo vermelho | Pendente | Esperando as rodadas com quebras propositais. |
| 3. Sem segredos, só leitura, banco da própria máquina | Passou | O fluxo não cita segredo nem variável do repositório. Os registros mostram só `Contents: read` e `Metadata: read`. O banco é o de `scripts/ambiente-teste.sh`, em 127.0.0.1, e o build só toca em banco na produção da Vercel. |
| 4. As três partes rodam tudo, uma vez cada | Passou | Com roteiros de mentira e, depois, nos registros do GitHub: 10 + 10 + 9 = os 29 roteiros, sem falta nem repetição. |
| 5. Nada muda na plataforma | Passou | `git diff origin/main` vazio em `app/`, `components/`, `lib/`, `prisma/`, `styles/`, `skills/`, `scripts/` e nos arquivos de pacote. |

### Qualidade do que mudou

- **Segurança com PR de fork:** usa `pull_request`, não `pull_request_target`; a credencial não fica gravada no checkout; nenhum texto vindo do PR entra em comando. As duas ações apontam para os commits das versões anotadas (`git ls-remote`).
- **`PARTE`:** dez valores inválidos, incluindo vazio, `0/3` e `4/3`, saem com 1 e mensagem. Com nomes pedidos, divide só esses nomes; nome inexistente sai com 1.
- **Roteiro que falha:** saída 1. Com `CI=1`, mostra as últimas 40 linhas, incluindo a saída de erro; sem `CI`, só o resumo.
- **`landing-filtro`:** passou no navegador padrão e no Chromium 153. Os limites da comparação são os mesmos. Ficou mais forte: com uma mancha posta de propósito no rodapé, a versão nova falha nas quatro conferências de página inteira, e a antiga passa em todas no 153. Mancha posta na lista de espera também é pega. A captura continua cobrindo a página inteira.
- **`landing-tema`:** passou no navegador padrão e 3 vezes no 153. Nenhuma conferência saiu. Ao falhar, mostra o foco e se a lista estava aberta.

### Problemas

1. **Importante · PM · PR que troca de destino para a `main` não é testado.** Lido no fluxo e na regra do GitHub, não reproduzido.
   - Passos: abrir um PR para outra branch e depois trocar o destino para `main`, sem commit novo.
   - Esperado: o fluxo inicia (critério 1). Obtido: não inicia até o próximo commit, porque `pull_request` sem `types` ignora a edição do PR.
   - É provável aqui: a branch padrão do repositório é `claude/eager-tesla-x2tbrm`, então o GitHub sugere esse destino em todo PR novo.
   - Saída: incluir `edited` em `types`, sabendo que editar título ou descrição também reinicia a rodada; ou tornar a `main` a branch padrão, decisão do Gabriel.
2. **Detalhe · PM · Parte sem roteiro nenhum aparece como sucesso.** `PARTE=3/3 node e2e/rodar.mjs time-flow landing-tema` mostra "TODOS OS 0 PASSARAM" e sai com 0. Não acontece no fluxo atual, com 29 roteiros em 3 partes.

### Especificação

Bate com o que vi: o motivo da falha de `landing-filtro` na primeira rodada, os tempos (rodadas de 5 min 24 s e 5 min 56 s; base em menos de 2 min) e o que os roteiros fazem agora.

### Não testado

- Critérios 1 e 2, acima.
- PR vindo de um fork de verdade, e as configurações de Actions do repositório (aprovação para quem é de fora): sem acesso a elas.
- As 18 repetições de `landing-tema` e o tempo em uma máquina só, citados na especificação.
- Tipos, testes, build e a suíte completa nesta máquina: conferidos só pelos registros do GitHub. Telas, permissões e 390 px da plataforma: nada mudou nela.
