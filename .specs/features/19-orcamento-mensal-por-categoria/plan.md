# Plano — #19 Definir orçamento mensal por categoria

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/19-orcamento-mensal-por-categoria`

## Abordagem

- **Um registro por categoria e mês.** A coluna `start_month` vira `month` (sempre dia 1) e deixa de significar vigência (RN05). A tabela, a chave única `(user_id, category_id, month)` e o `onDelete` não mudam; muda só o nome e o sentido. A migration é um `RENAME COLUMN` escrito à mão: o Prisma, sozinho, apagaria a coluna e criaria outra, perdendo os dados.
- **O mês circula como `YYYY-MM`** (`MonthKey`) na URL, na API e no web, e vira `Date` (dia 1) só na fronteira com o Prisma, como a data de transação. Helpers novos em `@repo/shared`: `isMonthKey`, `toMonthKey(date)` e `monthKeyToDate(key)`.
- **A API só conhece orçamentos; o web junta com as categorias.** O web já tem `GET /categories` em cache (nome, cor, pai, tipo). As linhas da tabela, a ordem, o subtítulo com as subcategorias e o total saem de uma função pura no web (`buildBudgetRows`), como o `category-tree` da T13. Assim a API não duplica a leitura de categorias, e a T20 só acrescenta colunas.
- **Gravar é substituir o mês inteiro.** O formulário sempre mostra todas as categorias do mês, então salvar manda a lista completa: `PUT /budgets` troca os orçamentos de cada mês enviado (apaga os do mês e cria os novos numa transação). Categoria ausente na lista = sem orçamento (RN04, CA05).
- **A mesma rota serve ao "Desfazer".** `PUT /budgets` aceita vários meses (`{ months: [{ month, budgets }] }`). A cópia devolve o estado dos meses de destino **antes** dela (`before`); o "Desfazer" manda esse `before` de volta pelo `PUT`, numa chamada só e atômica (RN08). Sem tabela de histórico nem rota de desfazer própria.
- **Copiar é uma rota de ação:** `POST /budgets/copy` com `{ from, to, replace }`. A API lê os orçamentos de `from`, pula os meses de `to` que já têm orçamento quando `replace` é falso (RN07) e grava os outros como cópia exata de `from` (RN06), tudo em `prisma.$transaction`. A regra "origem = mês anterior ao da tela" é do web; a API aceita qualquer `from` e exige que os destinos estejam entre os 12 meses seguintes a ele, o que bate com a grade (do mês da tela aos 11 seguintes).
- **A grade do modal pede um resumo por mês:** `GET /budgets/months?from=&count=` devolve total e quantidade de categorias de cada mês, numa consulta só (`groupBy` por mês). É o que mostra "já tem · R$ 4.300" e conta os meses que vão receber valores (CA09, CA13).
- **Categoria aceita é de despesa, de 1º nível e do usuário** (RN01, RN02). De outro usuário ou inexistente: 404; receita ou subcategoria: 400.
- **Alternativas descartadas:**
  - `GET /budgets` já com nome e cor das categorias: duplicaria a leitura que o web já tem.
  - `PATCH` por categoria: o formulário salva tudo junto, e N chamadas não seriam atômicas.
  - Guardar o "antes" da cópia no banco para desfazer: tabela nova para um botão que só vive na tela de sucesso (Dúvida 12).

## O que já existe e será reaproveitado

- Model `Budget` e a chave única `(userId, categoryId, startMonth)` da T02; a exclusão de orçamentos junto com a categoria (T13).
- `modules/categories` como modelo de módulo (rotas → controller → service, `validate`, `findOwned…`, `NotFoundError`/`ValidationError`).
- `@repo/shared`: `today()`, `addMonths`, `monthStart`, `toDbDate`/`fromDbDate`, `formatDate` (`shortMonth`, `shortMonthYear`, `month`), `formatBRL`, `toCents` e `MAX_TRANSACTION_AMOUNT`.
- Web: `Topbar`, `Dialog`, `DialogHeader`, `Button`, `Input`, `Money`, `PlusIcon`/`CloseIcon`, `useMediaQuery`, `useCategories`, `api.ts`; o passo a passo do mês do `PeriodSection` (setas com `aria-label` "Mês anterior"/"Próximo mês") como referência; o padrão de filtro na URL do `useStatementFilters`.
- Testes: `startTestServer`, `sessionCookie`, `isolation.spec.ts`, fixtures `category()` do web.

## Mudanças por camada

### Banco

- `schema.prisma`, model `Budget`: `startMonth DateTime @map("start_month")` vira `month DateTime @db.Date` (coluna `month`), com o comentário "Sempre dia 1; cada mês tem os próprios valores". A chave única passa a `@@unique([userId, categoryId, month])`.
- Migration `budget_month` criada com `pnpm --filter @repo/database exec prisma migrate dev --create-only --name budget_month` e editada à mão para:
  ```sql
  ALTER TABLE "budgets" RENAME COLUMN "start_month" TO "month";
  ALTER INDEX "budgets_user_id_category_id_start_month_key" RENAME TO "budgets_user_id_category_id_month_key";
  ```
  (os nomes exatos conferidos no SQL gerado antes de editar). Não perde linha: o orçamento antigo fica como valor do mês dele.
- **Seed:** `BUDGETS` passa a ser gravado em cada um dos 12 meses do histórico (`buildMonths`), num `createMany` só (CA17).

### Shared (`@repo/shared`)

- `periods.ts`: tipo `MonthKey`, `isMonthKey`, `toMonthKey(date: IsoDate)` e `monthKeyToDate(key): IsoDate` (dia 1).
- `budgets.ts` (novo, exportado no `index.ts`):
  - `BUDGET_COPY_MONTHS = 12` e `MAX_BUDGET_AMOUNT = MAX_TRANSACTION_AMOUNT`.
  - `BUDGET_MESSAGES`: valor obrigatório ("Informe um valor maior que zero."), valor inválido, valor alto (o texto da transação), mês inválido, categoria não encontrada, categoria de receita, subcategoria, categoria repetida no mês, origem sem orçamento ("O mês anterior não tem orçamento."), destino fora dos 12 meses, nenhum destino.

### API

Módulo `modules/budgets`, montado no `server.ts` junto dos outros. Toda rota começa com `authenticate` e filtra por `req.userId`.

| Método | Rota              | Entrada                                                                    | Resposta                                                                   |
| ------ | ----------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| GET    | `/budgets`        | query `month` (`YYYY-MM`)                                                  | 200 `{ month, budgets: [{ categoryId, amount }] }`                         |
| GET    | `/budgets/months` | query `from` (`YYYY-MM`), `count` (1 a 12)                                 | 200 `[{ month, total, categoryCount }]`, um item por mês, inclusive vazios |
| PUT    | `/budgets`        | `{ months: [{ month, budgets: [{ categoryId, amount }] }] }`, 1 a 12 meses | 200 `{ months: [{ month, budgets }] }` como ficaram                        |
| POST   | `/budgets/copy`   | `{ from, to: MonthKey[], replace: boolean }`                               | 200 `{ copied: MonthKey[], before: [{ month, budgets }] }`                 |

- **`budgets.schema.ts`:** `monthKey` (`isMonthKey`, mensagem de mês inválido), valor (`int`, `min(1)`, `max(MAX_BUDGET_AMOUNT)`, mensagens de `BUDGET_MESSAGES`), lista de orçamentos sem categoria repetida, `months` sem mês repetido, `to` com 1 a 12 meses distintos.
- **`budgets.service.ts`:**
  - `getMonthBudgets(userId, month)` e `getMonthsSummary(userId, from, count)` (`groupBy` por `month` com `_sum.amount` e `_count`, completando os meses vazios com zero).
  - `replaceBudgets(userId, months)`: confere as categorias (abaixo) e, em `prisma.$transaction`, faz `deleteMany` dos meses enviados e `createMany` dos novos valores.
  - `copyBudgets(userId, { from, to, replace })`: valida `to` dentro de `from + 1 … from + 12`; lê `from` (vazio → 400); lê os destinos (para `before` e para saber quais têm orçamento); grava os que recebem; devolve `copied` e `before` só dos meses alterados.
  - `ensureBudgetableCategories(userId, ids)`: um `findMany` por `id in ids, userId`; faltou algum → 404; tipo receita ou com `parentId` → 400.
- **`budgets.controller.ts` e `budgets.routes.ts`:** só leem a requisição, como `categories`.
- **Erros:** `ValidationError` 400 e `NotFoundError` 404. Sem classe nova.

### Web

- **Rota:** `app/(app)/orcamentos/page.tsx` monta `<Suspense><BudgetsScreen /></Suspense>` (usa `useSearchParams`), mantendo o `metadata`.
- **`domains/budgets/`:**
  - `services/budgets.ts`: tipos e chamadas (`getBudgets`, `getBudgetMonths`, `saveBudgets`, `copyBudgets`).
  - `hooks/useBudgets.ts` (`['budgets', month]`), `hooks/useBudgetMonths.ts` (`['budgets', 'months', from]`) e `hooks/useBudgetMutations.ts` (`useSaveBudgets`, `useCopyBudgets`); toda mutação invalida o prefixo `['budgets']`.
  - `hooks/useBudgetMonth.ts`: lê `?mes=` com `parseBudgetMonth` e navega com `router.push` (o voltar do navegador desfaz a troca de mês); o mês atual some da URL.
  - `utils/budget-month.ts`: `parseBudgetMonth` (inválido → mês atual) e `serializeBudgetMonth`.
  - `utils/budget-rows.ts`: `buildBudgetRows(categories, budgets)` → categorias de despesa de 1º nível com subtítulo (nomes das subcategorias separados por vírgula), valor ou `null`, ordenadas pela Dúvida 8, e o total.
  - `utils/copy-selection.ts`: os 12 meses da grade (do mês da tela aos 11 seguintes), o estado de cada caixa ("sem orçamento", "já tem · R$ X", "vai receber", "mantém o atual", "vai substituir"), os atalhos, o resumo do rodapé e a contagem de meses efetivos.
  - `schemas/budget-form.schema.ts`: um texto por categoria; vazio = sem orçamento; `toCents`, `> 0` e `≤ MAX_BUDGET_AMOUNT`, com as mensagens de `BUDGET_MESSAGES`; `toBudgetFormErrors`.
  - `components/BudgetsScreen.tsx`: Topbar com `MonthStepper`, "Copiar do mês anterior" (desabilitado sem orçamento no mês anterior, CA15) e "Editar orçamento"; tabela ou lista; diálogos; estados carregando · sem categorias de despesa (link para Categorias) · erro com "Tentar de novo".
  - `components/MonthStepper.tsx`: as setas e "NOV 2026" do artboard (`shortMonthYear` em caixa alta pelo CSS).
  - `components/BudgetTable.tsx` (desktop: Categoria e Orçado, linhas sem orçamento com fundo `surface`, "—" e "Definir orçamento" tracejado, linha de total) e `components/BudgetList.tsx` (celular, a partir do `MobileOrcamentos`: nome, bolinha e valor por linha).
  - `components/BudgetFormDialog.tsx`: um campo de valor por categoria (bolinha e nome como rótulo), foco na categoria de "Definir orçamento"; no celular, tela cheia com "Copiar do mês anterior" no topo (Dúvida 9), que fecha o formulário e abre a cópia.
  - `components/CopyBudgetDialog.tsx`: o `OrcamentosCopiar` ajustado (título com o mês anterior, faixa com total e categorias da origem, grade de 6 colunas no desktop e 3 no celular, atalhos "Só este mês", "Próximos 3", "Próximos 6", "Todos", "Limpar", caixa "Substituir…", rodapé com resumo e "Copiar para N meses"); tela de sucesso com a lista, "Desfazer" e "Concluir". Cada mês é um `<button aria-pressed>` dentro de `role="group"`.
- **Categorias:** `useDeleteCategory` passa a invalidar também `['budgets']` (excluir categoria apaga os orçamentos dela).
- **Artboards:** `Orcamentos.dc.html` (topbar e tabela, só as colunas desta feature), `OrcamentosCopiar.dc.html` (com o sentido ajustado, Dúvida 10) e `MobileOrcamentos.dc.html` (lista). As diferenças vão para "Divergências do design" no `implementation.md`: colunas da T20 ausentes, sentido da cópia, atalho "Só este mês" e seleção inicial.

## Arquivos

| Ação    | Arquivo                                                                 | Motivo                                                    |
| ------- | ----------------------------------------------------------------------- | --------------------------------------------------------- |
| alterar | `packages/database/prisma/schema.prisma`                                | `startMonth` → `month`, comentário e chave única          |
| criar   | `packages/database/prisma/migrations/<data>_budget_month/migration.sql` | `RENAME COLUMN` e `RENAME INDEX`, sem perda de dados      |
| alterar | `packages/database/src/seed/seed.ts` (+ `seed.spec.ts`)                 | Orçamentos nos 12 meses                                   |
| alterar | `packages/shared/src/periods.ts` (+ `periods.spec.ts`)                  | `MonthKey` e conversões                                   |
| criar   | `packages/shared/src/budgets.ts` (+ `budgets.spec.ts`)                  | Limites e mensagens iguais no web e na API                |
| alterar | `packages/shared/src/index.ts`                                          | Exportar `budgets.ts`                                     |
| criar   | `apps/api/src/modules/budgets/budgets.schema.ts` (+ `.spec.ts`)         | Validação de entrada                                      |
| criar   | `apps/api/src/modules/budgets/budgets.service.ts`                       | Regras e acesso ao banco                                  |
| criar   | `apps/api/src/modules/budgets/budgets.controller.ts`                    | Leitura da requisição e resposta                          |
| criar   | `apps/api/src/modules/budgets/budgets.routes.ts` (+ `.spec.ts`)         | Rotas e testes de rota com banco                          |
| alterar | `apps/api/src/server.ts`                                                | Montar `budgetsRouter`                                    |
| alterar | `apps/api/src/isolation.spec.ts`                                        | Orçamentos de outro usuário invisíveis                    |
| alterar | `apps/api/src/modules/categories/categories.routes.spec.ts`             | `startMonth` → `month` no teste de exclusão               |
| criar   | `apps/web/src/domains/budgets/**`                                       | Serviço, hooks, schema, utils e componentes (lista acima) |
| alterar | `apps/web/src/app/(app)/orcamentos/page.tsx`                            | Montar `BudgetsScreen`                                    |
| alterar | `apps/web/src/domains/categories/hooks/useCategoryMutations.ts`         | Invalidar `['budgets']` ao excluir categoria              |
| alterar | `CLAUDE.md`                                                             | Registrar as rotas e a página de orçamentos               |
| alterar | `.specs/guidelines/backend.md`                                          | "Orçamento tem vigência" vira "orçamento é por mês"       |
| alterar | `.specs/guidelines/frontend.md`                                         | `OrcamentosCopiar.dc.html` na tabela de artboards         |

## Testes

**API** (`budgets.routes.spec.ts`, banco `tino_test`, cada teste com o próprio usuário):

- `GET /budgets`: devolve só o mês pedido; mês vazio vem com lista vazia; valor de um mês não aparece no seguinte (CA01, CA04).
- `PUT /budgets`: grava, altera e remove (categoria fora da lista); só o mês enviado muda; vários meses numa chamada (CA03, CA05).
- Valor zero, negativo, quebrado, acima do limite e categoria repetida: 400 e nada gravado (CA06).
- Categoria de receita e subcategoria: 400; de outro usuário ou inexistente: 404; nada gravado (CA07).
- `GET /budgets/months`: total e quantidade por mês, meses vazios com zero, `count` fora de 1 a 12 recusado (CA09).
- `POST /budgets/copy`: copia para meses vazios; mês com orçamento mantido sem `replace` e substituído com `replace` (inclusive removendo a categoria que a origem não tem); origem vazia 400; destino fora dos 12 meses 400; `before` traz o estado anterior, e mandá-lo ao `PUT` desfaz (CA11, CA12, CA14).
- Mês malformado na query e no corpo: 400.
- Isolamento: outro usuário não lê, não grava nem copia (CA16, também no `isolation.spec.ts`).

**Unidade:** `budgets.schema.spec.ts`; `periods.spec.ts` (`MonthKey`, virada de ano); `budgets.spec.ts` em `shared`; `seed.spec.ts` (6 orçamentos × 12 meses, CA17).

**Web:**

- `budget-rows.spec.ts` (só despesa de 1º nível, subtítulo, ordem, total), `copy-selection.spec.ts` (12 meses a partir do mês da tela com virada de ano, estados, atalhos, contagem efetiva, resumo) e `budget-month.spec.ts` (parse e serialização da URL).
- `budget-form.schema.spec.ts` (vazio = sem orçamento, mensagens iguais às da API).
- `BudgetsScreen.spec.tsx` (jsdom, `vi.mock` dos services): tabela com valores e total, linha sem orçamento com "Definir orçamento" e foco no campo, salvar e remover, erro no campo, trocar de mês, botão de cópia desabilitado sem orçamento no mês anterior, erro com "Tentar de novo" sem perder o digitado (CA01 a CA03, CA05, CA06, CA08, CA15, CA18).
- `CopyBudgetDialog.spec.tsx`: grade com estados, seleção por clique e atalhos, "Substituir", botão desabilitado sem mês efetivo, sucesso e "Desfazer" chamando o `PUT` com o `before` (CA09 a CA14).

**Só manual, pelo dev:** CA19 (teclado e foco), CA20 (celular) e CA21 (fidelidade aos artboards). Ficam ⚠️ no `implementation.md` até a confirmação.

**CA22:** `pnpm lint`, `format:check`, `typecheck` e `test` na raiz.

## Riscos e rollback

| Risco                                                                                | Mitigação                                                                                                            |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| O Prisma gerar `DROP COLUMN` + `ADD COLUMN` e apagar os orçamentos                   | Migration com `--create-only`, editada para `RENAME`; conferir o SQL antes de aplicar                                |
| Bancos de desenvolvimento ficam com um orçamento só no primeiro mês (sentido antigo) | Aceito: não há produção; `pnpm db:seed` recria o usuário de exemplo com os 12 meses (anotado no `implementation.md`) |
| "Desfazer" falhar porque uma categoria do `before` foi excluída no meio              | Aceito: janela de segundos; o erro aparece no modal e os meses ficam como a cópia deixou, editáveis um a um          |
| `PUT` substitui o mês inteiro: duas abas editando o mesmo mês, a última vence        | Aceito, como os demais formulários: app de um usuário por vez                                                        |
| Copiar e desfazer deixarem o banco pela metade                                       | Cada chamada em `prisma.$transaction`; testes conferem o estado final                                                |
| A grade de cópia mostrar um mês "sem orçamento" que mudou em outra aba               | A API decide com o estado do banco (RN07) e devolve `copied`; a tela de sucesso lista o que de fato foi copiado      |

**Rollback:** a migration é reversível sem perda (`RENAME COLUMN "month" TO "start_month"` e o índice de volta), em uma migration nova se já tiver sido aplicada fora do ambiente local. O resto é remover o módulo `budgets`, a linha do `server.ts`, o domínio no web e voltar o seed e a página.

## Autorizações necessárias

- [x] Migration / `schema.prisma` — **precisa**: renomear `start_month` para `month`
- [ ] Nova dependência — não precisa
- [x] Mudança de contrato de API — **precisa**: rotas novas (`/budgets`); nenhuma rota existente muda
- [ ] Mudança em autenticação ou sessão — não precisa
