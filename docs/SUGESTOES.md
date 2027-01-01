# Sugestões

Ideias do PM para a Coops, à espera da decisão do Gabriel. O que ele aceita vira uma pasta em `docs/iniciativas/`; o que recusa vai para o fim, com o motivo. A ordem em que o time toca o que já foi aceito está em [ATIVIDADES.md](ATIVIDADES.md).

## Em aberto

| # | Sugestão | Para quem | Problema | Tamanho | Evidência |
|---|---|---|---|---|---|
| 1 | **Recuperar senha** | Todos | Quem esquece a senha perde o acesso à conta. Depende do envio real de e-mails, que também destrava os convites. | Médio | README, "Decisões e pendências"; `lib/mail.ts` só escreve no log |
| 9 | **Manter o foco dentro da ficha da lista** | Quem navega por teclado | Com a ficha aberta, a tecla Tab leva à página de trás. | Pequeno | `docs/iniciativas/landing-storytelling/qa.md`, detalhe 3 |
| 10 | **Trazer de volta uma carta encerrada** | IC e manager | Na virada do ciclo, uma carta encerrada por engano só volta pelo "Desfazer" imediato. Depois disso, é preciso criar outra do zero. | Pequeno | `docs/iniciativas/virada-do-ciclo/qa.md`, rodada 2 |
| 11 | **Resumo das Novidades por e-mail** | Todos | A caixa só alcança quem abre a Coops. Um resumo diário do que ficou sem ler alcança o resto. Depende do envio real de e-mails. | Médio | `docs/iniciativas/novidades/especificacao.md` |
| 12 | **A novidade abre o registro certo** | Manager e IC | A carta de um comentário abre a lista de Eventos, e a pessoa procura qual registro foi comentado. | Pequeno | QA das Novidades |
| 13 | **"Avisar o manager" diz quem recebe** | IC | O cabeçalho mostra a liderança da pessoa, mas o pedido vai a quem é dono do projeto. A confirmação deveria trazer o nome. | Pequeno | QA das Novidades |
| 14 | **Análise mais curta para iniciativa pequena** | Manager e IC | As leituras obrigatórias da estratégia somam cerca de 270 mil caracteres, mesmo quando a iniciativa tem seis linhas. Um resumo por lente, escrito pelo Gabriel, daria quase o mesmo parecer mais rápido. | Médio | Teste com Claude de verdade, `docs/iniciativas/ajustes-da-analise/qa.md` |
| 16 | **Erro da lista de espera junto do campo** | Quem se inscreve | No celular, enviar sem e-mail leva ao campo certo, mas a mensagem fica no fim do formulário, fora da tela. | Pequeno | `docs/iniciativas/landing-escura/qa.md` |
| 18 | **Nova liderança sem falar em convite** | Manager | O botão diz "Adicionar e enviar convite", e a primeira pergunta também fala em convite, mas nada é enviado: a pessoa entra com a senha provisória que o manager precisa passar a ela. | Pequeno | `docs/iniciativas/testes-de-fluxo/especificacao.md`, achado 2 |
| 19 | **Nova posição sempre em branco** | Manager | Com a conexão lenta, criar uma posição e abrir "+ Posição" de novo pode trazer a posição recém-criada já preenchida, porque o rascunho atrasado chega depois de ela ser criada. Só foi visto com o atraso forçado. | Pequeno | `docs/iniciativas/testes-de-fluxo/qa.md`, rodada 3 |
| 20 | **Aba antiga não recria a skill renomeada** | Manager | Se a skill é renomeada em uma aba e outra, aberta antes, é salva depois, o nome antigo volta como skill vazia. As notas ficam na renomeada, mas em "Editar categoria" ela sai da categoria. | Pequeno | `docs/iniciativas/renomear-skill/qa.md`, problema 1 |
| 21 | **"Definir objetivo" já abre o objetivo** | IC e manager | Na Jornada vazia, o botão leva à tela, e ainda é preciso tocar em "+ Carta" e escolher "Objetivo". Abrir direto na primeira pergunta poupa dois toques. | Pequeno | QA da Jornada vazia |
| 23 | **Avisar que o parecer ficou velho** | IC e manager | O contexto muda depois da análise, e nada indica que o parecer não o considerou. | Pequeno | Teste do QA em Iniciativas, 28/12/2026 |
| 24 | **Aprendizado da iniciativa no Ecossistema** | Manager e IC | O aprendizado fica guardado só na iniciativa. A iniciativa guarda o produto como texto livre, sem ligação com o produto do Ecossistema, e por isso ele não chega a quem vai começar a próxima. | Médio | `docs/iniciativas/fechar-o-ciclo/especificacao.md`, "O que fica de fora" |
| 26 | **Limite de itens do check-in em português** | Manager | Mais de 20 itens novos em uma lista do check-in dão erro em inglês. | Pequeno | `docs/iniciativas/fechar-o-ciclo/qa.md` |
| 28 | **Teclas ← e → somem na aba "Conversa"** | IC e manager | Ali as setas não decidem a carta, de propósito, mas os botões ainda mostram as teclas. | Pequeno | `docs/iniciativas/decidir-em-conjunto/qa.md`, rodada 2 |
| 29 | **Mensagem certa ao agir no instante da exclusão** | IC e manager | Abrir a mesa, reabrir uma dúvida, salvar uma carta ou enviar um arquivo no mesmo instante em que outra pessoa exclui a iniciativa às vezes dá um erro genérico, e um rascunho sem dono pode ficar no banco. Nada se perde. | Pequeno | `docs/iniciativas/editar-excluir-iniciativa/qa.md`, problemas 1 e 2 |
| 30 | **Dizer que a dúvida já foi respondida** | IC e manager | Se alguém preenche o problema em "Editar" enquanto outra pessoa responde a essa dúvida, ela recebe "Dúvida não encontrada", sem saber o motivo. | Pequeno | `docs/iniciativas/editar-excluir-iniciativa/qa.md`, problema 3 |
| 31 | **Registro aberto sem espaço vazio** | IC | Quando a pessoa abre um registro que não pode arquivar, sobram uma sombra e um vão abaixo de Comentários, onde ficaria o botão. | Pequeno | `docs/iniciativas/acertos-perfil/qa.md` |
| 32 | **"1 skill", no singular** | Manager e IC | A carta vazia de Skills diz "1 skills do projeto" quando há uma só. | Pequeno | Revisão do designer em `acertos-perfil` |
| 33 | **Sugerir direto da skill com nota baixa** | Manager | O manager dá a nota em Skills e precisa ir ao Brain gym para indicar o que estudar. Abrir a sugestão dali, já ligada à skill, junta os dois passos. | Pequeno | `docs/iniciativas/sugerir-conteudo/especificacao.md` |
| 34 | **"Estudando" com o mesmo número no perfil e no Brain gym** | IC e manager | O perfil conta como "estudando" também o que ainda está na fila, com 0%; o Brain gym separa os dois. | Pequeno | Revisão do designer em `sugerir-conteudo` |
| 35 | **Ver o detalhe de cada mês em Sinais de uso** | Manager e equipe da Coops | O que continua, o que não vale mais e cada parte das iniciativas só aparecem no mês atual. No começo do mês, falta o detalhe do último mês completo. | Pequeno | `docs/iniciativas/sinais-de-uso/qa.md` |
| 36 | **Ir de Sinais de uso para Time** | Manager | A tela diz quantas pessoas estão há 30 dias ou mais sem check-in, mas não leva a elas. Time já tem o filtro "Precisam de atenção". | Pequeno | `docs/iniciativas/sinais-de-uso/qa.md` |

O que já entrou na fila ou foi entregue saiu desta tabela.

## Recusadas

- **Comentário do manager e "Enviar autoavaliação" em Skills** (27/12/2026): o Gabriel prefere que o IC veja a nota do manager a qualquer momento, como hoje.
- **Fixar um projeto no hub** (27/12/2026): o Gabriel não sente falta.
