# Plano — #51 Painel de detalhe da categoria

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/51-painel-de-detalhe-da-categoria`

## Abordagem

- **Uma rota nova, aditiva:** `GET /categories/:id/detail` devolve só **números** (12 meses com total e quantidade, total do tipo no mês, orçamento, subcategorias e destinos). Variação, participação, média, alturas das barras e todos os textos (inclusive os do hover) são montados no web por funções puras, como no histórico da T17: são regra de exibição e texto de interface.
- **O cabeçalho não espera a rota nova.** Nome, cor e total do mês já vêm de `GET /categories` (T13), então o cabeçalho e os botões aparecem na hora e só os blocos novos têm carregando e erro (CA12).
- **Total do mês e do mês anterior saem dos próprios 12 meses** (as duas últimas posições). Não há campo duplicado na resposta, e a variação bate com o gráfico por construção.
- **"Onde mais gastou" é agrupado em JavaScript, não no SQL.** A rota já busca as transações do mês da categoria (dezenas, não milhares) e uma função pura agrupa pela descrição normalizada (`NFD` sem acentos, minúsculas, espaços colapsados). Isso a deixa testável sem banco. O `translate(lower(...))` do `transactions.filters.ts` serve para **filtrar** no banco; aqui não há filtro, só agrupamento.
- **"Mês atual" vem da API:** a resposta traz `month` (dia 1 pelo `today()` da API), e o web usa esse valor nos rótulos do gráfico e da variação, para os dois lados não discordarem na virada do mês (mesma regra de Orçamentos no `frontend.md`).
- **Hover num padrão só:** um hook `useActiveItem` guarda qual item está em foco (mouse ou toque) e um cartão `CategoryTooltip` com o visual dos outros gráficos (`TrendTooltip`, `HistoryBars`). O cartão é `aria-hidden`, e o mesmo conteúdo vai em texto `sr-only` (RN13). No toque, `pointerleave` é ignorado (ele dispara logo depois do `pointerup`) e um toque fora fecha o cartão.
- **"Ver transações" é um link**, montado com `serializeStatementFilters` de Transações, para os nomes dos parâmetros (`?categoria=`) terem uma fonte só.

Alternativas descartadas:

- **Estender `GET /categories` com tudo:** a lista ficaria pesada (12 meses × todas as categorias) para mostrar um painel por vez.
- **Reaproveitar `getCategoryHistory` da T17:** é de 6 meses, sem quantidade, e sobe para a categoria-pai quando recebe uma subcategoria, o contrário da Dúvida 9. A consulta nova é parecida, mas com outra regra.
- **Promover o `TrendTooltip` para `shared` e usá-lo aqui:** mexeria no dashboard sem necessidade. Fica em "Fora do escopo encontrado" como possível unificação dos cartões de hover.

## O que já existe e será reaproveitado

- **API:** `findOwnedCategory` (hoje interno do `categories.service.ts`; passa a ser exportado, sem mudar) e `CATEGORY_MESSAGES.notFound` (404 de outro usuário), `categoryParamsSchema` (id malformado vira 404), `lastMonths`/`monthPeriod`/`monthStart`/`toDbDate`/`fromDbDate` de `@repo/shared`, `startTestServer` e `sessionCookie` nos testes, `route-coverage.spec.ts` (garante o `authenticate` na rota nova).
- **Web:** `CategoryDetail` (o painel da T13, que cresce), `Button`, `Money`, `formatBRL`, `formatDate` (`month`, `shortMonth`, `shortMonthYear`, `shortDayMonth`), `formatPercent` (hoje em `domains/dashboard/utils/percent.ts`, ver abaixo), `serializeStatementFilters`/`defaultFilters` de Transações, `CATEGORIES_QUERY_KEY`, os tokens `text-alert`, `text-positive`, `bg-hatch-lines` e a animação `animate-grow-y` das barras.
- **Invalidação de graça:** a chave nova é `['categories', id, 'detail']`. Toda mutação que já invalida `['categories']` (criar, editar e excluir transação ou categoria) invalida o detalhe junto, por prefixo.

## Mudanças por camada

### Banco

Nada muda. As consultas usam os índices `[userId, date]` e `[categoryId]` de `transactions` e o `@@unique([userId, categoryId, month])` de `budgets`.

### API

Módulo `modules/categories`. A rota entra no `categories.routes.ts`:

| Método | Caminho                  | Entrada          | Saída                |
| ------ | ------------------------ | ---------------- | -------------------- |
| `GET`  | `/categories/:id/detail` | `params: { id }` | `200 CategoryDetail` |

```ts
type CategoryDetail = {
  id: string;
  // Dia 1 do mês atual pelo today() da API
  month: IsoDate;
  // 12 meses, do mais antigo ao atual; centavos sem sinal, 0 no mês vazio
  months: { month: IsoDate; total: number; count: number }[];
  // Total do mês de todas as categorias do mesmo tipo (base da participação)
  typeMonthTotal: number;
  // Orçamento do mês atual; null em receita, em subcategoria e sem orçamento
  budget: number | null;
  // Mês atual, do maior para o menor; vazio quando é subcategoria ou não tem subcategorias.
  // id null = lançado direto na categoria-pai ("Sem subcategoria"), só quando total > 0
  subcategories: { id: string | null; name: string; total: number; count: number }[];
  // Até 5, do maior para o menor
  places: { description: string; count: number; total: number; lastDate: IsoDate }[];
};
```

- **Filtro por usuário:** `findOwnedCategory(userId, id)` antes de tudo (outro usuário ou inexistente → 404 "Categoria não encontrada."). Todas as consultas seguintes levam `userId`.
- **`getCategoryDetail(userId, id)`** em `categories.detail.ts`:
  1. Busca a categoria e, se for de primeiro nível, os ids das subcategorias (`ids` = ela + filhas; na subcategoria, só ela).
  2. Em paralelo (`Promise.all`), todas com `type` = tipo da categoria, o que já tira as transferências (RN04):
     - **12 meses:** `transaction.groupBy({ by: ['date'] })` com `_sum` e `_count`, `categoryId in ids`, no período de `lastMonths(12, today())`; somado por mês em JS (mesma técnica de `transactions.history.ts`).
     - **Total do tipo no mês:** `transaction.aggregate` no mês atual, só por `userId` e `type`.
     - **Subcategorias:** `transaction.groupBy({ by: ['categoryId'] })` no mês atual; junta com a lista de filhas (as sem lançamento entram com 0) e acrescenta "Sem subcategoria" quando o pai tem lançamento direto (Dúvida 6).
     - **Orçamento:** `budget.findUnique` por `userId_categoryId_month`, só se for despesa de primeiro nível (Dúvidas 5 e 9).
     - **Transações do mês:** `transaction.findMany` com `description`, `amount`, `date` e `createdAt`, entregues a `groupPlaces`.
- **`groupPlaces(transactions, limit)`** em `categories.places.ts` (função pura): normaliza a descrição, soma valor absoluto e quantidade, guarda a data mais recente e o texto da transação mais recente (data, depois `createdAt`). Ordena por total, depois quantidade, depois nome (`localeCompare('pt-BR')`). `PLACES_LIMIT = 5`.
- Sem schema de entrada novo além do `categoryParamsSchema`. Erros: só o 404.

### Web

Artboard `Categorias.dc.html`, coluna direita, sem o bloco de regras.

- **`services/categories.ts`:** tipo `CategoryDetail` e `getCategoryDetail(id)`.
- **`hooks/useCategoryDetail.ts`:** `useQuery({ queryKey: [...CATEGORIES_QUERY_KEY, id, 'detail'] })`, **sem** `keepPreviousData`: trocar de categoria não pode mostrar os números da anterior.
- **`hooks/useActiveItem.ts`:** `activeIndex` + handlers (`onPointerEnter`, `onPointerDown`, `onPointerLeave` que ignora toque) e fechamento por toque fora (`pointerdown` no `document`).
- **`utils/category-detail.ts`** (funções puras, testadas sem tela):
  - `monthComparison(detail, type)` → `{ direction: 'up' | 'down' | 'equal', ratio, previousTotal, tone: 'alert' | 'positive' | 'muted' }` ou `null` sem lançamento no mês anterior (RN05, Dúvida 2).
  - `typeShare(detail)` → razão ou `null` quando o total do tipo é 0 (RN06).
  - `yearAverage(months)` → média dos 12 (RN08) ou `null` quando todos são 0.
  - `yearBars(detail)` → altura de cada barra e do orçamento na mesma escala: `max(maior mês, orçamento)` (Dúvida 5).
  - `subcategoryBars(detail, total)` → largura de cada uma (RN10).
  - Textos: `comparisonLabel`, `shareLabel` ("dos seus gastos"/"das suas receitas"), `countLabel(count, type)` ("1 compra"/"4 compras", "1 lançamento"/"3 lançamentos"), `averageLabel` ("8,4% acima da média", "na média" abaixo de 5% de diferença, como na T17), `budgetUsageLabel` ("113,4% do orçamento").
  - `statementHref(categoryId)` → `/transacoes?categoria=<id>`, por `serializeStatementFilters`.
- **Componentes** em `domains/categories/components`:

  | Componente             | O que faz                                                                                                                                                                                                         |
  | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `CategoryDetail`       | Cabeçalho da T13 + `CategoryTrend` + botões **Editar · Ver transações · Excluir** (Dúvida 10) + os blocos; carregando e erro com "Tentar de novo" (`refetch`) abaixo do cabeçalho.                                |
  | `CategoryTrend`        | "↑ 12,8% vs outubro · 23,7% dos seus gastos", na cor do `tone`; hover: total do mês anterior e total do tipo no mês.                                                                                              |
  | `CategoryYearChart`    | Título, "média R$ X · orçamento R$ Y", 12 barras (`h-45`, `gap-2.5`; anteriores `bg-hatch-lines` com borda `hatch`, atual na cor da categoria), linha tracejada do orçamento, rótulos dos meses; hover por barra. |
  | `SubcategoryBreakdown` | Nome, valor e barra de 6px na cor da categoria; hover: "60,0% de Alimentação · 6 lançamentos". Não renderiza quando a lista é vazia (Dúvida 11).                                                                  |
  | `TopPlaces`            | Descrição, "· N compras" e valor, com linha divisória; vazio "Nenhum lançamento em novembro."; hover: "R$ 124,65 por compra · última em 28 nov".                                                                  |
  | `CategoryTooltip`      | O cartão do hover (`border-line bg-paper`, título em mono `text-muted`, linhas `type-data`), `aria-hidden`, posicionado acima do item, do lado com mais espaço.                                                   |

- **Acessibilidade:** cada barra é um `<li>` com o texto completo do hover em `sr-only` (mês, total, lançamentos, comparação com a média, uso do orçamento); a linha de variação, as subcategorias e os destinos também levam o texto do hover em `sr-only`. O cartão nunca recebe foco.
- **Celular** (Dúvida 12): o painel continua abaixo da lista (o grid `lg:` da T13 não muda). Os blocos empilham por `flex-wrap`, o total segue `text-[40px] md:text-[56px]` e os rótulos dos meses mostram só a inicial abaixo de `sm` (os dois rótulos são `aria-hidden`, então trocar por CSS não duplica nada para o leitor de tela).
- **`formatPercent` vai para `shared/utils/percent.ts`**: passa a ser usado por dois domínios (regra do `frontend.md`). Os 3 imports do dashboard mudam de caminho, sem mudar o comportamento. É o único toque fora de Categorias.
- **Topbar sem "Regras automáticas"** e painel sem o bloco de regras: ficam para a T29.

## Arquivos

| Ação    | Arquivo                                                                                                            | Motivo                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| criar   | `apps/api/src/modules/categories/categories.detail.ts`                                                             | `getCategoryDetail` e o tipo da resposta            |
| criar   | `apps/api/src/modules/categories/categories.detail.spec.ts`                                                        | Testes de rota do detalhe                           |
| criar   | `apps/api/src/modules/categories/categories.places.ts`                                                             | `groupPlaces` e `normalizeDescription`, puras       |
| criar   | `apps/api/src/modules/categories/categories.places.spec.ts`                                                        | Agrupamento, ordem e limite                         |
| alterar | `apps/api/src/modules/categories/categories.routes.ts`                                                             | Rota `GET /categories/:id/detail`                   |
| alterar | `apps/api/src/modules/categories/categories.controller.ts`                                                         | `getDetail`                                         |
| alterar | `apps/api/src/modules/categories/categories.service.ts`                                                            | Exporta `findOwnedCategory`                         |
| alterar | `apps/web/src/domains/categories/services/categories.ts`                                                           | `CategoryDetail` e `getCategoryDetail`              |
| criar   | `apps/web/src/domains/categories/hooks/useCategoryDetail.ts`                                                       | Query do detalhe                                    |
| criar   | `apps/web/src/domains/categories/hooks/useActiveItem.ts`                                                           | Item em foco do hover, mouse e toque                |
| criar   | `apps/web/src/domains/categories/hooks/useActiveItem.spec.tsx`                                                     | Mouse, toque e toque fora                           |
| criar   | `apps/web/src/domains/categories/utils/category-detail.ts`                                                         | Cálculos e textos do painel                         |
| criar   | `apps/web/src/domains/categories/utils/category-detail.spec.ts`                                                    | Testes das funções puras                            |
| alterar | `apps/web/src/domains/categories/components/CategoryDetail.tsx`                                                    | Painel completo, estados e botões                   |
| criar   | `apps/web/src/domains/categories/components/CategoryDetail.spec.tsx`                                               | Blocos, estados, subcategoria, link e hover         |
| criar   | `apps/web/src/domains/categories/components/CategoryTrend.tsx`                                                     | Linha de variação e participação                    |
| criar   | `apps/web/src/domains/categories/components/CategoryYearChart.tsx`                                                 | Gráfico de 12 meses                                 |
| criar   | `apps/web/src/domains/categories/components/SubcategoryBreakdown.tsx`                                              | Bloco "Subcategorias"                               |
| criar   | `apps/web/src/domains/categories/components/TopPlaces.tsx`                                                         | Bloco "Onde mais gastou"                            |
| criar   | `apps/web/src/domains/categories/components/CategoryTooltip.tsx`                                                   | Cartão do hover                                     |
| alterar | `apps/web/src/domains/categories/components/CategoriesScreen.spec.tsx`                                             | Mock de `getCategoryDetail` no service              |
| criar   | `apps/web/src/shared/utils/percent.ts`                                                                             | `formatPercent`, vindo do dashboard                 |
| remover | `apps/web/src/domains/dashboard/utils/percent.ts`                                                                  | Movido para `shared`                                |
| alterar | `apps/web/src/domains/dashboard/{utils/category-share.ts,components/BalanceHero.tsx,components/OverviewStats.tsx}` | Novo caminho do `formatPercent`                     |
| alterar | `CLAUDE.md`                                                                                                        | Rota nova e painel completo no resumo do que existe |

O `percent.spec.ts` do dashboard vai junto para `shared/utils/percent.spec.ts`, sem mudar os casos.

## Testes

- **`categories.places.spec.ts`** (sem banco): "Mercado", "mercado " e "Mércado" num grupo só (CA08); nome exibido é o da mais recente; soma em valor absoluto; ordem por total, quantidade e nome; limite de 5 (CA09).
- **`categories.detail.spec.ts`** (rota, com banco; data fixa com transações em datas relativas a `today()`):
  - 12 meses do mais antigo ao atual, com vazios em 0, somando as subcategorias (CA04, CA05).
  - `typeMonthTotal` só do tipo; transferência fora de tudo (CA03, CA14).
  - Orçamento do mês atual em despesa de primeiro nível; `null` sem orçamento, em receita e em subcategoria (CA06, CA15).
  - Subcategorias com 0 incluídas, ordem por valor, "Sem subcategoria" só com lançamento direto; lista vazia na subcategoria (CA07, CA15).
  - Subcategoria selecionada soma só a si mesma (CA15).
  - Categoria de outro usuário e id malformado → 404; orçamento e transações do outro nunca entram (CA13).
  - Sem sessão → 401 (já coberto pelo `route-coverage.spec.ts`, que também pega a rota nova).
- **`category-detail.spec.ts`** (puras): variação para cima, para baixo e 0,0%, `null` sem mês anterior e tom por tipo (CA01, CA02); participação de despesa e receita (CA03); média dos 12 e `null` sem lançamentos (CA05); escala com orçamento acima do maior mês (CA06); larguras das subcategorias (CA07); plurais de `countLabel`; textos do hover (CA19); `statementHref` (CA10).
- **`useActiveItem.spec.tsx`** (jsdom): mouse entra e sai; toque abre e não fecha no `pointerleave`; toque fora fecha (CA19).
- **`CategoryDetail.spec.tsx`** (jsdom, service mockado):
  - Cabeçalho com total na hora e carregando nos blocos; erro com "Tentar de novo" que chama de novo (CA12).
  - Linha de variação e participação; some sem mês anterior; tudo some no mês vazio, com o vazio de "Onde mais gastou" (CA01–CA03, CA11).
  - 12 barras com o atual destacado; linha e texto do orçamento só quando há (CA04, CA06).
  - Subcategorias e destinos renderizados; bloco de subcategorias ausente em subcategoria e em categoria sem filhas (CA07, CA09, CA15).
  - "Ver transações" com `href` `/transacoes?categoria=<id>` (CA10).
  - Hover numa barra mostra o cartão com os textos; sair esconde; o texto `sr-only` existe sem hover (CA19).
- **`CategoriesScreen.spec.tsx`:** só ganha o mock; os testes da T13 devem continuar passando sem outra mudança.
- **Só manual (dev):** CA10 (a soma do extrato bate com o painel no navegador), CA16 (celular), CA17 (fidelidade ao artboard) e a parte visual do CA19 (posição do cartão, toque no celular).
- **Fim:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm test` na raiz (CA18).

## Riscos e rollback

| Risco                                                                                                  | Mitigação                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O total do cabeçalho (lista) e o do gráfico (detalhe) divergirem por um instante depois de uma mutação | As duas chaves começam com `['categories']` e são invalidadas juntas; as duas somam o mês inteiro com a mesma regra (RN02).                                      |
| Alterar um orçamento em Orçamentos não atualizar a linha no painel                                     | As mutações de orçamento não invalidam `['categories']`, mas o painel só existe em outra página: ao voltar, a query remonta e busca de novo (o `staleTime` é 0). |
| Virada do mês entre o web e a API (rótulos de um mês, números de outro)                                | Rótulos do gráfico e da variação usam o `month` da resposta, não o `today()` do navegador.                                                                       |
| Cartão de hover cortado na borda do painel ou atrás de outro bloco                                     | Cartão posicionado pelo lado com mais espaço (como no `TrendTooltip`) e `z-10`; conferido no manual do CA19.                                                     |
| Tocar numa barra no celular abrir e fechar na hora                                                     | `useActiveItem` ignora o `pointerleave` de toque e fecha só com toque fora, coberto no teste do hook.                                                            |
| Muitas transações num mês deixarem `groupPlaces` lento                                                 | Só as transações do mês de uma categoria; mesmo com centenas, é um laço em memória. Se crescer, o agrupamento pode ir para o SQL.                                |

Rollback: a rota é nova e aditiva, sem migration. Reverter o commit tira a rota e volta o painel enxuto; nada mais depende dela.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [x] Mudança de contrato de API — rota nova `GET /categories/:id/detail`, aditiva
- [ ] Mudança em autenticação ou sessão
