# Tarefas — #16 Busca e filtros do extrato

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Faixa da busca por valor, limite e mensagens

- **Cobre:** RN07, RN10, CA02
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{money.ts,money.spec.ts,transactions.ts}`
- **Pronto quando:**
  - `amountSearchRange` devolve a faixa da tabela do plano ("66" → 6600–6699, "66,6" → 6660–6669, "66,60" → 6660) e `null` para o que não é dinheiro;
  - `TRANSACTION_SEARCH_MAX_LENGTH` e as mensagens `amountRangeInvalid`, `periodOrderInvalid` e `filtersInvalid` estão exportados;
  - os testes passam

## [x] T02 [Back] Schema dos filtros do extrato

- **Cobre:** CA07, CA11
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.schema.ts,transactions.schema.spec.ts}`
- **Pronto quando:**
  - `statementFiltersSchema` aceita período + `q`, `accounts`, `categories`, `types`, `min` e `max` opcionais;
  - recusa uuid malformado, tipo desconhecido e `min > max` (400);
  - `listTransactionsSchema` = filtros + `offset`;
  - os testes passam

## [x] T03 [Back] Filtros na lista e no resumo

- **Cobre:** RN01–RN07, RN10, CA01–CA08, CA11, CA13, CA15
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/transactions/{transactions.filters.ts,transactions.service.ts,transactions.controller.ts,transactions.routes.ts,transactions.filters.routes.spec.ts}`
- **Pronto quando:**
  - `buildStatementWhere` atende cada filtro e a busca (texto sem acento e valor até a casa digitada);
  - lista e resumo usam o mesmo `where`;
  - os cenários de rota do plano passam, inclusive os de dois usuários;
  - os testes da T15 continuam passando

## [x] T04 [Front] Filtros na URL, services e hooks

- **Cobre:** RN03, CA10, CA11, CA13
- **Depende de:** T03
- **Arquivos:** `apps/web/src/domains/transactions/{utils/statement-filters.ts,utils/statement-filters.spec.ts,utils/filter-labels.ts,utils/filter-labels.spec.ts,hooks/useStatementFilters.ts,services/transactions.ts,hooks/useTransactionList.ts,hooks/useTransactionsSummary.ts}`, `apps/web/src/shared/hooks/{useDebouncedValue.ts,useDebouncedValue.spec.ts}`
- **Pronto quando:**
  - URL ⇄ filtros vai e volta, com o mês atual sem parâmetro e o inválido ignorado;
  - os textos dos chips saem certos;
  - as consultas levam os filtros na chave e usam `keepPreviousData`;
  - os testes passam

## [x] T05 [Front] Modal "Filtros"

- **Cobre:** CA03–CA07, CA09, CA16
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/transactions/{schemas/statement-filters.schema.ts,schemas/statement-filters.schema.spec.ts,components/FiltersDialog.tsx,components/FiltersDialog.spec.tsx,components/filters/*Section.tsx}`
- **Pronto quando:**
  - o modal abre na seção pedida;
  - "Aplicar" entrega o rascunho e "Cancelar" o descarta;
  - categoria marcada inclui as subcategorias;
  - faixa e intervalo inválidos mostram o erro e não aplicam;
  - os testes passam

## [x] T06 [Front] Barra de busca e chips na tela

- **Cobre:** CA01, CA09, CA10, CA12, CA14, CA17
- **Depende de:** T04, T05
- **Arquivos:** `apps/web/src/app/(app)/transacoes/page.tsx`, `apps/web/src/shared/components/icons.tsx`, `apps/web/src/domains/transactions/components/{StatementToolbar.tsx,SearchField.tsx,FilterChip.tsx,FiltersButton.tsx,PeriodChip.tsx,TransactionsEmptyState.tsx,TransactionsScreen.tsx,TransactionsScreen.spec.tsx}`
- **Pronto quando:**
  - a tela lê os filtros da URL;
  - a busca chama `replace` depois da espera;
  - o "×" e o "Limpar filtros" mudam a URL;
  - os dois vazios aparecem nos casos certos;
  - o celular tem o botão "Filtros";
  - os testes passam

## [x] T07 [Docs] Validação final e guidelines

- **Cobre:** CA18
- **Depende de:** T01–T06
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:**
  - `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam;
  - o `CLAUDE.md` e o `frontend.md` registram o estado na URL e o `Suspense`;
  - o `implementation.md` tem o "Como testar"
