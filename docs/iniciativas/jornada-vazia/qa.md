# QA: Abrir a Jornada pelo próprio perfil

## Rodada 1 · 29/12/2026 · APROVADO

Base: `npm run typecheck` e `npx next build` sem erros; `npm test` com 471 testes passando. Conferido no servidor de produção (`next start`) com o banco descartável. O roteiro novo, `e2e/jornada-vazia.mjs`, terminou com 44 conferências certas e sem erros no console.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Dois ICs, em 390 e 1280 px: título, texto novo e botão; sem "Vem do seu manager" |
| 2 | Passou | O botão abre a própria Jornada. Objetivo criado pela tela; a pilha aparece com ele ao voltar e depois de recarregar. Objetivo em branco não passa, erro 500 avisa e mantém o deck, clique duplo cria uma carta só |
| 3 | Passou | O mesmo percurso com a manager no próprio perfil, em 1280 px |
| 4 | Passou | Texto e botão de antes; o botão abre a Jornada da pessoa, com "Montar a jornada do ciclo" |
| 5 | Passou | Com duas cartas do ciclo anterior: "2 cartas ficaram do Q3 2026" e "Decidir o que continua", para o IC e para a manager. O botão leva ao aviso, e o aviso abre a escolha |
| 6 | Passou | Outro IC volta ao hub ao abrir o perfil ou a Jornada. Na API, criar carta para outra pessoa dá 403 para IC, 404 para alguém de outro projeto e 401 sem sessão; nada foi gravado |
| 7 | Passou | 390 px sem rolagem lateral, com a carta vazia e com a pilha. Botão com 44 px. Tab chega a ele com foco visível, e Enter abre a Jornada |

O banco guarda quem criou a carta (`createdById`), a medida de sucesso da especificação.

### Problemas

Nenhum.

### Fidelidade

Imagens conferidas em 390 e 1280 px: a carta tem o mesmo formato, espaço e botão dos outros decks vazios.

### Diff

Sem mudança fora do escopo, sem mudança na API nem em `prisma/schema.prisma`. A trava saiu inteira do componente. O caminho corrigido em `docs/DE-PARA.md` está certo.

### Regressão

Passaram `jornada-saude`, `virada-ciclo`, `person-flow` e `novidades`, este sozinho.

### Não testado

- Leitor de tela real e navegadores além do Chromium.
- Os outros roteiros de `e2e/`: a mudança só toca a carta vazia do perfil.
