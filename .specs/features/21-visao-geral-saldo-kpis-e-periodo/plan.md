# Plano — #21 Visão geral: saldo, KPIs e período

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/21-visao-geral-saldo-kpis-e-periodo`

## Abordagem

- **A API soma; o web calcula a exibição.** Uma rota nova, `GET /dashboard/overview?month=&accounts=`, devolve só agregados em centavos: o saldo das contas no início e no fim do período, as receitas e despesas do mês e as dos 6 meses anteriores. Variação, percentuais, taxa de poupança, média, setas e cores saem de **funções puras no web**, como na T20 (`buildProgressSummary`) e na T10 (`netWorthVariation`). Cada regra da spec ganha um teste unitário barato.
- **Livre para gastar reaproveita a T20 inteira.** A Dúvida 4 tirou o livre do filtro de contas, então ele depende só do mês. A tela usa os hooks que já existem (`useCategories`, `useBudgets`, `useBudgetProgress`) e as funções `buildBudgetRows` + `buildProgressSummary`. Assim o valor é **o mesmo da tela Orçamentos por construção** (RN09), e não uma segunda implementação que poderia divergir. Se o usuário já abriu Orçamentos, os dados vêm do cache do TanStack Query.
- **Módulo novo `dashboard`** na API e domínio novo `dashboard` no web. As T22 a T26 acrescentam as próprias rotas (`/dashboard/…`) e componentes nele.
- **O período é um mês** (`MonthKey`, Dúvida 2), lido e gravado na URL com os helpers de Orçamentos (`?mes=`). As contas ficam em `?conta=a,b`, no formato do extrato (T16).
- **Descartado:** devolver da API os textos e percentuais já prontos (a resposta ficaria presa à tela), e recalcular o livre para gastar na rota nova (seria uma segunda cópia da lógica da T20).

## O que já existe e será reaproveitado

- `@repo/shared`: `today`, `monthPeriod`, `monthStart`, `monthEnd`, `addDays`, `addMonths`, `MonthKey` e helpers (`isMonthKey`, `shiftMonthKey`, `monthKeyToDate`, `toMonthKey`), `toDbDate`/`fromDbDate`, `formatBRL`, `formatDate` (`longDay` já escreve "1º de novembro"; `month`, `monthYear`, `shortMonthYear`, `numericDayMonth`).
- API: `authenticate`, `validate`, o client `prisma`, `startTestServer`, `sessionCookie`; a soma de saldo segue o `accounts.net-worth.ts` (saldo inicial + `aggregate` até a data), e a soma por tipo segue o `summarizeTransactions`.
- Web: `Topbar` (`mobileBrand`), `Money`, `Button`, `Dialog`, `DialogHeader`, `CalendarIcon`, `ChevronDownIcon`, `ChevronLeftIcon`/`ChevronRightIcon`, `useMediaQuery`; `parseBudgetMonth`/`serializeBudgetMonth` e o padrão do `useBudgetMonth` (mês na URL e mês atual fixo enquanto a tela está aberta); `progressPhase`, `buildBudgetRows`, `buildProgressSummary` e os hooks de orçamento; `CheckboxRow` e `toggle` dos filtros do extrato; `activeAccountsInOrder`; `useAccounts`; o padrão de seta + texto para leitor de tela do `NetWorthVariation`.
- `invalidateTransactionQueries` e as mutações de contas passam a invalidar também a Visão geral.

## Mudanças por camada

### Banco

Sem migration nem mudança no `schema.prisma`. As consultas usam o índice que já existe em `transactions (user_id, date)`. O seed já tem 12 meses de receitas e despesas e não muda.

### API

Módulo novo `apps/api/src/modules/dashboard/`, no formato do `budgets`: `dashboard.routes.ts` → `dashboard.controller.ts` → `dashboard.overview.ts` (service por responsabilidade, como o `budgets.progress.ts`), com `dashboard.schema.ts`. O router entra no `server.ts`.

**Rota:** `GET /dashboard/overview?month=YYYY-MM&accounts=<uuid>,<uuid>`, autenticada (`authenticate` → `validate({ query })`).

- `month` obrigatório; inválido é 400 "Mês inválido." (o web sempre manda o mês, mesmo o atual).
- `accounts` opcional, lista separada por vírgula de uuids (`backend.md`); malformado é 400. O schema próprio repete o `commaList` do extrato, que é privado do `transactions.schema.ts` (não mexo nele: código pré-existente).
- **Conta de outro usuário, arquivada ou inexistente é ignorada**, sem erro (CA14): o service cruza a lista com as contas ativas do usuário. Se nada sobrar, vale "todas as contas".

**Resposta** (centavos, datas `YYYY-MM-DD`):

```ts
type DashboardOverview = {
  month: MonthKey;
  today: IsoDate; // o "hoje" usado nos cálculos
  // Contas ativas que entraram no saldo, já filtradas; [] = usuário sem conta ativa
  accountIds: string[];
  filtered: boolean; // a lista veio do filtro (false = todas as contas)
  hasTransactions: boolean; // alguma transação do usuário, em qualquer mês (estado vazio)
  balance: {
    start: number; // saldo no dia anterior ao 1º do mês
    end: number; // saldo no fim do mês, ou hoje se o mês ainda não acabou (ou é futuro)
    endDate: IsoDate;
  };
  // Mês inteiro, inclusive o lançado com data futura (Dúvida 7); valores positivos
  income: number;
  expense: number;
  // Os 6 meses anteriores ao da tela, do mais antigo ao mais recente (o último é o "vs")
  history: { month: MonthKey; income: number; expense: number }[];
};
```

**Service** (`getDashboardOverview(userId, { month, accounts }, day = today())`, o `day` por parâmetro como em `accounts.balances.ts`, para o teste controlar o "hoje"):

1. Contas ativas do usuário (`id`, `initialBalance`); `accountIds` = as ativas que estão no filtro, ou todas sem filtro.
2. **Saldo** (RN04, RN05): saldo inicial das contas de `accountIds` + `transaction.aggregate` de `amount` com `accountId in accountIds` e `date <= data`, para as duas datas (`addDays(monthStart, -1)` e `endDate = min(monthEnd, day)`; mês futuro → `day`). Todos os tipos entram, inclusive transferências: é o saldo das contas (CA13). Sem conta ativa, tudo zero.
3. **Receitas e despesas** (RN06, RN07): um `transaction.groupBy({ by: ['date', 'type'] })` com `userId`, `type in [INCOME, EXPENSE]` e `date` do 1º dia de 6 meses antes até o fim do mês da tela, com `_sum.amount`. O resultado é separado por mês no código. **Com filtro**, também `accountId in accountIds`. **Sem filtro**, nenhum filtro de conta: entram as contas arquivadas, como no extrato e em Orçamentos. Assim "Despesas" bate com o resumo de Transações e com o gasto + comprometido de Orçamentos.
4. `hasTransactions`: `transaction.findFirst({ where: { userId }, select: { id: true } })`.

Tudo filtra por `userId` (RN01). Leitura sem escrita: sem `$transaction`.

**Contrato:** rota nova, aditiva; nada muda nas rotas existentes.

### Web

**Página** `app/(app)/page.tsx`: monta o `OverviewScreen` dentro de um `Suspense` (lê `useSearchParams`, como Orçamentos), com o fallback "Carregando visão geral…".

**Service, hooks e filtros** (`domains/dashboard`):

- `services/dashboard.ts`: tipo `DashboardOverview` e `getDashboardOverview({ month, accountIds })` (manda `accounts` só com filtro).
- `hooks/useOverview.ts`: `DASHBOARD_QUERY_KEY = ['dashboard']`; `queryKey: [...DASHBOARD_QUERY_KEY, 'overview', month, accountIds]`, `placeholderData: keepPreviousData` (os números anteriores ficam até chegarem os novos).
- `hooks/useOverviewFilters.ts`: mês e contas na URL. O mês segue o `useBudgetMonth` (mês atual fixo enquanto a tela está aberta; o atual não vai para a URL). As contas vêm de `?conta=` (uuids válidos, sem repetidos). Trocar é `router.push`, para o voltar desfazer.
- `invalidateTransactionQueries` (transações) e `useInvalidateAccounts` (contas) passam a invalidar `DASHBOARD_QUERY_KEY` (CA17). Orçamento salvo ou copiado já invalida `BUDGETS_QUERY_KEY`, que alimenta o livre.

**Funções puras** (`domains/dashboard/utils`, cada uma com spec):

- `overview-filters.ts`: `parseOverviewFilters(params, currentMonth)` e `serializeOverviewFilters(filters, currentMonth)`, reaproveitando `parseBudgetMonth`/`serializeBudgetMonth` para o mês; `?conta=` com uuids válidos; ordem estável na URL.
- `balance-variation.ts`: `balanceVariation(overview, phase)` → `{ direction: 'up' | 'down' | 'flat', amount, percent: number | null, suffix }`, ou `null` no mês futuro (Dúvida 1). `percent` é nulo com saldo de início `<= 0`. `suffix`: "desde 1º de novembro" (atual) ou "em outubro" (passado).
- `month-comparison.ts`: `compareWithPrevious(current, previous, kind: 'income' | 'expense')` → `{ direction, percent, tone, previousMonth }`. `tone` pelo efeito no bolso (Dúvida 6): receita subindo ou despesa caindo é `positive`, o contrário é `alert`, igual é `neutral`. Anterior zerado → `{ kind: 'no-previous' }`.
- `savings-rate.ts`: `savingsRate(income, expense)` (razão; `null` sem receitas) e `averageSavingsRate(history)` (média das taxas dos meses com receita; `null` se nenhum, Dúvida 8).
- `percent.ts`: `formatPercent(ratio)` → "18,1%", 1 casa, "−" no negativo, sem "−0,0%". Local do domínio: o `asset-composition.ts` tem um igual, mas não é refatorado aqui.
- `overview-labels.ts`: `periodButtonLabel(month)` → "1 – 30 nov 2026" (desktop); `accountFilterLabel(accountIds, accounts, filtered)` → "Todas as contas", o nome da conta ou "2 contas"; `accountCountLabel(n)` → "4 contas" / "1 conta".

**Componentes** (`domains/dashboard/components`):

- `OverviewScreen` — monta a topbar e o conteúdo. Junta o estado de `useOverview`, `useAccounts` e os três hooks de orçamento do mês: carregando ou erro de qualquer um vale para a tela toda, com "Não foi possível carregar a visão geral." e "Tentar de novo", que refaz todas (CA16). Ordem: topbar → (celular) linha do filtro de contas → `BalanceHero` → `OverviewStats`, ou `OverviewEmptyState`.
- **Topbar (desktop):** `actions` = `PeriodButton` ("1 – 30 nov 2026" com `CalendarIcon`) + `AccountFilterButton` ("Todas as contas" com `ChevronDownIcon`) + `NewTransactionButton`. Botões de 36px, borda `line`, como no artboard.
- **Celular:** a `Topbar` com `mobileBrand` e o `PeriodButton` em "Novembro 2026" com seta (44px). O avatar do artboard não entra: a moldura já tem o "Mais", como nas outras telas (divergência registrada). O `AccountFilterButton` vai numa linha logo abaixo do cabeçalho, em largura total (Dúvida 3).
- `PeriodDialog` — `Dialog` "Período": setas ‹ › do ano e a grade dos 12 meses (4×3), com o mês escolhido marcado (`aria-pressed`). Clicar num mês aplica e fecha. Tela cheia no celular, com o `DialogHeader`.
- `AccountFilterDialog` — `Dialog` "Contas": "Todas as contas" e as contas ativas em `CheckboxRow` (ordem do `activeAccountsInOrder`), com "Aplicar". Desmarcar todas é o mesmo que "Todas as contas".
- `BalanceHero` — `<section aria-label="Saldo">`: rótulo `type-label` "Saldo total · 4 contas", "R$" (28px, `text-muted`) + valor em Plex Mono (`type-figure`, 64px desktop / 48px celular, sem símbolo) e a linha da variação (`BalanceVariation`: seta `aria-hidden`, "Subiu"/"Caiu" em `sr-only`, `Money` sem sinal, percentual entre parênteses; `text-positive`/`text-alert`; sem variação: "Sem variação desde 1º de novembro" em `text-muted`).
- `OverviewStats` — `<section aria-label="Resumo de novembro">`. Desktop: grade `auto-fit minmax(210px, 1fr)` com bordas, células com `type-label`, valor em Archivo 800 28px e linha 13px. Celular: 2×2, valor 22px sem centavos e comparação curta em mono 12px. Células:
  - **Receitas / Despesas:** "↑ 18,1% vs outubro" (celular: "↑ 18,1%"), na cor do `tone`; sem anterior: "Sem receitas em outubro" / "Sem despesas em outubro".
  - **Taxa de poupança** (celular "Poupança"): "37,0%" ou "—"; linha "Média dos últimos 6 meses: 22,8%" (celular "média 22,8%"), omitida sem média.
  - `FreeToSpendCell` — fundo `bg-surface`, como no artboard. A partir do `ProgressSummary` da T20: atual "Até 30/11 · cerca de R$ 31 por dia" (celular "~R$ 31/dia até 30/11"); futuro "Em janeiro · cerca de R$ X por dia"; passado, rótulo "Sobrou em outubro"; livre negativo, rótulo "Passou do orçamento" e valor em `text-alert`, sem valor diário; zero, R$ 0,00 sem valor diário. Sem orçamento (`hasBudget` falso): "Sem orçamento" e o link "Criar orçamento →" para `/orcamentos?mes=…` (Dúvida 4).
- `OverviewEmptyState` — sem conta ativa (`accountIds` vazio e sem filtro): "Comece criando uma conta" com o link para `/contas`, no lugar do saldo e da faixa. Com contas e `hasTransactions` falso: o saldo aparece e, no lugar da faixa, "Nenhuma transação ainda" com o botão que abre o "Nova transação" (contexto da moldura) (Dúvida 9).

**Artboards:** `Main.dc.html` (topbar, hero sem o gráfico, faixa) e `MobileDashboard.dc.html` (cabeçalho, saldo, grade). Vão para "Divergências do design" no `implementation.md`: o espaço do gráfico vazio até a T22, o avatar do cabeçalho do celular, a linha do filtro de contas no celular e o estado vazio sem artboard.

## Arquivos

| Ação    | Arquivo                                                                                                                                                                                                                       | Motivo                                     |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| criar   | `apps/api/src/modules/dashboard/dashboard.{routes,controller,schema,overview}.ts`                                                                                                                                             | Rota `GET /dashboard/overview`             |
| criar   | `apps/api/src/modules/dashboard/dashboard.overview.spec.ts` · `dashboard.routes.spec.ts` · `dashboard.schema.spec.ts`                                                                                                         | Service com "hoje" fixo, rota e query      |
| alterar | `apps/api/src/server.ts`                                                                                                                                                                                                      | Montar o `dashboardRouter`                 |
| alterar | `apps/api/src/isolation.spec.ts`                                                                                                                                                                                              | Dados de outro usuário fora da Visão geral |
| criar   | `apps/web/src/domains/dashboard/services/dashboard.ts`                                                                                                                                                                        | Tipo e chamada da rota                     |
| criar   | `apps/web/src/domains/dashboard/hooks/{useOverview,useOverviewFilters}.ts`                                                                                                                                                    | Consulta e filtros na URL                  |
| criar   | `apps/web/src/domains/dashboard/utils/{overview-filters,balance-variation,month-comparison,savings-rate,percent,overview-labels}.ts` (+ specs)                                                                                | Regras da spec em funções puras            |
| criar   | `apps/web/src/domains/dashboard/components/{OverviewScreen,PeriodButton,PeriodDialog,AccountFilterButton,AccountFilterDialog,BalanceHero,OverviewStats,FreeToSpendCell,OverviewEmptyState}.tsx` (+ `OverviewScreen.spec.tsx`) | Tela                                       |
| alterar | `apps/web/src/app/(app)/page.tsx`                                                                                                                                                                                             | Montar o `OverviewScreen` com `Suspense`   |
| alterar | `apps/web/src/domains/transactions/hooks/useCreateTransaction.ts` · `apps/web/src/domains/accounts/hooks/useAccountMutations.ts`                                                                                              | Invalidar `DASHBOARD_QUERY_KEY`            |
| alterar | `CLAUDE.md` · `.specs/guidelines/frontend.md`                                                                                                                                                                                 | Rota e tela novas (ao fechar a feature)    |

## Testes

- **`dashboard.overview.spec.ts`** (service com `day` fixo): saldo de início e fim no mês atual, passado e futuro, igual ao patrimônio com as mesmas contas (CA02, Dúvida 1); transação futura fora do saldo; filtro de contas no saldo, na contagem e nos fluxos (CA12); transferência entre conta filtrada e de fora muda o saldo e não entra em receitas e despesas (CA13); conta arquivada, de outro usuário ou inexistente no filtro é ignorada e lista vazia vira todas (CA14); receitas e despesas do mês inteiro, inclusive com data futura, sem transferências (CA05, Dúvida 7); sem filtro, despesa de conta arquivada entra nos fluxos e não no saldo; `history` com os 6 meses anteriores, mês sem lançamento com zero; `hasTransactions`.
- **`dashboard.routes.spec.ts`**: 200 com o formato, 400 com mês ou conta malformados, 401 sem sessão. **`dashboard.schema.spec.ts`**: lista com vírgulas, repetidos e vazia. **`isolation.spec.ts`**: contas e transações do outro usuário não entram (RN01). O `route-coverage.spec.ts` já cobre a rota nova.
- **Utils do web**: `balance-variation.spec.ts` (sobe, cai, zero, início `<= 0` sem percentual, passado "em outubro", futuro nulo; CA03, CA04); `month-comparison.spec.ts` (tons pelo efeito, igual, anterior zerado; CA06, CA07); `savings-rate.spec.ts` (37,0%, negativa, sem receita, média ignorando meses sem receita; CA08); `percent.spec.ts` (arredondamento, negativo, zero); `overview-filters.spec.ts` (mês inválido vira o atual, uuid malformado descartado, mês atual fora da URL; CA01, CA14); `overview-labels.spec.ts` (rótulo do período, "1 conta", "2 contas").
- **Componente** (`OverviewScreen.spec.tsx`, jsdom, services mockados, `vi.useFakeTimers({ toFake: ['Date'] })`): valores do exemplo do artboard (CA02, CA05, CA08, CA09); trocar de mês e de contas muda a URL e a consulta (CA11, CA12); livre sem orçamento com o link (CA10); estados vazio sem conta e sem transação (CA15); carregando e erro com "Tentar de novo" (CA16); invalidação depois de lançar uma transação (CA17); "subiu"/"caiu" e nomes acessíveis dos botões (CA19).
- **Só manual:** comparação com os artboards (CA02 visual), celular em 390px (CA18) e a parte visual do CA15.
- **Quality gate:** `pnpm lint`, `format:check`, `typecheck`, `test` e `build` na raiz (CA20).

## Riscos e rollback

| Risco                                                       | Mitigação                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Web e API discordarem do "hoje" na virada do dia            | O web usa o `today` da resposta para a fase do mês e os textos, como na T20                            |
| Saldo da Visão geral diferente do patrimônio da tela Contas | Mesma conta (saldo inicial + transações até a data, só contas ativas); um teste compara os dois        |
| "Despesas" diferente do gasto de Orçamentos                 | Esperado e explicável: Despesas soma todas as categorias e o livre, só as orçadas (T20, Dúvida 3)      |
| Quatro consultas na tela (visão geral + três de orçamento)  | Aceito: as de orçamento já existem e ficam em cache; a regra do livre continua num lugar só            |
| Filtro de contas e saldo das contas arquivadas              | Arquivada nunca entra no saldo nem aparece no filtro; sem filtro, os fluxos a incluem, como no extrato |

**Rollback:** sem migration. Reverter o código remove a rota (aditiva) e a Visão geral volta a ter só a topbar.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (não há gráfico nesta feature; o ECharts fica para a T22)
- [x] Mudança de contrato de API — **rota nova** `GET /dashboard/overview` (aditiva, autenticada); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
