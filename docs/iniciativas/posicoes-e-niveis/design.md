# Coops · Administração · Posições e níveis

Módulo do **Administração do projeto** onde o líder (manager) do projeto:

1. cria **posições** (ex.: Product Designer, UX Researcher, UX Writer);
2. define os **níveis** de cada posição (ex.: Júnior, Pleno, Sênior) e a ordem deles;
3. escreve as **responsabilidades da atividade** (valem para todos os níveis) e as **responsabilidades de cada nível**.

Segue o Design System do Coops (fundo preto, acento lilás `#B7A6FF`, tudo é carta e deck, edição no deck de perguntas em bottom sheet).

> Especificação de design aprovada em 09/12/2026, trazida do canvas junto com o protótipo `docs/referencia/Coops21c-Admin-Posicoes.dc.html`. Onde ela divergir de `especificacao.md`, vale `especificacao.md`. As menções a `telas/`, `estilos.css`, `modelo-de-dados.ts` e `icone-posicoes.svg` são do pacote original; o CSS e o ícone estão no protótipo, e os textos de sugestão em `sugestoes.json`.

## 1. Onde fica

- **Caminho:** Administração → Projetos → (abrir um projeto) → aba **Posições e níveis · N**.
- **Ordem das abas do projeto:** Liderança · Posições e níveis · Habilidades · Dados do projeto.
- **Quem acessa:** só quem é manager do projeto. O IC não vê essa aba (no futuro, o IC vê o próprio nível no perfil).
- **Card do projeto na lista de projetos:** o rodapé passa a contar as posições, por exemplo "2 lideranças · 3 posições · 4 categorias de skill".

---

## 2. Tela da seção (`telas/01-secao-posicoes.png`)

### Banner do deck
É o mesmo componente das outras seções do admin.

| Elemento | Valor |
|---|---|
| Cor do banner | `#8FE3C8` (deck-agente / menta) |
| Tile do avatar | `#5FC4A4` |
| Ícone | Insígnia (escudo com 3 divisas) dentro da caixa clara de 116px. Ver `icone-posicoes.svg`. |
| Voltar | "← Todos os projetos" |
| Título | nome do projeto (ex.: "Nimbo Pay") |
| Texto | "As posições do time, os níveis de cada uma e o que cada nível entrega. As pessoas veem o seu nível e o próximo." |
| Ação | botão preto "+ Posição" |

### Abas do projeto
São pills: a ativa tem fundo `#F5F2EC` e texto preto, e as outras são transparentes com borda `#4A4858`. Altura mínima de 44px.

### Grade de cartas
`grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 28px`. Cada carta tem 340px de altura, raio de 22px, borda preta de 2px e fundo `#8FE3C8`.

| Parte da carta | Conteúdo |
|---|---|
| Canto superior esquerdo | ícone insígnia de 56px |
| Canto superior direito | número de níveis com 2 dígitos ("03", 44px/600), e embaixo "NÍVEIS" ou "NÍVEL" em mono 11px |
| Selo (opcional) | pill tracejada "1 NÍVEL SEM DESCRIÇÃO" ou "N NÍVEIS SEM DESCRIÇÃO", mono 10px. Aparece se algum nível estiver sem texto. |
| Kicker | "POSIÇÃO" em mono 11px, letter-spacing 0.08em |
| Título | nome da posição, 21px/600 |
| Rodapé | os níveis em ordem, ligados por " → " (ex.: "Júnior → Pleno → Sênior"), com linha preta de 1,5px em cima e no máximo 2 linhas |
| Hover | a carta sobe e inclina (`translateY(-10px) rotate(-1.5deg)`), e o ícone anima |
| Clique | abre a bottom sheet **direto no Resumo** da posição |

**Última carta:** "Nova posição", com contorno tracejado `#4A4858`, um "+" num círculo e o texto "Crie a posição, os níveis e o que cada nível entrega". Abre a bottom sheet na pergunta 1.

**Estado vazio** (nenhuma posição): só a carta "Nova posição", seguindo o padrão de estado vazio do DS.

---

## 3. Deck de perguntas (bottom sheet)

É o mesmo componente de wizard do admin: uma carta por vez, as próximas aparecem atrás e as respondidas saem pela esquerda. Embaixo ficam "Voltar", os pontos de progresso (clicáveis) e o botão lilás "Próxima" ou de concluir.

**Cabeçalho da sheet:**
- **Rótulo:** "POSIÇÃO · NOVA" ou "POSIÇÃO · EDITAR".
- **Título:** "Nova posição" ou o nome da posição.
- **Linha de apoio:** "Uma pergunta por carta."
- **Fechar:** botão X de 44px. Clicar fora também fecha. Só uma sheet fica aberta por vez.

**Cartas:** fundo `#8FE3C8`, raio de 26px e altura do deck de 520px. O rótulo no topo de cada carta é "PERGUNTA N DE 4" (ou "RESUMO") e, à direita, a tag da sheet.

### Pergunta 1 · Qual é a posição? (`02`)
- **Apoio:** "O nome da atividade, sem o nível. Ex.: Product Designer, e não Product Designer Sênior."
- **Campo de texto:** placeholder "Ex.: Product Designer".
- **Sugestões** (chips de seleção única): Product Designer, UX Researcher, UX Writer, Content Designer, Design Ops, Design Lead. Tocar numa sugestão preenche o nome e, se a pergunta 2 estiver vazia, preenche também as responsabilidades sugeridas.
- **Erro** (sem nome ao avançar): "Escreva o nome da posição para seguir."

### Pergunta 2 · O que essa posição faz? (`03`)
- **Apoio:** "As responsabilidades da atividade, que valem para todos os níveis. Uma por linha."
- **Campo:** textarea de pelo menos 180px, redimensionável na vertical. É opcional.
- **"Usar sugestão":** botão tracejado com ícone de brilho que preenche um texto sugerido para a posição.

### Pergunta 3 · Quais níveis existem? (`04`)
- **Apoio:** "Toque para ligar ou desligar. A ordem da escada vai do primeiro nível para o mais alto."
- **Chips liga/desliga:** Estágio, Júnior, Pleno, Sênior, Especialista, Principal (`aria-pressed`).
  - Ao ligar um nível sugerido, ele entra na **posição canônica** dessa ordem.
  - Ao desligar, ele sai da escada junto com a descrição.
- **Outro nível:** campo + botão "Adicionar" (ex.: "Staff"). O nível entra no fim da escada e não pode repetir o nome (comparação sem diferenciar maiúsculas).
- **Escada:** "ESCADA · N NÍVEIS".
  - É uma lista ordenada, e cada linha tem o número (01, 02…), o nome e os botões ↑ subir, ↓ descer e × remover.
  - Cada linha tem um recuo crescente (12px por degrau, no máximo 36px) para parecer uma escada.
- **Erro** (nenhum nível ao avançar): "Escolha pelo menos um nível para seguir."
- **Padrão** de uma posição nova: Júnior, Pleno, Sênior.

### Pergunta 4 · O que cada nível entrega? (`05`)
- **Apoio:** "Escolha o nível e descreva o que muda em relação ao anterior: autonomia, escopo e influência."
- **Pills, uma por nível** (`role="tab"`):
  - a ativa tem fundo preto;
  - cada uma tem um ponto: cheio se o nível já tem descrição, vazio se não tem.
- **"NÍVEL ANTERIOR · X":** caixa tracejada com a descrição do nível anterior, como referência. Não aparece no primeiro nível.
- **Campo:** rótulo "Responsabilidades de {nível}" e textarea de pelo menos 150px. É opcional.
- **Troca de nível:** o texto digitado é guardado antes de trocar de pill.
- **"Usar sugestão":** preenche com o texto sugerido para o nível (ver `dados-exemplo.json → sugestoesNivel`).

### Resumo · Confere a posição? (`06`, `07`)
- **Texto de apoio:**
  - se faltar descrição: "N nível(is) ainda está(ão) sem descrição. Dá para salvar e completar depois.";
  - se estiver tudo descrito: "As pessoas veem a descrição do seu nível e do próximo, para saber o que falta para crescer."
- **Caixa papel** (`#F5F2EC`): "POSIÇÃO · N NÍVEIS", o nome (24px/800) e as responsabilidades da atividade (com as quebras de linha).
- **Lista dos níveis:** "01 · JÚNIOR" e a descrição.
  - O nível com descrição tem fundo papel, borda sólida e o link "Editar".
  - O nível sem descrição tem fundo transparente, borda **tracejada**, o texto "Sem descrição ainda. O time vê só o nome do nível." e o link "Descrever".
  - "Editar" e "Descrever" levam para a pergunta 4 já com esse nível selecionado.
- **Botão final:** "Criar posição" ou, na edição, "Salvar posição".
- **Na edição:** link "Remover esta posição".

---

## 4. Regras

1. **Nome obrigatório.** Não dá para passar da pergunta 1 sem nome.
2. **Pelo menos 1 nível.** Não dá para passar da pergunta 3 sem nível.
3. **Descrições são opcionais.** Dá para salvar com níveis sem descrição. A carta mostra o selo tracejado até completar.
4. **Nome de nível único** dentro da posição, comparado sem diferenciar maiúsculas.
5. **A ordem dos níveis é a ordem de carreira:** índice 0 é o primeiro nível e o último é o mais alto. Os níveis sugeridos entram na ordem canônica; os personalizados entram no fim e podem ser reordenados.
6. **Escopo por projeto.** Cada projeto tem as próprias posições.
7. **Clicar numa carta abre no Resumo,** para leitura. Os pontos de progresso permitem pular para qualquer pergunta, mas sempre validando as regras 1 e 2.
8. **Remover uma posição:**
   - pede confirmação no backend se houver pessoas vinculadas a ela;
   - no protótipo a remoção é direta;
   - pessoas vinculadas ficam sem posição até o líder escolher outra.
9. **Uso futuro:** cada pessoa do projeto terá `posicaoId` e `nivelId`. O perfil mostra a descrição do nível atual e a do próximo ("o que falta para crescer").
10. **Persistência:** tudo o que for cadastrado persiste no backend. Nada fica só no estado da tela.

---

## 5. Modelo de dados

Ver `modelo-de-dados.ts`. Resumo:

```ts
Posicao { id, projetoId, nome, responsabilidades, niveis: Nivel[], criadoEm, atualizadoEm }
Nivel   { id, nome, ordem, responsabilidades }   // ordem 0 = primeiro nível
```

**API sugerida:**
- `GET    /projetos/:id/posicoes`
- `POST   /projetos/:id/posicoes` (corpo: `{ nome, responsabilidades, niveis: [{ nome, responsabilidades }] }`, na ordem)
- `PUT    /projetos/:id/posicoes/:posicaoId` (substitui os níveis mantendo os `id` existentes por nome, para não quebrar o vínculo das pessoas)
- `DELETE /projetos/:id/posicoes/:posicaoId`

---

## 6. Ícone e movimento

| Item | Detalhe |
|---|---|
| Ícone | Insígnia: escudo preenchido com a cor do deck e 3 divisas (traço de 3px). Grid 64, contorno preto de 2px. |
| Hover no ícone | o escudo inclina −6° e sobe 2px (450ms, spring `cubic-bezier(.34,1.56,.64,1)`). As divisas sobem uma de cada vez, de baixo para cima (`adRank` 1,5s, atrasos 0 / .15s / .30s). |
| Carta | sobe e inclina no hover. Ao clicar, "puxa" (`coopsPull` .55s). |
| Sheet | entra em 560ms `cubic-bezier(.22,1,.36,1)`. A carta respondida sai para a esquerda em 520ms `cubic-bezier(.65,0,.25,1)`. |
| Escada e botões pequenos | sobem 2px no hover e encolhem para 0,94 ao clicar. |
| Reduced motion | sem animação, com a mesma funcionalidade. |

Classes e keyframes estão em `estilos.css`.

---

## 7. Acessibilidade
- **Campos:** todos têm `<label>`. Os erros usam `role="alert"`.
- **Botões:**
  - os chips de nível usam `aria-pressed`;
  - as sugestões de nome usam `role="radio"` com `aria-checked`;
  - as pills de nível usam `role="tab"` com `aria-selected`.
- **Escada:** é um `<ol>`. Os botões ↑ ↓ × têm `aria-label` ("Subir Pleno", "Descer Pleno", "Remover Pleno").
- **Bottom sheet:**
  - usa `role="dialog"` e `aria-modal="true"`;
  - Esc e clique fora fecham;
  - o foco fica dentro da sheet e volta para quem a abriu.
- **Toque e foco:** alvos de pelo menos 36px (44px nas ações principais). O foco visível é um contorno preto de 3px sobre a carta clara.
- **Contraste:** o texto preto sobre o menta `#8FE3C8` dá cerca de 12:1.

---

## 8. Critérios de aceite
1. A aba "Posições e níveis · N" aparece no projeto e o número bate com o total de posições.
2. "+ Posição" e a carta "Nova posição" abrem o deck na pergunta 1, com Júnior, Pleno e Sênior já ligados.
3. Não dá para avançar sem nome nem sem nível, e as mensagens de erro aparecem.
4. Ligar um nível sugerido coloca ele na ordem certa. Subir e descer reordena, e remover tira.
5. Na pergunta 4, trocar de nível não perde o texto digitado, e o ponto da pill fica cheio quando o nível tem descrição.
6. O resumo mostra os níveis sem descrição tracejados, e "Descrever" abre a pergunta 4 já no nível certo.
7. Salvar cria ou atualiza a carta. O número de níveis, a sequência no rodapé e o selo "sem descrição" refletem o que foi salvo.
8. Clicar numa carta abre o resumo da posição. "Remover esta posição" tira a carta.
9. Recarregar a página mantém tudo (persistência).
10. Funciona em 390px de largura, sem rolagem horizontal, e com reduced motion.
