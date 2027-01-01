# QA: Manager sugere conteúdo no Brain gym

## Rodada 1 · 01/01/2027 · APROVADO

Commit 5fe495d, com build de produção e banco descartável próprio.

- **Base:** `npm run typecheck` sem erros, `npm test` com 880 testes em 57 arquivos e `next build` completo.
- **Roteiro novo:** `e2e/sugerir-conteudo.mjs`, com 167 checagens em 7 partes, 81 s. Passou em duas rodadas seguidas, sem erro no console. Entra sozinho em `e2e/rodar.mjs` e no GitHub, que leem a pasta; não usa anexos nem mexe em tabelas, então não precisa de lista.
- **Regressão:** `acertos-perfil`, `person-flow`, `novidades`, `dados-da-pessoa`, `jornada-vazia`, `time-flow` e `limites-e-acesso` passaram, um por vez.

### Critérios de aceite

| # | Resultado | Como verifiquei |
|---|---|---|
| 1 | Passou | Carta vazia do perfil leva ao Brain gym; "+ Sugerir conteúdo" no banner e no fim do deck, com ele vazio e com conteúdo. |
| 2 | Passou | Só com título e com tudo. Título vazio ou só espaços, link inválido, erro 500 e sem conexão mantêm o texto. Clique duplo criou uma linha no banco. |
| 3 | Passou | Rascunho volta na mesma carta depois de recarregar; não aparece para outra pessoa nem no conteúdo próprio do manager. Enviar apaga só o rascunho daquela pessoa. |
| 4 | Passou | Quem sugeriu, motivo e link nos 4 filtros. Sem resposta, zero no perfil, nos filtros, em Skills e no histórico de ciclos, para a pessoa e para o manager. |
| 5 | Passou | 0%, mesma skill, link, tipo e tamanho, "Sugerido por", motivo na carta aberta, persiste ao recarregar. Seis respostas juntas: um 200, cinco 409 e um conteúdo. Aceita, conta uma vez em Skills e no histórico. |
| 6 | Passou | Some para a pessoa e nada é criado. Quem sugeriu vê recolhida. Para outro manager, a recusa não está na tela nem no HTML, e tentar retirar dá 403, sem revelar a situação. |
| 7 | Passou | Some dos dois lados, com confirmação. Outro manager não tem o botão e recebe 403. Aceitar e retirar juntos, em 8 tentativas: um só vale, sem sobra. |
| 8 | Passou | Novidades abertas pelo sino dos dois lados, com destino certo. "Agora não" e retirar não geram. Retirar uma de duas deixa a Novidade só com a que ficou. Quem deixou de ser manager não recebe. |
| 9 | Passou | 401, 403, 404 e 400 conferidos direto na API, para sugerir, responder e retirar. Outro IC não recebe título nem motivo em nenhuma das 6 páginas testadas. |
| 10 | Passou | Deck vazio com uma e com várias; com conteúdos, selo e nome acessível. |
| 11 | Passou | JSON e arquivo para ler trazem as recebidas, sem as retiradas. Exclusão de quem sugeriu: "Conta excluída" na tela e no arquivo. Exclusão de quem recebeu apaga tudo, mantendo ou não os registros. |
| 12 | Passou | 1280 e 390 px, textos longos, toques de 44 px, fluxo inteiro por teclado nos dois papéis, nomes acessíveis, foco depois de responder. Com movimento reduzido, a carta só muda de opacidade, como nas outras telas. |
| 13 | Passou | Sugestão pela tela para quem foi só convidado; depois de criar a conta, a pessoa vê o aviso e põe na fila. |

**Design:** comparei as telas do app com o protótipo; carta, ordem, textos e lugar batem.
**Diff:** só acrescenta ao banco; nada fora do escopo.

### Problemas

Nenhum bloqueia ou é importante. Detalhe:

1. **"Agora não" com resto de rosa** (`dev-frontend`). Um curso recusado, visto por quem sugeriu: o quadrado fica cinza, mas o desenho do ícone continua preenchido de rosa. Esperado: cinza, como a carta. O preenchimento é fixo em `StudyTypeIcon.tsx` (`var(--deck-brain)`), então vale também para livro, vídeo e artigo. O protótipo não foi conferido nesse ponto.

### Não testado

- Leitor de tela de verdade: conferi papéis, nomes e foco, não a fala.
- Safari, Firefox e aparelho real: só Chromium.
- Os demais roteiros de `e2e/`: rodam no GitHub.
- O exemplo da carta na página interna do design system: não aparece no build de produção.

### Para o PM decidir

- Quem responde direto no Brain gym continua com a Novidade da sugestão como não lida.
- "Baixar meus dados" traz as sugestões recebidas, como pede o critério 11, mas não as que o manager escreveu. Comentários feitos em registros de outras pessoas entram no arquivo de quem escreveu.
