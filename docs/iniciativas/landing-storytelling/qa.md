# QA · Storytelling da landing page

## Rodada 1 · 26/12/2026 · APROVADO

Versão testada: `7a7551c`. Ambiente: cópia da branch e cópia da `main` rodando lado a lado, cada uma com um banco descartável próprio. Navegador: Chromium (Playwright).

**Base:** `npm run typecheck`, `npm test` (186 testes) e `npm run build` passaram. `e2e/landing-flow.mjs` passou inteiro.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1. Título, apoio e botão sem rolar | Passou | Medido em 1280×720, 1280×900, 390×844, 390×664 e 360×640 |
| 2. Sete blocos na ordem, termos explicados antes | Passou | Ordem das seções e leitura do texto. "Carta" e "deck" aparecem primeiro na frase que os explica; "iniciativa" e "ecossistema", só no menu antes disso |
| 3. Uma interação por bloco, com mouse, toque e teclado; foco visível; 44 px | Passou, com ressalva | Mouse e teclado nos blocos; toque em 390 px na abertura, no menu, na linha do tempo, nos decks e no convite; alvos medidos em 390 px. O toque em papéis, seletor e respostas não foi simulado (são botões e `radio` nativos). Foco visto em imagem na linha do tempo; nos outros, conferido no CSS |
| 4. O essencial se entende sem interagir | Passou | Imagens de cada bloco no estado inicial, em 1280 e 390 px |
| 5. Time e mentoria mudam texto e cartas, com anúncio | Passou | Clique, setas e conteúdo da região `aria-live` |
| 6. Cada botão do convite marca o papel certo | Passou | Os três botões. O foco volta ao botão ao fechar. Ver detalhe 1 para quem já se inscreveu |
| 7. 390 px sem rolagem horizontal, corte ou sobreposição | Passou | Varredura de 320 a 1920 px em 12 larguras e leitura das imagens de 390 px |
| 8. Movimento reduzido | Passou | Nenhuma animação ativa, linha do tempo só manual; ligar a preferência no meio da animação também a interrompe |
| 9. Sem número de resultado, depoimento, cliente ou preço | Passou | Leitura dos textos. As porcentagens do Ecossistema são do produto fictício, com a etiqueta "Exemplo" |
| 10. Acompanhamento | Passou | Ver abaixo |
| 11. Inscrição como hoje | Passou | Ver abaixo |

### Pontos de atenção pedidos

- **Linha do tempo:** começa 0,5 s depois de o mouse entrar, avança a cada 1,2 s, espera 3,6 s na promoção e recomeça em março. Para quando o mouse sai ou a página rola. Clique em cada um dos dez meses, arraste (inclusive soltando fora) e teclado assumem o controle, e passear com o mouse dentro da área não o devolve à animação.
- **Decks do Ecossistema:** 80 cliques com intervalos de 0 a 300 ms, nenhum perdido. A carta termina no lugar e a altura da página não muda.
- **Inscrição:** mentoria salva, reabre e edita. O botão geral abre sem papel e o envio pede a escolha. Inscrições já salvas com os quatro papéis antigos reabrem com papel, interesse, dores, canais e tamanho do time iguais, e são salvas de novo sem perda. Clique duplo envia uma vez só. Erro 500 e falta de conexão mostram aviso e mantêm as respostas.
- **API:** papel ausente ou desconhecido é recusado (400); ler sem o token responde 404; outro navegador com o mesmo e-mail é recusado (409).
- **Token `--deck-promocao`:** lista de registros e celebração da promoção comparadas com a `main` em 1280 px, com zero pixel de diferença. IC tentando registrar promoção recebe 403.
- **`styles/base.css`:** as classes que saíram (`lp-hero`, `lp-crowd`, `lp-mesa`, `lp-pill`) não são usadas em nenhum outro lugar.
- **Logado:** manager e IC veem "Abrir meu painel" no menu e no rodapé, também em 390 px. O IC chega ao `/hub`; a manager, com o primeiro acesso pendente, vai para `/primeiro-acesso`.
- **Fidelidade:** os sete blocos comparados lado a lado com o protótipo, em 1280 e 390 px, sem diferença visível.
- **Diff:** sem mudança em `prisma/` nem em `package.json`; nada fora do escopo.

### Problemas

Nenhum bloqueia. São detalhes:

1. **Convite para quem já se inscreveu** (PM decide; `dev-frontend`). Inscreva-se com "Faço mentoria", feche e clique em "Faço design". Esperado pela leitura literal do critério 6: papel "Faço design" marcado. Obtido: "Cadeira reservada" e, ao editar, "Faço mentoria". Preserva a resposta salva, como a página já fazia.
2. **Mensagem em inglês** (`dev-backend`, já existia). Nome com mais de 120 letras mostra "Too big: expected string to have <=120 characters".
3. **Foco sai da ficha** (`dev-frontend`, já existia). Com a wish list aberta, apertar Tab várias vezes leva o foco para a página de trás.

### Regressão

Oito roteiros antigos de `e2e/` falham na branch e na `main`: admin, eventos, iniciativas, jornada-saude, mcp, person, squad e time. Cada um para no mesmo ponto nas duas versões, então não contam contra esta mudança. O pedido citava sete. `marco1` e `segmento-livre` passam nas duas.

### Pendências de publicação

Conhecidas e decididas, não reprovam:

- Permissão para o IC conduzir iniciativas, ou ajuste do texto do bloco 5.
- Ecossistema precisa estar no ar antes de a página ser publicada.

### Não testado

- Safari, Firefox, celular físico e leitor de tela real: só havia Chromium. O anúncio foi conferido pelo conteúdo das regiões, não pela fala.
- Banco de produção: as inscrições antigas foram simuladas com os valores que a `main` aceita.
- Celebração de mérito e telas de eventos em 390 px. A animação da promoção foi comparada com movimento reduzido.

### Complemento do PM · 26/12/2026

O toque que faltava foi simulado em 390 px (Chromium): virar o papel, trocar para "Faço mentoria" e responder às duas perguntas da iniciativa. Os três funcionam. Continua sem teste em celular físico.

### Depois de juntar a main · 26/12/2026

Com o Ecossistema (PR 156) na `main`, a landing passou a usar os ícones dele. Typecheck, 251 testes, build e `landing-flow` passaram na versão juntada, e o bloco foi conferido em 1280 e 390 px (PM).
