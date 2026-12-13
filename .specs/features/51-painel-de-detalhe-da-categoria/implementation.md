# Implementação — #51 Painel de detalhe da categoria

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-12-13 · **Branch:** `feat/51-painel-de-detalhe-da-categoria` (nada commitado)
- **Feito:** T01 a T07 (agrupamento dos destinos, rota `GET /categories/:id/detail`, `formatPercent` em `shared`, cálculos e textos, query e hook do hover, painel completo e docs).
- **Falta:** só a verificação no navegador, que é do dev: CA16 (celular), CA17 (fidelidade ao artboard), a parte manual do CA10 (soma do extrato contra o painel) e a parte visual do CA19 (posição do cartão e toque). Não há trabalho de código pendente.
- **Próximo passo:** o dev segue o roteiro de "Como testar" e confirma os ⚠️; depois commit. O bloco de regras entra com a T29 (#29).

## O que foi implementado

### Banco

Nada: sem migration nem mudança em `schema.prisma`.

### API

- `categories.places.ts`: `normalizeDescription` (NFD sem acentos, minúsculas, espaços colapsados) e `groupPlaces` (soma sem sinal, quantidade, data e texto da transação mais recente; ordem por total, quantidade e nome; até 5).
- `categories.detail.ts`: `getCategoryDetail`, com `month`, `months` (12, total e quantidade), `typeMonthTotal`, `budget`, `subcategories` e `places`, em cinco consultas paralelas. A categoria soma as subcategorias; a subcategoria só a si mesma, sem orçamento e sem lista de subcategorias.
- `GET /categories/:id/detail` em `categories.routes.ts` (`authenticate` + `categoryParamsSchema`), handler `getDetail` no controller. O `findOwnedCategory` do service passou a ser exportado.

### Web

- `services/categories.ts`: tipo `CategoryDetail` e `getCategoryDetail`.
- `hooks/useCategoryDetail.ts` (chave `['categories', id, 'detail']`) e `hooks/useActiveItem.ts` (hover com mouse e toque).
- `utils/category-detail.ts`: variação e tom, participação, média, escala do gráfico, larguras das subcategorias, textos do hover e `statementHref`.
- Componentes: `CategoryDetail` (cabeçalho, estados e botões), `CategoryTrend`, `CategoryYearChart`, `SubcategoryBreakdown`, `TopPlaces` e `CategoryTooltip`.
- `formatPercent` foi de `domains/dashboard/utils` para `shared/utils/percent.ts`, com o teste; o dashboard só trocou os imports.

## Decisões

| Data       | Decisão                                                                                   | Por quê                                                                                                                  | Quem decidiu |
| ---------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------ |
| 2026-12-13 | Regras de categorização fora; ficam para a T29                                            | Pedido do dev                                                                                                            | dev          |
| 2026-12-13 | Dúvidas 1 a 12 seguem as sugestões da spec                                                | Aceitas pelo dev                                                                                                         | dev          |
| 2026-12-13 | Detalhes no hover (Dúvida 13)                                                             | Pedido do dev; conteúdo proposto na spec e aprovado com o plano                                                          | dev          |
| 2026-12-13 | "Na média" abaixo de 5% de diferença                                                      | Mesma tolerância do histórico da transação (T17); o plano dizia "0,05%" por engano e foi corrigido                       | agente       |
| 2026-12-13 | Orçamento sem centavos quando é redondo ("orçamento R$ 900")                              | Como no artboard; a média continua com centavos ("R$ 922,95")                                                            | agente       |
| 2026-12-13 | Barras vazias sem borda                                                                   | Com `border-box`, uma barra de altura 0 ainda desenharia 2px de borda e pareceria um valor                               | agente       |
| 2026-12-13 | "Ver transações" é um `<Link>` com as classes do `Button` secundário, em `CategoryDetail` | O `Button` só renderiza `<button>`; mudar o componente de `shared` não estava no plano (ver "Fora do escopo encontrado") | agente       |
| 2026-12-13 | A linha de variação some quando o mês atual não tem lançamento, mesmo com mês anterior    | CA11 pede a linha toda escondida no mês vazio; "↓ 100,0%" não diria nada útil                                            | agente       |

| 2026-12-13 | Paleta de categorias com 13 cores: Coral, Oliva, Marrom, Magenta e Azul-marinho entram depois das 8 do design | Pedido do dev, para o seletor de cor ter a linha cheia no modal (552px úteis = 13 amostras de 32px com 10px de espaço). Tons escolhidos fora do canvas, com luminosidade e saturação parecidas com as atuais e cada um a pelo menos 0,081 da cor mais próxima em OKLab (o par mais parecido de antes, Índigo/Violeta, está a 0,068) | dev (pedido) · agente (tons) |

## Tentado e descartado

- Púrpura `#B06EC2` para a paleta — ficava a 0,063 do Violeta, mais parecida do que qualquer par atual; trocada por Magenta `#C05FB0`.
- Mock de `getCategoryDetail` que nunca resolve no `CategoriesScreen.spec.tsx` — travava criar e excluir (ver "Pegadinhas"); trocado por um detalhe vazio.

## Pegadinhas

- **`invalidateQueries` espera as queries ativas buscarem de novo.** Como o detalhe fica sob `['categories']`, criar ou excluir categoria também espera o detalhe. Num teste, um mock que nunca resolve faz o formulário não fechar.
- **Testing Library normaliza o NBSP** do `formatBRL` nas buscas por texto (`getByText('R$ 612,30')` com espaço comum), mas `textContent` mantém o ` `.
- **`git mv` coloca a mudança no stage**: o `percent.ts` foi movido com `mv` comum.
- **Stage inesperado:** durante a sessão, os arquivos da feature apareceram no stage sem nenhum `git add` desta sessão, e nenhum script do repositório (husky, lint-staged, package.json) faz isso. Foram deixados como estavam; confira antes do commit.
- **Animação de entrada só roda na montagem.** Ao voltar para uma categoria já vista, os dados vêm do cache sem passar pelo carregando, e o React reaproveitaria as barras (a chave delas é o mês, igual em toda categoria). Os blocos ficam num `<Fragment key={category.id}>` para remontar a cada categoria; o teste "remonta as barras" falha sem a `key`.
- Vários cartões de hover podem abrir juntos se o mouse "pular" de um bloco a outro sem `pointerleave` (só em teste; no navegador o evento sempre chega). No toque, o toque fora fecha o anterior.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                                                                 | Onde                                                         | Severidade | O que estava sendo feito |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------- | ------------------------ |
| 2026-12-13 | Cinco cartões de hover quase iguais (`NetWorthTooltip`, `TrendTooltip`, `PaceTooltip`, o de `HistoryBars` e agora `CategoryTooltip`); candidatos a um só em `shared` | `domains/{accounts,dashboard,budgets,categories}/components` | baixa      | T06                      |
| 2026-12-13 | `Button` não tem variante de link; links com cara de botão copiam as classes                                                                                         | `shared/components/Button.tsx`, `CategoryDetail.tsx`         | baixa      | T06                      |
| 2026-12-13 | `HistoryBars` de Orçamentos fecha no `pointerleave` sem filtrar o toque; no celular o cartão deve piscar e sumir (não verificado no navegador)                       | `domains/budgets/components/HistoryBars.tsx`                 | baixa      | T05                      |
| 2026-12-13 | O título "Onde mais gastou" também aparece em categoria de receita; a spec não pediu outro título                                                                    | `TopPlaces.tsx`                                              | baixa      | T06                      |

## Critérios de aceite

| CA   | Situação                       | Evidência                                                                                                         |
| ---- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                             | `category-detail.spec.ts` (subida, descida, tom) · `CategoryDetail.spec.tsx` ("↑ 12,8% vs outubro", `text-alert`) |
| CA02 | ✅                             | `category-detail.spec.ts` (null sem mês anterior) · `CategoryDetail.spec.tsx`                                     |
| CA03 | ✅                             | `categories.detail.spec.ts` (total do tipo, receita) · `category-detail.spec.ts` · `CategoryDetail.spec.tsx`      |
| CA04 | ✅                             | `categories.detail.spec.ts` (12 meses, vazios em 0) · `CategoryDetail.spec.tsx` (12 barras, 1 atual)              |
| CA05 | ✅                             | `categories.detail.spec.ts` (soma das subcategorias) · `category-detail.spec.ts` (média dos 12)                   |
| CA06 | ✅                             | `categories.detail.spec.ts` (orçamento do mês ou null) · `CategoryDetail.spec.tsx` (linha e texto)                |
| CA07 | ✅                             | `categories.detail.spec.ts` (todas as filhas, ordem, "Sem subcategoria") · `category-detail.spec.ts` (larguras)   |
| CA08 | ✅                             | `categories.places.spec.ts` · `categories.detail.spec.ts` ("Mercado" e "mércado " juntos)                         |
| CA09 | ✅                             | `categories.places.spec.ts` (ordem e limite de 5) · `CategoryDetail.spec.tsx`                                     |
| CA10 | ⚠️ parcial                     | `CategoryDetail.spec.tsx` (`href` `/transacoes?categoria=<id>`); a soma do extrato contra o painel é manual       |
| CA11 | ✅                             | `CategoryDetail.spec.tsx` (mês vazio)                                                                             |
| CA12 | ✅ (teste) · ⚠️ visual         | `CategoryDetail.spec.tsx` (cabeçalho na hora, carregando, erro e "Tentar de novo")                                |
| CA13 | ✅                             | `categories.detail.spec.ts` (404 de outro usuário e id malformado; somas sem dados do outro)                      |
| CA14 | ✅                             | `categories.detail.spec.ts` (transferência fora do total, do gráfico e dos destinos)                              |
| CA15 | ✅                             | `categories.detail.spec.ts` (subcategoria) · `CategoryDetail.spec.tsx` (sem subcategorias nem orçamento)          |
| CA16 | ⚠️ não verificado              | manual (dev)                                                                                                      |
| CA17 | ⚠️ não verificado              | manual (dev)                                                                                                      |
| CA18 | ✅                             | ver "Validações"                                                                                                  |
| CA19 | ✅ (comportamento) · ⚠️ visual | `useActiveItem.spec.tsx` (mouse, toque, toque fora) · `CategoryDetail.spec.tsx` (cartões e `sr-only`)             |

## Validações

| Data       | Comando             | Resultado                                                                 |
| ---------- | ------------------- | ------------------------------------------------------------------------- |
| 2026-12-13 | `pnpm lint`         | ok, sem avisos                                                            |
| 2026-12-13 | `pnpm format:check` | ok                                                                        |
| 2026-12-13 | `pnpm typecheck`    | ok (web, api, database)                                                   |
| 2026-12-13 | `pnpm test`         | ok: web 938, api 569, shared 398, database 39 (`test:cov` não foi rodado) |
| 2026-12-13 | `pnpm build` (web)  | ok, `/categorias` estática                                                |

## Divergências do design

- `Categorias.dc.html` — sem "Regras automáticas" na topbar e sem o bloco "Regras de categorização": são da T29.
- `Categorias.dc.html` — botão **Excluir** depois de "Ver transações" (vem da T13; Dúvida 10).
- `Categorias.dc.html` — "Onde mais gastou" usa sempre "compra(s)" (ou "lançamento(s)" em receita), não "visitas"/"pedidos", e mostra até 5 destinos por valor (Dúvidas 7 e 8).
- `Categorias.dc.html` — a escala do gráfico vai até o maior mês ou o orçamento (o artboard usa um teto fixo de exemplo).
- `Categorias.dc.html` — abaixo de `sm`, as barras ficam com 4px de espaço (o artboard usa 10px) e os rótulos mostram só a inicial do mês, para caber no celular (Dúvida 12).
- Seletor de cor — 5 tons novos que o canvas não tem (Coral, Oliva, Marrom, Magenta, Azul-marinho), a pedido do dev. No celular (tela cheia), o seletor quebra em 8 + 5.
- Cartões de hover não existem no artboard (Dúvida 13); seguem o visual dos outros gráficos do app.

## Como testar

Com `pnpm db:seed` e `pnpm dev`, entre com o usuário do seed e abra `/categorias`.

1. **Cabeçalho:** selecione Alimentação. O total aparece na hora; abaixo, "↑/↓ X% vs <mês anterior> · Y% dos seus gastos", em ferrugem se subiu e em verde se caiu.
2. **Gráfico:** 12 barras hachuradas e a do mês atual na cor da categoria; "média R$ X" ao lado do título. Em Orçamentos, defina um orçamento de Alimentação para o mês atual e volte: aparecem a linha tracejada e "orçamento R$ Y".
3. **Hover:** passe o mouse numa barra (mês, total, lançamentos, comparação com a média e, no mês atual, o uso do orçamento), na linha de variação, numa subcategoria e num destino. As outras barras esmaecem e o cartão some ao sair.
4. **Subcategorias e destinos:** as subcategorias somam no máximo 100% da barra; os destinos vêm do maior para o menor valor.
5. **Ver transações:** clique e confira que o extrato abre no mês atual, filtrado por Alimentação, com a mesma soma de saídas do total do painel.
6. **Subcategoria:** selecione Mercado. Não aparecem o bloco "Subcategorias" nem a linha de orçamento.
7. **Receita:** abra a aba Receitas e selecione Salário: "das suas receitas", e a cor inverte (subir é verde).
8. **Celular** (DevTools, 375px): o painel fica abaixo da lista, os blocos empilham, os meses mostram só a inicial e não há rolagem lateral. Toque numa barra: o cartão fica aberto até tocar fora.
9. **Leitor de tela/teclado:** os valores de cada mês e os textos do hover são lidos sem passar o mouse; Editar, Ver transações e Excluir são alcançáveis por Tab.

## Para os guidelines

- Hover em gráfico com toque (`pointerleave` do toque ignorado, fechar com toque fora, texto em `sr-only`): subiu para o `frontend.md`.
- `CLAUDE.md` atualizado com a rota e o painel completo.
