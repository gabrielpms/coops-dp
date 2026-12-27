# Caixa de Novidades

Status: no ar
Pedido em: 26/12/2026 · Branch: claude/project-thread-6rc9ma · PR: https://github.com/gabrielpms/coops-dp/pull/160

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
- Respostas de saúde. Desde 27/12/2026, a pessoa é avisada quando muda quem as vê: [Aviso de quem vê a saúde](../aviso-saude/especificacao.md).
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
13. Uma entrega removida some da caixa se a novidade ainda não foi lida. A plataforma ainda não tem como remover entrega, então se verifica direto no banco.
14. Funciona em 1280 px e 390 px, sem rolagem lateral, por teclado (Esc fecha, foco volta ao botão), com leitor de tela e com `prefers-reduced-motion`. Um sheet por vez.

## Design

Protótipo: [prototipo.html](prototipo.html). A barra clara no topo escolhe quem vê, a tela, o estado e o cabeçalho (PR 151 ou o atual), simula a chegada de uma novidade e abre a visão de 390 px.

### Textos das cartas

Valem para `title` e `detail`. `<ator>` é o nome completo de quem agiu por último; `<título>` é o título do item, cortado em 90 caracteres com "…"; `N` é o `count`.

| Tipo | Título | Detalhe | Título agrupado | Detalhe agrupado |
|---|---|---|---|---|
| `EVENTO` · check-in | `<ator>` registrou um check-in | `<título>` | não agrupa | |
| `EVENTO` · feedback | `<ator>` registrou um feedback | `<título>` | não agrupa | |
| `EVENTO` · mudança de time | `<ator>` registrou uma mudança de time | `<título>` | não agrupa | |
| `EVENTO` · promoção ou mérito | `<ator>` registrou algo em Eventos | Abra Eventos para ver o que é. | não agrupa | |
| `COMENTARIO` · check-in | `<ator>` comentou em um check-in | `<título>` | N comentários novos em um check-in | O mais recente é de `<ator>` · `<título>` |
| `COMENTARIO` · feedback | `<ator>` comentou em um feedback | `<título>` | N comentários novos em um feedback | O mais recente é de `<ator>` · `<título>` |
| `COMENTARIO` · mudança de time | `<ator>` comentou em uma mudança de time | `<título>` | N comentários novos em uma mudança de time | O mais recente é de `<ator>` · `<título>` |
| `COMENTARIO` · promoção ou mérito | `<ator>` comentou algo em Eventos | Abra Eventos para ler. | N comentários novos em Eventos | O mais recente é de `<ator>` |
| `NOTA_SKILL` | `<ator>` deu nota em uma skill sua | nome da skill | Suas skills têm notas novas | A mais recente é de `<ator>` · nome da skill |
| `JORNADA` · objetivo | `<ator>` criou um objetivo na sua jornada | `<título>` | N cartas novas na sua jornada | A mais recente é de `<ator>` · `<título>` |
| `JORNADA` · foco | `<ator>` criou um foco na sua jornada | `<título>` | N cartas novas na sua jornada | A mais recente é de `<ator>` · `<título>` |
| `INICIATIVA` | `<ator>` abriu uma iniciativa | `<título>` | não agrupa | |
| `ENTREGA` | `<ator>` registrou uma entrega | `<título>` | não agrupa | |
| `PEDIDO` | `<ator>` pediu a sua ajuda com um aviso | título do aviso | N pedidos de ajuda com o mesmo aviso | O mais recente é de `<ator>` · título do aviso |
| `SAUDE` | textos em [Aviso de quem vê a saúde](../aviso-saude/especificacao.md) | | igual ao não agrupado | |

- "O mais recente" e "a mais recente" concordam com comentário, pedido, nota e carta, nunca com a pessoa.
- O agrupado cita só quem agiu por último, então continua certo quando mais de uma pessoa participa.
- Nas skills agrupadas não há número: mudar a mesma nota três vezes não são três skills. O valor da nota também não aparece.

### Aparência por tipo (front-end)

| Tipo | Rótulo | Cor da placa | Ícone |
|---|---|---|---|
| `EVENTO` | EVENTOS | `--lilac-300` | `DiPeople` |
| `COMENTARIO` | COMENTÁRIO | `--lilac-300` | `bubble`, de `ToolIcons.ts` |
| `NOTA_SKILL` | SKILLS | `--deck-skills` | `DiStar` |
| `JORNADA` | JORNADA | `--deck-jornada` | `DiFlag` |
| `INICIATIVA` | INICIATIVA | `--lilac-300` | `DiRocket` |
| `ENTREGA` | ENTREGAS | `--deck-agente` | `EventTypeIcon`, tipo `ENTREGA` |
| `PEDIDO` | PEDIDO | `--lilac-100` | novo (boia) |
| `SAUDE` | SAÚDE | `--deck-saude` | `DiHeart` |

A carta nova é `--paper`, com o selo "NOVA"; a lida é `--ink-800`, sem selo. A cor do deck fica só na placa do ícone, porque nos Avisos a carta inteira colorida indica gravidade.

### Componentes existentes

- `components/ds/BottomSheet.tsx`: a folha. Precisa de largura de 980 px (hoje, 680), foco preso com Tab e portal no `body`, tudo opcional: as outras folhas do app não mudam.
- `components/ds/ScreenLoader.tsx` com `fill={false}`: carregando.
- `components/ds/InlineNotice.tsx`: erro ao carregar, com "Tentar de novo", e erro ao marcar como lidas.
- `components/ds/Button.tsx` (`ghost`, `compact`): "Marcar todas como lidas".
- `CoopsLink`: a carta inteira é um link. Classe `coops-card` para entrada e hover.
- `components/ds/icons/PersonDeckIcons.tsx`, `EventTypeIcon.tsx` e `ToolIcons.ts`.

### Componentes novos

- `NewsButton`: 44 × 44 px, entre o papel e o avatar, no `AppHeader`. Não existia botão de ícone com contador. O selo é lilás, porque laranja e amarelo são dos Avisos.
- `NewsCard`: carta-link com placa, rótulo, tempo, título, detalhe e rodapé. Recebe tudo por propriedades e serve a outros históricos. A carta de aviso não serve: tem gravidade e botões.
- Dois ícones em `components/ds/icons/`: sino e boia.
- Estilos em `styles/novidades.css`: o bloco "NOVO" do protótipo já está pronto para copiar.

### Comportamento

- Contador: some no zero e vira "9+" acima de 9. O `aria-label` diz o número real: "Novidades: 14 não lidas". Quando sobe depois da primeira carga, o número rola e o botão pula, como no pill de Avisos, e um `aria-live="polite"` anuncia.
- Abrir a folha não marca nada como lido. O foco vai para a folha; Tab circula dentro dela; Esc, o X e o fundo fecham e devolvem o foco ao botão. Abrir dispara `SHEET_EVENT`, que fecha a folha de Avisos.
- Tocar numa carta marca como lida, fecha a folha e navega. Enviar o POST com `keepalive`, para a navegação não cancelá-lo. Se falhar, não interrompe a pessoa: a carta volta como nova na próxima carga. Se o destino for a tela atual, atualizar os dados.
- "Marcar todas como lidas" muda na hora, some, e o foco volta para a folha. Se falhar, as cartas e o contador voltam, com o aviso "Não deu para marcar como lidas. Tente de novo."
- Ao reabrir, mostrar a lista anterior enquanto a nova carrega. O carregando só aparece sem lista.
- Tempo: "agora", "há 5 min", "há 3 h" (até 24 h), "ontem", "há 3 dias" (até 6), depois "12 dez".
- Vazio, título: "Nenhuma novidade por enquanto". Manager: "Quando alguém do seu time registrar uma entrega, abrir uma iniciativa, comentar em um evento ou pedir a sua ajuda, a carta aparece aqui." Designer: "Quando alguém registrar algo em Eventos, der nota em uma skill sua, criar uma carta na sua jornada ou comentar, a carta aparece aqui."
- Com 50 cartas, o fim da lista diz "Aqui ficam as 50 novidades mais recentes dos últimos 90 dias."
- Em 390 px, uma carta por linha. Com o PR 151, marca, projeto, botão e avatar cabem em uma linha, e o nome do projeto corta com "…"; no cabeçalho atual, o botão fica na linha do papel e do avatar.
- `prefers-reduced-motion` desliga entrada, hover, sino e contador.
- Carta da iniciativa: "Aberta por <nome>" fecha o rodapé, em 12 px e uma linha, com "…" se for longo. O problema passa a ter no máximo três linhas, para caber nos 260 px. Sem autor, a linha não existe.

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
- 26/12/2026: os PRs 150 a 153 e 156 entraram na main durante o trabalho e já estão juntos aqui, inclusive o que deixa o designer abrir iniciativas (PM).
- 26/12/2026: a liderança só recebe se tiver conta ativa com papel de manager, porque sem isso a carta não abre; senão, vai ao dono (PM).
- 26/12/2026: as mudanças no `BottomSheet` são opcionais, para não mexer nas outras folhas nesta entrega (PM).
- 26/12/2026: "Avisar o manager" mantém o texto atual; rever a linguagem é outra conversa (PM).
- 26/12/2026: sem etapa de discovery separada; a proposta aprovada já a cobriu (PM).
