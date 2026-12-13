# Tarefas — #24 Calendário de gastos

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Rota `GET /dashboard/daily` com a despesa de cada dia e o pico

- **Cobre:** RN01, RN02, RN03, RN04, RN05, RN08, RN10, RN11; CA07, CA08, CA09 (lado da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.daily.ts` (+ `.spec.ts`), `dashboard.controller.ts`, `dashboard.routes.ts` (+ `.spec.ts`)
- **Pronto quando:** a rota exige sessão, valida `month` e `accounts`, devolve todos os dias do mês com a despesa (0 sem despesa) e o pico só entre os dias até hoje, com a descrição da maior despesa; a soma dos dias bate com a `expense` da overview; os testes de `dashboard.daily.spec.ts`, `dashboard.routes.spec.ts` e `route-coverage.spec.ts` passam.

## [x] T02 [Front] Funções puras do calendário e link do dia para o extrato

- **Cobre:** RN05, RN06, RN07, RN09, RN10; CA03, CA04, CA05, CA06, CA10 (textos), CA11 (link), CA16 (rótulos)
- **Depende de:** T01 (formato da resposta)
- **Arquivos:** `apps/web/src/domains/dashboard/services/dashboard.ts`, `utils/spending-calendar.ts` (+ `.spec.ts`), `utils/statement-links.ts` (+ `.spec.ts`)
- **Pronto quando:** `buildSpendingCalendar` monta as semanas de domingo a sábado (4 a 6 linhas), os tons pela regra por posição, a média do mês atual, passado e futuro; `dayTooltip` e `dayLabel` dão os textos da spec; `dayStatementHref` gera `de` = `ate` = a data, `tipo=despesa` e as contas, com ida e volta pelo `parseStatementFilters`; os testes da T23 em `statement-links.spec.ts` seguem verdes.

## [x] T03 [Front] Widget "Gastos por dia" na Visão geral

- **Cobre:** CA01, CA02, CA04, CA05, CA09, CA10, CA11, CA12, CA13, CA14, CA15, CA16, CA17
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/dashboard/hooks/useDailySpending.ts`, `components/SpendingCalendar.tsx` (+ `.spec.tsx`), `components/OverviewScreen.tsx` (+ `.spec.tsx`), `.specs/guidelines/frontend.md`
- **Pronto quando:** o widget aparece depois de "Gastos por categoria" no desktop e no celular, com média, grade, tons, futuros tracejados, pico, legenda, tooltip no desktop, links só nos dias com despesa e os estados carregando, erro e vazio; some no estado vazio da T21; os testes do componente e da tela passam; o `frontend.md` registra a decisão sobre biblioteca de gráficos; `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz. A verificação visual, o tooltip com Tab, o voltar do navegador e a atualização ao vivo ficam ⚠️ para o dev.
