# Tarefas — #20 Orçado × realizado e livre para gastar

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Service do acompanhamento do mês

- **Cobre:** RN01–RN04, RN11, RN13 · CA01, CA02, CA03, CA11 (dados), CA16, CA17, CA18
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/budgets/budgets.progress.ts`, `budgets.progress.spec.ts`
- **Pronto quando:** `getBudgetProgress(userId, month, day)` devolve gasto, comprometido e histórico por categoria principal, `daily`, `commitments` e `nextMonthCommitted`, e o spec cobre os cenários do plano (subcategoria, troca de `day`, receita e transferência, mês passado, futuro e seguinte).

## [x] T02 [Back] Rota `GET /budgets/progress`

- **Cobre:** RN01 · CA01, CA20
- **Depende de:** T01
- **Arquivos:** `budgets.controller.ts`, `budgets.routes.ts`, `budgets.routes.spec.ts`, `apps/api/src/isolation.spec.ts`
- **Pronto quando:** a rota responde 200 com o formato do plano, 400 com mês inválido e 401 sem sessão; o isolamento prova que o outro usuário não entra; `route-coverage.spec.ts` passa.

## [x] T03 [Banco] Despesas futuras no seed

- **Cobre:** CA21
- **Depende de:** —
- **Arquivos:** `packages/database/src/seed/fixtures.ts`, `seed.ts`, `seed.spec.ts`
- **Pronto quando:** o seed grava a internet no fim do mês atual (quando há dia depois de hoje), uma despesa futura em categoria sem orçamento e os R$ 1.650,00 de Moradia no mês seguinte; o saldo de hoje das contas não muda; `seed.spec.ts` confere.

## [x] T04 [Front] Service, hook e invalidação

- **Cobre:** RN03 (atualização depois de lançar ou excluir)
- **Depende de:** T02
- **Arquivos:** `domains/budgets/services/budgets.ts`, `hooks/useBudgetProgress.ts`, `domains/transactions/hooks/useCreateTransaction.ts`
- **Pronto quando:** `useBudgetProgress(month)` busca a rota com `keepPreviousData`; criar, editar e excluir transação invalida `['budgets']` (teste do `invalidateTransactionQueries`).

## [x] T05 [Front] Linhas com gasto, restante, percentual e nível

- **Cobre:** RN08, RN09, RN10 · CA09, CA10, CA12 (regras)
- **Depende de:** T04
- **Arquivos:** `domains/budgets/utils/budget-rows.ts`, `budget-rows.spec.ts`
- **Pronto quando:** cada linha tem `spent`, `committed`, `remaining`, `percent`, `level` e `history`; os testes cobrem as bordas 90% e 100% e a linha sem orçamento.

## [x] T06 [Front] Resumo do mês (livre, valor diário, ritmo, fases)

- **Cobre:** RN05, RN06, RN07 · CA04, CA05, CA06, CA07, CA16, CA18 (regras)
- **Depende de:** T05
- **Arquivos:** `domains/budgets/utils/budget-progress.ts`, `budget-progress.spec.ts`
- **Pronto quando:** `buildProgressSummary` devolve livre só das orçadas, valor diário contando hoje, ideal e distância do ritmo no mês atual, e o comportamento de passado e futuro, com teste para cada caso da spec.

## [x] T07 [Front] Gráfico de ritmo e mini-histórico (funções e componentes)

- **Cobre:** CA08, CA11
- **Depende de:** T06
- **Arquivos:** `utils/pace-chart.ts`, `utils/history-bars.ts` (+ specs), `components/PaceChart.tsx`, `components/HistoryBars.tsx`
- **Pronto quando:** os caminhos do gasto acumulado, do comprometido em degraus, do ideal, do limite e de hoje, as marcas do eixo, as datas e as barras dos 6 meses estão testados; os componentes desenham a partir deles.

## [x] T08 [Front] Bloco "Ritmo do mês"

- **Cobre:** CA04, CA05, CA06, CA07, CA16, CA18, CA23
- **Depende de:** T07
- **Arquivos:** `components/PaceSection.tsx`, `components/BudgetsScreen.tsx`, `BudgetsScreen.spec.tsx`
- **Pronto quando:** a tela mostra rótulo, valor, frase, os 4 cartões e o gráfico no mês atual, no passado, no futuro e no mês sem orçamento (com o convite para definir); erro em qualquer das três consultas mostra "Tentar de novo".

## [x] T09 [Front] Colunas da tabela e barra de progresso

- **Cobre:** CA09, CA10, CA11, CA12
- **Depende de:** T07
- **Arquivos:** `components/BudgetTable.tsx`, `components/BudgetProgressBar.tsx`, `shared/styles/globals.css`, `BudgetsScreen.spec.tsx`
- **Pronto quando:** a tabela tem Gasto (com "+ comprometido"), Restante, Progresso (gasto, hachura e marcador de hoje) e 6 meses, com as cores por nível; a linha sem orçamento mostra gasto, "—" e "Definir orçamento".

## [x] T10 [Front] "Pede atenção"

- **Cobre:** RN12 · CA13, CA14, CA15, CA17
- **Depende de:** T06
- **Arquivos:** `utils/attention-items.ts` (+ spec), `components/AttentionSection.tsx`, `BudgetsScreen.spec.tsx`
- **Pronto quando:** os cinco tipos de aviso aparecem na ordem e com os textos do plano, o "próximo mês" só no mês atual, o vazio e o lembrete de excluir compromisso cancelado.

## [x] T11 [Front] Versão mobile

- **Cobre:** CA22
- **Depende de:** T08, T09, T10
- **Arquivos:** `components/BudgetList.tsx`, `PaceSection.tsx`, `BudgetsScreen.spec.tsx`
- **Pronto quando:** no celular aparecem livre com valor diário, gráfico compacto, cartões Orçado/Gasto/Usado, a lista com "restam"/"passou", barra e detalhe com o comprometido, e a "Pede atenção" abaixo.

## [x] T12 [Front] Dica "já comprometido" no formulário

- **Cobre:** CA19
- **Depende de:** T05
- **Arquivos:** `components/BudgetFormDialog.tsx`, `BudgetsScreen.spec.tsx`
- **Pronto quando:** a categoria com comprometido no mês mostra "já comprometido: R$ X" abaixo do campo; sem comprometido, nada aparece.

## [x] T13 [Docs] Fechamento

- **Cobre:** CA24, CA25
- **Depende de:** T01–T12
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:** `lint`, `format:check`, `typecheck`, `test` e `build` passam; o `CLAUDE.md` cita a rota e a tela novas; divergências do design e roteiro "Como testar" registrados; CA24 fica ⚠️ até o dev conferir.

## [x] T14 [Front] Hover e animação nos gráficos

- **Cobre:** CA26, CA27
- **Depende de:** T07, T09
- **Arquivos:** `utils/pace-chart.ts` (+ spec), `utils/history-bars.ts`, `components/{PaceChart,PaceTooltip,HistoryBars,BudgetProgressBar,PaceSection}.tsx`, `PaceChart.spec.tsx`, `HistoryBars.spec.tsx`, `shared/styles/globals.css`
- **Pronto quando:** o hover mostra o detalhe do dia no gráfico e do mês nos 6 meses; gráfico e barras animam na entrada e na troca de mês, e nada anima com "reduzir movimento".

## [x] T15 [Front] Hover e animação nos gráficos de Contas

- **Cobre:** pedido do dev fora da issue: as interações da T14 também em Contas
- **Depende de:** T14
- **Arquivos:** `domains/accounts/components/{NetWorthChart,NetWorthTooltip,Sparkline,AssetComposition,AccountRow}.tsx`, `utils/sparkline.ts` (+ spec), `Sparkline.spec.tsx`, `AssetComposition.spec.tsx`, `NetWorthChart.spec.tsx`, `AccountsScreen.spec.tsx`, `shared/styles/globals.css`
- **Pronto quando:** o patrimônio se desenha na entrada; a mini-linha de cada conta mostra mês e saldo no hover; a composição mostra conta, saldo e fatia no hover da faixa ou da legenda e as faixas crescem; nada anima com "reduzir movimento".
