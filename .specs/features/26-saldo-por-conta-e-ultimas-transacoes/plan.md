# Plano — #26 Widgets: saldo por conta e últimas transações

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/26-saldo-por-conta-e-ultimas-transacoes`

## Abordagem

- **Duas rotas novas no módulo `dashboard`, uma por widget:** `GET /dashboard/accounts?month=&accounts=` (saldo de cada conta) e `GET /dashboard/recent?month=&accounts=` (as 6 últimas transações). Mesma query (`overviewQuerySchema`) e mesmo `resolveOverviewAccounts` da Visão geral, como T23 a T25. Uma rota por widget dá a cada um carregando e erro próprios (CA14), no padrão dos outros widgets.
- **Saldo na mesma data do hero (RN02, Dúvida 1).** A regra "hoje no mês atual e no futuro, último dia do mês no passado" hoje vive dentro de `getDashboardOverview`. Ela sai para uma função `overviewEndDate(month, day)`, usada pela overview e pela rota nova: uma regra só, então a soma do widget não tem como divergir do Saldo total.
- **"Últimas transações" reaproveita o extrato (RN05, RN06, Dúvida 6).** A rota monta o `where` com o mesmo `buildStatementWhere` do extrato (período = do dia 1 até `min(fim do mês, hoje)`, contas do filtro) e lê as linhas pelo mesmo mapeamento do `listTransactions`, que sai para uma função exportada. Assim a transferência vem numa linha só, com De → Para, e o filtro que pega só uma das pontas se comporta como no extrato; a ordem é a do extrato (data, depois `createdAt`, depois `id`, todos decrescentes), que já é "empate na data, a lançada por último primeiro".
- **O web faz a conta de exibição** em funções puras: ordem das contas, fração da barra e tom (Dúvida 2), e o rótulo de data "Hoje" / "Ontem" / "22 nov" do celular.
- **Descartado:** reaproveitar o `GET /transactions` no web (traria 50 linhas para mostrar 6 e não sabe cortar em "hoje" sem o web calcular o período); usar o `GET /accounts` (dá o saldo de hoje de todas as contas, sem período nem filtro, e o patrimônio da tela Contas seguiria outra regra que a do hero); uma rota só para os dois widgets (um erro derrubaria os dois).

## O que já existe e será reaproveitado

- **API:** `overviewQuerySchema`, `resolveOverviewAccounts`, `authenticate`, `validate`; `buildStatementWhere` (`transactions.filters.ts`), a ordem `LIST_ORDER`, o `include`, `categoryLabel` e `findTransferDestinations` do `listTransactions`; `monthKeyToDate`, `monthEnd`, `toDbDate`, `today` de `@repo/shared`; `startTestServer` e `sessionCookie` nos testes de rota.
- **Web:** `useOverviewFilters`, `DASHBOARD_QUERY_KEY` e a invalidação de `['dashboard']` que transações (`invalidateTransactionQueries`) e contas (`useAccountMutations`) já fazem (CA15); `OverviewWidgets`; o padrão de seção, carregando, erro e "Tentar de novo" do `CategorySpending`; `statement-links.ts` (`statementHref`, `monthScope`) e `DETAIL_PARAM` (`?transacao=`); `amountDisplay`, `categoryDisplay` e `accountDisplay` (`transaction-display.ts`, os mesmos do extrato); `quickDateOf` / `QUICK_DATE_LABELS` ("Hoje", "Ontem"); `ACCOUNT_TYPE_LABELS` (`account-groups.ts`); `formatDate` (`shortDayMonth` = "22 nov", `month` = "novembro"); `Money`, `Button`.

## Mudanças por camada

### Banco

Nada. Sem migration: os índices de `Transaction` por usuário e data já atendem as duas consultas.

### API

Módulo `dashboard`, duas rotas **autenticadas**, as duas com `validate({ query: overviewQuerySchema })` (`month` obrigatório, `accounts` opcional; inválido → 400 com as mensagens existentes).

**`dashboard.overview.ts`** (refatoração sem mudar comportamento):

```ts
// Mês corrente ou futuro termina hoje; passado, no último dia
export function overviewEndDate(month: MonthKey, day: IsoDate): IsoDate;

export type OverviewAccount = {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
};
export type OverviewAccounts = {
  accountIds: string[];
  filtered: boolean;
  initialBalance: number;
  accounts: OverviewAccount[]; // novo: as contas resolvidas, na ordem de criação
};
```

O `resolveOverviewAccounts` passa a selecionar também `name` e `type` (aditivo; quem já usa não muda). A `getDashboardOverview` passa a usar `overviewEndDate`.

**`dashboard.accounts.ts`** — `GET /dashboard/accounts`:

```ts
export type AccountBalance = { id: string; name: string; type: AccountType; balance: number }; // centavos, com sinal
export type DashboardAccounts = { month: MonthKey; endDate: IsoDate; accounts: AccountBalance[] };

export async function getDashboardAccounts(
  userId,
  { month, accounts },
  day = today(),
): Promise<DashboardAccounts>;
```

- Contas: as de `resolveOverviewAccounts` (só ativas, RN03; com filtro, só as escolhidas do usuário, RN01).
- Saldo: um `prisma.transaction.groupBy({ by: ['accountId'], where: { userId, accountId: { in }, date: { lte: endDate } }, _sum: { amount } })`; `balance = initialBalance + soma` (transferência entra, como no Saldo total).
- Ordem da resposta: a de criação (a mesma da tela Contas); a ordem de exibição é do web.

**`dashboard.recent.ts`** — `GET /dashboard/recent`:

```ts
export type DashboardRecent = { month: MonthKey; today: IsoDate; items: TransactionListItem[] };

export async function getDashboardRecent(
  userId,
  { month, accounts },
  day = today(),
): Promise<DashboardRecent>;
```

- Período: `from` = dia 1 do mês; `to` = `min(fim do mês, hoje)`. Mês futuro (`to < from`) → `items: []` sem consulta (Dúvida 4, cai no vazio).
- Contas: com filtro, as resolvidas; sem filtro, nenhum filtro de conta (arquivadas entram, como no extrato e na faixa de indicadores).
- Linhas: `findStatementItems(userId, where, { take: 6 })` (ver abaixo), com `where = buildStatementWhere(userId, { from, to, accounts })`.
- `today` vai na resposta para o "Hoje" / "Ontem" do celular usar o mesmo dia da API (RN10), como a `progress` de Orçamentos.

**`transactions.service.ts`** (refatoração sem mudar comportamento): o corpo do `listTransactions` (o `findMany` com `LIST_ORDER` e `include`, `findTransferDestinations` e o mapeamento para `TransactionListItem`) vira `export async function findStatementItems(userId, where, { skip?, take })`; o `listTransactions` passa a chamá-la com a paginação. Os testes do extrato continuam valendo como rede.

**Controller e rotas:** `getAccounts` e `getRecent` no `dashboard.controller.ts`, iguais ao `getFlow`; as duas rotas no `dashboard.routes.ts` (o `route-coverage.spec.ts` confere o `authenticate`).

### Web

**Service e hooks:**

- `services/dashboard.ts`: tipos `AccountBalance`, `DashboardAccounts`, `DashboardRecent` (com `TransactionListItem` de `domains/transactions/services`) e `getDashboardAccounts` / `getDashboardRecent({ month, accountIds })`, como o `getDashboardDaily`.
- `hooks/useAccountBalances.ts` e `hooks/useRecentTransactions.ts`: `useQuery` com chaves `[...DASHBOARD_QUERY_KEY, 'accounts' | 'recent', mês, contas]` e `placeholderData: keepPreviousData`. Por ficarem sob `['dashboard']`, lançar, editar e excluir transação e criar, editar e arquivar conta já atualizam os dois (CA15).

**Funções puras:**

- `utils/account-bars.ts`:

  ```ts
  type AccountBar = AccountBalance & { typeLabel: string; fraction: number; negative: boolean };
  function buildAccountBars(accounts: AccountBalance[]): AccountBar[];
  ```

  Ordem pelo saldo, do maior para o menor (os negativos ficam no fim por consequência), empate por nome (`localeCompare` `pt-BR`); `fraction = |saldo| ÷ maior |saldo|` (0 quando todos são zero); `negative` quando o saldo é menor que zero; `typeLabel` de `ACCOUNT_TYPE_LABELS` (Dúvidas 2 e 3).

- `utils/recent-labels.ts`: `recentDayLabel(date, today)` → "Hoje", "Ontem" ou "20 nov" (`shortDayMonth`), usado no celular; no desktop, a coluna de data é sempre `shortDayMonth`, como no artboard.
- `utils/statement-links.ts`: `monthStatementHref(scope, currentMonth)` ("Ver extrato →" / "Ver todas →": mês e contas da Visão geral, sem outro filtro) e `transactionDetailHref(scope, id, currentMonth)` (o mesmo, com `transacao=<id>`, que abre o painel da T17; Dúvida 7).

**Componentes:**

- `components/RecentTransactions.tsx` — props `query`, `month`, `accountIds`, `currentMonth`, `isDesktop`.
  - Moldura: `<section aria-labelledby>` com `<h2>` "Últimas transações" (`type-section-title`) e, à direita, "Ver extrato →" (desktop) ou "Ver todas →" (celular), 13px `text-muted`. Desktop `flex-[2_1_620px] gap-2 px-8 py-6` (2/3 da linha, medidas do artboard); celular `gap-3.5 border-b border-line px-5 py-6`, como o `CategorySpending`.
  - Lista: `<ul>` com cada linha um `<Link>` para o detalhe (CA10, CA17). Desktop: grade de 4 colunas (data mono 13px `text-muted`, descrição com `truncate`, amostra 8px na cor + categoria 13px `text-muted`, valor mono 13px à direita), linhas separadas por `border-surface-active`. Celular: amostra, descrição e, embaixo, "Hoje · Alimentação" mono 12px; valor à direita.
  - Transferência (Dúvida 6): como no extrato, com `categoryDisplay` (amostra cinza, "Transferência"), `accountDisplay` ("De → Para") e `amountDisplay` ("⇄ R$ …" em cinza). No desktop, a coluna da categoria mostra "De → Para"; no celular, "Hoje · De → Para".
  - Valor: `amountDisplay` (despesa "−R$" em tinta, receita "+R$" em Positivo, RN07). O nome acessível do link junta data, descrição, categoria e valor.
  - Estados: carregando → "Carregando últimas transações…" (`role="status"`); erro → "Não foi possível carregar as últimas transações." + "Tentar de novo" (`role="alert"`); vazio → "Nenhuma transação em novembro até hoje." (CA12).
- `components/AccountBalances.tsx` — props `query`, `isDesktop`.
  - Moldura: `<section>` com `<h2>` "Saldo por conta" e "Contas →" (`/contas`). Desktop `flex-[1_1_340px]` (1/3, medidas do artboard); celular como o de cima.
  - Lista: `<ul>`, cada item com nome, "· tipo" 13px `text-muted` e o saldo mono 13px à direita (`Money`, com "−R$" em `text-alert` quando negativo); embaixo, trilho `h-1 bg-surface-active` com a barra `bg-ink` (ou `bg-alert`) em `width: fraction × 100%`, `aria-hidden` (CA17). Saldo zero: trilho sem barra.
  - Estados: carregando "Carregando saldo por conta…"; erro "Não foi possível carregar o saldo por conta." + "Tentar de novo". Sem vazio próprio (Dúvida 8).
  - Sem a caixa "Fatura do cartão" (Dúvida 5).

**Integração** (`OverviewScreen.tsx`):

- `useAccountBalances(filters)` e `useRecentTransactions(filters)` ao lado dos outros, fora da espera da tela.
- Com transações: dentro do `OverviewWidgets`, depois do `MoneyFlow`: `RecentTransactions` e `AccountBalances` no desktop (a linha nova, CA01); no celular, `AccountBalances` e depois `RecentTransactions`, a última seção (Dúvida 9, CA16).
- **Estado vazio da T21 (Dúvida 8, CA13):** sem contas, nada muda (nenhum widget). Com contas e nenhuma transação, depois do `OverviewEmptyState kind="no-transactions"` entra um `OverviewWidgets` só com o `AccountBalances` (com os saldos iniciais). A rota `recent` roda nesse caso, mas o widget não é montado; o custo é uma consulta vazia e simplifica o hook.
- 6 linhas no celular também (Dúvida 9).

> **Mudança depois da aprovação (dev, 2026-12-13):** lados invertidos no desktop: "Saldo por conta" (1/3) à esquerda e "Últimas transações" (2/3) à direita. Com isso, a ordem é a mesma no desktop e no celular, e o `OverviewScreen` monta os dois sem condicional.

**Documentação:** o parágrafo de abertura do `CLAUDE.md` (rotas `GET /dashboard/accounts` e `/dashboard/recent` e os dois widgets), proposto ao dev no fechamento.

## Arquivos

| Ação    | Arquivo                                                                            | Motivo                                                            |
| ------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| alterar | `apps/api/src/modules/dashboard/dashboard.overview.ts` (+ `.spec.ts`)              | `overviewEndDate`; `resolveOverviewAccounts` com nome e tipo      |
| criar   | `apps/api/src/modules/dashboard/dashboard.accounts.ts` (+ `.spec.ts`)              | Saldo de cada conta na data do hero                               |
| criar   | `apps/api/src/modules/dashboard/dashboard.recent.ts` (+ `.spec.ts`)                | As 6 últimas do mês até hoje, pelo `where` do extrato             |
| alterar | `apps/api/src/modules/transactions/transactions.service.ts`                        | `findStatementItems` extraída do `listTransactions`               |
| alterar | `apps/api/src/modules/dashboard/dashboard.controller.ts`                           | `getAccounts`, `getRecent`                                        |
| alterar | `apps/api/src/modules/dashboard/dashboard.routes.ts` (+ `.spec.ts`)                | As duas rotas autenticadas                                        |
| alterar | `apps/web/src/domains/dashboard/services/dashboard.ts`                             | Tipos e chamadas                                                  |
| criar   | `apps/web/src/domains/dashboard/hooks/useAccountBalances.ts`                       | Query sob `['dashboard']`                                         |
| criar   | `apps/web/src/domains/dashboard/hooks/useRecentTransactions.ts`                    | Query sob `['dashboard']`                                         |
| criar   | `apps/web/src/domains/dashboard/utils/account-bars.ts` (+ `.spec.ts`)              | Ordem, fração da barra, negativo e rótulo do tipo                 |
| criar   | `apps/web/src/domains/dashboard/utils/recent-labels.ts` (+ `.spec.ts`)             | "Hoje", "Ontem", "20 nov"                                         |
| alterar | `apps/web/src/domains/dashboard/utils/statement-links.ts` (+ `.spec.ts`)           | Links do extrato do mês e do detalhe                              |
| criar   | `apps/web/src/domains/dashboard/components/RecentTransactions.tsx` (+ `.spec.tsx`) | O widget, desktop e celular, com estados                          |
| criar   | `apps/web/src/domains/dashboard/components/AccountBalances.tsx` (+ `.spec.tsx`)    | O widget, com barras e estados                                    |
| alterar | `apps/web/src/domains/dashboard/components/OverviewScreen.tsx` (+ `.spec.tsx`)     | Monta os dois, a linha nova e o "Saldo por conta" no vazio da T21 |
| alterar | `CLAUDE.md`                                                                        | Parágrafo de abertura (proposto no fechamento)                    |

## Testes

- **`dashboard.overview.spec.ts`:** `overviewEndDate` no mês passado, atual e futuro; `resolveOverviewAccounts` devolve nome e tipo.
- **`dashboard.accounts.spec.ts`** (banco de teste): saldo = inicial + transações até a data, com transferência (CA02); a soma é igual ao `balance.end` da `getDashboardOverview` no mesmo mês e contas, no mês atual e num passado (último dia, sem as do mês seguinte) (CA05); lançamento futuro no mês não entra; com filtro, só as contas escolhidas; arquivada e de outro usuário fora (RN01, RN03, CA09); conta sem transação com o saldo inicial; saldo negativo (CA04).
- **`dashboard.recent.spec.ts`** (banco de teste): as 6 mais recentes, em ordem de data e, no empate, de criação (CA06); despesa com data futura no mês fora (CA07); transferência numa linha só, com `toAccount` (CA08); filtro de contas e mês (CA09); mês futuro → vazio; mês passado → até o último dia; outro usuário fora (RN01).
- **`dashboard.routes.spec.ts`:** as duas rotas sem sessão → 401; `month` inválido → 400; com sessão → 200 com o formato.
- **`transactions.*.spec.ts`** existentes: continuam passando depois da extração de `findStatementItems`.
- **`account-bars.spec.ts`:** o exemplo do artboard (ordem; fração 1, ≈ 0,575, ≈ 0,031) (CA02, CA03); negativo no fim, `negative` e fração pelo valor absoluto (CA04); todos zero → fração 0; empate por nome; rótulos dos tipos.
- **`recent-labels.spec.ts`:** hoje, ontem, outro dia, virada de mês.
- **`statement-links.spec.ts`:** extrato do mês com e sem contas; detalhe com `transacao=`.
- **`RecentTransactions.spec.tsx`** (query falsa): as 6 linhas do exemplo com data, descrição, categoria, amostra na cor e valor com sinal (CA06); transferência com "De → Para" (CA08); cada linha é link para o detalhe e "Ver extrato →" para o extrato do mês e das contas (CA10, CA11); vazio "Nenhuma transação em novembro até hoje." (CA12); carregando; erro com "Tentar de novo" chamando o `refetch` (CA14); celular com "Hoje · Alimentação" e "Ver todas →" (CA16); seção com título e lista de links (CA17).
- **`AccountBalances.spec.tsx`:** nomes, "· tipo" e saldos na ordem (CA02); largura das barras (CA03); negativo com "−R$" e barra Alerta (CA04); "Contas →" leva a `/contas` (CA11); barras `aria-hidden` (CA17); carregando e erro (CA14).
- **`OverviewScreen.spec.tsx`:** no desktop, os dois depois do Sankey (CA01); no celular, "Saldo por conta" e "Últimas transações" por último (CA16); sem contas, nenhum; com contas e sem transações, só "Saldo por conta" (CA13); trocar mês ou contas pede as rotas com os novos parâmetros (CA09).
- **Só manual:** a aparência fiel ao artboard (desktop e celular), a linha 2/3 + 1/3, e a atualização depois de lançar uma transação ou arquivar uma conta (CA15, além da invalidação que já existe). CA18 pelos comandos na raiz.

## Riscos e rollback

| Risco                                                               | Mitigação                                                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| A extração de `findStatementItems` mudar o extrato                  | Refatoração mecânica; os testes de rota do extrato (lista, filtros, transferências) rodam antes e depois            |
| A soma do widget divergir do Saldo total                            | `overviewEndDate` e `resolveOverviewAccounts` compartilhados; teste que compara com a `getDashboardOverview`        |
| Mais duas consultas por abertura da Visão geral                     | Consultas pequenas (um `groupBy` e um `findMany` com `take: 6`) sobre índices existentes; cache sob `['dashboard']` |
| Widgets com alturas diferentes na mesma linha (6 linhas × 4 contas) | `items-stretch` do flex já iguala as alturas; o fundo Papel preenche                                                |

Sem migration. Contrato de API só aditivo (duas rotas novas; `resolveOverviewAccounts` é interno). Rollback: reverter os commits da feature.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [ ] Mudança de contrato de API (só rotas novas, sem mudar as existentes)
- [ ] Mudança em autenticação ou sessão
