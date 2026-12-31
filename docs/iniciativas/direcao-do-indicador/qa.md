# QA: Direção do indicador

## Rodada 1 · 31/12/2026 · APROVADO

Tipos, 852 testes e build passaram. Regressão: `ecossistema-flow`, já com os passos da direção, passou sem erro no console.

Para os critérios 6, 9 e 11, o banco foi criado com o esquema da `origin/main` e recebeu 14 indicadores pela versão antiga. As telas foram lidas nela, o banco foi atualizado e as mesmas cartas foram lidas na versão nova.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Direção obrigatória | Passou | Botão, traço da 2ª pergunta e traço da 1ª direto para o resumo; o texto digitado fica |
| 2. Caindo, 8% com meta 5% | Passou | Barra em 63% e "falta cair de 8% para 5%" |
| 3. Caindo, meta batida | Passou | 3% e 5% com meta 5%: barra cheia e "Meta atingida". 5,01% para em 99% |
| 4. Subindo | Passou | 42%, 55% e 60% com meta 55%; 0 com meta 0 |
| 5. Meta 0, unidades e texto | Passou | "Falta cair de 3 para 0" sem barra; "3 dias" com "5%", "alto" com "baixo", "-2%", sem valor e sem meta: sem porcentagem e sem erro |
| 6. Indicadores antigos | Passou | 14 combinações de valor e meta, para manager e IC: carta na mesa, texto da carta em foco e barra iguais aos da `origin/main`. Só o manager vê o convite, e só com valor e meta |
| 7. Editar um antigo | Passou | Sem escolher, a carta fica igual no banco. Escolhendo, o progresso troca sem recarregar e o convite some |
| 8. Direção sobrevive | Passou | Recarregar, rascunho e edição. Os outros sete decks não perguntam |
| 9. API | Passou | POST com cinco valores inválidos e PATCH com um: 400, e a direção gravada fica. Os sete outros decks descartam. PATCH sem o campo mantém `cai`, direto na API e com o envio real de uma tela da versão antiga. IC 403, outro projeto 404, sem sessão 401, sem gravar nada |
| 10. 390 px e teclado | Passou | Sem rolagem horizontal no deck, na carta em foco, com o convite e na pergunta com erro. Tab e Enter escolhem; grupo e opções têm nome, e o aviso é anunciado (`role=alert`) |
| 11. Mudança no banco | Passou | Um único `ADD COLUMN` com valor padrão. As 16 cartas, incluindo uma removida, ficaram idênticas nos outros campos |

Também conferidos: clique duplo em "Colocar no deck" cria uma carta só; com erro 500 ao salvar, a tela avisa e mantém a escolha; rascunho da versão antiga abre e pede a direção; mesa e resumo dizem "melhora caindo".

### Problemas

Nenhum bloqueante nem importante.

- **Detalhe, PM:** o convite também aparece quando valor e meta não são comparáveis. Passos: abrir como manager um indicador antigo com valor "alto" e meta "baixo", ou "3 dias" e "5%". Obtido: convite, mas escolher a direção não traz progresso. O critério 6 só exclui a falta de valor ou de meta, por isso não reprova.

### Não testado

Leitor de tela real, aparelho físico, navegadores além do Chromium e a rodada completa dos roteiros, que fica para o GitHub no pull request.

## Rodada 2 · 31/12/2026 · APROVADO

Reteste dos ajustes da [revisão de design](design.md). Tipos, 853 testes e build passaram. Regressão: `ecossistema-flow` passou, sem erro no console. Telas vistas em 1280 e 390 px, com 16 combinações de valor, meta e direção: como manager em 1280 e como IC em 390.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Direção obrigatória | Passou | Botão e traço não avançam; o aviso aparece e o grupo fica marcado como inválido até a escolha |
| 2. Caindo, 8% com meta 5% | Passou | Barra em 63%, "Falta cair de 8% para 5%", sem porcentagem da meta em texto |
| 3. Caindo, meta batida | Passou | 3% e 5% com meta 5%: barra cheia e "Meta atingida" |
| 4. Subindo | Passou | 42% de 55%: barra em 76%, "Falta subir de 42% para 55%" e, abaixo, "76% da meta do ciclo". 60% de 55%: "Meta atingida" |
| 5. Meta 0, unidades e texto | Passou | "Falta cair de 3 para 0" sem barra; "3 dias" com "5%" e "alto" com "baixo": sem progresso e sem erro |
| 6. Indicadores sem direção | Passou | Cartas criadas sem direção, com cinco combinações de valor e meta: textos e barra de antes. Só o manager vê o convite, e só com valor e meta. A comparação com a `origin/main` é a da rodada 1 |
| 7. Editar um sem direção | Passou | Sem escolher, nada muda. Escolhendo, o progresso troca sem recarregar e o convite some |
| 8, 9 e 11 | Não retestados por inteiro | Banco, API e permissões não mudaram desde a rodada 1. O `ecossistema-flow` passou por rascunho, edição, os outros sete decks e 403, 404 e 401 |
| 10. 390 px e teclado | Passou | Sem rolagem horizontal na carta em foco e na pergunta com erro; Tab e Enter escolhem |

Fidelidade ao design.md, achados 1 a 5: conferem. Tamanhos e pesos das duas linhas, fio acima do convite, texto de apoio e `aria-invalid` como pedido. "R$" não se separa do número. No rodapé, "Semanal · melhora caindo · meta 5 dias" cabe em 1280 e 390; com meta em reais, em 1280, corta a meta e a direção fica.

### Problemas

Nenhum.

### Não testado

Leitor de tela real, aparelho físico, navegadores além do Chromium, manager em 390 px com o convite novo e a rodada completa dos roteiros, que fica para o GitHub no pull request.
