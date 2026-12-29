# Iniciativas 100% operacional

Status: pronto para merge
Pedido em: 28/12/2026 · Branch: claude/project-thread-qboo8t · PR: https://github.com/gabrielpms/coops-dp/pull/182

## Pedido

"Peca pros devs deixarem a parte de iniciativas operacional 100%" (Gabriel, 28/12/2026), depois do teste do QA. A primeira entrega, com os textos que se perdiam e a trava da encerrada, está em [textos-e-trava-iniciativas](../textos-e-trava-iniciativas/especificacao.md). Esta especificação cobre o resto do que o QA achou.

## Problema e objetivo

Quem conduz uma iniciativa precisa que a tela cumpra o que diz: o arquivo aceito é lido, o que vai para a mesa aparece nela, e o que está em Integrações serve para algo. **Sinal:** o QA refaz o teste de ponta a ponta e não sobra achado aberto. A plataforma não mede isso.

## Entrega A · A mesa cumpre o que promete

### A1. Arquivos que o Claude lê

- O Claude lê, pelo conector: imagem e PDF de até 3 MB, e texto (`text/plain`, `text/csv`, `text/markdown`, os que `ALLOWED_MIME` já aceita). Texto chega como texto, até 100 mil caracteres, com aviso no próprio conteúdo quando for cortado.
- Imagem (PNG, JPEG, WebP) acima de 3 MB é reduzida no navegador antes do envio, até caber, sem passar de 3 MB e com lado maior de pelo menos 1.600 px. Se não couber ou falhar, o original é enviado e fica marcado como não lido.
- O Claude reduz toda imagem a no máximo 2.576 px no lado maior e recusa lado acima de 8.000 px, ou menos quando o pedido tem mais de 20 imagens ([limites](https://platform.claude.com/docs/en/build-with-claude/vision)). Por isso, nenhuma imagem enviada pela mesa passa de 2.500 px no lado maior. Captura mais comprida do que isso, e com o lado maior de pelo menos o dobro do menor, é dividida no navegador em partes de até 2.500 px, com 120 px repetidos, em no máximo 8 partes, com nomes como "tela (1 de 5).jpg". As demais só diminuem.
- Tela do Figma também é pedida com no máximo 2.500 px no lado maior. Quando é comprida (mais que o dobro do menor lado) e precisou diminuir, a importação avisa quais são e orienta a exportar do Figma e anexar pela mesa, que divide.
- O Claude lê até 20 arquivos por análise, com as telas primeiro. O painel conta os que passam disso.
- Tela do Figma acima de 3 MB em PNG é pedida de novo em JPG.
- PowerPoint, Word, Excel, vídeo, e PDF ou imagem acima de 3 MB continuam aceitos como material do time, marcados com "O CLAUDE NÃO LÊ" e o motivo, com a saída: exportar em PDF, ou dividir o PDF.
- A mesa diz isso antes de escolher o arquivo. O painel "Analisar com o seu Claude" diz quantos arquivos ficam de fora, antes de copiar o pedido.
- Heurística e métricas só são pedidas quando há ao menos uma tela que o Claude consegue abrir. O briefing diz quais arquivos não foram lidos.

### A2. O que vai para a mesa aparece na mesa

- Seção "Caminhos escolhidos": cada carta com decisão "Para a mesa", com ferramenta, título, próximo passo e nota. Tocar abre o deck de resposta daquela ferramenta (`/momento?deck=<toolId>`).
- Seção "Entregas ligadas": as entregas do projeto ligadas à iniciativa que a pessoa pode ver (PRD §7): o manager vê todas, e o IC, só a própria. Entregas com o mesmo título e status viram uma carta só, com o nome de cada pessoa, que leva às Entregas dela. Impacto, papel e links ficam no perfil.
- Seções vazias não aparecem. Na encerrada, aparecem só para leitura.

### A3. A análise roda no Claude de cada pessoa

- Integrações deixa de apresentar a chave da Anthropic como motor. O texto explica: cada pessoa conecta o próprio Claude, e quem é dono liga ou desliga as frentes.
- As 4 skills continuam com ligar e desligar, que vale para o conector. Somem "Enviar as 4 skills", o estado de envio e "Testar conexão".
- Quem já cadastrou uma chave vê a carta dela com "Não é mais usada nas análises" e pode removê-la. Quem não tem não vê a carta.
- As rotas e o motor pela chave ficam no código, sem tela.

### Critérios de aceite da Entrega A

1. TXT, CSV e MD anexados chegam ao cliente do conector com o conteúdo. Com mais de 100 mil caracteres, chegam cortados e avisados.
2. Uma imagem de 8 MB anexada pela mesa chega ao conector e abre, legível.
3. PPTX, DOCX, XLSX, vídeo e PDF de 5 MB aparecem marcados, com motivo e saída. O painel de análise conta os que ficam de fora.
4. Só com um PPTX, ou só com um PDF de 5 MB, o conector não pede heurística nem métricas, e o parecer diz por quê.
5. Tela do Figma acima de 3 MB (Figma simulado) vira JPG e abre no conector.
6. Caminhos enviados à mesa aparecem nela logo depois de "Ver na mesa da iniciativa", e somem se a decisão mudar.
7. Entrega ligada à iniciativa aparece na mesa, sem impacto, papel ou links na resposta da página. Entrega apagada ou de outro projeto não aparece.
8. Em Integrações, sem chave cadastrada, nada fala em cadastrar chave nem enviar skills. Com chave, dá para removê-la. Ligar e desligar frentes continua valendo no conector.
9. Aviso, ajuda e textos da plataforma não mandam mais cadastrar a chave da Anthropic.
10. Em 390 px, tudo sem rolagem lateral e com alvos de 44 px nos controles novos.

11. Uma captura de 1.440 × 12.000 vira partes em ordem, cada uma abrindo no conector com texto de 16 px legível, e a tela diz que dividiu.
12. O IC não recebe, nem na resposta da página, a entrega de outra pessoa. Três pessoas com a mesma entrega aparecem para o manager em uma carta com três nomes.
13. Com 22 telas na mesa, o painel diz que 2 de 22 arquivos ficam de fora, e são os mesmos do briefing.
14. Captura de 1.440 × 4.900 e de 1.440 × 12.000: o texto de 16 px segue legível depois de reduzir cada parte a 2.576 px no lado maior.

## Entrega B · Acabamento

Cada item traz o defeito do teste. Os itens valem para manager e IC.

| # | O que muda | Critério |
|---|---|---|
| B1 | Texto ou endereço longo sem espaços quebra dentro da carta, na conferência, na mesa e no parecer | Sem rolagem lateral em 390 e 1280 px com um link do Figma de 200 letras em qualquer campo |
| B2 | Deck de resposta por teclado: foco entra no deck, Tab não sai, Esc fecha e o foco volta. O mesmo Tab na carta aberta do parecer (`FocusCard`) | Só com o teclado, dá para abrir, decidir as três cartas e sair |
| B3 | Mensagens em português para 11 links, arquivo vazio, nome longo e link do Figma longo | Nenhuma mensagem em inglês nas rotas de iniciativas com entrada inválida |
| B4 | O parecer diz o motivo certo da frente que não rodou: desligada pelo manager ou sem telas | Frente desligada com tela anexada diz que foi desligada |
| B5 | Com todas as frentes desligadas, o painel de análise diz que está bloqueada e o que fazer, sem mandar copiar | O pedido não aparece |
| B6 | "Tirar da mesa" pede confirmação quando a carta tem arquivos, dizendo quantos serão apagados | Cancelar não muda nada |
| B7 | Fechar a folha não descarta o texto da carta de contexto nem a resposta de uma dúvida: ao reabrir, está lá. Vale também com erro e depois de recarregar | Salvar ou enviar limpa o rascunho |
| B8 | A data do parecer usa o mesmo fuso no servidor e no navegador | Sem erro de hidratação às 22h de Brasília |
| B9 | Duas pessoas jogando a mesma ferramenta ao mesmo tempo recebem o mesmo deck | Nenhum 500 em 10 pedidos simultâneos |
| B10 | A lista entregue ao Claude conta só anexos concluídos | Igual à mesa |
| B11 | "Uma pergunta por carta." só nos decks de perguntas. Página não encontrada em português, com caminho de volta | Não aparece na mesa nem na conversa |
| B12 | O texto não passa por cima do título fixo da carta aberta (sugestão 15), em todas as cartas da plataforma | Rolar uma carta longa em 390 e 1280 px |
| B13 | Lista de iniciativas com o banner compartilhado e as cartas do protótipo (atividade 11) | Igual às vizinhas; filtros e "Aberta por" continuam. A carta mostra o número de contextos, contado como na mesa |

| B14 | Restos do QA da entrega 1: notas não salvas são apagadas do navegador ao sair da conta; na conferência, a encerrada mostra "Ir para a mesa", onde dá para reabrir; a carta com "Ver tudo" aberto não inclina no hover | Como descrito, em 390 e 1280 px |
| B15 | Importação do Figma já em andamento quando alguém finaliza não grava mais telas | Finalizar no meio da importação: nenhuma tela nova, e a resposta é o 409 da encerrada |

Já entregue antes: cartas do deck revisado voltam a abrir. O aprendizado apagado ao reabrir é da iniciativa "Fechar o ciclo".

## O que fica de fora

- Ler PowerPoint, Word e Excel: exige converter o arquivo no servidor. O PDF resolve hoje.
- Participantes, comentários e registro no perfil: "Fechar o ciclo".
- Editar e excluir uma iniciativa, e avisar que o parecer ficou velho: são funcionalidades novas, propostas ao Gabriel em `docs/SUGESTOES.md`.

## Riscos

| O que pode dar errado | Sinal | O que faríamos |
|---|---|---|
| Reduzir a imagem apaga detalhe que a heurística precisava | O parecer reclama de texto ilegível | Subir o tamanho mínimo |

## Contrato da Entrega A

- `lib/material.ts`, puro, usado por tela, conector e briefing: `CLAUDE_MAX_BYTES = 3 * 1024 * 1024` e `claudeReads(mime: string, size: number): { ok: true } | { ok: false; reason: 'TIPO' | 'TAMANHO' }`. Texto sempre `ok`. A tela nunca importa `lib/storage` nem `lib/agent/*` com código de servidor.
- `RunInput.attachments` não muda de formato. `hasScreens` passa a considerar o que o conector lê quando a análise é do conector; no motor pela chave, segue como hoje.
- `mesa/page.tsx` passa a `MesaClient`: `attachments` com `mime` a mais; `paths: { toolId: string; tool: string; id: string; title: string; nextStep: string; note: string }[]`; `deliveries: { id: string; title: string; status: string; personId: string; person: string }[]`, só com as que quem está vendo pode abrir.
- `momento/page.tsx` aceita `?deck=<toolId>` e passa `initialDeck: string | null` a `MomentoClient` (só se o deck existe).
- Sem mudança no banco.

**Divisão.** Back-end: `lib/`, `app/api/`, os `page.tsx`, `tests/`. Front-end: clientes, componentes, estilos. As duas seções novas da mesa ficam em `components/initiative/MesaLigacoes.tsx`, para não cruzar com "Fechar o ciclo", que também muda `MesaClient.tsx`.

## Decisões

- 29/12/2026 (PM): "100%" é tudo o que o QA achou, entregue em partes, e um novo teste de ponta a ponta no fim.
- 29/12/2026 (Gabriel): análise só pelo Claude de cada pessoa. A chave da Anthropic sai de Integrações.
- 29/12/2026 (PM): os caminhos escolhidos aparecem na mesa, mas não vão ao Claude. São modelos prontos com "[CONFIRMAR]", e entrariam no parecer como se fossem fatos.
- 29/12/2026 (PM): foto grande e tela 5K são reduzidas, não divididas: em faixas, perderiam o sentido.
- 29/12/2026 (PM): entregas ligadas só para quem pode ver o perfil. "Fechar o ciclo" já mostra quem participou e cria uma entrega por pessoa: a lista repetiria o mesmo nome.
- 29/12/2026 (PM): rascunhos de carta e de dúvida ficam no servidor, por conta, como os dos outros decks.
- 29/12/2026 (PM): Office continua aceito, porque também é material do time.
