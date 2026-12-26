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

| Ordem | Atividade | O que muda | Tamanho | Depende de | Evidência |
|---|---|---|---|---|---|
| 1 | **Sigilo e senhas** | Só a pessoa e a liderança direta veem a saúde dela. Hoje qualquer manager do projeto vê, embora a tela prometa o contrário. A senha criada para a pessoa deixa de ficar à mostra: passa a ser provisória, trocada no primeiro acesso. | Médio | PR 152 | Decisão do Gabriel em 26/12/2026 sobre a saúde. O PM propõe na especificação: a mesma regra para registros e notas, e a dona do projeto quando não há liderança definida. Revisão de gestão de pessoas, prioridade 1 |
| 2 | **Atualizar os testes de fluxo** | 7 dos 10 roteiros antigos de `e2e/` param no começo. Com eles de volta, o QA percebe quando uma entrega quebra outra. | Pequeno | PRs 151, 152 e 153 na `main` | Execução de 26/12/2026 |
| 3 | **Rodar os testes a cada pull request** | Tipos, testes e build passam a rodar sozinhos no GitHub. Hoje dependem de alguém lembrar. | Pequeno | Testes de fluxo | Não existe `.github/workflows` |
| 4 | **Proteger a conta** | Trocar a senha passa a pedir a senha atual, e o login ganha limite de tentativas. | Pequeno | | `app/api/me/route.ts` só pede a senha atual para trocar o e-mail; README, "Decisões e pendências" |
| 5 | **Parar o deploy quando o banco não atualizar** | Hoje o site sobe mesmo sem as tabelas novas, e a plataforma pode tratar todo mundo como deslogado. | Pequeno | | `scripts/build.mjs` só avisa; `currentUser()` em `lib/session.ts` |
| 6 | **Travar a iniciativa encerrada** | Uma aba antiga ainda grava cartas depois que outra pessoa finaliza. A trava passa a valer no servidor. | Pequeno | PR 152 | Nas rotas de `app/api/initiatives` a trava está só na tela |
| 7 | **Acertos em perfil e registros** | "Sugerir conteúdo" leva a uma tela sem ação, "Quem pode editar" aparece onde nada se edita, "Decks da" ignora o nome, e renomear uma skill no primeiro acesso apaga as notas. | Pequeno | Virada do ciclo | Revisão de gestão de pessoas, "Ajustes pequenos" |
| 8 | **Check-in que retoma os combinados** | O novo check-in abre com os combinados do último, para marcar o que foi feito. Hoje abre em branco. | Médio | Virada do ciclo | Revisão de gestão de pessoas, prioridade 3 |
| 9 | **Sinais no Time** | A carta de cada pessoa em Time mostra quem precisa de atenção e por quê, como saúde baixa ou muito tempo sem check-in. A saúde só aparece para quem pode vê-la. | Médio | Sigilo e senhas | Revisão de gestão de pessoas, prioridade 3 |
| 10 | **Filtros e chips compartilhados** | A mesma barra está copiada em 11 arquivos, com três visuais. Passa a mudar em um lugar só. | Médio | PR 153 | Revisão de consistência do design |
| 11 | **Banner compartilhado, com Iniciativas no padrão** | Três cópias viram uma, e Iniciativas volta ao banner do protótipo. | Médio | Filtros e chips; PR 152 | Revisão de consistência do design; `docs/referencia/Coops08-Iniciativa.dc.html` |
| 12 | **Toque e leitura no celular** | Botões com no mínimo 44 px e textos com no mínimo 11 px, como pede o PRD. | Pequeno | Filtros e chips | Revisão de consistência do design |
| 13 | **Dizer se o indicador melhora subindo ou caindo** | Indicadores que devem cair, como churn, passam a mostrar progresso. | Pequeno | Ecossistema | QA do Ecossistema |
| 14 | **Avatares animados na plataforma** | Estudo, pedido pelo Gabriel: levar para os avatares da plataforma a animação da hero da landing quando o mouse passa por cima (olhar, sorriso, leve movimento da cabeça). O estudo mostra onde ela ajuda e onde atrapalha (cabeçalho, cartas do Time, banner do perfil, listas com muita gente), como fica no celular e com movimento reduzido, e o peso em telas cheias. Sai com um protótipo para ele escolher. | Médio | Refino da landing | Pedido do Gabriel em 26/12/2026; `docs/iniciativas/landing-refino/prototipo.html`; `components/avatar/avatarSvg.ts` precisa ter cabeça, olhos e boca em camadas |

## Esperam uma decisão do Gabriel

| Atividade | O que falta decidir | Recomendação | Tamanho |
|---|---|---|---|
| **Devolutiva de skills** | O IC deixa de ver a nota do manager até a devolutiva? | Sim: o IC envia, e o manager devolve notas e comentários juntos. Depois do sigilo. | Médio |
| **E-mail de verdade e recuperar senha** | Qual serviço de envio contratar e com qual domínio. Sem isso, convites não chegam, quem esquece a senha perde o acesso e o cadastro não confirma que o e-mail é da pessoa. | Fazer. O PM traz a comparação de serviços e preços antes. | Médio |
| **Mentoria com conta existente** | Mentoria é um uso da Coops ou um produto próprio? Hoje quem já tem conta não entra no projeto do mentor. | Um uso: destravar o acesso e ter um papel por projeto. | Grande |
| **Pessoa ligada a posição e nível** | O IC vê o que falta para o próximo nível, ou só o manager? | Os dois veem. | Médio |
| **O ano da pessoa em uma linha do tempo** | Levar para a plataforma a ideia que a landing já mostra? | Sim, depois dos sinais no Time. | Médio |
| **Fixar um projeto no hub** | Quer esta função? Foi construída no ensaio do time e está fora do repositório. | Só se você sente falta. | Pequeno |

## Feitas

- **Mostrar quem abriu a iniciativa**, junto com a [caixa de Novidades](iniciativas/novidades/especificacao.md).
