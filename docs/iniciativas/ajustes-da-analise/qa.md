# QA · Ajustes da análise de iniciativas

## Rodada 1 · 26/12/2026 · APROVADO

Commit testado: 601c43b. Banco descartável, só do QA. A `main` rodou ao lado, no mesmo banco, para comparar. No caminho da chave, uma Anthropic falsa local recebeu as chamadas.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck` e `npm test` | Passaram (342 testes), rodados antes do QA neste commit. Não repeti |
| `npm run build` | Passou |
| `e2e/mcp-flow.mjs` | Passou, 76 conferências |
| `e2e/iniciativas-ic.mjs` | Passou, 91 conferências |
| `e2e/iniciativas-flow.mjs` | Falha no botão "Nova iniciativa", igual na `main`: roteiro desatualizado, não é regressão |

### Critérios de aceite

| # | Critério | Resultado | Como verifiquei |
|---|---|---|---|
| 1 | Nada cortado; acima do limite é recusado | Passou | Nos 5 passos, cada texto e cada lista de texto ou de objeto: no limite exato é aceito e guardado inteiro; com 1 a mais é recusado com campo, tamanho e limite. Com todos os textos acima de uma vez, a recusa lista todos (até 40; depois diz quantos faltam). O estado no banco não muda e o passo continua o mesmo |
| 2 | O formato informa os limites | Passou | Os números do briefing são os mesmos que a API aceita. Só `ferramentas` foge do padrão (problema 1) |
| 3 | Briefing enxuto, com o método | Passou | Heurística com 23 mil caracteres. Li tudo o que foi omitido, ver "Omissões" |
| 4 | Seção renomeada derruba um teste | Passou | Numa cópia, renomeei um título ou trecho em cada uma das 4 skills: o teste falhou nos 5 passos |
| 5 | Estratégia recebe tudo | Passou | 15 achados numerados na ordem e 25 pontos com tela, camada e evento |
| 6 | Telas no roteamento | Passou | 4 telas com id, e as 4 abriram |
| 7 | Leitura por capítulo | Passou | Um, vários, repetido, número com zero (04). Inexistente, zero, texto, junto com `secoes` e arquivo sem capítulos são recusados |
| 8 | Campos novos e análises antigas | Passou | Os dois resultados reais no formato antigo abriram nas duas larguras, sem erro e sem rótulo vazio |
| 9 | Nada vaza em 1280 e 390 px | Passou | Medição e imagens com todos os textos no limite, e com palavra única de 160 caracteres no princípio e 200 na fonte e no evento. Na `main`, a mesma análise antiga vaza |
| 10 | Sem selo de tela vazio | Passou | Campo vazio, "Sem tela", "N/A", "-", "Nenhuma" e "Não se aplica" não geram selo |
| 11 | Caminho da chave | Passou, com Anthropic falsa | Textos e listas acima do limite em todos os campos: a análise concluiu, com corte no limite e uma chamada por passo |
| 12 | `mcp-flow` conclui | Passou | Ver "Base" |

### Omissões, comparadas com o SKILL.md

- **Continuam inteiras:** lentes, modelo de métricas, severidade, score com pesos e tetos, regras de qualidade, leitura obrigatória e modelo do relatório.
- **Saíram:** obter material, desenhar marcações, scripts, página modelo, reavaliação na página e resposta no chat. O roteamento e a consolidação levam só a sua parte e as regras.
- **Única regra de análise perdida:** problema 2.

### Permissões

- Pessoa de outro projeto e pessoa sem sessão ou token recebem a mesma recusa que na `main`, nas ferramentas do conector em todos os passos e na rota da análise.
- IC: coberto por `iniciativas-ic.mjs`, sem mudança.
- Diff: nada fora do escopo; banco e `skills/` sem mudança.

### Problemas

Nenhum bloqueia. São detalhes.

1. **Detalhe · dev-backend · `ferramentas` não segue a regra dos limites.** O formato diz "de 4 a 6 itens". Pelo código, de 7 a 12 a plataforma guarda só as 6 primeiras, sem avisar, e acima de 12 recusa com a mensagem padrão da biblioteca. Esperado: recusar acima de 6, como as outras listas. Não é texto do parecer.
2. **Detalhe · dev-backend · saiu a regra "o mesmo problema em vários lugares é um achado só".** Estava nas seções 6 da heurística e da estratégia, no meio das regras de marcação. Sem ela, um problema repetido em 4 telas pode virar 4 achados. Uma frase em `FRONT_FIELDS` resolve.
3. **Detalhe · dev-backend · campo faltando é recusado em inglês.** Enviar `{}` na heurística devolve "resumo: Invalid input: expected string, received undefined". O Claude entende; já era assim na `main`.
4. **Detalhe, já existe na `main` · dev-frontend · texto aparece acima do cabeçalho fixo da carta ao rolar.** Abrir qualquer carta do parecer e rolar: uma faixa do texto passa por cima do título fixo. Com textos maiores, aparece mais.

### Não testado

- **Claude de verdade com o briefing novo.** O roteiro envia resultados prontos. Não mede se o Claude acerta os limites na primeira tentativa nem se a análise melhora sem as seções omitidas.
- **Anthropic de verdade:** não há chave no ambiente.
- **Safari e celular físico:** usei só o Chromium.

## Depois da rodada 1 · verificação do PM

Correções feitas:

- Problema 1: `ferramentas` acima de 6 é recusado, como as outras listas, com teste.
- Problema 2: o briefing diz que o mesmo problema em vários lugares é um achado só, na heurística e na estratégia.
- O briefing também fixa o score de várias telas como a média das telas e avisa o tamanho máximo de cada leitura. As duas dúvidas vieram do teste com Claude de verdade.
- Problema 3 fica como está. O problema 4 vale para todas as cartas e foi para `docs/SUGESTOES.md`.

Claude de verdade com o briefing novo, antes dessas correções: duas análises completas, uma com 4 telas e uma só com texto. Nenhum resultado foi recusado, nenhum texto foi cortado (na primeira rodada, 11) e nada vaza em 1280 e 390 px.

| | Antes | Depois |
|---|---|---|
| Com telas: usabilidade / estratégia | 50 / 37 | 47 / 45 |
| Só texto: estratégia | 38 | 38 |

As iniciativas e as respostas de contexto mudaram um pouco entre as rodadas, então as notas servem só de referência.
