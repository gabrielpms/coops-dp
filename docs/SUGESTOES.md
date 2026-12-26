# Sugestões

Ideias do PM para a Coops, à espera da decisão do Gabriel. O que ele aceita vira uma pasta em `docs/iniciativas/`; o que recusa vai para o fim, com o motivo. A ordem em que o time toca o que já foi aceito está em [ATIVIDADES.md](ATIVIDADES.md).

## Em aberto

| # | Sugestão | Para quem | Problema | Tamanho | Evidência |
|---|---|---|---|---|---|
| 1 | **Recuperar senha** | Todos | Quem esquece a senha perde o acesso à conta. Depende do envio real de e-mails, que também destrava os convites. | Médio | README, "Decisões e pendências"; `lib/mail.ts` só escreve no log |
| 2 | **Comentário do manager e "Enviar autoavaliação" em Skills** | Manager e IC | A autoavaliação não tem um momento de entrega nem a devolutiva do manager, que é a conversa que ela deveria abrir. | Médio | `docs/DE-PARA.md`, tela 13. Discovery de ensaio em 26/12/2026: o IC vê a nota do manager antes de se avaliar e pode mudar a própria nota depois |
| 3 | **Atualizar os testes de fluxo** | Time | 7 dos 10 fluxos de `e2e/` param no começo, na `main`, porque ficaram para trás: 5 deles cadastram uma pessoa sem a senha, que hoje é obrigatória. O QA perde a rede de proteção contra regressão. | Pequeno | Execução de 26/12/2026: só `landing-flow`, `marco1-flow` e `segmento-livre` passam |
| 9 | **Mostrar quem abriu a iniciativa e avisar o manager** | Manager | Agora qualquer pessoa do projeto abre e finaliza iniciativas, mas a carta não diz quem abriu, e o manager só descobre se entrar na lista. | Médio | A tabela `Initiative` não guarda o autor; `docs/iniciativas/iniciativas-para-ics/especificacao.md` |
| 10 | **Travar no servidor a iniciativa encerrada** | Todos | Uma aba antiga ainda grava cartas e dúvidas depois que outra pessoa finaliza. Com mais gente editando, fica mais provável. | Pequeno | Só o MCP confere `closedAt`; nas rotas de `app/api/initiatives` a trava está só na tela |
| 4 | **Parar o deploy quando o banco não atualizar** | Todos | Se a atualização das tabelas falhar, o site sobe mesmo assim. Quando falta um campo da conta, a plataforma trata todo mundo como deslogado. | Pequeno | `scripts/build.mjs` só avisa; `currentUser()` em `lib/session.ts` transforma qualquer erro em "sem sessão" |
| 5 | **Fixar um projeto no hub** | Quem tem vários projetos | A pessoa procura o mesmo projeto entre os outros todo dia. | Pequeno | Demanda inventada para o ensaio do time em 26/12/2026; já foi construída e testada, mas não está no repositório |
| 6 | **Ligar cada pessoa a uma posição e a um nível** | Manager e IC | As posições ficam cadastradas, mas ninguém vê em que nível está nem o que falta para o próximo. | Médio | `docs/iniciativas/posicoes-e-niveis/especificacao.md`: ficou fora desta entrega |
| 7 | **Dizer se o indicador melhora subindo ou caindo** | Manager | No Ecossistema, um indicador que deve cair (churn, tempo) não mostra progresso, porque a plataforma não sabe a direção. | Pequeno | QA do Ecossistema, 26/12/2026 |
| 8 | **Tela que às vezes não atualiza depois de salvar** | Todos | Em "Confere se entendi?", a resposta é salva, mas a tela pode continuar mostrando o estado anterior. A causa não foi investigada. | Pequeno a médio | QA das skills das iniciativas, 26/12/2026: 2 de 8 tentativas no build de produção da `main` |

O PM começaria pela 3: é pequena e deixa todas as próximas entregas mais seguras.

## Recusadas

Nenhuma por enquanto.
