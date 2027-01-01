# QA: aprendizado da iniciativa no Ecossistema

## Rodada 1 · 01/01/2027 · APROVADO

Commit a603417, em servidor de produção (porta 3400) e banco descartável.

**Base:** `next build` passou. Tipos e testes de unidade (958) são os do dev no mesmo código; não repeti.

**Regressão, 16 de 16:** iniciativas-flow, iniciativas-ic, iniciativas-arquivos-mesa e iniciativas-acabamento (com o Figma simulado), iniciativas-textos-trava, editar-excluir-iniciativa, editar-excluir-bordas, fechar-o-ciclo, ecossistema-flow, decidir-em-conjunto, iniciativa-como-entrega, iniciativa-como-entrega-telas, toque-no-celular, novidades, mcp-flow e conversa-na-lista. Esta última, que falhava em `next dev`, passa em produção.

Verificado pelo roteiro novo, `e2e/aprendizado-no-ecossistema.mjs`, e pelas imagens.

| Critério | Resultado | O que foi conferido |
|---|---|---|
| 1. Escolher, trocar, desmarcar | Passou | Ordem por nome, "Sem produto" por último, a ordem não muda ao tocar |
| 2. Projeto sem produtos | Passou | Criar, editar e finalizar sem a pergunta, inclusive nos resumos. Comparado à `main` pelo diff, não por imagem |
| 3. Ler ao criar | Passou | 0, 1, 2 e 3 aprendizados; texto, folha, rolagem e foco ficam como estavam |
| 4. Carta em Insights | Passou | Manager e IC; texto de quase 1000 letras inteiro; resultado; caminho até a mesa |
| 5. Sem aprendizado ou sem produto | Passou | Nada aparece; só espaços conta como vazio |
| 6. Destino ao finalizar | Passou | As frases da pergunta e o resumo "Insights de…"; os outros dois textos do resumo, só por leitura do código |
| 7. Mudar, reabrir, finalizar de novo, excluir | Passou | Uma carta só, no produto novo; as duas frases da exclusão, com Insights ligado e desligado |
| 8. Sem "Editar" | Passou | Manager e IC; a API também recusa editar, remover e criar carta do tipo Iniciativa |
| 9. Totais e "N novas" | Passou | Lista, produto, deck e filtro batem; "2 novas" soma carta comum e aprendizado e zera depois da visita |
| 10. Insights desligado | Passou | Sai do produto e dos totais; quem cria continua vendo |
| 11. Produto removido | Passou | Criar, editar e finalizar, com o deck aberto e em rascunho: volta à escolha, com mensagem e foco, sem perder texto. Ao editar e finalizar vale o produto já ligado. Mesa, "Confere", lista e Ecossistema sem erro |
| 12. Permissões | Passou | Criar, editar e finalizar com produto de outro projeto, removido ou inválido: 400 sem gravar. Pessoa de fora 404 (editar e finalizar), sem sessão 401 (editar), encerrada 409 |
| 13. Rascunhos e abas antigas | Passou | Rascunhos sem o campo nos três decks; salvar não desliga o produto |
| 14. Nada em drop down | Passou | Detalhe na carta em foco, por cima da folha |
| 15. 390 px e teclado | Passou | 12 produtos de 60 letras e texto de 1000: sem rolagem lateral, 44 px, 11 px, foco visível, setas |

**Duas pessoas ao mesmo tempo:** editar produto e problema juntos mantém os dois; de dois encerramentos, um vence inteiro e o outro recebe 409, com o texto ainda no deck.

**Esc:** na carta em foco fecha só ela, também com dois toques seguidos. A `BottomSheet` sozinha continua fechando em 9 folhas de Ecossistema, Time, mesa e perfil, na aberta a partir de uma carta em foco e com o foco fora de qualquer janela.

**Movimento reduzido:** a carta abre e fecha sem animação. **Console:** sem erros.

**Diff:** dentro do escopo; no banco, só uma coluna opcional, a relação e um índice. Finalizar e Insights comparados lado a lado com o protótipo em 1280 px: iguais. As outras telas, conferidas pela especificação e pelas imagens.

### Problemas

Nenhum bloqueia.

1. **Detalhe · PM decide, depois dev-backend:** o produto **já ligado** é removido com o deck de finalizar aberto, sem a pessoa trocar a escolha. Passo a passo: abrir "Finalizar iniciativa" em uma iniciativa ligada, escrever o aprendizado, ir ao resumo; outra pessoa remove o produto; finalizar. Esperado: a mensagem de produto removido. Obtido: finaliza (200) depois de o resumo prometer "Insights de {produto}", e o aprendizado fica só na mesa, sem aviso. Segue o contrato (campo ausente não muda a ligação) e nada se perde: reabrir e finalizar de novo resolve.
2. **Detalhe · PM ou designer:** ao editar ou finalizar, a mensagem "Esse produto não está mais no Ecossistema. Escolha outro ou siga sem produto." aparece com o produto anterior já marcado e não diz que ele voltou a valer.

### Não testado

- Leitor de tela de verdade, celular físico, Safari e Firefox: só Chromium.
- Virada real de ciclo; o ciclo foi visto só no atual.
- Esc nas folhas de administração e nas demais do perfil, que usam o mesmo componente.
- A bateria completa de e2e, que roda no GitHub.

### Depois do parecer

O problema 2 foi corrigido: com um produto já ligado, a mensagem diz "Continua valendo {produto}". O PM reescreveu as conferências no roteiro e rodou de novo, em produção, só a parte `removido`: 20 de 20. Os testes de unidade e os tipos também passaram. O problema 1 foi aceito (ver "Decisões" na especificação).
