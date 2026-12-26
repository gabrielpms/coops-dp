# QA · Skills atualizadas das iniciativas

## Rodada 1 · 26/12/2026 · APROVADO

Commit testado: 88c447b. Banco descartável, só do QA, com o app em desenvolvimento e em build de produção, em cópias da pasta. No caminho da chave, uma Anthropic falsa local recebeu as chamadas.

### Base

| Item | Resultado |
|---|---|
| `npm run typecheck` e `npm test` | Passaram (211 testes), rodados pelo PM neste commit. Não repeti |
| `npm run build` | Passou |
| Pacote de produção (`.nft.json`) | Os 4 `SKILL.md` e as 6 referências estão em `/api/mcp`, na rota de envio das skills e nas páginas e rotas que mostram o status |
| `e2e/mcp-flow.mjs`, ampliado com a leitura das referências | Passou inteiro em desenvolvimento. Em produção, falhou às vezes em telas que esta entrega não muda (problema 1) |

### Critérios de aceite

| # | Critério | Resultado | Como verifiquei |
|---|---|---|---|
| 1 | Skills e referências idênticas às da conta | Passou | Comparação arquivo a arquivo. Só o arquivo dos artigos difere: trocando o e-mail no original, os dois ficam iguais. Nenhum outro e-mail em `skills/` |
| 2 | Briefing lista as referências só quando existem | Passou | Roteiro, nos cinco passos: 2 na heurística, 4 na estratégia, nada nos outros três |
| 3 | Arquivo pequeno inteiro; grande por índice e seções | Passou | Roteiro: os 2 da heurística e o guia vêm inteiros; livros e artigos vêm em índice. Seções na ordem pedida; acima de 60 mil caracteres, recusa |
| 4 | Só quem tem acesso, com análise aberta e no passo atual | Passou | Direto na API, ver "Permissões" |
| 5 | Referências citadas existem e cada capítulo cabe numa chamada | Passou | Roteiro: os 14 capítulos da leitura base foram achados pelo número no índice e lidos inteiros, e o guia tem os itens 1 a 22. Os capítulos e artigos opcionais também existem. O aviso de referência ausente foi conferido só pelos testes automatizados |
| 6 | Envio leva o `SKILL.md` e as referências | Passou, com Anthropic falsa | Caminhos `<skill>/references/<arquivo>` e conteúdo iguais aos do projeto. A estratégia soma cerca de 1 MB |
| 7 | Mudar uma referência deixa a skill desatualizada | Passou | Alterei uma referência da heurística: só ela mudou de status. Com os hashes da `main`, só heurística e estratégia pedem reenvio |
| 8 | Chamada pode durar até o prazo da etapa | Passou | Resposta aos 150 s concluiu o passo. Com uma pausa aos 100 s e depois silêncio, a etapa parou aos 290 s no total. O teste da chave continua parando aos 120 s |
| 9 | Fluxo completo pelo MCP conclui | Passou | Roteiro, até o parecer na plataforma |

### Permissões e entradas inválidas

- **Sem acesso:** sem token, token falso e cookie no lugar do token recebem 401. IC do projeto com token válido e manager de outro projeto são recusados, sem texto da referência.
- **Fora de hora:** recusa sem análise aberta, com análise concluída, iniciativa encerrada ou skill desligada pelo dono.
- **Nome de arquivo:** `../`, caminho absoluto, caminho codificado, maiúsculas, caractere nulo e arquivo de outra skill são recusados, com a lista dos válidos.
- **Seções:** número negativo, quebrado, texto, inexistente ou mais de 200 itens são recusados. Lista vazia devolve o índice; número repetido vem uma vez.
- **Diff:** nada fora do escopo, sem mudança no banco nem nas linhas que o PR 152 altera.

### Problemas

Nenhum bloqueia esta entrega.

1. **Importante, já existe na `main` · dev-frontend · a tela às vezes não se atualiza depois de salvar.** Só vi no build de produção.
   - Passos: em "Confere se entendi?", responder uma dúvida e tocar em "Enviar".
   - Esperado: aparecem a resposta do agente e "Sim, resolver dúvida".
   - Obtido: em 2 de 8 tentativas na `main`, em ritmo de uso normal, a resposta foi salva e a atualização chegou com 200, mas a tela não mudou em 6 s. Nesta branch, essa medição deu 0 de 8, mas o roteiro rápido parou no mesmo ponto.
   - No roteiro em produção, também falharam a abertura da mesa (`main`) e o selo do momento (nesta branch). O selo pode ser só pressa do roteiro. Não investiguei a causa.
2. **Detalhe · dev-backend · mensagem errada quando o prazo acaba.** Se a etapa passa de 290 s no meio de uma chamada, aparece "Sem conexão com a Anthropic. Tente de novo.". Esperado: "O tempo desta etapa esgotou. Tente de novo.". A mensagem já era essa no limite de 120 s.
3. **Detalhe · dev-backend · número da seção não é o do capítulo.** O sumário ocupa a seção 1, então o capítulo 4 de *UX Estratégico* é a seção 6. O índice mostra os dois, mas quem pedir `secoes: [4]` pensando no capítulo 4 recebe o 2, sem aviso. Uma frase no índice resolveria.

### Não testado

- **Envio e análise com a Anthropic de verdade:** não há chave neste ambiente. Falta confirmar que ela aceita a skill de cerca de 1 MB e que a estratégia termina em 290 s lendo cerca de 270 mil caracteres.
- **Um Claude real conduzindo a análise pelo conector:** o roteiro chama as ferramentas diretamente. Não mede se o Claude lê toda a leitura base.
- **Pacote na Vercel:** conferi a lista de arquivos do build local, não um deploy.
- **Conferência visual:** dispensada, nenhuma tela muda.
