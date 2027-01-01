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

Ordem revista com a [lente estratégica do PM](../.claude/skills/produto/estrategia.md) e aprovada pelo Gabriel em 29/12/2026.

### Antes do beta

| Ordem | Atividade | O que muda | Tamanho | Depende de | Evidência |
|---|---|---|---|---|---|
| 1 | **Segurança e privacidade antes do beta** | Termos de uso, política de privacidade e aceite no cadastro. Obrigatória antes de receber gente de fora. Já entregues: os ajustes de segurança (`limites-e-acesso`) e baixar e excluir os próprios dados (`dados-da-pessoa`). | Pequeno | Dados do responsável e revisão de um advogado | `docs/PRD-Coops.md`, item sobre LGPD, e a revisão de segurança, que não fica no repositório |
| 2 | **Toque e leitura no celular** | Botões com no mínimo 44 px e textos com no mínimo 11 px, como pede o PRD. Inclui o botão da direita, que passa da borda nos decks com mais cartas. | Pequeno | | Revisão de consistência do design |
| 3 | **Contar os sinais de uso** | Quantas pessoas tiveram check-in no mês, quantos combinados foram retomados e quantas iniciativas têm mais de uma pessoa e resultado registrado. Sem esse ponto de partida, o beta não mostra se algo melhorou. | Médio | | Os dados já são gravados, mas nada os conta |

### Durante o beta

Melhoram o uso, mas não impedem a abertura.

| Ordem | Atividade | O que muda | Tamanho | Depende de | Evidência |
|---|---|---|---|---|---|
| 4 | **Pessoa ligada a posição e nível** | Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa. | Médio | | Decisão do Gabriel em 27/12/2026; `docs/iniciativas/posicoes-e-niveis/especificacao.md`, que deixou isso de fora |
| 5 | **O ano da pessoa em uma linha do tempo** | Saúde, power ups, estudos e promoções da pessoa em uma linha só, como a landing já mostra. Hoje é preciso abrir um deck por vez. A saúde só aparece para quem pode vê-la. | Médio | | Decisão do Gabriel em 27/12/2026; bloco "O que mudou desde a última conversa?" da landing |
| 6 | **Avatares animados na plataforma** | Estudo, pedido pelo Gabriel: levar para os avatares da plataforma a animação da hero da landing quando o mouse passa por cima (olhar, sorriso, leve movimento da cabeça). O estudo mostra onde ela ajuda e onde atrapalha (cabeçalho, cartas do Time, banner do perfil, listas com muita gente), como fica no celular e com movimento reduzido, e o peso em telas cheias. Sai com um protótipo para ele escolher. | Médio | | Pedido do Gabriel em 26/12/2026; `docs/iniciativas/landing-refino/prototipo.html`; `components/avatar/avatarSvg.ts` precisa ter cabeça, olhos e boca em camadas |
| 7 | **Mostrar na lista quais iniciativas têm conversa** | A carta da lista mostra quem está na mesa, mas não onde há comentários. Hoje só se descobre pela Novidade ou abrindo a mesa. | Pequeno | | Aprovado pelo Gabriel em 29/12/2026; `docs/iniciativas/decidir-em-conjunto/qa.md` |
| 8 | **Avisar quando um cancelamento tira ou pausa a entrega** | Ao cancelar uma iniciativa, a entrega em andamento sai do perfil de quem participa, ou fica pausada, sem aviso. A pessoa passa a receber uma Novidade. | Pequeno | | Aprovado pelo Gabriel em 29/12/2026; `docs/iniciativas/iniciativa-como-entrega/especificacao.md` |

## Esperam uma decisão do Gabriel

| Atividade | O que falta decidir | Recomendação | Tamanho |
|---|---|---|---|
| **E-mail de verdade e recuperar senha** | Qual serviço de envio contratar e com qual domínio. Sem isso, os convites só chegam por link, quem esquece a senha depende da liderança e o cadastro não confirma que o e-mail é da pessoa. | O Gabriel pediu a comparação de serviços e preços em 27/12/2026. Nada é contratado antes de ele escolher. | Médio |
| **Mentoria: um papel por projeto** | Qual caminho seguir, depois de um discovery. A mentoria é um uso da Coops, não um produto à parte. Quem já tem conta já entra em outro projeto pelo link do convite, mas só com o mesmo papel. Com um papel por projeto, a mesma pessoa pode ser manager na empresa e IC na mentoria. | Começar pelo discovery, quando o Gabriel quiser. Ele já decidiu, em 27/12/2026, que a mentoria é um uso da Coops. O que ficou de fora está em `docs/iniciativas/convites-por-link/especificacao.md`. | Grande |

## Feitas

- **Acertos em perfil e registros**: saíram um botão que levava a uma tela sem ação e um texto sobre editar o que não se edita, e o título dos decks serve a qualquer nome. [Especificação](iniciativas/acertos-perfil/especificacao.md).
- **Dizer se o indicador melhora subindo ou caindo**: o progresso segue a direção de cada indicador, e os já cadastrados não mudam até alguém dizer a direção. [Especificação](iniciativas/direcao-do-indicador/especificacao.md).
- **Sinais no Time**: a carta de cada pessoa mostra quem está há muito tempo sem check-in e, só para a liderança direta, quem está com a saúde em baixa. [Especificação](iniciativas/sinais-no-time/especificacao.md).
- **Decidir em conjunto**: participantes desde o começo e conversa em cada carta da iniciativa. [Especificação](iniciativas/decidir-em-conjunto/especificacao.md).
- **Iniciativa como entrega desde a criação**: aparece em andamento no perfil de quem participa, e finalizar completa a mesma entrega. [Especificação](iniciativas/iniciativa-como-entrega/especificacao.md).
- **Rodar os testes a cada pull request**: tipos, testes, build e os roteiros de tela rodam sozinhos no GitHub. [Especificação](iniciativas/testes-no-pr/especificacao.md).
- **Check-in que retoma os combinados**, junto com o encerramento que registra a entrega no perfil: [Fechar o ciclo](iniciativas/fechar-o-ciclo/especificacao.md).
- **Iniciativas no padrão dos decks**, junto com os demais achados do teste de Iniciativas: [Especificação](iniciativas/iniciativas-operacional/especificacao.md).
- **Travar a iniciativa encerrada**, junto com as respostas cortadas e as notas que se perdiam: [Especificação](iniciativas/textos-e-trava-iniciativas/especificacao.md).
- **Abrir a Jornada pelo próprio perfil**: a carta Jornada vazia abre a tela, e a pessoa cria o primeiro objetivo. [Especificação](iniciativas/jornada-vazia/especificacao.md).
- **Renomear uma skill sem perder as notas**: o nome muda em "Ajustar o projeto" e em "Editar categoria", e tirar uma skill com notas pede confirmação. [Especificação](iniciativas/renomear-skill/especificacao.md).
- **Atualizar os testes de fluxo**: os 23 roteiros de `e2e/` rodam até o fim com `node e2e/rodar.mjs`. [Especificação](iniciativas/testes-de-fluxo/especificacao.md).
- **Filtros e chips compartilhados** (PR 164) e **Banner compartilhado** (PR 165), na unificação do design system. A tela Iniciativas ficou de fora e segue na fila.
- **Mostrar quem abriu a iniciativa**, junto com a [caixa de Novidades](iniciativas/novidades/especificacao.md).
- **Sigilo e senhas**, **Proteger a conta** e **Parar o deploy quando o banco não atualizar**, juntas em [Senhas, sessões e sigilo da saúde](iniciativas/senhas-e-saude/especificacao.md).
- **Avisar quando muda quem vê a saúde**: [Aviso de quem vê a saúde](iniciativas/aviso-saude/especificacao.md).

## Decidido e fora da lista

- **Devolutiva de skills** (27/12/2026): o IC continua vendo a nota do manager assim que ela é dada.
- **Registros e notas só para a liderança direta** (27/12/2026): a pessoa e todos os managers do projeto continuam vendo notas de skill e registros. Só a saúde é restrita à liderança direta.
- **Fixar um projeto no hub** (27/12/2026): não precisa.
