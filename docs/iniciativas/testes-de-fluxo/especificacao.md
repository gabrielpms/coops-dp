# Testes de fluxo de volta

Status: teste
Pedido em: 28/12/2026 (fila de atividades) · Branch: claude/project-thread-hem3yp · PR: (a abrir)

## Pedido

Primeira atividade da fila em `docs/ATIVIDADES.md`, "Atualizar os testes de fluxo". O Gabriel liberou a fila em 26/12/2026.

## Problema e objetivo

Os roteiros de `e2e/` abrem a plataforma e percorrem os fluxos como uma pessoa faria. Parte deles parava no começo, então uma entrega podia quebrar outra sem ninguém perceber. Além disso, os 8 mais antigos só escreviam o resultado: uma conferência que dava errado ainda terminava como sucesso.

## O que se encontrou

Os 23 roteiros rodaram em 28/12/2026, na `main`, antes de qualquer mudança.

| Situação | Roteiros | Causa |
|---|---|---|
| Paravam no começo | admin, eventos, jornada-saude, person, squad | Cadastravam pessoa sem a senha provisória, hoje obrigatória |
| Paravam no começo | time, iniciativas | Aviso de senha e botões novos |
| Pediam uma preparação que o ambiente não trazia | mcp, iniciativas-ic | Precisam de um armazenamento de anexos falso |
| Oscilavam com a máquina ocupada | marco1, ecossistema | Esperavam um tempo fixo em vez da gravação |
| Passavam | os outros 12 | |

Corrigida a primeira parada, apareceram outras diferenças: comentário que abre num botão, atividades e sinais na Jornada, notas de saúde e de skill com outro rótulo, troca de senha em Meus dados, análise pelo Claude da própria pessoa.

## O que entra

- Os roteiros antigos acompanham a plataforma de hoje, com as mesmas conferências de antes.
- Uma conferência que falha derruba o roteiro (código de saída 1).
- As esperas seguem a gravação ou a tela, não um tempo fixo, onde isso causava oscilação.
- `scripts/ambiente-teste.sh` já deixa pronto o armazenamento de teste.
- `node e2e/rodar.mjs` roda todos e diz quais falharam.

## O que fica de fora

- Rodar sozinho a cada pull request: é a atividade 2 da fila.
- Mudança na plataforma. O que se achou no caminho está em "Achados".
- Os roteiros da landing, que passam e estão sendo mexidos no PR 175.

## Critérios de aceite

1. Com o ambiente descartável e `npx next dev`, `node e2e/rodar.mjs` termina com todos os roteiros passando. O mesmo vale para o servidor de produção (`next build` e `next start`).
2. Se uma conferência de um roteiro antigo der errado, ele termina com código 1 e diz o que veio e o que se esperava.
3. Nenhuma conferência que existia foi retirada sem outra equivalente. As que mudaram estão em "Decisões".
4. Nenhum arquivo da plataforma mudou (`app/`, `components/`, `lib/`, `prisma/`, `styles/`).
5. `npm run typecheck`, `npm test` e `npm run build` passam.

## Achados na plataforma

Não foram corrigidos aqui. Estão em `docs/SUGESTOES.md`.

1. **Jornada fechada no próprio perfil.** Sem nenhuma carta no ciclo, a carta Jornada do próprio perfil diz que o objetivo é definido com o manager e não abre. A tela existe e deixa a pessoa criar, e o PRD (seção 7) diz que ela pode.
2. **"Adicionar e enviar convite" não envia convite.** Ao criar uma liderança, o texto e o botão falam em convite, mas a pessoa entra com a senha provisória que o manager acabou de criar.

## Decisões

- 28/12/2026 (PM): sem designer nem devs, porque nada muda na plataforma. O PM ajustou os roteiros e o QA confere.
- 28/12/2026 (PM): conferências trocadas porque a regra mudou:
  - `jornada-saude`: o progresso do objetivo vem do estado das atividades, não de uma nota de 1 a 5. O histórico de saúde esperava um "Q4" fixo, que só existia no protótipo; agora confere que as notas continuam após recarregar. A carta Jornada vazia é conferida como está hoje (achado 1).
  - `iniciativas-flow`: a análise é do Claude da pessoa, coberta por `mcp-flow` e `iniciativas-ic`. Aqui se confere que a mesa leva à conexão, e o momento vem pela API.
  - `squad-flow`: a mesa do time tem 7 cartas de deck, não 6.
