# Exploração de interface: o que mudou desde a última conversa

Telas navegáveis: [opcoes.html](opcoes.html). Feita em 01/01/2027, pelo designer, depois dos comentários do Gabriel sobre posição e nível e sobre sugestões de conteúdo.

**Recomendação: A, a etiqueta da conversa no hero.** À vista: "Conversa há 56 dias" e um ícone por tipo de novidade. Ao tocar: uma lista do mais novo ao mais antigo, com a última conversa marcada no ponto em que aconteceu. Acima dela, o que mudou; abaixo, o resto dos 12 meses. Para a própria pessoa, a etiqueta é "Meu ano".

Três pontos é o melhor. As notas são julgamento do designer sobre o código e os rascunhos, não teste com usuários.

| Direção | Encontra sem procurar | Tempo até a resposta | Altura e ruído | Reúso | Celular | Saúde na tela compartilhada | Esforço |
|---|---|---|---|---|---|---|---|
| **A · Etiqueta da conversa** | ●●● | ●●● | ●●○ | ●●● | ●●● | ●●● | ●●○ |
| **B · Tempo de casa abre o ano** | ●○○ | ●●○ | ●●● | ●●● | ●●○ | ●●○ | ●●● |
| **C · Tudo na lista de Registros** | ●●○ | ●○○ | ●●● | ●●● | ●●○ | ●●● | ●●○ |
| Frase no hero | ●●● | ●●● | ●○○ | ●●○ | ●○○ | ●●○ | ●●● |
| Marcas em cada deck | ●●○ | ●○○ | ●●○ | ●●● | ●○○ | ●○○ | ●●● |
| Abertura do check-in | ●●○ | ●○○ | ●●● | ●●○ | ●●● | ●●● | ●●○ |
| Hint na carta em Time | ●●○ | ●●○ | ●●● | ●●● | ●●○ | ●●○ | ●●○ |
| Histórico de ciclos vira o ano | ●○○ | ●○○ | ●●● | ●●● | ●●○ | ●●○ | ●●● |
| Seção própria (construída) | ●●○ | ●●○ | ●○○ | ●●● | ●○○ | ●○○ | ●●● |

**Situações em A**

- **Nada novo:** só os dias, sem ícones. A lista diz "Nada novo em power ups, estudos e promoções desde a conversa."
- **Nunca conversaram:** o manager lê "Nenhuma conversa ainda"; a pessoa, "Meu ano".
- **Nada registrado:** a pessoa não vê a etiqueta; o manager vê, com o caminho para o primeiro registro.
- **Saúde:** nunca muda a etiqueta, nem para a liderança. Na lista, só para quem pode ver, com cadeado e sem a nota. Para os outros, nenhum texto muda.
- **Informação a mais:** quantos combinados da última conversa seguem em aberto (`lib/checkin.ts` já sabe).

**O que derrubaria A**

- Check-ins pouco registrados: "Conversa há 200 dias" vira cobrança errada. É o maior risco.
- Managers que se preparam em Time, sem abrir o perfil: o hint na carta passa na frente.
- Hero pesado com a etiqueta de nível: a conversa passa para a etiqueta de tempo de casa, como em B. Em 390 px, A leva as etiquetas de três para quatro linhas (124 para 168 px).

**O que se perde:** a faixa mostrava o ritmo do ano e os meses vazios; a lista não mostra.

**Aproveita do que está construído:** as datas de conclusão no banco, `lib/yearLine.ts`, `lib/yearLineData.ts`, as regras de sigilo, os testes e os dados baixados. Saem a faixa e o CSS dela (`YearLine.tsx`, `year-line.css`). Falta trazer a data da última conversa também quando ela tem mais de 12 meses, e os combinados em aberto.

**Próximo passo, não agora:** a mesma lista na abertura do check-in, junto dos combinados.
