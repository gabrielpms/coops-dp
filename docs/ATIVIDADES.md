# Atividades do PM

O que o time toca quando o Gabriel não traz nada, em ordem. As ideias que ainda não entraram na fila ficam em [SUGESTOES.md](SUGESTOES.md).

## Como funciona

1. **O que o Gabriel trouxer passa na frente.** A fila só anda quando nenhuma iniciativa dele está em especificação, desenvolvimento ou teste.
2. **Uma atividade por vez**, com especificação, QA e um pull request próprio, como qualquer iniciativa.
3. **O merge espera a aprovação do Gabriel.** Com dois pull requests da fila à espera dele, o PM para e não começa a terceira.
4. **O PM pega a primeira atividade livre da fila.** Se ela depende de algo que ainda não entrou na `main`, passa para a seguinte.
5. **O que muda uma regra do produto, custa dinheiro ou cria área nova não entra na fila sozinho.** Fica em "Esperam uma decisão" até ele responder.
6. Ao terminar, o PM avisa o Gabriel no chat do projeto, tira a atividade da fila e, se achou algo novo no caminho, propõe onde encaixar.

## Fila

Ordem revista com a [lente estratégica do PM](../.claude/skills/produto/estrategia.md) e aprovada pelo Gabriel em 28/12/2026.

| Ordem | Atividade | O que muda | Tamanho | Depende de | Evidência |
|---|---|---|---|---|---|
| 1 | **Renomear uma skill sem perder as notas** | Hoje, renomear uma skill do projeto apaga todas as notas dela, de todas as pessoas. As notas passam a acompanhar o novo nome. | Pequeno | | `updateProject`, em `lib/projects.ts`, remove a skill pelo nome e as notas vão junto; revisão de gestão de pessoas, "Ajustes pequenos" |
| 2 | **Abrir a Jornada pelo próprio perfil** | Sem carta no ciclo, a Jornada do próprio perfil fica fechada, e a pessoa não consegue criar o primeiro objetivo por ali. A carta passa a abrir a tela, que já permite criar. | Pequeno | | Aprovado pelo Gabriel em 28/12/2026; `docs/iniciativas/testes-de-fluxo/especificacao.md`, achado 1 |
| 3 | **Travar a iniciativa encerrada** | Uma aba antiga ainda grava cartas depois que outra pessoa finaliza. A trava passa a valer no servidor. | Pequeno | | Nas rotas de `app/api/initiatives` a trava está só na tela |
| 4 | **Rodar os testes a cada pull request** | Tipos, testes e build passam a rodar sozinhos no GitHub. Hoje dependem de alguém lembrar. | Pequeno | | Não existe `.github/workflows` |
| 5 | **Dizer se o indicador melhora subindo ou caindo** | Indicadores que devem cair, como churn, passam a mostrar progresso. | Pequeno | | QA do Ecossistema |
| 6 | **Acertos em perfil e registros** | "Sugerir conteúdo" leva a uma tela sem ação, "Quem pode editar" aparece onde nada se edita e "Decks da" ignora o nome. | Pequeno | | Revisão de gestão de pessoas, "Ajustes pequenos" |
| 7 | **Check-in que retoma os combinados** | O novo check-in abre com os combinados do último, para marcar o que foi feito. Hoje abre em branco. | Médio | | Revisão de gestão de pessoas, prioridade 3 |
| 8 | **Sinais no Time** | A carta de cada pessoa em Time mostra quem precisa de atenção e por quê, como saúde baixa ou muito tempo sem check-in. A saúde só aparece para quem pode vê-la. | Médio | | Revisão de gestão de pessoas, prioridade 3 |
| 9 | **Pessoa ligada a posição e nível** | Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa. | Médio | | Decisão do Gabriel em 27/12/2026; `docs/iniciativas/posicoes-e-niveis/especificacao.md`, que deixou isso de fora |
| 10 | **O ano da pessoa em uma linha do tempo** | Saúde, power ups, estudos e promoções da pessoa em uma linha só, como a landing já mostra. Hoje é preciso abrir um deck por vez. A saúde só aparece para quem pode vê-la. | Médio | Sinais no Time | Decisão do Gabriel em 27/12/2026; bloco "O que mudou desde a última conversa?" da landing |
| 11 | **Iniciativas no padrão dos decks** | O banner já é um componente só, mas a lista de iniciativas ainda não o usa: volta ao banner e às cartas do protótipo. | Pequeno | | `IniciativasClient.tsx` não usa `OpenDeckBanner`; `docs/referencia/Coops08-Iniciativa.dc.html` |
| 12 | **Toque e leitura no celular** | Botões com no mínimo 44 px e textos com no mínimo 11 px, como pede o PRD. Inclui o botão da direita, que passa da borda nos decks com mais cartas. | Pequeno | | Revisão de consistência do design |
| 13 | **Avatares animados na plataforma** | Estudo, pedido pelo Gabriel: levar para os avatares da plataforma a animação da hero da landing quando o mouse passa por cima (olhar, sorriso, leve movimento da cabeça). O estudo mostra onde ela ajuda e onde atrapalha (cabeçalho, cartas do Time, banner do perfil, listas com muita gente), como fica no celular e com movimento reduzido, e o peso em telas cheias. Sai com um protótipo para ele escolher. | Médio | | Pedido do Gabriel em 26/12/2026; `docs/iniciativas/landing-refino/prototipo.html`; `components/avatar/avatarSvg.ts` precisa ter cabeça, olhos e boca em camadas |

## Esperam uma decisão do Gabriel

| Atividade | O que falta decidir | Recomendação | Tamanho |
|---|---|---|---|
| **E-mail de verdade e recuperar senha** | Qual serviço de envio contratar e com qual domínio. Sem isso, os convites só chegam por link, quem esquece a senha depende da liderança e o cadastro não confirma que o e-mail é da pessoa. | O Gabriel pediu a comparação de serviços e preços em 27/12/2026. Nada é contratado antes de ele escolher. | Médio |
| **Mentoria: um papel por projeto** | Qual caminho seguir, depois de um discovery. A mentoria é um uso da Coops, não um produto à parte. Quem já tem conta já entra em outro projeto pelo link do convite, mas só com o mesmo papel. Com um papel por projeto, a mesma pessoa pode ser manager na empresa e IC na mentoria. | Começar pelo discovery, quando o Gabriel quiser. Ele já decidiu, em 27/12/2026, que a mentoria é um uso da Coops. O que ficou de fora está em `docs/iniciativas/convites-por-link/especificacao.md`. | Grande |

## Feitas

- **Atualizar os testes de fluxo**: os 23 roteiros de `e2e/` rodam até o fim com `node e2e/rodar.mjs`. [Especificação](iniciativas/testes-de-fluxo/especificacao.md).
- **Filtros e chips compartilhados** (PR 164) e **Banner compartilhado** (PR 165), na unificação do design system. A tela Iniciativas ficou de fora e segue na fila.
- **Mostrar quem abriu a iniciativa**, junto com a [caixa de Novidades](iniciativas/novidades/especificacao.md).
- **Sigilo e senhas**, **Proteger a conta** e **Parar o deploy quando o banco não atualizar**, juntas em [Senhas, sessões e sigilo da saúde](iniciativas/senhas-e-saude/especificacao.md).
- **Avisar quando muda quem vê a saúde**: [Aviso de quem vê a saúde](iniciativas/aviso-saude/especificacao.md).

## Decidido e fora da lista

- **Devolutiva de skills** (27/12/2026): o IC continua vendo a nota do manager assim que ela é dada.
- **Registros e notas só para a liderança direta** (27/12/2026): a pessoa e todos os managers do projeto continuam vendo notas de skill e registros. Só a saúde é restrita à liderança direta.
- **Fixar um projeto no hub** (27/12/2026): não precisa.
