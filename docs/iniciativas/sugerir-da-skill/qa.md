# QA · Sugerir conteúdo a partir da skill

## Rodada 1 · 01/01/2027 · APROVADO

Demanda inteira (`git diff origin/main`), com build de produção e banco descartável. Roteiro novo: `e2e/sugerir-da-skill.mjs`.

**Base:** typecheck, 921 testes de unidade e build passaram. **Regressão:** passaram sugerir-conteudo, person-flow, renomear-skill, toque-no-celular, dados-da-pessoa, novidades, sinais-no-time e aviso-saude. "+ três vezes, seguidas" passou na única rodada do `sugerir-conteudo`, então a falha anterior não se repetiu e não foi comparada com a main.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Quando o convite aparece | passou | Notas 1 a 5, sem nota, nota só da pessoa, contagem com nota 4 e 5 |
| 2. Na hora, sem mover nada | passou | Posição das cartas em 1280 e 390 px; nota dada e retirada rápido; nota que falha, nos dois sentidos e com a folha aberta |
| 3. Qualquer nota, na skill aberta | passou | Nota 5 e sem nota |
| 4. Nasce ligada à skill | passou | Pelo convite e pela skill aberta, conferido na tela e no banco |
| 5. Continua em Skills | passou | Foco na pílula com a atualização atrasada em 1,5 s; aviso de 6 s; recarregar; sugerir outra |
| 6. Chega como as outras | passou | Novidade, tag, skill, "Pôr na fila" e contagem de estudos |
| 7. À espera não é estudo | passou | Sem resposta, aceita, recusada e retirada, vistas por dois managers |
| 8. Rascunho por skill | passou | Duas skills, duas pessoas e Brain gym; enviar apaga só o enviado, nos dois caminhos |
| 9. Erros | passou | Título vazio, link inválido, erro 500, navegador sem conexão e clique duplo |
| 10. Permissões | passou | Tela, HTML, dados de navegação (RSC) e API. Um IC que abre a página de outra pessoa volta ao hub e não recebe títulos |
| 11. Sem dropdown | passou | Carta em foco e folha, uma camada por vez, sem mover a página |
| 12. Telas e acesso | passou | Cartas de 250 a 390 px, 44 px, 11 px, só teclado, movimento reduzido e árvore de acessibilidade: aviso lido uma vez, em `status` |
| 13. Dados e exclusão | passou | Exportação em JSON e para ler; exclusão da conta da pessoa |

**Design:** capturas em 1280 e 390 px conferidas com a seção "Design". **Diff:** sem mudança no banco nem fora do escopo.

### Problemas

- **Detalhe, anterior a esta entrega (`dev-frontend`):** o botão Voltar do navegador reabre a tela com os rascunhos de quando ela foi carregada. Passos: abrir a sugestão, escrever, fechar, ir ao perfil por "Voltar para Ana", usar o Voltar do navegador e reabrir. Esperado: o rascunho. Obtido: deck vazio, e escrever de novo substitui o que estava salvo. Recarregar ou entrar pelo link recupera. Acontece igual na sugestão pelo Brain gym, em código que esta entrega não muda.

### Não testado

- Leitor de tela real: só a árvore de acessibilidade do Chromium.
- Safari, Firefox e celular físico: só Chromium, com toque simulado.
- Os demais roteiros de `e2e/`: rodam no pull request.
