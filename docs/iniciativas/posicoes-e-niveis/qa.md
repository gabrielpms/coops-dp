# QA · Posições e níveis

## Rodada 1 · 26/12/2026 · APROVADO

Commit testado: 031da49. Banco e servidores descartáveis, só do QA. Usei o servidor de desenvolvimento e também o build de produção.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck` | Passou |
| `npm test` | Passou, 192 testes |
| `npm run build` | Passou, em uma cópia do mesmo commit, para não disputar a pasta com o servidor |
| `e2e/posicoes-flow.mjs` (novo) | Passou, 35 checagens |

### Critérios de aceite

| # | Critério | Resultado | Como verifiquei |
|---|---|---|---|
| 1 | Aba com o total de posições | Passou | Roteiro: 0, 1 e 2 posições; ordem das abas conferida |
| 2 | "+ Posição" e "Nova posição" abrem na pergunta 1, com três níveis ligados | Passou | Roteiro. Se há rascunho, abre onde a pessoa parou (critério 14) |
| 3 | Não avança sem nome nem sem nível | Passou | Mensagens iguais às do design; os pontos de progresso também validam |
| 4 | Ordem certa, subir, descer e remover | Passou | Roteiro, com nível personalizado e níveis fora de ordem |
| 5 | Trocar de nível não perde o texto; ponto cheio | Passou | Roteiro e imagem |
| 6 | Resumo tracejado; "Descrever" abre no nível | Passou | Estilo da borda, nível selecionado e foco no campo |
| 7 | Salvar cria ou atualiza a carta | Passou | Número, sequência e selo, antes e depois de editar |
| 8 | Carta abre no resumo; remover tira a carta | Passou | Cancelar a confirmação mantém; aceitar remove |
| 9 | Recarregar mantém tudo | Passou | Depois de criar, editar e remover |
| 10 | 390 px sem rolagem horizontal e movimento reduzido | Passou, com as ressalvas 1 e 2 | As 5 cartas em 390 px, inclusive com nomes reais de 76 e 40 letras; fluxo com movimento reduzido |
| 11 | Quem não é manager do projeto não vê nem altera | Passou | POST, PATCH e DELETE: sem sessão 401, IC do projeto 403, IC e manager de fora 404. O IC é levado para `/admin`. No build de produção, nada de posições no HTML nem nos dados da página |
| 12 | Nomes repetidos recusados | Passou | Posição (tela, criar e editar pela API) e nível (tela e API), com maiúsculas e espaços diferentes |
| 13 | Níveis mantêm o `id` | Passou | Reordenei pela tela, recarreguei e comparei os ids |
| 14 | Rascunho da posição nova; edição sem rascunho | Passou, com a ressalva 3 | Fechar logo após digitar, por Esc e clique fora, recarregar com a sheet aberta, editar outra posição no meio |
| 15 | Outras abas como estavam | Passou | Admin, categorias e dados iguais aos da main; altura dos decks de liderança, categoria, projeto e membro idêntica à da main |

### Atenções pedidas

- **`BottomSheet`:** Tab, Shift+Tab, Esc, foco de volta e rolagem lateral zerada em 12 sheets: posição nova e editar, categoria nova e editar, liderança (5 cartas), dados do projeto, meus dados, novo projeto (só a primeira carta), membro, squad, power up e "Adicionar pessoa" ao squad, que troca o conteúdo sem trocar de sheet. Quatro delas também em 390 px. Tudo passou.
- **`QuestionDeck`:** o tamanho `md` só é usado no deck de posições.
- **Animações:** medidas quadro a quadro. Escudo, divisas, carta, banner, botões pequenos, sheet, troca de carta e voo da carta nova funcionam. Com movimento reduzido, só a troca de carta ainda anima (problema 2).
- **Clique duplo e erros da API:** um único envio ao criar e ao salvar. 500, 401, sem conexão, 409 e posição apagada em outra aba mostram mensagem e não perdem o texto. Fechar durante o salvamento não perde a posição.
- **Limites da API:** corpo quebrado, vazio, nomes, textos e quantidade acima do limite recebem 400 em português. Os valores exatos do limite passam.
- **Banco:** só acrescenta duas tabelas. O diff não tem mudança fora do escopo.

### Desvios declarados

Os quatro fazem sentido e podem ficar:

- "Usar sugestão" pergunta antes de sobrescrever: protege texto escrito. Não pergunta quando o campo está vazio ou já tem a sugestão.
- Trocar o nome sugerido troca as responsabilidades só se elas ainda eram a sugestão anterior: texto próprio nunca foi trocado.
- Recuo de 4 px por degrau em 390 px: a escada continua legível e o nome cabe.
- 20 px entre cartas: é o espaço das outras abas da Administração.

### Problemas

Nenhum bloqueia. Todos são detalhes e vêm de componentes compartilhados que já se comportavam assim na main, exceto onde indicado.

1. **Detalhe · dev-frontend · palavra enorme sem espaço estoura a carta.** Criar uma posição com 80 letras sem espaço e abrir a aba em 390 px. Esperado: quebrar a palavra. Obtido: a página passa a ter 889 px de largura; o título da sheet corta. Categorias têm o mesmo na main. No código novo, um nível de 40 letras sem espaço também passa da borda nas pills e no rótulo da pergunta 4.
2. **Detalhe · dev-frontend · a troca de carta anima com movimento reduzido.** Ligar "reduzir movimento" e tocar em "Próxima". Esperado pela seção 6 do design: sem animação. Obtido: a carta desliza por cerca de 0,5 s. Vale para todos os decks de perguntas.
3. **Detalhe · dev-frontend · rascunho pode voltar em rede muito lenta.** Com a gravação do rascunho atrasada 0,9 s (simulada), criar a posição e recarregar. Esperado: deck limpo. Obtido: "Nova posição" abre com os dados da posição já criada. É a lógica comum de `useDeckDraft`; nada é perdido nem duplicado.
4. **Detalhe · dev-frontend · em tela baixa, a próxima carta abre rolada.** Em 390 × 640, rolar até "Próxima" e tocar. Esperado: ver o título da nova pergunta. Obtido: a sheet fica rolada e o topo da carta sai da tela (89 px acima).
5. **Detalhe · dev-frontend · foco some ao trocar o conteúdo de "Adicionar pessoa" ao squad.** Escolher "Usuário já cadastrado" pelo teclado: o foco cai no corpo da página. O próximo Tab volta para dentro da sheet.
6. **Detalhe · dev-backend · caractere nulo no nome devolve 500.** `POST` com `"n\u0000"`. Esperado: 400. Obtido: 500, igual em categorias. Não acontece digitando na tela.

### Regressão

Rodei os roteiros também na main, em outra pasta.

| Roteiro | Aqui | Main |
|---|---|---|
| marco1-flow, segmento-livre | Passam | Passam |
| admin-flow, person-flow, squad-flow, time-flow | Falham | Falham no mesmo ponto |

Os quatro estão desatualizados (faltam senha no cadastro de pessoas e seletores novos). Para ir além, rodei cópias temporárias corrigidas: time-flow passa inteiro nos dois; admin-flow, person-flow e squad-flow vão mais longe e param no mesmo ponto nos dois. Sem regressão encontrada.

### O que não foi testado

- eventos, iniciativas, jornada-saude, landing e mcp: fora das áreas tocadas.
- Os trechos finais de admin-flow (salvar "meus dados"), person-flow e squad-flow, por causa dos roteiros desatualizados.
- Tab preso nas sheets de iniciativas, eventos, entregas, estudos, jornada, cartas do squad e integrações, e nas cartas seguintes de "Novo projeto". Usam o mesmo componente.
- Safari, Firefox, leitor de tela real e aparelho físico: só Chromium.
- `prisma db push` em banco com dados reais.

## Rodada 2 · 26/12/2026 · APROVADO

Código testado: 031da49 com a correção do problema 1 da rodada 1, ainda sem commit (`AdminBanner.tsx`, `BottomSheet.tsx`, `PositionDeck.tsx`). Reteste só dessa correção. Os problemas 2 a 6 continuam como estão, por decisão do PM. Banco e servidores descartáveis, só do QA.

### Base

| Item | Resultado |
|---|---|
| `npm run build` | Passou, com o servidor parado |
| `e2e/posicoes-flow.mjs` | Passou, 35 checagens, sem erros no console |
| `npm run typecheck` e `npm test` | Não repeti: o PM informou que passaram neste mesmo código |

### Reteste do problema 1: corrigido

Criei pela tela, em 390 e em 1280 px, uma posição de 80 letras sem espaço com dois níveis de 40 letras sem espaço.

| O que conferi | Resultado |
|---|---|
| Quatro perguntas, resumo e sheet de edição | Passou: nenhum texto passa da borda e a página não rola para o lado |
| Carta da posição na aba | Passou: título em 4 linhas, rodapé em 2 com reticências, tudo dentro da carta |
| Pills, "Nível anterior" e rótulo da pergunta 4 | Passou: quebram dentro da carta |

### Componentes compartilhados

Comparei com 031da49 rodando ao lado, no mesmo banco: posição e tamanho de cada elemento, em 390 e 1280 px.

| Tela | Nome normal | Nome longo sem espaço |
|---|---|---|
| Liderança: cartas, nova e editar | Idêntico | Passou |
| Posições: cartas, nova e editar | Idêntico | Passou |
| Categorias: cartas, nova e editar | Idêntico | Passou |
| Dados do projeto: cartas e sheet da empresa | Idêntico | Título e rodapé corrigidos; o segmento ainda passa (problema 7) |
| Time: página e "Novo membro" | Idêntico | Sem mudança: já passava da borda em 390 px (problema 8) |
| Pessoa: "Mudar de squad" | Idêntico | Título da sheet corrigido; o resto já passava (problema 8) |

### Problemas

Nenhum bloqueia. Os dois são detalhes que já existiam em 031da49, fora do que a correção se propôs a resolver. Só aparecem com palavra enorme sem espaço.

7. **Detalhe · dev-frontend · segmento longo ainda passa da carta da empresa.** Salvar o projeto com segmento de 60 letras sem espaço e abrir "Dados do projeto". Esperado: quebrar a palavra. Obtido: o texto acima do título (`kicker` do `AdminCard`) passa da borda, e em 390 px a página ganha 113 px de rolagem lateral (antes eram 948 px). Falta nele o mesmo ajuste do título.
8. **Detalhe · dev-frontend · nomes longos em outros pontos.** Projeto, pessoa e squad com 80 a 120 letras sem espaço. Esperado: quebrar a palavra. Obtido: o nome do projeto é cortado na descrição do banner da Administração e, em 1280 px, passa por trás do avatar; a página do Time em 390 px ganha 650 px de rolagem lateral; em "Mudar de squad", a pergunta e a pill do squad são cortadas. Time e "Mudar de squad" medem o mesmo em 031da49; o banner não foi alterado pela correção.

### O que não foi testado

- "Adicionar pessoa" ao squad, "Novo squad" e as sheets de iniciativas, eventos, entregas, estudos, jornada e integrações com nome longo. Usam a mesma `BottomSheet`.
- As cartas de `/admin`, integrações e usuários, que usam o mesmo `AdminCard`.
- Nas sheets compartilhadas, só a carta que abre primeiro, não as perguntas seguintes.
- Os outros critérios de aceite além do que o `posicoes-flow.mjs` cobre: valem os resultados da rodada 1.
- Safari, Firefox e aparelho físico: só Chromium.

## Rodada 3 · 26/12/2026 · APROVADO

Rodada curta, só da mudança em `scripts/build.mjs` (sem commit): as prévias da Vercel não alteram o banco; só o build de produção roda `prisma db push`. Rodei `node scripts/build.mjs` de verdade, com `VERCEL=1` e as quatro variáveis de banco apontando para bancos descartáveis só do QA, já apagados.

| Critério | Resultado |
|---|---|
| `VERCEL_ENV=preview`, banco com uma tabela vazia fora do schema | Passou: a tabela continua lá, nenhuma tabela nova, zero conexões ao banco durante o build, aviso no log, Next compilado (saída 0) |
| `VERCEL_ENV=production`, banco vazio | Passou: 42 tabelas criadas, inclusive `JobPosition` e `JobLevel`, Next compilado (saída 0) |
| Controle: `prisma db push` direto no banco da prévia | Apagou a tabela vazia sem pedir confirmação. O teste da prévia, portanto, detectaria o problema |

Nenhum problema novo. Dois efeitos a saber:

- A prévia de um PR que muda o schema roda sem as tabelas novas até o merge, se usar o mesmo banco da produção. As telas que dependem delas podem dar erro na prévia.
- Em produção, o `db push` continua podendo apagar tabela vazia que não esteja no schema. Já era assim antes.

Não testado: a Vercel real (qual branch é a de produção e quais variáveis cada ambiente recebe), `VERCEL_ENV=development` e, como combinado, testes de unidade e e2e.
