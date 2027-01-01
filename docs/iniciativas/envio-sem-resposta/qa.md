# QA: envio que fica sem resposta

## Rodada 1 · 01/01/2027 · APROVADO

Vale para o commit `47eba30`. A `main` andou desde então e há conflito (problema 1): depois de juntar, é preciso repetir typecheck, testes, build e os dois roteiros `envio-sem-resposta*`.

**Base:** typecheck sem erros; 894 testes de unidade passaram; build de produção concluído. A rodada completa de e2e, no build de produção, passou: 41 de 41. Nenhum arquivo de `app/api`, `lib` ou `prisma` mudou, então as permissões são as de antes, cobertas por essa rodada.

**O roteiro do dev prova o que diz?** Sim. Ele confere tempo, tela e banco. Rodado contra a versão anterior à mudança, falhou nos sete fluxos; na nova, as 137 conferências passam.

**Roteiro novo:** `e2e/envio-sem-resposta-amostra.mjs` (29 s), incluído na fila de `e2e/rodar.mjs` dos que usam o armazenamento falso.

### Critérios

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro do dev: rascunho parado, aviso entre 6 e 10 s, botão de volta, nada no banco |
| 2 | Passou | Roteiro do dev: um envio, uma entrega por pessoa, nenhum rascunho 6 s depois. Roteiro novo: IC com rascunho de 4 s, dois toques, um envio só, depois do rascunho |
| 3 | Passou | Roteiro do dev: aviso entre 18 e 23 s |
| 4 | Passou | Roteiro do dev: rede cai com o rascunho e com o envio a caminho. Roteiro novo: já sem rede antes do toque |
| 5 | Passou | Roteiro do dev: editar (IC), excluir (manager), conteúdo (IC), sugestão (manager). A folha de excluir volta a fechar |
| 6 | Passou | Na tela, em 390 px: entrar, novo membro, nova entrega e duração dos ciclos. No código: todo envio que usa `request` e trava um botão o libera quando falha. Os `fetch` diretos que restam não travam botão |
| 7 | Passou | Roteiro do dev: depois do aviso, de fechar e reabrir, e de recarregar |
| 8 | Passou | Figma (servidor e Figma falso) e arquivo de 2 MB (armazenamento falso), ambos com 25 s de atraso: sem aviso aos 22 s, e o material chega à mesa |
| 9 | Passou | `role="alert"` nos roteiros; imagens conferidas em 1280 px (excluir, conteúdo) e 390 px (finalizar, editar, resultado, ciclos, entrega) |
| 10 | Passou | Aos 8,5 s o rótulo de sempre; aos 10,8 s "Ainda tentando…", também no `role="status"` dos decks e de excluir. No resultado, o botão foi conferido na tela e o `role="status"` no código |
| 11 | Passou | Posição do aviso e do botão medida em 390 × 844, com 14 pessoas na mesa e com textos longos rolados |
| 12 | Passou | Roteiro do dev: Escape durante a espera não fecha; com o aviso, fecha |

**Bordas de `request.ts`:** erro 500 sem corpo mostra o texto do servidor, e não falta de conexão; 204 passa no teste de unidade (nenhuma rota chamada pelas telas responde 204 hoje); o download dos dados chega inteiro e com nome mesmo levando 25 s; dois toques seguidos geram um envio só em login, membro, entrega, ciclos e finalizar.

### Problemas

1. **Importante, antes do merge · dev-frontend.** A branch está atrás da `main`, e `git merge origin/main` dá conflito em `components/wizard/QuestionDeck.tsx` e `docs/SUGESTOES.md`. Esperado: no deck, ficar com a linha da `main` e manter `ref={nav}` em `.wz-nav`; sem ele, o critério 11 deixa de valer. Em `SUGESTOES.md`, o número 35 foi usado nos dois lados.
2. **Detalhe · dev-frontend (só no código).** Ao enviar arquivo, se a confirmação (`PATCH /api/attachments/…`) não responde, `useMaterialUpload` ainda espera a limpeza (`undo`), também com limite de 20 s. O aviso pode levar cerca de 40 s. Sugestão: não esperar a limpeza para avisar.
3. **Detalhe · PM.** Se um rascunho cancelado no navegador ainda for gravado pelo servidor depois de finalizar, ele volta a existir no banco. Simulado reenviando a gravação pela API (200, um rascunho). É raro; não conferimos se ele aparece ao reabrir a iniciativa.

### Não testado

- Rede ruim em aparelho real, Safari e Firefox: só Chromium.
- Leitor de tela de verdade: só os papéis no HTML.
- Os demais decks e folhas do critério 6: só no código.
- Figma que nunca responde (limite de 120 s) e arquivo parado com a rede ligada, que não tem limite, por decisão da especificação.
- O resultado da junção com a `main`.

### Atritos que podem virar sugestão

- Nos outros decks (membro, entrega, registro), ainda dá para fechar durante o envio, e a falha não avisa em lugar nenhum. É o que já foi resolvido em finalizar, editar e resultado.
- Enquanto a folha está presa, o X continua com aparência normal e não responde.

## Depois da junção com a main (01/01/2027, conferido pelo PM)

Conflitos do problema 1 resolvidos, com `ref={nav}` mantido, e o aviso do arquivo (problema 2) já não espera a limpeza. Typecheck, testes de unidade e build passam, e 9 roteiros de tela também: os dois desta iniciativa e os das áreas que a junção tocou. A rodada completa fica com o GitHub, no pull request.
