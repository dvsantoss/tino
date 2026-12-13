# Tarefas — #51 Painel de detalhe da categoria

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Agrupamento de "Onde mais gastou"

- **Cobre:** RN11, CA08, CA09
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/categories/{categories.places.ts,categories.places.spec.ts}`
- **Pronto quando:**
  - `normalizeDescription` ignora maiúsculas, acentos e espaços sobrando;
  - `groupPlaces` soma valor absoluto e quantidade, guarda a data mais recente e exibe o texto da transação mais recente;
  - ordena por total, quantidade e nome, com no máximo `PLACES_LIMIT` (5);
  - os testes passam, sem banco

## [x] T02 [Back] Rota `GET /categories/:id/detail`

- **Cobre:** RN01–RN04, RN07, RN09, RN10, CA03–CA07, CA13–CA15
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/categories/{categories.detail.ts,categories.detail.spec.ts,categories.routes.ts,categories.controller.ts,categories.service.ts}`
- **Pronto quando:**
  - a rota tem `authenticate` e `categoryParamsSchema` (o `route-coverage.spec.ts` passa);
  - responde `month`, os 12 `months` (total e quantidade, vazios em 0, somando as subcategorias), `typeMonthTotal`, `budget`, `subcategories` e `places`, como no plano;
  - orçamento só em despesa de primeiro nível com orçamento no mês atual; subcategoria vem sem orçamento, sem subcategorias e somando só a si mesma;
  - "Sem subcategoria" aparece só com lançamento direto no pai; filhas sem lançamento vêm com 0;
  - transferência fora de tudo; categoria de outro usuário e id malformado → 404, e nada do outro usuário entra nas somas;
  - os testes de rota passam

## [x] T03 [Front] `formatPercent` em `shared`

- **Cobre:** (preparação para CA01, CA03 e CA19)
- **Depende de:** —
- **Arquivos:** `apps/web/src/shared/utils/{percent.ts,percent.spec.ts}`, `apps/web/src/domains/dashboard/{utils/category-share.ts,components/BalanceHero.tsx,components/OverviewStats.tsx}`; remove `apps/web/src/domains/dashboard/utils/{percent.ts,percent.spec.ts}`
- **Pronto quando:**
  - a função e o teste foram movidos sem mudar o comportamento;
  - o dashboard importa do novo caminho;
  - `typecheck` e os testes do dashboard passam

## [x] T04 [Front] Cálculos e textos do painel

- **Cobre:** RN05, RN06, RN08–RN10, RN12, CA01–CA03, CA05–CA07, CA10, CA19 (textos)
- **Depende de:** T03
- **Arquivos:** `apps/web/src/domains/categories/utils/{category-detail.ts,category-detail.spec.ts}`
- **Pronto quando:**
  - `monthComparison` cobre subida, descida e 0,0%, devolve `null` sem mês anterior e dá o tom pelo tipo;
  - `typeShare`, `yearAverage` (12 meses, `null` se tudo é 0), `yearBars` (escala até o orçamento) e `subcategoryBars` estão corretos;
  - os textos (`comparisonLabel`, `shareLabel`, `countLabel` no singular e no plural, `averageLabel`, `budgetUsageLabel`) e `statementHref` (`/transacoes?categoria=<id>`) estão corretos;
  - os testes passam

## [x] T05 [Front] Service, query e hook do hover

- **Cobre:** CA12, CA19 (comportamento do ponteiro)
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/categories/services/categories.ts`, `apps/web/src/domains/categories/hooks/{useCategoryDetail.ts,useActiveItem.ts,useActiveItem.spec.tsx}`
- **Pronto quando:**
  - `getCategoryDetail` e o tipo `CategoryDetail` batem com a resposta da T02;
  - `useCategoryDetail` usa a chave `['categories', id, 'detail']`, sem `keepPreviousData`;
  - `useActiveItem` abre com mouse e toque, fecha ao sair com o mouse, ignora o `pointerleave` do toque e fecha com toque fora;
  - os testes passam

## [x] T06 [Front] Painel completo

- **Cobre:** RN13, CA01–CA12, CA15, CA19
- **Depende de:** T04, T05
- **Arquivos:** `apps/web/src/domains/categories/components/{CategoryDetail.tsx,CategoryDetail.spec.tsx,CategoryTrend.tsx,CategoryYearChart.tsx,SubcategoryBreakdown.tsx,TopPlaces.tsx,CategoryTooltip.tsx,CategoriesScreen.spec.tsx}`
- **Pronto quando:**
  - o cabeçalho aparece na hora, com os botões Editar · Ver transações · Excluir;
  - os blocos novos têm carregando e erro com "Tentar de novo";
  - a linha de variação e participação, o gráfico de 12 meses (com orçamento quando houver), "Subcategorias" e "Onde mais gastou" seguem o artboard e os estados vazios da spec;
  - no painel de subcategoria não aparecem o bloco "Subcategorias" nem o orçamento;
  - o hover mostra os cartões da Dúvida 13 e o mesmo texto existe em `sr-only`;
  - no celular, os blocos empilham e os rótulos dos meses mostram só a inicial abaixo de `sm`;
  - os testes do painel e os da T13 (`CategoriesScreen.spec.tsx`) passam

## [x] T07 [Docs] Fechamento

- **Cobre:** CA16, CA17, CA18
- **Depende de:** T01–T06
- **Arquivos:** `CLAUDE.md`, `.specs/features/51-painel-de-detalhe-da-categoria/implementation.md`
- **Pronto quando:**
  - o `CLAUDE.md` cita a rota nova e o painel completo;
  - o `implementation.md` tem o estado, as decisões, as divergências do design e o roteiro de "Como testar" (celular, fidelidade ao artboard, hover, soma do extrato contra o painel);
  - `pnpm lint`, `format:check`, `typecheck` e `test` passam na raiz;
  - CA10 (parte manual), CA16, CA17 e a parte visual do CA19 ficam ⚠️ até o dev confirmar
