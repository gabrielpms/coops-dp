# Skills atualizadas das iniciativas

Status: desenvolvimento
Pedido em: 26/12/2026 · Branch: claude/project-thread-x9w1fb

## Pedido

"nesta conversa aqui [parecer do case GetNinjas] tem as skills atualizadas que vamos usar em iniciativas, precisamos subir elas no projeto"

## Problema e objetivo

As skills em `skills/` são de 19/11/2026. Na conta do Gabriel, duas das quatro mudaram: `screen-ia-usability-review` e `estrategia-jungle`. As outras duas (`analise-integrada-de-material` e `screen-metrics-tagging`) estão idênticas.

A novidade é que as duas passaram a mandar ler materiais em `references/` antes de analisar. A Coops hoje só entrega o `SKILL.md`, nos dois caminhos (conector MCP e chave da Anthropic). Trocar só o texto deixaria a análise procurando arquivos que não existem.

## O que entra

- O `SKILL.md` das duas skills, cópia exata da conta do Gabriel.
- As referências da heurística: resumos parafraseados de Teixeira e Covert.
- Leitura das referências pelos dois caminhos da análise.

## O que fica de fora

- Os textos integrais da estratégia (dois livros, 51 artigos e o guia). O repositório é público, e onde guardá-los é decisão do Gabriel. O código já os reconhece quando estiverem em `skills/estrategia-jungle/references/`.
- Busca por termo dentro das referências.
- Mudança no formato do resultado ou nas telas.

## Critérios de aceite

1. Os quatro `SKILL.md` do projeto são idênticos aos da conta do Gabriel.
2. No MCP, o briefing de um passo cuja skill tem referências lista os arquivos e diz como lê-los. O de um passo sem referências não fala delas.
3. No MCP, o Claude lê um arquivo pequeno inteiro. De um arquivo grande, recebe o índice e lê as seções que pedir.
4. Só lê referências quem tem acesso à iniciativa, com análise aberta, e só as da skill do passo atual. Nome de arquivo fora da lista, inclusive com `../`, é recusado.
5. Se a skill cita uma referência que não está no projeto, o briefing manda seguir com o resumo do próprio método e não citar capítulo que não leu.
6. Na chave da Anthropic, o envio leva o `SKILL.md` e todas as referências, com o caminho `<skill>/references/<arquivo>`.
7. Mudar uma referência deixa a skill "desatualizada" em Administração › Integrações. Skill sem referências mantém o hash de hoje, então orquestrador e métricas não pedem reenvio.
8. O fluxo completo pelo MCP (`e2e/mcp-flow.mjs`) continua concluindo.

## Design

Nenhuma tela muda. O status "desatualizada" já existe.

## Contrato

`lib/agent/catalog.server.ts`: `readSkill(dir)` devolve `{ content, references: { name, content }[], hash }`. `references` são os `.md` de `skills/<dir>/references/`, em ordem alfabética, ou `[]` se a pasta não existe. Sem referências, o hash é igual ao atual; com elas, cobre nomes e conteúdos.

`lib/agent/anthropic.ts`: `uploadSkill` aceita `references` opcional e manda cada uma como `<dir>/references/<nome>`.

MCP, ferramenta nova `obter_referencia`, com `LONG_RESULT`:

- Entrada: `iniciativaId`, `arquivo` e `secoes` (opcional, lista de números inteiros).
- Seções são os títulos `## `, numeradas a partir de 1; o que vem antes da primeira é a seção 0.
- Sem `secoes`: até 40 mil caracteres devolve o arquivo inteiro; acima disso, o índice (número, título e tamanho).
- Com `secoes`: o texto delas, na ordem pedida. Acima de 60 mil caracteres somados, recusa e pede menos seções por vez.
- Usa a mesma checagem de acesso do briefing e a skill do passo atual da análise aberta. Skill desligada pelo dono não entrega referência.
- Erros em pt-BR: sem análise aberta, arquivo que não é deste passo (lista os válidos), seção inexistente.

Briefing: `SYSTEM_MCP` hoje manda ignorar pastas e scripts da skill. Precisa abrir a exceção das referências, dizendo que `grep` e `sed` em `references/` viram `obter_referencia`.

O PR 152 remove a exigência de manager em `lib/mcp/runs.ts` e muda uma frase em `lib/mcp/server.ts`. Reaproveite `access()` sem mexer nessas linhas.

## Decisões

- 26/12/2026: "as skills atualizadas" são as da conta do Gabriel, usadas para gerar o parecer do link. O documento em si não traz o texto delas (PM).
- 26/12/2026: referências lidas por demanda, não coladas no briefing. As da estratégia somam cerca de 975 mil caracteres (PM).
- 26/12/2026: textos integrais fora do repositório enquanto ele for público (PM; destino em aberto com o Gabriel).
