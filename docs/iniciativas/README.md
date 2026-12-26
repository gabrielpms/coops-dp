# Iniciativas

Cada iniciativa tem uma pasta aqui, criada pelo PM: `especificacao.md` (o que fazer e os critérios de aceite), `prototipo.html` (quando há área nova) e `qa.md` (o parecer do teste).

## Como o time funciona

1. O Gabriel manda a iniciativa e o **PM** escreve a especificação.
2. O **designer** prototipa, se a iniciativa cria uma área nova.
3. **Back-end** e **front-end** implementam.
4. O **QA** testa tudo. Se reprovar, volta para os devs.
5. O **PM** avisa o Gabriel, abre o pull request e traz sugestões, que ficam em [SUGESTOES.md](../SUGESTOES.md). O merge é do Gabriel.

Para começar, basta descrever a iniciativa numa conversa do projeto. No Claude Code, também dá para escrever `/produto` e a iniciativa, ou abrir com `claude --agent pm`.

O papel de cada agente está em `.claude/agents/`, e o fluxo do PM em `.claude/skills/produto/SKILL.md`.

Ver o andamento de todas: `grep -H '^Status:' docs/iniciativas/*/especificacao.md`
