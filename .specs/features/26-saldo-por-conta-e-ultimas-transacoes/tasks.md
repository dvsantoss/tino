# Tarefas — #26 Widgets: saldo por conta e últimas transações

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] Rotas `GET /dashboard/accounts` e `GET /dashboard/recent`

- **Cobre:** RN01, RN02, RN03, RN05, RN06, RN09, RN10; CA02, CA04, CA05, CA06, CA07, CA08, CA09 (lado da API)
- **Depende de:** —
- **Arquivos:** `apps/api/src/modules/dashboard/dashboard.overview.ts` (+ `.spec.ts`), `dashboard.accounts.ts` (+ `.spec.ts`), `dashboard.recent.ts` (+ `.spec.ts`), `dashboard.controller.ts`, `dashboard.routes.ts` (+ `.spec.ts`), `apps/api/src/modules/transactions/transactions.service.ts`
- **Pronto quando:** as duas rotas exigem sessão e validam `month` e `accounts`; `accounts` devolve o saldo de cada conta ativa na data do hero, com a soma igual ao `balance.end` da overview; `recent` devolve as 6 últimas do mês até hoje, com a transferência numa linha só; o extrato continua igual depois da extração de `findStatementItems`; os testes da API passam.

## [x] T02 [Front] Service, hooks e funções puras

- **Cobre:** RN04, RN07, RN10; CA02, CA03, CA04, CA11 (lógica)
- **Depende de:** T01 (formato das respostas)
- **Arquivos:** `apps/web/src/domains/dashboard/services/dashboard.ts`, `hooks/useAccountBalances.ts`, `hooks/useRecentTransactions.ts`, `utils/account-bars.ts` (+ `.spec.ts`), `utils/recent-labels.ts` (+ `.spec.ts`), `utils/statement-links.ts` (+ `.spec.ts`)
- **Pronto quando:** `buildAccountBars` ordena, calcula a fração e marca o negativo; `recentDayLabel` dá "Hoje", "Ontem" ou "20 nov"; os links do extrato do mês e do detalhe saem com mês, contas e `transacao=`; os testes passam.

## [x] T03 [Front] Widgets na Visão geral

- **Cobre:** RN06, RN07, RN08; CA01, CA06, CA08, CA10, CA11, CA12, CA13, CA14, CA15, CA16, CA17, CA18
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/dashboard/components/RecentTransactions.tsx` (+ `.spec.tsx`), `components/AccountBalances.tsx` (+ `.spec.tsx`), `components/OverviewScreen.tsx` (+ `.spec.tsx`)
- **Pronto quando:** no desktop, "Saldo por conta" (1/3) à esquerda e "Últimas transações" (2/3) à direita aparecem numa linha depois do Sankey (lados invertidos a pedido do dev); no celular, "Saldo por conta" e depois "Últimas transações", a última seção; com contas e sem transações, só "Saldo por conta"; cada widget tem carregando, erro e vazio; os testes passam; `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam na raiz. A verificação visual e a atualização ao vivo ficam ⚠️ para o dev.
