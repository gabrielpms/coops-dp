# QA · Sugerir conteúdo a partir da skill

## Rodada 2 · 02/01/2027 · APROVADO

Versão escolhida pelo Gabriel: a ação só na skill aberta. Build de produção, banco descartável e `e2e/sugerir-da-skill.mjs` ajustado à tela nova.

**Base:** typecheck, 988 testes de unidade e build passaram. **Regressão:** passaram sugerir-da-skill, sugerir-conteudo, person-flow, renomear-skill, toque-no-celular, novidades e acertos-pequenos.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Lista sem botão de sugerir | passou | Notas 1 a 5 e sem nota. A etiqueta só aparece com sugestão à espera, e tocar nela não abre nada |
| 2. Cartas no lugar | passou | Dar, trocar e tirar nota em 1280 e 390 px. Etiqueta com 1 e 12 sugestões, categoria e nomes curtos e longos, cartas de 250 px em diante: só cresce com categoria e nome longos, 8 px no máximo |
| 3. Onde fica a ação | passou | No nível marcado, de 1 a 5, também igual ao da pessoa; sem nota, botão depois dos níveis. Se a nota falha, a ação acompanha |
| 4. Nasce ligada à skill | passou | Tela e banco |
| 5. Continua em Skills | passou | Etiqueta na hora, com a atualização atrasada em 1,5 s; foco no nome; aviso de 6 s; recarregar; sugerir outra; 12 títulos inteiros |
| 6 e 7. Para a pessoa, e o que conta | passou | Novidade, tag, "Pôr na fila" e estudo ligado; aceita, recusada e retirada saem |
| 8. Rascunho por skill | passou | Duas skills, duas pessoas e Brain gym |
| 9. Erros | passou | Título, link, erro 500, sem conexão e clique duplo |
| 10. Permissões | passou | Tela, HTML, dados de navegação e API |
| 11. Sem dropdown | passou | Carta em foco e folha, uma camada por vez |
| 12. Telas e acesso | passou | 1280 e 390 px, 44 px, 11 px, teclado, movimento reduzido e árvore de acessibilidade |
| 13. Dados e exclusão | passou | Exportação e exclusão da conta |

**Comparação com a main:** a lista da própria pessoa é idêntica, pixel a pixel, em cartas de 250 px e em telas de 390 e 1280 px, mesmo com sugestão à espera. **Design:** capturas conferidas com a seção "Design".

### Problemas

- **Detalhe (PM):** a seção "Design" diz `margin-bottom: -28px` na etiqueta e altura que não muda; o código usa -20 px e cresce até 8 px, como o critério 2 pede. Falta acertar o texto.
- **Detalhe (`designer`, para ciência):** na lista do manager, mesmo sem sugestão, a carta com categoria e nome longos ao mesmo tempo ficou cerca de 14 px mais baixa que na main (medido em 390 px), porque a nota quebrada em duas linhas deixou de contar na altura. Nada se sobrepõe.
- **Detalhe, anterior a esta entrega (`dev-frontend`):** o do botão Voltar do navegador, descrito na rodada 1. Não foi refeito.

### Não testado

Leitor de tela real, Safari, Firefox, celular físico e os demais roteiros, que rodam no pull request.

## Rodada 1 · 01/01/2027 · APROVADO

**Testou a versão que o Gabriel recusou depois**, com o convite na carta da lista. Vale só como histórico.

Demanda inteira (`git diff origin/main`), com build de produção e banco descartável. Roteiro novo: `e2e/sugerir-da-skill.mjs`.

**Base:** typecheck, 921 testes de unidade e build passaram. **Regressão:** passaram sugerir-conteudo, person-flow, renomear-skill, toque-no-celular, dados-da-pessoa, novidades, sinais-no-time e aviso-saude. "+ três vezes, seguidas" passou na única rodada do `sugerir-conteudo`, então a falha anterior não se repetiu e não foi comparada com a main.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Quando o convite aparece | passou | Notas 1 a 5, sem nota, nota só da pessoa, contagem com nota 4 e 5 |
| 2. Na hora, sem mover nada | passou | Posição das cartas em 1280 e 390 px; nota dada e retirada rápido; nota que falha, nos dois sentidos e com a folha aberta |
| 3. Qualquer nota, na skill aberta | passou | Nota 5 e sem nota |
| 4. Nasce ligada à skill | passou | Pelo convite e pela skill aberta, conferido na tela e no banco |
| 5. Continua em Skills | passou | Foco na pílula com a atualização atrasada em 1,5 s; aviso de 6 s; recarregar; sugerir outra |
| 6. Chega como as outras | passou | Novidade, tag, skill, "Pôr na fila" e contagem de estudos |
| 7. À espera não é estudo | passou | Sem resposta, aceita, recusada e retirada, vistas por dois managers |
| 8. Rascunho por skill | passou | Duas skills, duas pessoas e Brain gym; enviar apaga só o enviado, nos dois caminhos |
| 9. Erros | passou | Título vazio, link inválido, erro 500, navegador sem conexão e clique duplo |
| 10. Permissões | passou | Tela, HTML, dados de navegação (RSC) e API. Um IC que abre a página de outra pessoa volta ao hub e não recebe títulos |
| 11. Sem dropdown | passou | Carta em foco e folha, uma camada por vez, sem mover a página |
| 12. Telas e acesso | passou | Cartas de 250 a 390 px, 44 px, 11 px, só teclado, movimento reduzido e árvore de acessibilidade: aviso lido uma vez, em `status` |
| 13. Dados e exclusão | passou | Exportação em JSON e para ler; exclusão da conta da pessoa |

**Design:** capturas em 1280 e 390 px conferidas com a seção "Design". **Diff:** sem mudança no banco nem fora do escopo.

### Problemas

- **Detalhe, anterior a esta entrega (`dev-frontend`):** o botão Voltar do navegador reabre a tela com os rascunhos de quando ela foi carregada. Passos: abrir a sugestão, escrever, fechar, ir ao perfil por "Voltar para Ana", usar o Voltar do navegador e reabrir. Esperado: o rascunho. Obtido: deck vazio, e escrever de novo substitui o que estava salvo. Recarregar ou entrar pelo link recupera. Acontece igual na sugestão pelo Brain gym, em código que esta entrega não muda.

### Não testado

- Leitor de tela real: só a árvore de acessibilidade do Chromium.
- Safari, Firefox e celular físico: só Chromium, com toque simulado.
- Os demais roteiros de `e2e/`: rodam no pull request.
