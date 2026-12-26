# Iniciativas para ICs

Status: pronto para merge
Pedido em: 26/12/2026 · Branch: claude/project-thread-n29ny0 · PR: https://github.com/gabrielpms/coops-dp/pull/152

## Pedido

O Gabriel escolheu "Liberar para o IC" na pergunta "Liberar para o IC criar e conduzir iniciativas antes da nova landing?". A landing nova apresenta iniciativas como o espaço de quem faz design.

## Problema e objetivo

O PRD (seções 1.1 e 7) diz que o IC cria iniciativas e trabalha com o agente, igual ao manager. Hoje o IC só olha: não cria, não responde às dúvidas, não monta a mesa, não analisa e não joga cartas. E como a análise roda no Claude de cada pessoa, liberar o agente para o IC inclui deixá-lo conectar o próprio Claude.

## O que entra

- O IC cria iniciativa nos projetos de que faz parte, com rascunho salvo, como o manager.
- O IC conduz qualquer iniciativa do projeto: responde e reabre dúvidas, abre a mesa, edita cartas, anexos e telas do Figma, joga e revisa ferramentas, finaliza e reabre.
- O IC conecta o próprio Claude (conector com login ou token pessoal), pede a análise e vê e revoga as suas conexões.
- Nada muda para o manager: ele continua vendo e conduzindo tudo. Não há etapa de aprovação.

## O que fica de fora

- Chave da Anthropic, skills do motor e token do Figma: seguem só com o manager, em Administração › Integrações. O token do Figma do dono do projeto já vale para quem importa telas na mesa.
- Mostrar quem abriu a iniciativa e avisar o manager quando um IC abre uma. O banco não guarda o autor.
- Projeto, time, squads, lideranças e skills: permissões iguais às de hoje.

## Critérios de aceite

1. Dado um IC num projeto sem iniciativas, quando abre Iniciativas, então vê o convite para começar e o botão "Nova iniciativa", e consegue criar uma pelo deck.
2. Dado um projeto com iniciativas, o IC vê a carta tracejada "Nova iniciativa". Se fechar o deck no meio, o rascunho volta ao reabrir, inclusive depois de recarregar a página.
3. O IC responde, resolve e reabre dúvidas e abre a mesa. Nenhum texto diz que isso é tarefa do manager.
4. O IC adiciona, edita e tira cartas da mesa, e tudo persiste ao recarregar. Anexar segue as mesmas regras do manager.
5. O IC joga ferramentas, decide e anota nas cartas de resposta, revisa de novo, finaliza e reabre a iniciativa. Iniciativa encerrada segue sem edição até ser reaberta.
6. O IC também conduz uma iniciativa aberta pelo manager, e o manager conduz uma aberta pelo IC.
7. O IC sem Claude conectado vê em Iniciativas o aviso "Conecte o seu Claude", e o botão do aviso abre o deck de conexão. Também chega nele pela carta "Seu Claude" em Meus dados e pela mesa.
8. O IC gera um token, analisa uma iniciativa pelo MCP até o parecer aparecer na mesa e revoga o token. Depois disso, o token não vale mais. A autorização por OAuth também funciona para ele.
9. O IC não vê nem altera chave da Anthropic, skills do motor e token do Figma: as rotas respondem 403. Ele também continua sem criar projeto, squad, pessoa, liderança ou categoria (403).
10. Pessoa de fora do projeto não lê nem altera iniciativas, anexos, decks e cartas de resposta dele, pela tela, pela API ou pelo MCP (404 ou "não encontrada"). Sem sessão, 401. Conta bloqueada não usa o MCP.
11. O fluxo do manager continua igual, e as telas alteradas funcionam em 390 px.

## Design

Não há área nova. Reaproveitar as telas de `app/p/[projectId]/iniciativas`, o `AdminCard` e o `McpDeck`.

- Tirar a distinção por papel em `IniciativasClient`, `ConfereClient`, `MesaClient`, `MomentoClient` e na leitura do rascunho em `iniciativas/page.tsx`. Permanece só a regra de encerrada.
- Texto do banner da conferência: "o agente tem N dúvidas para resolver antes de abrir a mesa".
- Em Meus dados (`/admin`), o IC ganha a carta "Seu Claude", que abre o `McpDeck` ali mesmo. O manager segue com a carta de Integrações.
- `/admin/integracoes` aberto por um IC (é o destino do botão do aviso) leva a `/admin?claude=1`, que abre o deck.
- Na autorização OAuth, sai o bloqueio por papel. Para o IC, o texto diz que ele revoga em "Meus dados › Seu Claude"; para o manager, continua "Administração › Integrações".

## Contrato

Sem mudança no banco e sem rota nova. Entradas, saídas e demais erros ficam iguais.

- `lib/initiatives.ts`: quem tem acesso ao projeto (`accessibleWhere`) escreve. O parâmetro `write` sai, porque deixa de ter efeito.
- `POST /api/projects/[id]/initiatives`: basta ter acesso ao projeto; senão, 404 "Projeto não encontrado". **Não afrouxar `requireManagerOfProject`**, que protege as rotas de time e projeto.
- `DELETE /api/plays/[id]`, `PATCH /api/response-cards/[id]`, `PATCH` e `DELETE /api/attachments/[id]`: sai o 403 por papel; o acesso ao projeto continua sendo conferido.
- `lib/mcp/runs.ts`: `access`, `listInitiatives` e `attachmentFor` sem filtro por papel, com `accessibleWhere` mantido. Ajustar o texto de lista vazia em `lib/mcp/server.ts`.
- `lib/oauth/core.ts` (código e renovação), `POST /api/oauth/authorize` e `/api/me/integrations/mcp` (GET, POST, DELETE): valem para qualquer conta não bloqueada, sempre restritos à própria pessoa.
- `lib/alerts/generate.ts`: o aviso `integration:claude` vale para os dois papéis.
- Sem mudança: `/api/me/integrations/anthropic*` e `/api/me/integrations/figma`, que continuam 403 para IC.
- Testes de unidade: atualizar os que afirmavam a regra antiga (`mcp`, `oauth`, `alerts-generate`) e cobrir IC do projeto permitido, pessoa de fora negada e rotas de integração ainda negadas ao IC.

## Decisões

- 26/12/2026: liberar o IC para criar e conduzir (Gabriel).
- 26/12/2026: o IC conduz qualquer iniciativa do projeto, não só as que abriu. O PRD escreve "os próprios" nas linhas em que limita, e não nesta. Confirmado no cartão "Todas as do projeto" (Gabriel).
- 26/12/2026: o IC conecta o próprio Claude, porque sem isso não usa o agente, que o PRD lhe dá (PM).
- 26/12/2026: sem aprovação do manager, porque o PRD não prevê uma (PM).
- 26/12/2026: autor da iniciativa fora desta entrega, para não depender de mudança no banco (PM).
- 26/12/2026: a mesa rolava para o lado em 390 px antes desta entrega; corrigido junto, porque o IC passa a trabalhar nela (PM).
- 26/12/2026: a trava de iniciativa encerrada continua só na tela, como antes; travar também no servidor virou sugestão (PM).
