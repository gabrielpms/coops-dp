# Coops

Plataforma para times de design (Next.js App Router, React, TypeScript, Prisma, PostgreSQL). O Gabriel é o dono do produto; fale com ele em português do Brasil.

## Time de agentes

Quando o Gabriel mandar uma **iniciativa, funcionalidade ou mudança na plataforma**, ou pedir sugestões de produto, use a skill `produto`: a sessão que fala com ele assume o papel de PM e aciona os outros agentes de `.claude/agents/` (`designer`, `dev-backend`, `dev-frontend`, `qa`) com a ferramenta Agent. O Gabriel pediu esse fluxo, então não precisa de nova autorização para acionar esses agentes.

Toda mudança que envolve tela passa pelo `designer` antes do desenvolvimento, mesmo em tela que já existe e com componentes prontos. Regra do Gabriel, sem exceção por tamanho: o que varia é a entrega dele.

Não use a skill quando você já é um desses agentes, quando é só uma pergunta, ou quando a sessão já está no meio de uma tarefa técnica com escopo definido.

## Regras do repositório

- Parta sempre de `origin/main` e abra o pull request para `main`. A branch padrão do GitHub pode estar atrasada.
- Merge na `main` é decisão do Gabriel. O build da Vercel roda `prisma db push` no banco.
- `docs/PRD-Coops.md` é a visão e as regras do produto. `docs/DE-PARA.md` mostra o que já foi construído. O README descreve só o Marco 1.
- `docs/referencia/*.dc.html` são os protótipos originais, fonte de verdade visual das telas que já existem.
- Cores, raios, fontes e espaços vêm de `styles/tokens.css`. Os testes de tokens barram valores escritos à mão.
- Nada abre em dropdown nem expande no lugar: detalhe abre na carta em foco (`OpenDetail` com `FocusCard`, ou `LongText`) e formulário, no `BottomSheet`. A regra está no PRD, seção 4.2, e em `/ds`, e um teste barra exceções.
- `skills/` (na raiz) é parte do produto: são as skills de análise que a Coops envia ao Claude. As do time de agentes ficam em `.claude/skills/`.
- Testes: `npm run typecheck`, `npm test` e `npm run build`. Para rodar a plataforma com um banco descartável: `source scripts/ambiente-teste.sh && npx next dev -p 3000`, e então `node e2e/<fluxo>.mjs`, um por vez. Para rodar todos, `npx next build && npx next start -p 3000` no lugar do `next dev`, e `node e2e/rodar.mjs`. O GitHub roda tudo isso em cada pull request para a `main` (`.github/workflows/testes.yml`).
