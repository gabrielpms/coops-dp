# Sugestões

Ideias do PM para a Coops, à espera da decisão do Gabriel. O que ele aceita vira uma pasta em `docs/iniciativas/`; o que recusa vai para o fim, com o motivo. A ordem em que o time toca o que já foi aceito está em [ATIVIDADES.md](ATIVIDADES.md).

## Em aberto

| # | Sugestão | Para quem | Problema | Tamanho | Evidência |
|---|---|---|---|---|---|
| 1 | **Recuperar senha** | Todos | Quem esquece a senha perde o acesso à conta. Depende do envio real de e-mails, que também destrava os convites. | Médio | README, "Decisões e pendências"; `lib/mail.ts` só escreve no log |
| 2 | **Comentário do manager e "Enviar autoavaliação" em Skills** | Manager e IC | A autoavaliação não tem um momento de entrega nem a devolutiva do manager, que é a conversa que ela deveria abrir. | Médio | `docs/DE-PARA.md`, tela 13. Discovery de ensaio em 26/12/2026: o IC vê a nota do manager antes de se avaliar e pode mudar a própria nota depois |
| 3 | **Atualizar os testes de fluxo** | Time | 7 dos 10 fluxos de `e2e/` param no começo, na `main`, porque ficaram para trás: 5 deles cadastram uma pessoa sem a senha, que hoje é obrigatória. O QA perde a rede de proteção contra regressão. | Pequeno | Execução de 26/12/2026: só `landing-flow`, `marco1-flow` e `segmento-livre` passam |
| 10 | **Travar no servidor a iniciativa encerrada** | Todos | Uma aba antiga ainda grava cartas e dúvidas depois que outra pessoa finaliza. Com mais gente editando, fica mais provável. | Pequeno | Só o MCP confere `closedAt`; nas rotas de `app/api/initiatives` a trava está só na tela |
| 4 | **Parar o deploy quando o banco não atualizar** | Todos | Se a atualização das tabelas falhar, o site sobe mesmo assim. Quando falta um campo da conta, a plataforma trata todo mundo como deslogado. | Pequeno | `scripts/build.mjs` só avisa; `currentUser()` em `lib/session.ts` transforma qualquer erro em "sem sessão" |
| 5 | **Fixar um projeto no hub** | Quem tem vários projetos | A pessoa procura o mesmo projeto entre os outros todo dia. | Pequeno | Demanda inventada para o ensaio do time em 26/12/2026; já foi construída e testada, mas não está no repositório |
| 6 | **Ligar cada pessoa a uma posição e a um nível** | Manager e IC | As posições ficam cadastradas, mas ninguém vê em que nível está nem o que falta para o próximo. | Médio | `docs/iniciativas/posicoes-e-niveis/especificacao.md`: ficou fora desta entrega |
| 7 | **Dizer se o indicador melhora subindo ou caindo** | Manager | No Ecossistema, um indicador que deve cair (churn, tempo) não mostra progresso, porque a plataforma não sabe a direção. | Pequeno | QA do Ecossistema, 26/12/2026 |
| 8 | **O ano da pessoa em uma linha do tempo** | Manager, mentor e IC | Saúde, power ups, estudos e promoções ficam em decks separados. Quem prepara uma conversa precisa abrir um por um para ver o que mudou. A landing já mostra essa ideia. | Médio | Bloco "O que mudou desde a última conversa?" da landing, de que o Gabriel gostou |
| 9 | **Manter o foco dentro da ficha da lista** | Quem navega por teclado | Com a ficha aberta, a tecla Tab leva à página de trás. | Pequeno | `docs/iniciativas/landing-storytelling/qa.md`, detalhe 3 |
| 10 | **Trazer de volta uma carta encerrada** | IC e manager | Na virada do ciclo, uma carta encerrada por engano só volta pelo "Desfazer" imediato. Depois disso, é preciso criar outra do zero. | Pequeno | `docs/iniciativas/virada-do-ciclo/qa.md`, rodada 2 |
| 11 | **Resumo das Novidades por e-mail** | Todos | A caixa só alcança quem abre a Coops. Um resumo diário do que ficou sem ler alcança o resto. Depende do envio real de e-mails. | Médio | `docs/iniciativas/novidades/especificacao.md` |
| 12 | **A novidade abre o registro certo** | Manager e IC | A carta de um comentário abre a lista de Eventos, e a pessoa procura qual registro foi comentado. | Pequeno | QA das Novidades |
| 13 | **"Avisar o manager" diz quem recebe** | IC | O cabeçalho mostra a liderança da pessoa, mas o pedido vai a quem é dono do projeto. A confirmação deveria trazer o nome. | Pequeno | QA das Novidades |
| 14 | **Análise mais curta para iniciativa pequena** | Manager e IC | As leituras obrigatórias da estratégia somam cerca de 270 mil caracteres, mesmo quando a iniciativa tem seis linhas. Um resumo por lente, escrito pelo Gabriel, daria quase o mesmo parecer mais rápido. | Médio | Teste com Claude de verdade, `docs/iniciativas/ajustes-da-analise/qa.md` |
| 15 | **Título fixo da carta sem texto passando por cima** | Todos | Ao rolar uma carta aberta, uma faixa do texto aparece acima do título fixo. Vale para todas as cartas da plataforma. | Pequeno | `docs/iniciativas/ajustes-da-analise/qa.md`, problema 4 |
| 16 | **Erro da lista de espera junto do campo** | Quem se inscreve | No celular, enviar sem e-mail leva ao campo certo, mas a mensagem fica no fim do formulário, fora da tela. | Pequeno | `docs/iniciativas/landing-escura/qa.md` |

O PM começaria pela 3: é pequena e deixa todas as próximas entregas mais seguras.

## Recusadas

Nenhuma por enquanto.
