# QA · Caixa de Novidades

## Rodada 1 · 26/12/2026 · REPROVADO

Commit testado: 69c1460. Os 14 critérios passaram. A reprovação vem de dois problemas do mesmo tipo, criados por esta mudança: quando a tela se atualiza por causa de uma novidade, a nota ou o comentário que a pessoa acabou de fazer some da tela. No banco, nada se perde.

### Base

| Item | Resultado |
|---|---|
| `npm run build` | Passou |
| `npm run typecheck` e `npm test` | Não rodei de novo: o PM informou que passaram neste commit, e o código do app não mudou |
| `e2e/novidades.mjs` (novo) | `regras`, `telas` e `celular` passaram. Em `corridas`, 3 checagens falham (problemas 1 e 2) |

`regras` e `celular` rodaram no servidor de desenvolvimento; `telas` e `corridas`, também no build de produção. O console ficou sem erros.

### Critérios de aceite

| # | Critério | Resultado | Como verifiquei |
|---|---|---|---|
| 1 | Contador e carta para a pessoa | Passou | Check-in, feedback, mudança de time, promoção, mérito, skill, jornada e comentário; textos conferidos; contador ao carregar e ao voltar à aba |
| 2 | Entrega, iniciativa e comentário para o manager | Passou | API e tela. No commit testado, só managers abrem iniciativa; o caso do IC depende do PR 152 (abaixo) |
| 3 | Quem é "o manager dela" | Passou | Com liderança, sem liderança, liderança bloqueada e liderança sem papel de manager. Outros managers não receberam |
| 4 | Ninguém recebe do que fez | Passou | Todos os papéis, inclusive a dona abrindo iniciativa |
| 5 | Promoção e mérito reservados | Passou | Lista, contador e marcação: nem tipo, nem título, nem id do evento, nem campo interno. Registro, comentário e agrupado. A novidade também não os guarda no banco |
| 6 | Agrupamento | Passou | Dez notas simultâneas, uma carta. Quatro comentários simultâneos de duas pessoas, uma carta de 4. Depois de lida, outra carta |
| 7 | Tocar abre e marca; marcar todas | Passou | Cliquei nos sete tipos, inclusive Eventos e Comentário. Recarreguei depois de cada carta do designer. Clique duplo marca uma vez só |
| 8 | Vazio, erro e "Tentar de novo" | Passou | Designer e manager; com as rotas fora do ar, Eventos seguiu funcionando |
| 9 | Isolamento | Passou | Outra pessoa, outro projeto, acesso perdido, sem sessão (401) e outra conta no mesmo navegador |
| 10 | Falha ao gravar não derruba a ação | Passou | Tirei a tabela do lugar: evento, comentário, entrega, jornada, iniciativa e nota foram salvos |
| 11 | Botões dos Avisos | Passou | "O manager foi avisado", pedido só para a dona, dispensa mantida ao recarregar. Com erro do servidor, os dois avisam e a carta fica |
| 12 | "Aberta por" | Passou | Com autor, sem autor e nome longo; carta continua com 260 px |
| 13 | Entrega removida sai da caixa | Passou | Direto no banco; some da lista e do contador |
| 14 | 1280 e 390 px, teclado, leitor de tela, movimento reduzido, um sheet por vez | Passou | Tab circula, Esc, foco de volta, rótulos e anúncio do contador no HTML; 50 cartas em 390 px. Não usei um leitor de tela de verdade |

### Problemas

**1. Importante · Skills: a nota que a pessoa acabou de marcar some da tela** · `dev-frontend`

1. Como designer, em Skills, com uma novidade de nota não lida e a rede lenta.
2. Marque a sua nota em uma skill e abra a novidade de Skills. Ou abra a novidade e marque a nota antes de a tela terminar de se atualizar.
- Esperado: a nota continua marcada.
- Obtido: a carta volta para "—" e a média muda, embora o banco tenha a nota. Só recarregar mostra o valor certo. A pessoa acha que não salvou.
- Onde: `SkillsClient.tsx`, o `useEffect` com `setSkills(initial)` troca tudo pelo que o servidor leu antes da nota. Na main, isso não acontece.
- Capturas: `/tmp/novidades-qa/skills-durante.png`.

**2. Importante · Eventos: o comentário publicado durante a atualização some da tela** · `dev-frontend`

1. Em Eventos, com a rede lenta, abra uma novidade de comentário.
2. Abra o registro e publique um comentário antes de a tela terminar de se atualizar.
- Esperado: o comentário continua na lista.
- Obtido: some quando a atualização chega, embora esteja no banco. A pessoa pode publicar de novo e duplicar.
- Onde: `EventosClient.tsx`, `setLocal({})` apaga todos os comentários locais. Basta tirar os que já vieram do servidor, comparando pelo id.

O caso comum funciona: comentar, esperar e depois abrir a novidade na mesma tela não duplica nem some nada.

**3. Detalhe · `BottomSheet` prende o Tab duas vezes** · `dev-frontend`: a main já prende o foco em todas as folhas; `trapFocus` repete a regra. Funciona, mas são duas cópias para manter.

**4. Detalhe · Movimento reduzido fora do escopo** · `dev-frontend`: `styles/novidades.css` desliga animações de todas as cartas, folhas e do avatar do app, não só das Novidades. O efeito é bom, mas deveria ficar em `motion.css`.

### Atenções pedidas

- **Outras folhas:** iniciativa, registro, jornada e entrega, em 1280 e 390 px, iguais às da main em posição, largura, textos, ordem do Tab, Esc e foco de volta.
- **Cabeçalho em 390 px:** mesma altura e mesmas linhas da main, sem rolagem lateral. A caixa do projeto ficou 56 px mais estreita para caber o botão (de 169 para 113), e nomes longos cortam antes. É o que a especificação prevê.
- **Fidelidade:** folha, cartas, vazio e erros comparados com o protótipo, em imagem.
- **Diff:** o banco só acrescenta. Fora do escopo, só o problema 4.

### Junto com o PR 152

Testado em `/tmp/n152`, com porta e banco próprios. **Este caso só vale com o PR 152**: a IC abriu a iniciativa pela tela, só a liderança dela recebeu a novidade, a carta da caixa abriu a iniciativa e a lista mostra "Aberta por Joana Reis". Pessoa de outro projeto recebe 404; sem sessão, 401.

### Regressão

- `eventos-flow` passou em uma cópia ajustada (o original está desatualizado também na main).
- `iniciativas-flow`, `jornada-saude` e `person-flow` estão desatualizados e param também na main. Não os atualizei. `jornada-saude` e `person-flow` param no mesmo ponto nas duas.
- **Defeito que já existe na main, fora deste escopo** · PM: ao responder uma dúvida da iniciativa, às vezes a tela não mostra a resposta, embora esteja salva e o servidor a devolva. No build de produção, aconteceu em 8 de 50 tentativas aqui e em 7 de 50 na main. Abrir uma novidade da própria tela não sofre disso: 48 de 48 atualizaram.

### Não testado

- Leitor de tela real, Safari, Firefox e aparelho físico: só há Chromium neste ambiente.
- Banco e deploy da Vercel.
- `admin-flow`, `squad-flow`, `time-flow` e as folhas de Admin, Squad e Time, uma a uma: usam o mesmo `BottomSheet`, com os valores padrão.
- Fluxos completos de Jornada, Saúde e perfil, porque os roteiros antigos param antes do fim.

### Atritos de uso

- O cabeçalho da Joana diz "Manager: Caio Nunes", mas "Avisar o manager" avisa a Marina, dona do projeto. A confirmação poderia dizer o nome: "Marina foi avisada".
- Uma pessoa que clica três vezes em "Avisar o manager" vira "3 pedidos de ajuda com o mesmo aviso", como se fossem três pessoas. O botão não muda depois do clique.
- A carta abre a lista de Eventos, não o registro. Com muitos registros, a pessoa precisa procurar qual foi comentado.
- Em 390 px, a confirmação cobre os botões da carta de aviso por dois segundos.

## Rodada 2 · 26/12/2026 · APROVADO

Commit testado: 594eb23, já com a main. Os problemas 1 a 4 da rodada 1 estão corrigidos, os 14 critérios passaram e não encontrei regressão. Fica um defeito que já existe na main, descrito abaixo.

### Base

| Item | Resultado |
|---|---|
| `npm run build` | Passou |
| `npm run typecheck` e `npm test` | Não rodei de novo: o PM informou que passaram neste commit |
| `e2e/novidades.mjs` completo | 133 de 133, no build de produção, sem erros no console. Inclui a parte nova `ic`, com 10 checagens |

### Problemas da rodada 1

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 · Skills | Corrigido | Nota marcada durante a atualização e nota com envio lento continuam na tela e depois de recarregar |
| 2 · Eventos | Corrigido | Comentário publicado durante a atualização continua; nada duplica nem some |
| 3 · `BottomSheet` | Corrigido | `trapFocus` saiu; Tab circula, Esc fecha e o foco volta ao botão |
| 4 · `novidades.css` | Corrigido | Movimento reduzido só atinge as Novidades. A confirmação dos Avisos segue em uma linha em 390 px |

**De "3 pedidos" para "2 pedidos":** faz sentido. O teste dá dois cliques da Joana e um do Téo, ou seja, duas pessoas. A checagem não foi afrouxada: exige a contagem exata, uma carta só e apenas para a dona.

### Critérios de aceite

Os 14 passaram, com as mesmas verificações da rodada 1 repetidas pelo e2e. O critério 2 agora vale por inteiro: a IC abre a iniciativa pela tela, só a liderança dela recebe (dona, outra manager, colega, a própria IC e gente de outro projeto ficam em zero), a carta diz "Joana Reis abriu uma iniciativa", abre a iniciativa e continua lida ao recarregar. A lista mostra "Aberta por Joana Reis" para as duas. IC sem liderança: vai à dona. Outro projeto, 404; sem sessão, 401.

### Regressão do merge

- `iniciativas-ic`: 91 de 91, duas vezes, no servidor de desenvolvimento. No build de produção, para em pontos variados, aqui e na main, pelo defeito abaixo.
- `ecossistema-flow` e `posicoes-flow`: passaram no build de produção.
- `/ds`: abre em 1280 e 390 px, com Novidades, Ecossistema e campos. Tem um aviso de hidratação e 1 px de rolagem lateral em 390 px, iguais na main.
- Cabeçalho com a aba Ecossistema em 390 px: manager e IC, três abas inteiras, sem rolagem lateral; nome longo do projeto corta com "…".
- Banco: só acrescenta.

### Defeito que já existe na main, fora deste escopo · PM

**Importante · No build de produção, ao resolver uma dúvida da iniciativa, às vezes a tela não se atualiza.** Repeti o caminho alternando as duas versões: 9 de 36 vezes aqui e 9 de 35 na main. Com o merge do PR 152, os ICs também passam por isso. Outras ações da iniciativa, como enviar anexo e encerrar, pararam o roteiro do mesmo jeito, mas não medi a frequência.

1. Abra uma iniciativa, responda uma dúvida e toque em "Sim, resolver dúvida".
- Esperado: a dúvida aparece resolvida.
- Obtido: em cerca de uma a cada quatro vezes, a tela continua como antes por pelo menos 6 segundos. Na rodada 1, vi que a resposta estava salva e que o servidor a devolvia.

### Não testado

- Leitor de tela real, Safari, Firefox, aparelho físico, banco e deploy da Vercel.
- `eventos-flow`, `iniciativas-flow`, `jornada-saude`, `person-flow`, `admin-flow`, `squad-flow`, `time-flow`, `mcp-flow`, `segmento-livre`, `landing-flow` e `marco1-flow`: fora da regressão curta pedida.

### Atritos de uso

Continuam os da rodada 1, menos o dos cliques repetidos, resolvido. O botão "Avisar o manager" ainda não muda depois do clique.
