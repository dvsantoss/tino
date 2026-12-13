# Tarefas — #22 Gráfico de receitas × despesas (12 meses)

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Rota `GET /dashboard/trends`

- **Cobre:** RN01 a RN10 (API); CA04, CA05, CA14, CA16 a CA19, CA21, CA23 a CA25 (parte da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.overview.ts`, `dashboard.trends.ts` (+ `dashboard.trends.spec.ts`), `dashboard.{routes,controller}.ts` (+ `dashboard.routes.spec.ts`), `apps/api/src/isolation.spec.ts`
- **Pronto quando:** o overview exporta a escolha das contas, o `balanceAt` e o `monthlyFlows` (com `previousMonths`) e os specs dele passam sem mudança; a rota responde o formato do plano; o spec do service (com "hoje" fixo) cobre os 12 meses com zero nos vazios, receitas e despesas do mês iguais às do overview, filtro de contas nas três séries, saldo no fim de cada mês, de hoje no mês atual e `null` no futuro, transferência e data futura, subcategoria somada na principal e soma das categorias = despesas; 400 e 401 na rota; `isolation.spec.ts` e `route-coverage.spec.ts` passam.

## [x] T02 [Front] Funções puras do gráfico

- **Cobre:** RN03, RN06, RN09; CA02, CA03, CA06, CA07, CA19, CA20, CA23, CA26
- **Depende de:** T01 (formato da resposta)
- **Arquivos:** `apps/web/src/domains/dashboard/utils/{trend-chart-type,trend-scale,trend-months,category-stacks,balance-line}.ts` (+ specs), `utils/overview-filters.ts` (+ spec)
- **Pronto quando:** cada função tem spec com os casos do plano: escala 0 a 8k do exemplo, topo redondo, negativos com zero, tudo zero, "1,2M" e "−2k"; 12 e 6 meses, "nov 26" só no destacado do desktop; top 5 pela janela visível, "Outras" só com mais de 5, totais e ordem; linha do saldo parando no último mês com valor; `?grafico=` com padrão omitido, inválido ignorado e preservado ao trocar o mês.

## [x] T03 [Front] Service, hook, tipo na URL e invalidação

- **Cobre:** CA02, CA04, CA05, CA10
- **Depende de:** T01, T02
- **Arquivos:** `apps/web/src/domains/dashboard/services/dashboard.ts`, `hooks/useTrends.ts`, `hooks/useOverviewFilters.ts`, `apps/web/src/domains/categories/hooks/useCategoryMutations.ts`
- **Pronto quando:** `useTrends` busca com mês e contas e mantém os dados anteriores ao trocar; `useOverviewFilters` devolve `chart` e `setChart` (`replace`) e `setFilters` preserva o tipo; editar e excluir categoria invalidam `['dashboard']`; `typecheck` passa.

## [x] T04 [Front] Moldura do gráfico, seletor e Receitas × despesas

- **Cobre:** RN05; CA01 a CA03, CA06 a CA09, CA11, CA13 a CA16
- **Depende de:** T02, T03
- **Arquivos:** `apps/web/src/domains/dashboard/components/{OverviewHero,TrendChart,TrendChartSelector,TrendLegend,TrendChartFrame,IncomeExpenseBars,TrendTooltip,TrendTable}.tsx` (+ `TrendChart.spec.tsx`), `{OverviewScreen,BalanceHero}.tsx` (+ `OverviewScreen.spec.tsx`), `apps/web/src/shared/styles/globals.css`
- **Pronto quando:** o hero do desktop tem saldo, seletor e legenda na mesma linha e o gráfico abaixo; no celular, a seção "Receitas e despesas" fica entre o saldo e a grade; o teste do componente mostra os três botões com `aria-pressed`, a troca de tipo na URL, o destaque e os rótulos, o tooltip com "Novembro 2026", "Receitas R$ 6.850,00" e "Despesas R$ 4.312,40", a tabela para leitor de tela, o carregando e o erro com "Tentar de novo" sem esconder saldo e faixa, e nada do gráfico sem transações; 6 meses e sem eixo no celular.

## [x] T05 [Front] Gráfico "Saldo"

- **Cobre:** RN08; CA17 a CA20, CA22
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/dashboard/components/BalanceLineChart.tsx`, `TrendTooltip.tsx`, `TrendTable.tsx` (+ `TrendChart.spec.tsx`)
- **Pronto quando:** com "Saldo" escolhido, a linha tem um ponto por mês até hoje, o eixo desce abaixo do zero com saldo negativo, sem legenda; o tooltip mostra "Saldo R$ 18.430,55" e "em 22/11" no mês atual; a tabela traz os saldos (teste do componente).

## [x] T06 [Front] Gráfico "Por categoria"

- **Cobre:** RN09; CA23, CA24, CA26 a CA28
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/dashboard/components/CategoryStackedBars.tsx`, `TrendLegend.tsx`, `TrendTooltip.tsx`, `TrendTable.tsx` (+ `TrendChart.spec.tsx`)
- **Pronto quando:** com "Por categoria" escolhido, cada mês tem a barra empilhada com as cores das categorias e "Outras"; a legenda mostra as séries (abaixo do gráfico no celular); o tooltip lista as categorias do mês, maior primeiro, e o total; a tabela traz total e séries (teste do componente).

## [x] T07 [Front] Verificação no celular e nos artboards

- **Cobre:** CA01, CA07, CA13 (visual)
- **Depende de:** T04, T05, T06
- **Arquivos:** `implementation.md` (Como testar e Divergências do design)
- **Pronto quando:** o "Como testar" lista os passos manuais (desktop contra o `Main.dc.html`; 390px contra o `MobileDashboard.dc.html`, sem rolagem horizontal; tooltip por toque; os três tipos) e as divergências estão registradas. Os CAs visuais ficam ⚠️ até o dev confirmar no navegador.

## [~] T08 [Docs] Fechamento e quality gate

- **Cobre:** CA12
- **Depende de:** T01 a T07
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`, `spec.md`
- **Pronto quando:** `CLAUDE.md` cita a rota e o gráfico; o `frontend.md` registra a decisão da biblioteca e o padrão do gráfico mensal; `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz, com o resultado no `implementation.md`.
