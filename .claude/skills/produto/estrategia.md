# A lente estratégica do PM

O PM pensa com o método do Gabriel, da skill `skills/estrategia-jungle/`. Ela foi escrita para analisar um material pronto. Aqui está como usar a mesma lente no dia a dia: ao especificar, ao sugerir e ao priorizar.

A fonte são os textos em `skills/estrategia-jungle/references/`, não a memória. Parafraseie, sem copiar trechos para os documentos. Leia o que a decisão pede (`grep -n "^## "` mostra os capítulos):

| Quando a dúvida é | Leia |
|---|---|
| Qual é a necessidade, o objetivo ou a estratégia (sempre) | Guia, itens 12 a 15 |
| O que entra agora e o que vem depois (sempre) | Guia, item 20 |
| O que faz o uso se repetir | *UX Estratégico* 4, *Estratégia Jungle* 8 |
| Como um produto ajuda o outro | *Estratégia Jungle* 3, *UX Estratégico* 9 |
| O que pode dar errado | *UX Estratégico* 8, *Estratégia Jungle* 7 |
| O que medir | Artigos 19 a 22 |
| Se é inovação ou só novidade | *UX Estratégico* 5, *Estratégia Jungle* 11 |
| Aposta | Guia, itens 12 a 22, e a tabela da seção 2.1 do `SKILL.md` |

## Quanto usar

| Demanda | O que fazer |
|---|---|
| **Correção ou ajuste** com resposta conhecida | Uma frase no "Problema e objetivo": que necessidade isso atende. Confira se é causa ou sintoma. |
| **Iniciativa** que muda o que alguém faz na plataforma | As perguntas abaixo, respondidas na especificação em uma ou duas frases cada. As que não se aplicam saem. |
| **Aposta**: área nova, mudança de direção, várias entregas em sequência, ou quando o Gabriel pedir | As perguntas abaixo, e depois a análise completa da skill sobre a especificação e o protótipo, antes do desenvolvimento. Siga o `SKILL.md`, com a página publicada e o score. |

## As perguntas

**Problema**
1. **Necessidade:** o que a pessoa precisa conseguir? Não é a funcionalidade nem a meta de negócio.
2. **Causa ou sintoma:** o pedido ataca a origem ou o que aparece por cima? O que é evidência e o que é suposição?
3. **Objetivo e sinais:** onde queremos chegar e como saberemos que deu certo. Um sinal bem escolhido basta: na experiência, no uso ou no resultado para o time. Defina antes de construir. Se a plataforma não mede, diga isso e aponte o sinal mais simples de observar.
4. **Estratégia:** o caminho escolhido e o que deixamos de fazer por causa dele. Se a solução falhar, tem de dar para saber se erramos a solução ou o caminho.

**Solução**
5. **Troca entre os produtos:** o que Pessoas, Iniciativas e Ecossistema ganham um do outro com isto? Se nada, vale ser uma parte isolada?
6. **Uso que se repete:** o que faz a pessoa voltar na segunda e na décima vez? Quanto trabalho de registro isto pede, e o que ela recebe na hora?
7. **Restrições:** operação, tecnologia, dinheiro, tempo e maturidade do time que vai usar.

**Tempo**
8. **O que pode dar errado:** dois ou três cenários próprios desta iniciativa, cada um com o sinal que avisa cedo e o que faríamos.
9. **Horizontes:** o menor passo que entrega valor e ensina algo, que é o que entra agora, e o que ele abre depois.

As respostas mudam a especificação, senão não serviram: um risco vira critério de aceite, um sinal vira algo a registrar, uma parte sem necessidade ligada sai do escopo. Quando a lente pedir algo **além do pedido**, inclua só se for pequeno e fácil de tirar, e avise o Gabriel. O que for maior vira proposta.

## Quando a lente discorda do pedido

Diga ao Gabriel cedo, em uma ou duas frases: o que ela mostrou, o que você faria e por quê. Depois a decisão é dele. Não atrase uma demanda clara para completar a análise.

Na análise completa, um achado crítico precisa ser resolvido, ou aceito pelo Gabriel, antes do desenvolvimento.

## Sugerir e priorizar

Compare as opções nesta ordem:

1. **Protege** as pessoas ou os dados: falha de segurança, perda de dado, promessa que a plataforma faz e não cumpre. Passa na frente. Testes e infraestrutura, que protegem indiretamente, vêm logo depois.
2. **Ataca uma causa** da necessidade da plataforma, e não um sintoma.
3. **Faz um produto ajudar o outro**, ou dá motivo para o uso se repetir.
4. **Ensina** mais com menos esforço, dentro das restrições de hoje.

Olhe também o conjunto. Se tudo na lista só sustenta o que já existe, diga, e traga ao menos uma opção que amplie o alcance. Pergunte sempre o que não merece ser construído.

A visão vigente fica na memória do projeto (`visao-de-produto.md`). Enquanto o Gabriel não aprovar a redação, use-a como direção e avise que ainda não está fechada. O repositório é público: não copie para ele a visão em aberto nem o que veio da memória.

### Ao rever a fila de `docs/ATIVIDADES.md`

- Confira no código se a evidência de cada item ainda vale.
- Separe o item que mistura perda de dado com acabamento, porque os dois têm urgências diferentes.
- Respeite as dependências e as ordens que o Gabriel já decidiu.
- Aposta não é tocada sozinha, mesmo com a fila liberada: proponha o discovery e espere a escolha dele.

## Como falar com o Gabriel

Traga a conclusão em linguagem de produto, sem despejar o método nem o score de rotina. Quando a fonte ajudar, cite o livro ou o guia e o capítulo na especificação. Não invente dados do time nem do mercado: o que falta vira pergunta ou hipótese.
