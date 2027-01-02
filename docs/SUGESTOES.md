# Sugestões

Ideias do PM para a Coops, à espera da decisão do Gabriel. O que ele aceita vira uma pasta em `docs/iniciativas/`; o que recusa vai para o fim, com o motivo. A ordem em que o time toca o que já foi aceito está em [ATIVIDADES.md](ATIVIDADES.md).

## Em aberto

| # | Sugestão | Para quem | Problema | Tamanho | Evidência |
|---|---|---|---|---|---|
| 1 | **Recuperar senha** | Todos | Quem esquece a senha perde o acesso à conta. Depende do envio real de e-mails, que também destrava os convites. | Médio | README, "Decisões e pendências"; `lib/mail.ts` só escreve no log |
| 10 | **Trazer de volta uma carta encerrada** | IC e manager | Na virada do ciclo, uma carta encerrada por engano só volta pelo "Desfazer" imediato. Depois disso, é preciso criar outra do zero. | Pequeno | `docs/iniciativas/virada-do-ciclo/qa.md`, rodada 2 |
| 11 | **Resumo das Novidades por e-mail** | Todos | A caixa só alcança quem abre a Coops. Um resumo diário do que ficou sem ler alcança o resto. Depende do envio real de e-mails. | Médio | `docs/iniciativas/novidades/especificacao.md` |
| 14 | **Análise mais curta para iniciativa pequena** | Manager e IC | As leituras obrigatórias da estratégia somam cerca de 270 mil caracteres, mesmo quando a iniciativa tem seis linhas. Um resumo por lente, escrito pelo Gabriel, daria quase o mesmo parecer mais rápido. | Médio | Teste com Claude de verdade, `docs/iniciativas/ajustes-da-analise/qa.md` |
| 19 | **Nova posição sempre em branco** | Manager | Com a conexão lenta, criar uma posição e abrir "+ Posição" de novo pode trazer a posição recém-criada já preenchida, porque o rascunho atrasado chega depois de ela ser criada. Só foi visto com o atraso forçado. | Pequeno | `docs/iniciativas/testes-de-fluxo/qa.md`, rodada 3 |
| 20 | **Aba antiga não recria a skill renomeada** | Manager | Se a skill é renomeada em uma aba e outra, aberta antes, é salva depois, o nome antigo volta como skill vazia. As notas ficam na renomeada, mas em "Editar categoria" ela sai da categoria. | Pequeno | `docs/iniciativas/renomear-skill/qa.md`, problema 1 |
| 21 | **"Definir objetivo" já abre o objetivo** | IC e manager | Na Jornada vazia, o botão leva à tela, e ainda é preciso tocar em "+ Carta" e escolher "Objetivo". Abrir direto na primeira pergunta poupa dois toques. | Pequeno | QA da Jornada vazia |
| 23 | **Avisar que o parecer ficou velho** | IC e manager | O contexto muda depois da análise, e nada indica que o parecer não o considerou. | Pequeno | Teste do QA em Iniciativas, 28/12/2026 |
| 35 | **Ver o detalhe de cada mês em Sinais de uso** | Manager e equipe da Coops | O que continua, o que não vale mais e cada parte das iniciativas só aparecem no mês atual. No começo do mês, falta o detalhe do último mês completo. | Pequeno | `docs/iniciativas/sinais-de-uso/qa.md` |
| 36 | **Ir de Sinais de uso para Time** | Manager | A tela diz quantas pessoas estão há 30 dias ou mais sem check-in, mas não leva a elas. Time já tem o filtro "Precisam de atenção". | Pequeno | `docs/iniciativas/sinais-de-uso/qa.md` |
| 37 | **O foco do teclado fica no botão ao enviar** | IC e manager | Ao salvar um deck, o botão desliga durante a espera e perde o foco. Quem usa teclado ou leitor de tela precisa achar o botão de novo para tentar outra vez. Vale para todos os decks. | Pequeno | `docs/iniciativas/envio-sem-resposta/especificacao.md`, "Decisões" |
| 38 | **Segurar todo deck enquanto envia** | IC e manager | Nova pessoa, entrega, registro e outros decks ainda fecham no meio do envio, e aí uma falha não avisa em lugar nenhum. Com a folha presa, o X também deveria parecer desligado. | Pequeno | `docs/iniciativas/envio-sem-resposta/qa.md` |

O que já entrou na fila ou foi entregue saiu desta tabela.

## Recusadas

- **Comentário do manager e "Enviar autoavaliação" em Skills** (27/12/2026): o Gabriel prefere que o IC veja a nota do manager a qualquer momento, como hoje.
- **Fixar um projeto no hub** (27/12/2026): o Gabriel não sente falta.
