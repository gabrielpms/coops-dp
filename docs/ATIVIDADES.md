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
| 2 | **Brain gym avisa quando não salvou** | Se o servidor falha ao salvar uma anotação ou ao remover um conteúdo, a tela avisa e mantém o que a pessoa escreveu. Hoje a carta fecha como se tivesse dado certo, e a anotação se perde. | Pequeno | | Aprovado pelo Gabriel em 01/01/2027; QA de "Pessoa ligada a posição e nível"; `saveNotes` e `remove` em `BrainGymClient.tsx` |

### Durante o beta

Melhoram o uso, mas não impedem a abertura.

| Ordem | Atividade | O que muda | Tamanho | Depende de | Evidência |
|---|---|---|---|---|---|
| 3 | **Pessoa ligada a posição e nível** | Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa. | Médio | | Decisão do Gabriel em 27/12/2026; `docs/iniciativas/posicoes-e-niveis/especificacao.md`, que deixou isso de fora |
| 4 | **Avatares animados na plataforma** | Estudo, pedido pelo Gabriel: levar para os avatares da plataforma a animação da hero da landing quando o mouse passa por cima (olhar, sorriso, leve movimento da cabeça). O estudo mostra onde ela ajuda e onde atrapalha (cabeçalho, cartas do Time, banner do perfil, listas com muita gente), como fica no celular e com movimento reduzido, e o peso em telas cheias. Sai com um protótipo para ele escolher. | Médio | | Pedido do Gabriel em 26/12/2026; `docs/iniciativas/landing-refino/prototipo.html`; `components/avatar/avatarSvg.ts` precisa ter cabeça, olhos e boca em camadas |
| 5 | **Sugerir conteúdo direto da skill com nota baixa** | O manager dá a nota em Skills e já indica dali o que estudar, com a sugestão ligada à skill. Hoje precisa ir ao Brain gym. | Pequeno | | Aprovado pelo Gabriel em 01/01/2027; `docs/iniciativas/sugerir-conteudo/especificacao.md` |
| 6 | **A novidade abre o registro certo** | A Novidade de um comentário leva ao registro comentado. Hoje abre a lista de Eventos, e a pessoa procura qual foi. | Pequeno | | Aprovado pelo Gabriel em 01/01/2027; QA das Novidades |
| 7 | **Aprendizado da iniciativa no Ecossistema** | O que se aprendeu em uma iniciativa chega a quem começa a próxima no mesmo produto. Hoje fica guardado só na iniciativa, que não tem ligação com o produto do Ecossistema. | Médio | | Aprovado pelo Gabriel em 01/01/2027; `docs/iniciativas/fechar-o-ciclo/especificacao.md`, "O que fica de fora" |
| 8 | **Pacote de acertos pequenos** | Textos, mensagens de erro e detalhes de tela em uma entrega só. Os itens estão em "Pacote de acertos pequenos", abaixo. | Médio | | Aprovado pelo Gabriel em 01/01/2027; relatórios de QA citados em cada item |
| 9 | **Estudo: resultados da análise das iniciativas** | O PM e o designer comparam formas de mostrar melhor o resultado da análise, para o Gabriel escolher. É só estudo: nada muda na plataforma. | Médio | | Pedido do Gabriel em 01/01/2027 |
| 10 | **Avisar quando a iniciativa reabre e a entrega volta** | Quem teve a entrega tirada do perfil ou pausada por um cancelamento recebe uma Novidade quando a iniciativa reabre e a entrega volta. Hoje só o cancelamento avisa. | Pequeno | | Aprovado pelo Gabriel em 01/01/2027; `docs/iniciativas/aviso-de-cancelamento/especificacao.md` |

#### Pacote de acertos pequenos

- **Manter o foco dentro da ficha da lista**: Com a ficha aberta, a tecla Tab leva à página de trás. Evidência: `docs/iniciativas/landing-storytelling/qa.md`, detalhe 3.
- **"Avisar o manager" diz quem recebe**: O cabeçalho mostra a liderança da pessoa, mas o pedido vai a quem é dono do projeto. A confirmação deveria trazer o nome. Evidência: QA das Novidades.
- **Erro da lista de espera junto do campo**: No celular, enviar sem e-mail leva ao campo certo, mas a mensagem fica no fim do formulário, fora da tela. Evidência: `docs/iniciativas/landing-escura/qa.md`.
- **Nova liderança sem falar em convite**: O botão diz "Adicionar e enviar convite", e a primeira pergunta também fala em convite, mas nada é enviado: a pessoa entra com a senha provisória que o manager precisa passar a ela. Evidência: `docs/iniciativas/testes-de-fluxo/especificacao.md`, achado 2.
- **Limite de itens do check-in em português**: Mais de 20 itens novos em uma lista do check-in dão erro em inglês. Evidência: `docs/iniciativas/fechar-o-ciclo/qa.md`.
- **Teclas ← e → somem na aba "Conversa"**: Ali as setas não decidem a carta, de propósito, mas os botões ainda mostram as teclas. Evidência: `docs/iniciativas/decidir-em-conjunto/qa.md`, rodada 2.
- **Mensagem certa ao agir no instante da exclusão**: Abrir a mesa, reabrir uma dúvida, salvar uma carta ou enviar um arquivo no mesmo instante em que outra pessoa exclui a iniciativa às vezes dá um erro genérico, e um rascunho sem dono pode ficar no banco. Nada se perde. Evidência: `docs/iniciativas/editar-excluir-iniciativa/qa.md`, problemas 1 e 2.
- **Dizer que a dúvida já foi respondida**: Se alguém preenche o problema em "Editar" enquanto outra pessoa responde a essa dúvida, ela recebe "Dúvida não encontrada", sem saber o motivo. Evidência: `docs/iniciativas/editar-excluir-iniciativa/qa.md`, problema 3.
- **Registro aberto sem espaço vazio**: Quando a pessoa abre um registro que não pode arquivar, sobram uma sombra e um vão abaixo de Comentários, onde ficaria o botão. Evidência: `docs/iniciativas/acertos-perfil/qa.md`.
- **"1 skill", no singular**: A carta vazia de Skills diz "1 skills do projeto" quando há uma só. Evidência: Revisão do designer em `acertos-perfil`.
- **"Estudando" com o mesmo número no perfil e no Brain gym**: O perfil conta como "estudando" também o que ainda está na fila, com 0%; o Brain gym separa os dois. Evidência: Revisão do designer em `sugerir-conteudo`.

## Esperam uma decisão do Gabriel

| Atividade | O que falta decidir | Recomendação | Tamanho |
|---|---|---|---|
| **E-mail de verdade e recuperar senha** | Qual serviço de envio contratar e com qual domínio. Sem isso, os convites só chegam por link, quem esquece a senha depende da liderança e o cadastro não confirma que o e-mail é da pessoa. | O Gabriel pediu a comparação de serviços e preços em 27/12/2026. Nada é contratado antes de ele escolher. | Médio |
| **Mentoria: um papel por projeto** | Qual caminho seguir, depois de um discovery. A mentoria é um uso da Coops, não um produto à parte. Quem já tem conta já entra em outro projeto pelo link do convite, mas só com o mesmo papel. Com um papel por projeto, a mesma pessoa pode ser manager na empresa e IC na mentoria. | Começar pelo discovery, quando o Gabriel quiser. Ele já decidiu, em 27/12/2026, que a mentoria é um uso da Coops. O que ficou de fora está em `docs/iniciativas/convites-por-link/especificacao.md`. | Grande |

## Feitas

- **O ano da pessoa em uma linha do tempo**: uma etiqueta no perfil abre a lista do que mudou desde a última conversa e no resto do ano. [Especificação](iniciativas/linha-do-tempo/especificacao.md).
- **Avisar quando um cancelamento tira ou pausa a entrega**: quem perde a entrega do perfil, ou fica com ela pausada, recebe uma Novidade. [Especificação](iniciativas/aviso-de-cancelamento/especificacao.md).
- **Contar os sinais de uso**: uma tela soma check-ins, combinados retomados e iniciativas com resultado, mês a mês. [Especificação](iniciativas/sinais-de-uso/especificacao.md).
- **Toque e leitura no celular**: botões e textos em tamanho confortável. [Especificação](iniciativas/toque-no-celular/especificacao.md).
- **Mostrar na lista quais iniciativas têm conversa**: a carta diz quantos comentários a iniciativa tem. [Especificação](iniciativas/conversa-na-lista/especificacao.md).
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
