# Plano — #15 Extrato agrupado por dia

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/15-extrato-agrupado-por-dia`

## Abordagem

- **Sem migration.** O model `Transaction` já tem o que o extrato precisa (tipo, valor com sinal, data, descrição, nota, `transferId`, `createdAt`), e o índice `[userId, date]` atende a consulta por período.
- **Duas rotas de leitura, uma para a lista e outra para os totais:**
  - `GET /transactions?from=&to=&offset=` devolve uma página da lista.
  - `GET /transactions/summary?from=&to=` devolve o resumo e o total de cada dia.

  A lista vem em pedaços de 50, mas o resumo e os totais dos dias são do período inteiro (RN04, RN05). Se o web somasse o que já carregou, o total de um dia cortado entre duas páginas sairia errado. Por isso quem soma é o banco, numa consulta própria.

  ```
  GET /transactions/summary ──► Entradas · Saídas · Resultado · contagens
                               └► { date, total } de cada dia do período
  GET /transactions?offset=0 ──► 50 linhas ┐
  GET /transactions?offset=50 ─► 50 linhas ┴─► agrupadas por dia no web,
                                                com o total vindo do summary
  ```

- **O período vai na query (`from`, `to`).** Nesta feature o web sempre manda o mês atual (`monthPeriod(today())`, Dúvida 1). A T16 só troca os valores enviados, sem mudar a rota. A API exige os dois e recusa `from > to` (400).
- **Transferência vira uma linha no service** (RN07, Dúvida 2). A lista só considera a ponta de saída (`amount < 0`) de cada transferência e ignora a de entrada. Para as transferências da página, uma segunda consulta busca a outra ponta pelo `transferId` e traz a conta de destino. A linha sai com o valor positivo e as duas contas. Como a transferência é sempre entre contas do próprio usuário, as duas pontas são dele e a busca filtra pelo `userId` também.
- **Ordem** (RN03, Dúvida 5): `date desc, createdAt desc, id desc`. O `id` só desempata (o `createMany` do seed grava várias linhas no mesmo instante), para a ordem nunca variar entre duas páginas.
- **Paginação por `offset`, num helper único** (`shared/pagination`, como pede o `backend.md`). A API busca 51 linhas: se vier a 51ª, há mais, e a resposta leva `nextOffset`. Do lado do web, `useInfiniteQuery` guarda as páginas.
  - Paginação por cursor (o id da última linha) foi descartada. Ela evita que uma linha nova empurre as outras entre duas páginas, mas aqui isso não acontece: lançar uma transação invalida `['transactions']`, e o TanStack refaz todas as páginas carregadas, na ordem, com os mesmos offsets. A lista volta inteira e consistente.
- **Resumo por `groupBy`** de `date` e `type`, só com receitas e despesas, mais uma contagem das transferências (pontas de saída do período). O service soma no JS: Entradas, Saídas, contagens e `{ date, total }` por dia. O total do dia é a soma dos valores com sinal (receita − despesa). Dia só com transferência fica sem total (`null`, mostrado como "—", RN04).
- **Categoria pronta para exibir.** Cada linha traz `category: { label, color }`, com `label` "Lazer › Shows" na subcategoria (CA08). É o mesmo rótulo que o `createTransaction` já monta para a descrição padrão; ele vira uma função do módulo e passa a servir os dois. A cor é a da própria subcategoria, que a T13 mantém igual à do pai.
- **Conta arquivada não filtra nada** (RN08): a consulta não olha `archivedAt`.
- **Web: tabela no desktop e lista no celular, escolhidas por `useMediaQuery('(min-width: 768px)')`**, como manda o `frontend.md` para layouts diferentes. O resumo também troca, porque o texto muda (centavos com "R$" no desktop, reais inteiros sem "R$" no celular, Dúvida 8): esconder por CSS deixaria os dois valores no DOM.
- **Estados** (Dúvida 4): o padrão real de Contas e Categorias é um texto "Carregando…" com `role="status"`, não esqueleto. Sigo esse padrão: "Carregando transações…". O erro é o bloco `role="alert"` com "Tentar de novo", que refaz as duas consultas. "Carregar mais" é um `Button` secundário no fim da lista, que mostra "Carregando…" enquanto busca. Se a página seguinte falhar, a mensagem aparece ao lado do botão, sem perder o que já está na tela.
- **Linha não clicável** (Dúvida 7): no celular, o artboard usa `<a>` na linha. Aqui ela vira um `<li>` sem ação, e a T17 põe o clique.
- **Alternativas descartadas:**
  - Uma rota só, com o resumo junto da primeira página: misturaria duas consultas com ciclos diferentes. O "Carregar mais" refaria o resumo, ou o resumo ficaria só na página 0, com um formato de resposta diferente por página.
  - Agrupar por dia na API (`days: [{ date, items }]`): um dia cortado entre duas páginas viria duas vezes, e o web teria que juntar mesmo assim.

## O que já existe e será reaproveitado

- `modules/transactions` (T14): routes, controller, service e schema, onde entram as duas rotas novas. `modules/accounts` é o modelo de rota `GET` com cálculo.
- `validate` (`shared/middlewares`): ganha `query`. Hoje ele só valida `body` e `params`.
- `@repo/shared`: `monthPeriod`, `today`, `isIsoDate`, `toDbDate`/`fromDbDate`, `formatBRL` (sinal, `withCents`, `withSymbol`) e `formatDate`. `weekday` dá "Sábado, 22 nov" e `shortWeekday` dá "Sáb · 22 nov" (o celular põe em caixa alta por CSS).
- `CATEGORY_COLORS.other` (`#A3A39E`): a bolinha da transferência, como no artboard.
- Web: `Topbar` + `NewTransactionButton`, `useNewTransaction()` (para o botão do estado vazio), `Button`, `Money`, `useMediaQuery`, `api.ts`, `TRANSACTIONS_QUERY_KEY` (já invalidada pelo `useCreateTransaction`, o que cobre o CA10 sem mudar a mutação).
- Testes: `startTestServer`, as fixtures e o setup jsdom das features anteriores.

## Mudanças por camada

### Banco

Nenhuma. Sem migration nem mudança em `schema.prisma`.

### Shared (`@repo/shared`)

- **`date-format.ts`:** formato novo `monthYear` ("dezembro 2026") para a etiqueta do desktop; o celular usa o `shortMonthYear` que já existe ("dez 2026"). A maiúscula ("Dezembro 2026", "Dez 2026") vem do CSS `capitalize`, como os outros formatos ficam em minúsculas. Teste no `date-format.spec.ts`.
- **`transactions.ts`:** `TRANSACTION_MESSAGES.periodInvalid` ("Informe um período válido.") e `TRANSACTIONS_PAGE_SIZE = 50`.

### API

| Método | Rota                    | Query                                 | Resposta                 |
| ------ | ----------------------- | ------------------------------------- | ------------------------ |
| GET    | `/transactions`         | `from`, `to` (`YYYY-MM-DD`), `offset` | 200, uma página da lista |
| GET    | `/transactions/summary` | `from`, `to`                          | 200, o resumo do período |

```
GET /transactions
{ items: [{
    id, type: 'EXPENSE' | 'INCOME' | 'TRANSFER',
    amount,            // com sinal; na transferência, o valor transferido, positivo
    date, description, note,           // note: string | null
    category: { label, color } | null, // null só na transferência
    account:  { id, name },            // na transferência, a de origem
    toAccount: { id, name } | null     // destino da transferência
  }],
  nextOffset: number | null }          // null: acabou

GET /transactions/summary
{ income, expense,          // centavos positivos
  incomeCount, expenseCount, transferCount,
  days: [{ date, total }] } // total com sinal; null no dia só de transferências
```

- **`shared/middlewares/validate.ts`:** aceita `query`. Erro vira `ValidationError` (400) com a mensagem do campo. O Express 5 expõe `req.query` só como getter, então o valor validado entra por `Object.defineProperty(req, 'query', { value })`.
- **`shared/pagination/pagination.ts`** (novo, o helper único do `backend.md`): `offsetSchema` (inteiro ≥ 0, padrão 0, vindo de texto) e `toPage(rows, offset, size)`, que corta a linha extra e calcula `nextOffset`.
- **`transactions.schema.ts`:** `periodSchema` (`from`, `to` com `isIsoDate` e `refine(from <= to)`, tudo com `periodInvalid`) e `listTransactionsSchema` (período + `offset`).
- **`transactions.service.ts`:**
  - `listTransactions(userId, { from, to, offset })`: busca 51 linhas com `where: { userId, date: { gte, lte }, NOT: { type: 'TRANSFER', amount: { gt: 0 } } }`, a ordem acima, `include` da conta e da categoria com o pai. Depois busca as pontas de entrada (`transferId in […]`, `userId`, `amount > 0`) com a conta e monta as linhas.
  - `summarizeTransactions(userId, { from, to })`: `groupBy(['date', 'type'])` com `_sum.amount` e `_count`, mais um `count` das transferências de saída. Devolve os dias em ordem decrescente.
  - `categoryLabel(category)`: o "Pai › Sub", extraído do `findCategoryOfType` atual.
- **`transactions.controller.ts` e `transactions.routes.ts`:** `getTransactions` e `getTransactionsSummary`. A rota `/transactions/summary` é declarada antes de qualquer `/transactions/:id` futura (T17), para "summary" não ser lido como id.
- **Erros:** só `ValidationError` 400 (período ausente, inválido ou invertido; `offset` negativo ou não numérico). Sem classe nova.

### Web

- **`domains/transactions/services/transactions.ts`:** tipos `TransactionListItem`, `TransactionPage`, `TransactionsSummary`, `Period`; `listTransactions(period, offset)` e `getTransactionsSummary(period)`.
- **`hooks/`:**
  - `useTransactionList(period)`: `useInfiniteQuery` com a chave `[...TRANSACTIONS_QUERY_KEY, 'list', period]` e `getNextPageParam` igual a `nextOffset`.
  - `useTransactionsSummary(period)`: `useQuery` com `[...TRANSACTIONS_QUERY_KEY, 'summary', period]`.

  As duas ficam sob o prefixo `['transactions']`, que o `useCreateTransaction` já invalida.

- **`utils/`:**
  - `statement-days.ts`: junta as linhas carregadas aos totais do resumo e devolve `[{ date, total, items }]` na ordem da lista. Um dia cortado entre duas páginas vira um só.
  - `transaction-display.ts`: o texto e o tom do valor (receita `+R$` verde, despesa `−R$` tinta, transferência `⇄ R$` cinza), a categoria (rótulo e cor, ou "Transferência" com `CATEGORY_COLORS.other`), a conta ("Origem → Destino" na transferência) e o total do dia ("—" quando é `null`).
  - `period-label.ts`: "Dezembro 2026" e "Dez 2026" a partir do período.
- **`components/`:**
  - `TransactionsScreen.tsx`: a tela (cliente). Topbar com `NewTransactionButton`, etiqueta do período, resumo, lista e os estados carregando · vazio · erro · com dados · carregando mais.
  - `PeriodChip.tsx`: a etiqueta sem ação nem "×" (Dúvida 1). No desktop é o chip com fundo Superfície ativa; no celular, o chip escuro do artboard. Fica numa faixa própria, sem a busca nem os "+ Conta…", que são da T16.
  - `TransactionsSummary.tsx`: três colunas. No desktop, `type-figure` 34px com "R$" e centavos e a contagem embaixo. No celular, 18px em reais inteiros, sem "R$" e sem a contagem, como no artboard (Dúvida 8).
  - `TransactionTable.tsx` (desktop): `<table>` com Descrição, Categoria, Conta e Valor, sem a coluna de seleção. Cabeçalho do dia em linha Superfície com `colSpan`, nota embaixo da descrição em Plex Mono 12px.
  - `TransactionList.tsx` (celular): seções por dia (cabeçalho Plex Mono 11px em caixa alta) com `<ul>`. Cada item tem bolinha, descrição (com reticências), "Categoria · Conta" e valor.
  - `TransactionsEmptyState.tsx`: "Nenhuma transação em dezembro." e um botão "Nova transação" que chama `useNewTransaction().open()`. Ele aparece também no celular, ao contrário do botão da topbar.
- **`app/(app)/transacoes/page.tsx`:** passa a renderizar só `<TransactionsScreen />`, que monta a própria topbar.
- **Tokens:** sem cor nova. Linha do dia `bg-surface`, separadores `border-line`/`border-surface-active`, cinza `text-muted`, verde `text-positive`.
- **Artboards:** `Transacoes.dc.html` (resumo e tabela, sem a busca, os chips de filtro, o "Importar extrato", a coluna de seleção, a linha destacada e o painel de detalhe) e `MobileTransacoes.dc.html` (resumo e lista, sem a busca, os chips e o botão de filtros).
- **Divergências previstas** (vão para o `implementation.md`):
  - A transferência mostra "Origem → Destino" na conta (o artboard tem uma conta só) e "Transferência · Origem → Destino" no celular (o artboard tem "Transferência · entre contas"), como decidido na Dúvida 2. No celular, a linha de meta ganha reticências, porque as duas contas podem não caber.
  - A linha do celular é `<li>`, não `<a>` (Dúvida 7).
- **Textos:**
  - Carregando: "Carregando transações…".
  - Vazio: "Nenhuma transação em {mês}." + "Nova transação".
  - Erro: "Não foi possível carregar as transações." + "Tentar de novo".
  - Mais: "Carregar mais" / "Carregando…"; se falhar, "Não foi possível carregar mais transações." ao lado do botão.
  - Contagens: "1 lançamento" / "N lançamentos"; "N transações · M transferências" (singular em "1 transação" e "1 transferência"). "Transações" conta receitas + despesas + transferências, como no artboard (47 = 2 + 44 + 1).

## Arquivos

| Ação    | Arquivo                                                                                                                                     | Motivo                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| alterar | `packages/shared/src/date-format.ts` (+ `.spec.ts`)                                                                                         | Formato `monthYear` para a etiqueta do período |
| alterar | `packages/shared/src/transactions.ts` (+ `.spec.ts`)                                                                                        | `periodInvalid` e `TRANSACTIONS_PAGE_SIZE`     |
| alterar | `apps/api/src/shared/middlewares/validate.ts` (+ `.spec.ts`)                                                                                | Validar `query`                                |
| criar   | `apps/api/src/shared/pagination/pagination.ts` (+ `.spec.ts`)                                                                               | Helper único de paginação                      |
| alterar | `apps/api/src/modules/transactions/transactions.schema.ts` (+ `.spec.ts`)                                                                   | Período e offset                               |
| alterar | `apps/api/src/modules/transactions/transactions.service.ts`                                                                                 | Lista, resumo e `categoryLabel`                |
| alterar | `apps/api/src/modules/transactions/transactions.controller.ts`                                                                              | `getTransactions` e `getTransactionsSummary`   |
| alterar | `apps/api/src/modules/transactions/transactions.routes.ts` (+ `.spec.ts`)                                                                   | Rotas `GET` e testes com banco                 |
| alterar | `apps/web/src/domains/transactions/services/transactions.ts`                                                                                | Tipos e chamadas das rotas novas               |
| criar   | `apps/web/src/domains/transactions/hooks/useTransactionList.ts`                                                                             | Lista paginada                                 |
| criar   | `apps/web/src/domains/transactions/hooks/useTransactionsSummary.ts`                                                                         | Resumo e totais dos dias                       |
| criar   | `apps/web/src/domains/transactions/utils/{statement-days,transaction-display,period-label}.ts` (+ `.spec.ts`)                               | Agrupamento e textos de exibição               |
| criar   | `apps/web/src/domains/transactions/components/TransactionsScreen.tsx` (+ `.spec.tsx`)                                                       | Tela e estados                                 |
| criar   | `apps/web/src/domains/transactions/components/{PeriodChip,TransactionsSummary,TransactionTable,TransactionList,TransactionsEmptyState}.tsx` | Peças da tela                                  |
| alterar | `apps/web/src/app/(app)/transacoes/page.tsx`                                                                                                | Montar a tela                                  |
| alterar | `CLAUDE.md`                                                                                                                                 | Registrar as rotas e a página Transações       |
| alterar | `.specs/guidelines/backend.md`                                                                                                              | `validate` com `query` e o helper de paginação |

## Testes

**API** (`transactions.routes.spec.ts`, com banco `tino_test`, cada teste com o próprio usuário):

- Lista do período em ordem: dia mais recente primeiro e, no mesmo dia, a criada por último primeiro; fora do período não vem; datas futuras do mês vêm (CA01, Dúvida 6).
- Transferência aparece uma vez, com o valor positivo, `account` de origem e `toAccount` de destino, e não entra em Entradas, Saídas nem no total do dia; `transferCount` conta 1 (CA05).
- Paginação: com 51 linhas, a primeira página traz 50 e `nextOffset: 50`; a segunda traz 1 e `nextOffset: null`. A transferência conta como uma linha (CA06).
- Resumo: Entradas, Saídas e contagens do período inteiro, mesmo além da primeira página; total do dia = receitas − despesas; dia só com transferência vem com `total: null` (CA02, CA03).
- Subcategoria vem com `label` "Pai › Sub"; nota vem quando existe (CA08, CA09).
- Conta arquivada continua na lista (RN08).
- Dois usuários: nenhum vê linha, transferência ou total do outro (CA11).
- `from` ausente ou inválido, `from > to`, `offset` negativo ou texto: 400 com a mensagem.

**Unidade:** `pagination.spec.ts`, `validate.spec.ts` (query), `transactions.schema.spec.ts`, `date-format.spec.ts`, `statement-days.spec.ts` (dia cortado entre páginas vira um só, com o total do resumo), `transaction-display.spec.ts` (sinais, tons, "⇄", "—", "Origem → Destino", rótulo da transferência), `period-label.spec.ts`.

**Web, interação** (`TransactionsScreen.spec.tsx`, jsdom, `vi.mock` do service, `matchMedia` simulado para desktop e celular):

- Desktop: resumo com valores e contagens, cabeçalhos dos dias com total, linha com nota, categoria "Pai › Sub" e transferência (CA01 a CA05, CA08, CA09).
- Celular: resumo arredondado sem "R$", lista com "Categoria · Conta" (CA07).
- "Carregar mais" acrescenta as linhas no dia certo e some no fim (CA06).
- Vazio com o botão que abre o modal; erro com "Tentar de novo" que refaz as consultas (CA12, CA13).
- Depois de invalidar `['transactions']`, a lista e o resumo buscam de novo (CA10).

**Só manual, pelo dev:** CA14 (fidelidade aos artboards) e a parte visual de CA01, CA04, CA07, CA10 e CA12. Ficam ⚠️ no `implementation.md` até a confirmação.

**CA15:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                          | Mitigação                                                                                                                                        |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `req.query` não aceita atribuição no Express 5                                 | `Object.defineProperty` no `validate`, com teste que lê o valor convertido (`offset` como número)                                                |
| Ordem instável entre páginas (linhas com o mesmo `createdAt`)                  | `id` como último critério da ordenação; teste com `createMany`                                                                                   |
| Lista e resumo carregados em momentos diferentes (um lançamento entre os dois) | As duas consultas estão sob `['transactions']` e são invalidadas juntas; um dia na lista sem total no resumo mostra "—" em vez de quebrar a tela |
| Transferência com só uma ponta no período ou no banco (dado quebrado)          | A linha vem de qualquer forma, com `toAccount: null`, e a tela mostra só a conta de origem                                                       |
| "summary" capturado por uma rota `/transactions/:id` futura                    | Rota declarada antes, com comentário; o teste de rota quebra se a ordem mudar                                                                    |
| Meta da linha no celular longa demais com "Origem → Destino"                   | Reticências na linha (divergência registrada)                                                                                                    |

**Rollback:** sem migration. Reverter é remover as duas rotas `GET`, o helper de paginação e o `query` do `validate` na API, e voltar a página Transações a só a topbar. O `POST /transactions` e o modal não mudam.

## Autorizações necessárias

- [ ] Migration / `schema.prisma` — não precisa
- [ ] Nova dependência — não precisa (`useInfiniteQuery` já vem no TanStack Query)
- [x] Mudança de contrato de API — duas rotas novas (`GET /transactions` e `GET /transactions/summary`); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
