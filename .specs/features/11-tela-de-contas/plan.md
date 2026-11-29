# Plano — #11 Tela de Contas

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/11-tela-de-contas`

## Abordagem

- **A API calcula o que depende de transações; o web soma as contas.** Saldo atual, histórico do mini-gráfico e data da última transação dependem das transações e saem do servidor, junto de cada conta no `GET /accounts`. Patrimônio, ativos, passivos, total do grupo e composição são somas sobre a lista de contas que o web já tem (dezenas de itens, no máximo). Ficam em funções puras no domínio, como o `groupActiveAccounts` da T09. Assim, a tela continua com uma consulta só, e o CA17 ("sem números parciais") sai de graça. Alternativa descartada: um `GET /accounts/summary` com os totais prontos, que obrigaria a tela a esperar e sincronizar duas consultas para mostrar números que são a soma direta da primeira.
- **O contrato de `Account` cresce, sem mudar o que existe.** Entram `balance`, `balanceHistory` e `lastTransactionDate`. `POST` e `PATCH` devolvem o mesmo formato, para o tipo `Account` ser um só. Os campos atuais ficam iguais (mudança aditiva).
- **Saldo por data com `groupBy` do Prisma, sem SQL à mão.** O saldo em uma data D é `saldo inicial + SUM(amount) WHERE date <= D` (`backend.md`). São 7 datas (6 fins de mês + hoje), então são 7 `transaction.groupBy({ by: ['accountId'] })` em paralelo, filtrados por `userId` e `date <= D`, e o de hoje traz também o `_max.date`. Cada um percorre o índice `[userId, date]` que já existe. Alternativa descartada: um `$queryRaw` com `date_trunc` agrupando por mês, que seria uma consulta só, mas traz SQL à mão, `bigint` no retorno e conversão de tipos. Fica como evolução se ficar lento, e o risco está registrado.
- **"Hoje" vem do `today()` no servidor** (fuso de São Paulo). As transações com data posterior ficam fora do saldo, do histórico e do "atualizado" (Dúvida 9). O web usa o mesmo `today()` só para transformar a data em "hoje", "ontem" e "há N dias".
- **A linha mantém as 4 colunas da T09.** A grade `minmax(0,1fr)_130px_140px_140px` já está no `AccountGroups`, e agora é preenchida. Abaixo de `md`, volta às 2 colunas da T09, com o "atualizado" na segunda linha (Dúvida 12).
- **Mini-gráfico em SVG próprio, sem biblioteca.** É um `<path>` com 7 pontos no `viewBox 0 0 120 40` do artboard, com o mesmo cálculo de coordenadas (`y = 36 − (v − min) / (max − min) × 32`). A biblioteca de gráficos (ECharts, na nota da T21) fica para os gráficos de verdade.

## O que já existe e será reaproveitado

- `modules/accounts` (rotas, `validate`, `findOwnedAccount`, `toAccountResponse`) e o `accounts.routes.spec.ts`, com usuário próprio por teste.
- `today`, `addMonths`, `lastMonths`, `toDbDate`, `fromDbDate`, `formatBRL` e `formatDate` (`shortDayMonth`, `shortDayMonthYear`) de `@repo/shared`.
- No web: `Money` (centavos, sinal, `tone="alert"`, `withSymbol`), `Button`, `CoinIcon`, `ChevronDownIcon`, `PlusIcon`, `Topbar`, os tokens `bg-ink`, `bg-muted`, `bg-hatch`, `bg-mist` e os estilos `type-*`.
- `AccountsScreen`, `AccountGroups`, `AccountSummary`, `ArchivedAccounts`, `AccountFormDialog` e `account-groups.ts` da T09. As mutações já invalidam `['accounts']`, que é o que o CA15 pede.
- O seed: o saldo inicial é calculado para o saldo atual bater com o artboard, e serve de verificação manual do CA04, do CA06 e do CA10.

## Mudanças por camada

### Banco

Nada muda: sem migration. As consultas usam o índice `@@index([userId, date])` de `Transaction`.

### Shared (`packages/shared/src/dates.ts`)

```ts
/** Dias corridos de `from` até `to` (negativo se `to` vem antes); sem fuso, pelas datas UTC */
export function diffInDays(from: IsoDate, to: IsoDate): number;
```

É para o "há N dias". Fica em `@repo/shared` porque é conta de data, e o guideline proíbe reimplementar datas fora de lá.

### API

**Contrato** (`GET /accounts`, `POST /accounts` e `PATCH /accounts/:id` devolvem o mesmo formato):

```ts
type AccountResponse = {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  archived: boolean;
  // Novos
  balance: number; // centavos com sinal: inicial + transações até hoje
  balanceHistory: number[]; // 7 saldos: fim de cada um dos 6 meses anteriores e hoje
  lastTransactionDate: IsoDate | null; // última transação até hoje
};
```

Rotas, status e mensagens de erro não mudam.

**`modules/accounts/accounts.balances.ts`** (arquivo por responsabilidade, como manda o `backend.md`):

```ts
export type AccountBalances = {
  balance: number;
  balanceHistory: number[];
  lastTransactionDate: IsoDate | null;
};

// Datas do mini-gráfico: o último dia de cada um dos 6 meses anteriores, e hoje
export function balanceHistoryDates(day: IsoDate): IsoDate[];

// Soma por conta das transações do usuário até cada data, em paralelo; conta sem transação soma 0
export async function getAccountBalances(
  userId: string,
  accounts: Pick<AccountRecord, 'id' | 'initialBalance'>[],
  day: IsoDate = today(),
): Promise<Map<string, AccountBalances>>;
```

- Todo `groupBy` filtra por `userId` **e** por `accountId in [...]`. Transação de outro usuário nunca entra (CA16), mesmo que o id de uma conta vaze.
- O último ponto do histórico é o próprio `balance`, então o mini-gráfico termina no número ao lado (CA08).

**`accounts.service.ts`:** `listAccounts`, `createAccount` e `updateAccount` passam as contas pelo `getAccountBalances` antes do `toAccountResponse(account, balances)`. Uma conta criada agora tem `balance = initialBalance`, um histórico com 7 vezes esse valor e `lastTransactionDate: null`, sem consulta de transação a mais (a conta é nova). O `deleteAccount` não muda.

### Web

**`services/accounts.ts`:** o tipo `Account` ganha `balance`, `balanceHistory` e `lastTransactionDate`. `AccountPayload` continua só com `name`, `type` e `initialBalance`.

**Utils (funções puras, com teste):**

| Arquivo                      | O que faz                                                                                                                                                                                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/net-worth.ts`         | `summarizeNetWorth(accounts)` → `{ netWorth, assets, liabilities }`, só com as ativas e pelo sinal do `balance` (RN05, RN06); `liabilities` em positivo                                                                                                                                 |
| `utils/account-groups.ts`    | `AccountGroup` ganha `total` (soma dos `balance` do grupo)                                                                                                                                                                                                                              |
| `utils/asset-composition.ts` | `composeAssets(accounts)` → `{ name, cents, share, colorClass }[]`: ativas com saldo positivo, da maior para a menor (empate mantém a ordem da lista); com 5 ou mais, as 3 maiores e "Outras contas"; cores `bg-ink`, `bg-muted`, `bg-hatch`, `bg-mist`. `formatShare(share)` → "58,9%" |
| `utils/sparkline.ts`         | `sparklinePath(values)` → `d` do `<path>` no `viewBox 0 0 120 40`; saldo constante vira linha reta em `y = 20`                                                                                                                                                                          |
| `utils/last-activity.ts`     | `formatLastActivity(date, day)` → "hoje", "ontem", "há N dias" (2–6), "12 nov" ou "12 nov 2025" (outro ano), "sem transações" (`null`)                                                                                                                                                  |

**Componentes (`domains/accounts/components/`):**

| Arquivo                  | Ação    | O que faz                                                                                                                                                                                                                                                                                                           |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NetWorthSummary.tsx`    | criar   | `<section aria-label="Patrimônio">`: rótulo, "R$" em `text-muted` (28px; 22px abaixo de `md`) e o número com `type-figure` (64px; 48px abaixo de `md`), em `text-alert` com "−" se negativo; quadro "Ativos"/"Passivos" em 22px; padding `pt-8 pb-6`                                                                |
| `AccountGroups.tsx`      | alterar | Total do grupo à direita do cabeçalho (`type-data` 14px, 500), com `Money`                                                                                                                                                                                                                                          |
| `AccountRow.tsx`         | criar   | Sai de dentro do `AccountGroups`: o botão da linha com `AccountSummary`, `Sparkline`, "atualizado" e saldo (`Money`, `type-data` 14px, à direita, `tone="alert"` se negativo); abaixo de `md`, só a primeira e a última coluna                                                                                      |
| `AccountSummary.tsx`     | alterar | Prop opcional `detail`: abaixo de `md`, a segunda linha vira "Conta corrente · hoje" (Dúvida 12). As arquivadas continuam sem ela                                                                                                                                                                                   |
| `Sparkline.tsx`          | criar   | `<svg aria-hidden>` de 130×32 com o `path` do util, `stroke-ink` ou `stroke-alert`, traço 1,6 e `vector-effect="non-scaling-stroke"`                                                                                                                                                                                |
| `AssetComposition.tsx`   | criar   | Título "Composição dos ativos", barra (`role="img"`, `aria-label="Distribuição do saldo entre as contas"`, 14px, `gap-0.5`, largura por `style={{ width }}`) e legenda; sem ativos, "Nenhuma conta com saldo positivo."                                                                                             |
| `AccountsEmptyState.tsx` | criar   | Bloco centralizado da Dúvida 4: `CoinIcon`, título em Archivo, texto em `text-prose` e o botão "Nova conta" `size="lg"`                                                                                                                                                                                             |
| `AccountsScreen.tsx`     | alterar | No sucesso: sem contas ativas, mostra `AccountsEmptyState` e as arquivadas; com contas, mostra `NetWorthSummary` e, abaixo, a faixa do artboard (`flex-wrap gap-px bg-line`): lista (`flex-[2_1_620px]`) e `<aside>` com a composição (`flex-[1_1_340px]`). O "Nova conta" do estado vazio reaproveita o `openForm` |

A largura da faixa na barra é dado (a porcentagem da conta), por isso vai em `style`, como a cor de categoria no guideline. A cor continua em classe.

## Arquivos

| Ação    | Arquivo                                                                                                                   | Motivo                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| alterar | `packages/shared/src/dates.ts` · `dates.spec.ts`                                                                          | `diffInDays`                                            |
| criar   | `apps/api/src/modules/accounts/accounts.balances.ts` · `.spec.ts`                                                         | Saldo, histórico e última transação por conta           |
| alterar | `apps/api/src/modules/accounts/accounts.service.ts`                                                                       | Resposta com os campos novos                            |
| alterar | `apps/api/src/modules/accounts/accounts.routes.spec.ts`                                                                   | CA01–CA03, CA08, CA09 e CA16 na API                     |
| alterar | `apps/web/src/domains/accounts/services/accounts.ts`                                                                      | Tipo `Account`                                          |
| criar   | `apps/web/src/domains/accounts/utils/{net-worth,asset-composition,sparkline,last-activity}.ts` · `.spec.ts`               | Cálculos e formatos da tela                             |
| alterar | `apps/web/src/domains/accounts/utils/account-groups.ts` · `.spec.ts`                                                      | Total do grupo                                          |
| criar   | `apps/web/src/domains/accounts/components/{NetWorthSummary,AccountRow,Sparkline,AssetComposition,AccountsEmptyState}.tsx` | Partes da tela                                          |
| alterar | `apps/web/src/domains/accounts/components/{AccountsScreen,AccountGroups,AccountSummary}.tsx`                              | Montagem da tela, total e segunda linha                 |
| alterar | `apps/web/src/domains/accounts/components/AccountsScreen.spec.tsx`                                                        | Fixtures com os campos novos e os cenários da T11       |
| alterar | `.specs/guidelines/frontend.md`                                                                                           | Largura de dado em `style`; mini-gráfico sem biblioteca |
| alterar | `CLAUDE.md`                                                                                                               | O esqueleto passa a citar o saldo calculado das contas  |

## Testes

| Arquivo                     | Cenários                                                                                                                                                                                                                                                                                                                                                                                                                     | CA                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `dates.spec.ts`             | `diffInDays` no mesmo dia, na virada de mês e de ano, em ano bissexto e com `to` antes de `from`                                                                                                                                                                                                                                                                                                                             | CA09                                         |
| `accounts.balances.spec.ts` | `balanceHistoryDates` (fins de mês, inclusive fevereiro e a virada de ano, mais hoje); `getAccountBalances` com datas fixas: receita e despesa, transferência entre duas contas, transação futura fora, histórico acumulado, conta sem transações, transação de outro usuário fora                                                                                                                                           | CA01–CA03, CA08, CA16                        |
| `accounts.routes.spec.ts`   | `GET` traz `balance`, `balanceHistory` (7 pontos, o último igual ao `balance`) e `lastTransactionDate`, com datas relativas a `today()`; `POST` devolve o saldo igual ao inicial e `null`; `PATCH` do saldo inicial desloca o `balance`; transações de outro usuário não entram                                                                                                                                              | CA01, CA03, CA08, CA09, CA16                 |
| `net-worth.spec.ts`         | o exemplo da spec (17.145,65 · 18.430,55 · 1.284,90); cheque especial vira passivo; cartão com crédito vira ativo; saldo zero fora; arquivada fora; patrimônio negativo                                                                                                                                                                                                                                                      | CA04, CA05, CA13                             |
| `account-groups.spec.ts`    | total de "Contas bancárias" 724.030 e de "Cartões de crédito" −128.490; arquivada fora do total                                                                                                                                                                                                                                                                                                                              | CA06, CA13                                   |
| `asset-composition.spec.ts` | ordem e porcentagens do exemplo (58,9 · 33,9 · 5,4 · 1,8); 5 ativos → 3 + "Outras contas"; empate mantém a ordem; negativos, zeros e arquivadas fora; lista vazia                                                                                                                                                                                                                                                            | CA10–CA13                                    |
| `sparkline.spec.ts`         | 7 pontos de 0 a 120 em x; o maior em y=4 e o menor em y=36; saldo constante em y=20                                                                                                                                                                                                                                                                                                                                          | CA08                                         |
| `last-activity.spec.ts`     | hoje, ontem, há 2 e há 6 dias, 7 dias → "21 nov", outro ano → "12 nov 2025", `null` → "sem transações"                                                                                                                                                                                                                                                                                                                       | CA09                                         |
| `AccountsScreen.spec.tsx`   | patrimônio, ativos e passivos do exemplo; patrimônio negativo com "−" e classe de Alerta; totais dos grupos; saldo do cartão "−R$ 1.284,90" em Alerta; "atualizado" na linha; composição com a barra nomeada e a legenda; sem ativos → mensagem; sem contas ativas → estado vazio, cujo "Nova conta" abre o formulário; arquivada fora dos totais; carregando e erro sem números; depois de criar, a lista é buscada de novo | CA04–CA07, CA09, CA10, CA12–CA15, CA17, CA18 |

Os testes da T09 continuam valendo; só as fixtures ganham os campos novos.

**Ficam manuais:** o visual contra o artboard com o seed (números do design, mini-gráficos, cores da composição), os 390px (CA19) e o leitor de tela na barra (parte do CA18). CA20 com os cinco comandos da raiz.

## Riscos e rollback

| Risco                                                                  | Mitigação                                                                                                                                                         |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7 consultas por listagem ficarem lentas com anos de transações         | Cada uma usa o índice `[userId, date]`, e é um usuário com poucas contas. Se pesar, viram uma só com `$queryRaw` agrupando por mês, sem mudar o contrato          |
| Teste de rota depender do dia em que roda (transação "futura", "hoje") | As regras de data são testadas no `accounts.balances.spec.ts`, com `day` fixo; o teste de rota usa datas relativas ao `today()` (ontem, mês passado, mês que vem) |
| Seed rodado antes do dia 22 mostrar números diferentes do artboard     | Esperado pela Dúvida 9; fica em "Como testar" do `implementation.md`                                                                                              |
| Divergência entre o saldo da linha e o mini-gráfico                    | Ambos saem do mesmo `getAccountBalances`, e o último ponto do histórico é o próprio `balance` (testado)                                                           |
| A soma de porcentagens não fechar 100,0%                               | Aceito na spec ("pode não somar exatamente"); a largura da faixa usa a fração exata, só o texto arredonda                                                         |

**Rollback:** reverter os commits. Não há migration, e o contrato só ganhou campos: um web antigo ignora os campos novos.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [ ] Nova dependência
- [x] Mudança de contrato de API: `balance`, `balanceHistory` e `lastTransactionDate` na resposta de `GET`, `POST` e `PATCH /accounts` (aditiva)
- [ ] Mudança em autenticação ou sessão
