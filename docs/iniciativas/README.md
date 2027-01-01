# Iniciativas

Cada iniciativa tem uma pasta aqui, criada pelo PM: `discovery.md` (o que se descobriu e os caminhos, quando o problema está em aberto), `especificacao.md` (o que fazer e os critérios de aceite), `opcoes.html` e `prototipo.html` (as soluções comparadas e a escolhida, quando há algo novo para ver na tela) e `qa.md` (o parecer do teste).

## Como o time funciona

1. O Gabriel manda a iniciativa ao **PM**.
2. O **designer** faz o discovery, se o problema ou a solução estão em aberto. Com isso, o **PM** fecha a especificação.
3. O **designer** define o design de toda mudança que envolve tela: explora e compara soluções com o PM e prototipa a escolhida quando há algo novo para ver, ou só a seção "Design" em ajuste pequeno.
4. **Back-end** e **front-end** implementam.
5. O **QA** testa tudo. Se reprovar, volta para os devs.
6. O **PM** avisa o Gabriel, abre o pull request e traz sugestões, que ficam em [SUGESTOES.md](../SUGESTOES.md). O merge é do Gabriel.

Para começar, basta descrever a iniciativa numa conversa do projeto. No Claude Code, também dá para escrever `/produto` e a iniciativa, ou abrir com `claude --agent pm`.

O papel de cada agente está em `.claude/agents/`, e o fluxo do PM em `.claude/skills/produto/SKILL.md`.

Ver o andamento de todas: `grep -H '^Status:' docs/iniciativas/*/especificacao.md`
