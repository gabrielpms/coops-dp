# Caixa de Novidades

Status: design
Pedido em: 26/12/2026 · Branch: claude/project-thread-6rc9ma · PR: a abrir

## Pedido

"Será que não vale então a gente desenvolver uma funcionalidade de notificação". Diante da [proposta](https://claude.ai/artifact/EAKWWZcaLnLJD1CDnBzxzV), o Gabriel escolheu "Caixa de Novidades": o time cria a caixa dentro da plataforma e corrige os avisos atuais.

## Problema e objetivo

A Coops registra a conversa entre manager e designer, mas não conta a ninguém que ela aconteceu. Um feedback novo só muda a contagem no perfil; uma entrega nova não muda nada na tela Time. Com a caixa, cada pessoa vê num lugar só o que outra pessoa fez e que pede a sua atenção, em todos os seus projetos, e chega ao item com um toque.

Os Avisos continuam separados: dizem o que está travado numa tela. As Novidades dizem o que alguém fez.

## O que entra

| Tipo | Quando | Quem recebe | Abre |
|---|---|---|---|
| `EVENTO` | Manager registra check-in, feedback, promoção, mérito ou mudança de time | A pessoa | Eventos da pessoa |
| `COMENTARIO` | Alguém comenta num evento | Manager comentou: a pessoa. A pessoa comentou: quem registrou o evento; se foi ela mesma ou alguém sem acesso, o manager dela | Eventos da pessoa |
| `NOTA_SKILL` | Manager dá nota numa skill | A pessoa | Skills da pessoa |
| `JORNADA` | Manager cria uma carta na jornada | A pessoa | Jornada da pessoa |
| `INICIATIVA` | Alguém abre uma iniciativa | O manager de quem abriu | A iniciativa |
| `ENTREGA` | Alguém registra uma entrega | O manager da pessoa | Entregas da pessoa |
| `PEDIDO` | Alguém clica em "Avisar o manager" num aviso | O dono do projeto | A tela onde se resolve |

- Botão com contador ao lado do avatar, em todas as telas com o cabeçalho. Abre uma folha com as novidades em cartas, da mais recente para a mais antiga.
- Tocar numa carta marca como lida e abre o item. "Marcar todas como lidas" zera o contador.
- A carta da iniciativa mostra quem a abriu.
- Correção: "Avisar o manager" e "Dispensar", nos Avisos, voltam a funcionar.

## O que fica de fora

- E-mail, push e Slack: segunda etapa.
- Respostas de saúde: só depois de resolver o sigilo por liderança.
- Quem precisa de atenção e prazos do ciclo: pertencem a Time e à Jornada.
- Preferências por tipo de aviso, tempo real e novidades sobre o que aconteceu antes da entrega.
- Power up, edição e remoção de cartas, e feedback que a própria pessoa registra.

## Critérios de aceite

1. Quando o manager registra um evento, dá nota numa skill, cria uma carta na jornada ou comenta num evento, a pessoa vê o contador subir ao carregar uma tela ou voltar à aba, e uma carta que diz quem fez o quê e em qual projeto.
2. Quando a pessoa registra uma entrega, o manager dela recebe. Quando abre uma iniciativa, também. Quando comenta num evento, recebe quem o registrou.
3. "Manager dela" é a liderança à qual ela está ligada; sem liderança com conta ativa no projeto, é o dono. Outros managers do projeto não recebem.
4. Ninguém recebe novidade do que fez.
5. Promoção e mérito aparecem como "registrou algo em Eventos", sem tipo nem título, inclusive nos comentários sobre eles e na resposta da API.
6. Ações repetidas ainda não lidas viram uma carta só: comentários no mesmo evento, notas de skill da mesma pessoa, cartas da jornada da mesma pessoa e pedidos sobre o mesmo aviso. Dez notas seguidas, mesmo simultâneas, geram uma carta. Depois de lida, uma ação nova gera outra.
7. Tocar numa carta abre o item certo, e ela fica como lida depois de recarregar. "Marcar todas como lidas" zera o contador e persiste.
8. Sem novidades, a folha explica o que vai aparecer ali. Se a carga falhar, mostra o erro com "Tentar de novo"; o resto da tela segue funcionando.
9. Cada pessoa só lê e marca as próprias novidades. Quem perde o acesso ao projeto deixa de vê-las. Sem sessão, 401.
10. Se a novidade não puder ser gravada, a ação original é salva do mesmo jeito.
11. "Avisar o manager" responde "O manager foi avisado", e o pedido chega ao dono do projeto. "Dispensar" persiste depois de recarregar.
12. A carta da iniciativa mostra "Aberta por <nome>". As antigas, sem autor, não mostram nada.
13. Remover uma entrega tira da caixa a novidade ainda não lida sobre ela.
14. Funciona em 1280 px e 390 px, sem rolagem lateral, por teclado (Esc fecha, foco volta ao botão), com leitor de tela e com `prefers-reduced-motion`. Um sheet por vez.

## Design

Área nova: o protótipo mostra o botão no cabeçalho (sem novidade, com contador, 9+), a folha com cartas de cada tipo, lida e não lida, vazio, erro e carregando, manager e designer, em 1280 e 390 px, e a carta da iniciativa com autor. A folha é irmã da de Avisos (`components/alerts/AlertCenter.tsx`, `styles/avisos.css`), sem se confundir com ela. O PR 151 (ainda aberto) mexe no cabeçalho em 390 px: conferir com `git show origin/claude/project-thread-1wyjfm:components/ds/AppHeader.tsx` para caber nos dois.

## Contrato

### Banco (só acrescenta)

- `Initiative.createdById String?`
- `Notification`: `id`, `userId` (quem recebe; relação com User, cascade), `projectId` (cascade), `type`, `actorId?`, `actorName`, `personId?`, `targetId?`, `title?`, `meta Json?`, `groupKey`, `count Int @default(1)`, `createdAt`, `lastAt` (última ação do grupo), `readAt?`. Índices em `[userId, readAt]`, `[userId, lastAt]` e `[targetId]`.

### `lib/notifications/`

- `notify(...)`: nunca lança; registra a falha no log e segue. Descarta quem é o autor. O agrupamento por `userId + groupKey` não lido acontece numa transação com `pg_advisory_xact_lock`, para aguentar ações simultâneas.
- `managerUserOf(projectId, userId ou personId)`: a regra do critério 3.
- `present(...)`: função pura que monta `title`, `detail` e `href`. Os textos finais vêm do protótipo.

### Rotas

- `GET /api/notifications` → `{ unread, items: [{ id, type, title, detail, project: { id, name }, href, at, read }] }`. Até 50 itens dos últimos 90 dias, por `lastAt` decrescente, só de projetos a que a pessoa tem acesso. `unread` conta com o mesmo recorte de acesso e de 90 dias.
- `GET /api/notifications?count=1` → `{ unread }`, para o cabeçalho.
- `POST /api/notifications/read` com `{ ids: string[] }` (1 a 50) ou `{ all: true }` → `{ ok: true, unread }`. Ids de outra pessoa são ignorados. Corpo inválido, 400.
- `POST /api/projects/[id]/alerts/notify`: mesma entrada e saída; troca `sendMail` por uma novidade `PEDIDO`. Aqui a falha ao gravar devolve erro, porque avisar é a própria ação.
- A página de iniciativas passa `createdBy: string | null` (nome) em cada item.

## Decisões

- 26/12/2026: caixa dentro da plataforma primeiro, e-mail depois (Gabriel).
- 26/12/2026: "Avisar o manager" vai ao dono do projeto, como a rota já fazia, porque é ele quem resolve integrações como o Figma (PM).
- 26/12/2026: em comentários, recebe quem registrou o evento, que é com quem a pessoa está conversando (PM).
- 26/12/2026: a base é a main. O PR 152, que deixa o designer abrir iniciativas, mexe nos mesmos arquivos; o QA testa também com ele junto (PM).
- 26/12/2026: sem etapa de discovery separada; a proposta aprovada já a cobriu (PM).
