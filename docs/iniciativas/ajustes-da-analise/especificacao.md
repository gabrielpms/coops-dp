# Ajustes da análise de iniciativas

Status: no ar
Pedido em: 26/12/2026 · Branch: claude/project-thread-x9w1fb · PR: https://github.com/gabrielpms/coops-dp/pull/163

## Pedido

"outra coisa que eu quero que vocês foquem agora é a área de iniciativas, preciso que vocês testem e ajustem as skills funcionando na plataforma."

## Problema e objetivo

Em 26/12/2026, dois Claudes de verdade conduziram análises pelo conector, só com o que a plataforma entrega: uma iniciativa com 4 telas (Opus) e outra só com texto (Sonnet). As duas terminaram, sem recusa de resultado, e o parecer apontou os defeitos plantados nas telas. O que atrapalhou:

| # | Achado | Evidência |
|---|---|---|
| 1 | A plataforma corta textos em silêncio. O parecer aparece com frases pela metade. | 8 textos cortados numa análise e 3 na outra. Nenhum formato informa o limite |
| 2 | Mais da metade do briefing da heurística é código de uma página que o Claude não deve gerar. Métricas, estratégia e orquestrador também trazem instruções de entrega que não valem aqui. | 53 mil dos 74 mil caracteres são a seção 7 da skill |
| 3 | A estratégia recebe só 5 achados da heurística, sem número nem aviso de recorte, e nenhum ponto de métrica. A skill manda citar "heurística #3". | `frontPrompt` corta em 5 |
| 4 | O que as skills pedem não tem campo e vira bloco de texto difícil de ler: recomendação e fonte dos gaps, gatilho e atributos das métricas, o que já funciona. | Relato dos dois |
| 5 | O princípio do achado vaza da carta, no computador e no celular. | Captura em 1280 e 390 px |
| 6 | O roteamento não recebe os ids das telas, então propõe a core action pelo nome dos arquivos. | Primeira chamada a `obter_anexo` recusada |
| 7 | O número da seção não é o do capítulo, e a skill cita capítulos. | Os dois precisaram converter |
| 8 | O briefing manda "ler estes arquivos", e são 975 mil caracteres. A skill pede só alguns capítulos. | Relato dos dois |

Depois disto, o parecer chega inteiro, fácil de ler, e o Claude recebe só o que usa.

## O que entra

- **Textos inteiros:** limites maiores, informados no formato. Pelo conector, texto acima do limite é recusado com a lista dos campos, e o Claude reescreve.
- **Briefing enxuto:** cada passo leva só as seções da skill que valem na plataforma. Os `SKILL.md` não mudam, porque são cópia da conta do Gabriel.
- **Estratégia com tudo:** todos os achados numerados e todos os pontos de métrica.
- **Campos novos** no resultado e na tela do parecer.
- **Achados numerados** na tela, com o mesmo número que a estratégia cita.
- **Telas visíveis já no roteamento** e leitura por número de capítulo.

## O que fica de fora

- Mudar o método das skills, inclusive o volume de leitura da estratégia (cerca de 270 mil caracteres por análise). É decisão do Gabriel.
- Marcar os achados sobre a imagem da tela.
- Teste com a chave da Anthropic de verdade: não há chave no ambiente.

## Critérios de aceite

1. Uma análise nova pelo conector não guarda nenhum texto cortado. Um resultado com texto acima do limite é recusado, e a mensagem diz o campo, o tamanho e o limite. O passo não avança.
2. O formato de cada passo informa o limite de caracteres e de itens de cada campo.
3. O briefing da heurística não traz a página modelo e fica abaixo de 30 mil caracteres. Métricas, estratégia, roteamento e consolidação não trazem as seções de entrega. As seções de método, severidade e score continuam.
4. Se uma atualização de skill renomear uma seção omitida, um teste falha.
5. O briefing da estratégia traz todos os achados numerados a partir de 1, na ordem da tela, e todos os pontos de métrica com tela, camada e evento.
6. O briefing do roteamento lista as telas com id, e `obter_anexo` funciona nesse passo.
7. `obter_referencia` aceita `capitulos` e devolve os capítulos com aqueles números. Capítulo inexistente é recusado.
8. O parecer mostra os campos novos. Análises antigas, sem eles, abrem sem erro e sem rótulo vazio.
9. Nada vaza das cartas do parecer em 1280 e 390 px, inclusive com princípio de 160 caracteres.
10. Sem telas, o parecer não mostra selo de tela vazio.
11. A análise pela chave usa os mesmos campos e continua sem recusar texto longo (ali o corte permanece, porque não há quem reescreva sem custo).
12. `e2e/mcp-flow.mjs` continua concluindo.

## Design

Área existente: `AnaliseClient.tsx`. Reaproveitar `Item`, `Sec`, `Pill` e `Bullets`. O que é frase vira texto na carta; `Pill` fica para rótulo curto.

- **Heurística:** número antes do título (`1 · Dez campos de uma vez`); princípio como linha de texto; seções "O QUE JÁ FUNCIONA" e "PERGUNTAS PARA O TIME".
- **Métricas:** em cada ponto, o porquê e depois linhas rotuladas: Pergunta, Gatilho, Atributos, Métrica.
- **Estratégia:** gap numerado, com tela, recomendação e fonte; seção "O QUE JÁ FUNCIONA".
- **Resumo:** prioridade do tipo decisão ou lacuna ganha selo "DECISÃO DO TIME" ou "LACUNA DE DESIGN".
- **Quebras de linha** que o Claude mandar em texto corrido aparecem.
- "claude (usuário)" vira "feita no Claude de quem pediu". O valor guardado no banco não muda.

## Contrato

Campos novos em `lib/agent/schemas.ts`, todos com padrão vazio. A tela recebe análises antigas direto do banco, sem passar pelo schema, então trata os campos novos como possivelmente ausentes.

| Onde | Campo | Tipo |
|---|---|---|
| heuristica | `funciona`, `perguntas` | string[] |
| metricas.pontos[] | `pergunta`, `gatilho`, `atributos`, `metrica` | string |
| estrategia | `funciona` | string[] |
| estrategia.gaps[] | `tela`, `recomendacao`, `fonte` | string |
| estrategia | `leituras` (28/12/2026) | string |
| consolidar.prioridades[] | `tipo` | `CORRECAO` (padrão), `DECISAO`, `LACUNA` |
| consolidar.proximosPassos[].dono | acrescenta | `NEGOCIO`, `ATENDIMENTO`, `COMPLIANCE` |

Limites: uma só definição para o schema, o texto do formato e a recusa, para não divergirem. Aumente os que cortaram: resumo da heurística, descrição e recomendação, justificativa do problema, horizontes. Espaço suficiente para um texto bom, sem convidar a parede de texto.

Seções omitidas: lista por passo, pelo título exato do `SKILL.md`, só no conector. Leia cada seção antes de omitir: se houver critério de análise no meio da entrega, ela fica ou é omitida só a subseção. O roteamento leva da skill integrada só o que decide as frentes; a consolidação, só a consolidação e as regras. O texto de `SYSTEM_MCP` diz que a skill veio sem as partes de entrega.

`obter_referencia`: `capitulos` (lista de inteiros, opcional), pelo número no título `Capítulo N`. Não combina com `secoes`. O índice explica os dois. O bloco de referências diz para ler o que a skill indica, não os arquivos inteiros.

## Decisões

- 26/12/2026: o conector recusa em vez de cortar, porque o Claude reescreve na hora (PM).
- 26/12/2026: a omissão é feita pela plataforma, e não nos `SKILL.md`, para o Gabriel continuar com uma só versão das skills (PM).
- 28/12/2026: a skill de estratégia passou a exigir trecho por achado, selo "Interpretação" e leitura de ao menos 3 artigos do Medium por tema (pedido do Gabriel). Na plataforma, trecho e selo vão como texto em `fonte`, que passou de 200 para 500 caracteres, e o que foi lido vai em `leituras`, no fim da leitura estratégica.
