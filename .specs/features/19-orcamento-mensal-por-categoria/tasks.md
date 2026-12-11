# Tarefas — #19 Definir orçamento mensal por categoria

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Banco] Orçamento por mês: migration e seed

- **Cobre:** RN03, RN05, CA17
- **Depende de:** —
- **Arquivos:** `packages/database/prisma/schema.prisma`, `packages/database/prisma/migrations/<data>_budget_month/migration.sql`, `packages/database/src/seed/{seed.ts,seed.spec.ts}`, `apps/api/src/modules/categories/categories.routes.spec.ts`
- **Pronto quando:** o model `Budget` tem `month` (coluna `month`, comentário novo) e a chave única `(userId, categoryId, month)`; a migration faz só `RENAME COLUMN` e `RENAME INDEX` (SQL conferido antes de aplicar, sem `DROP`); o seed grava os 6 orçamentos em cada um dos 12 meses; `seed.spec.ts` e o teste de exclusão de categorias passam com o campo novo

## [x] T02 [Shared] `MonthKey` e constantes de orçamento

- **Cobre:** RN04, RN10
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{periods.ts,periods.spec.ts,budgets.ts,budgets.spec.ts,index.ts}`
- **Pronto quando:** `@repo/shared` exporta `MonthKey`, `isMonthKey`, `toMonthKey` e `monthKeyToDate` (com virada de ano testada), `BUDGET_COPY_MONTHS`, `MAX_BUDGET_AMOUNT` e `BUDGET_MESSAGES`; os testes passam

## [x] T03 [Back] Schemas de orçamento

- **Cobre:** RN02, RN04, RN10, CA06
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/budgets/{budgets.schema.ts,budgets.schema.spec.ts}`
- **Pronto quando:** os schemas validam o mês (`YYYY-MM`), o valor (inteiro, maior que zero, até o limite), categoria e mês sem repetição, `count` de 1 a 12 e `to` de 1 a 12 meses distintos, com as mensagens de `BUDGET_MESSAGES`; os testes passam

## [x] T04 [Back] Leitura: `GET /budgets` e `GET /budgets/months`

- **Cobre:** RN01, RN05, CA01, CA04, CA09, CA16
- **Depende de:** T01, T03
- **Arquivos:** `apps/api/src/modules/budgets/{budgets.service.ts,budgets.controller.ts,budgets.routes.ts,budgets.routes.spec.ts}`, `apps/api/src/server.ts`, `apps/api/src/isolation.spec.ts`
- **Pronto quando:** `GET /budgets?month=` devolve só os orçamentos do usuário naquele mês (vazio quando não há; o valor de um mês não aparece no seguinte); `GET /budgets/months` devolve total e quantidade de cada mês pedido, com os vazios zerados; mês malformado e `count` fora do limite dão 400; outro usuário não vê nada; `route-coverage` passa; os testes passam

## [x] T05 [Back] Gravar: `PUT /budgets`

- **Cobre:** RN01, RN02, RN03, RN04, RN05, CA03, CA05, CA06, CA07, CA16
- **Depende de:** T04
- **Arquivos:** `apps/api/src/modules/budgets/{budgets.service.ts,budgets.controller.ts,budgets.routes.ts,budgets.routes.spec.ts}`, `apps/api/src/isolation.spec.ts`
- **Pronto quando:** o `PUT` substitui os meses enviados numa transação (categoria fora da lista fica sem orçamento) e não toca nos outros meses; aceita vários meses; valor inválido e categoria repetida dão 400; categoria de receita ou subcategoria dá 400; de outro usuário ou inexistente dá 404; em todo erro nada é gravado; os testes passam

## [x] T06 [Back] Copiar: `POST /budgets/copy`

- **Cobre:** RN01, RN06, RN07, RN08, CA11, CA12, CA14, CA16
- **Depende de:** T05
- **Arquivos:** `apps/api/src/modules/budgets/{budgets.service.ts,budgets.controller.ts,budgets.routes.ts,budgets.routes.spec.ts}`, `apps/api/src/isolation.spec.ts`
- **Pronto quando:** a cópia grava nos meses vazios exatamente os valores da origem; sem `replace` mantém os meses com orçamento, com `replace` os substitui (inclusive tirando a categoria que a origem não tem); origem vazia e destino fora dos 12 meses seguintes dão 400; a resposta traz `copied` e `before`, e mandar o `before` ao `PUT` devolve os meses ao estado anterior; outro usuário não copia nem é afetado; os testes passam

## [x] T07 [Front] Serviço, hooks, mês na URL, linhas e schema do formulário

- **Cobre:** RN02, RN04, RN10, CA06, CA08
- **Depende de:** T02
- **Arquivos:** `apps/web/src/domains/budgets/{services/budgets.ts,hooks/useBudgets.ts,hooks/useBudgetMonths.ts,hooks/useBudgetMutations.ts,hooks/useBudgetMonth.ts,utils/budget-month.ts,utils/budget-month.spec.ts,utils/budget-rows.ts,utils/budget-rows.spec.ts,schemas/budget-form.schema.ts,schemas/budget-form.schema.spec.ts}`, `apps/web/src/domains/categories/hooks/useCategoryMutations.ts`
- **Pronto quando:** os testes confirmam o parse e a serialização de `?mes=` (inválido vira o mês atual, que some da URL); `buildBudgetRows` traz só despesas de 1º nível, com o subtítulo das subcategorias, na ordem da Dúvida 8 e com o total; o schema trata vazio como "sem orçamento" e usa as mensagens da API; toda mutação invalida `['budgets']`, e excluir categoria também

## [x] T08 [Front] Tela: topbar com meses, tabela, lista e estados

- **Cobre:** CA01, CA02, CA08, CA15, CA18, CA20
- **Depende de:** T04, T07
- **Arquivos:** `apps/web/src/domains/budgets/components/{BudgetsScreen.tsx,MonthStepper.tsx,BudgetTable.tsx,BudgetList.tsx,BudgetsScreen.spec.tsx}`, `apps/web/src/app/(app)/orcamentos/page.tsx`
- **Pronto quando:** a página mostra o mês ("NOV 2026") com as setas, "Copiar do mês anterior" (desabilitado sem orçamento no mês anterior) e "Editar orçamento"; no desktop a tabela tem Categoria e Orçado, as sem orçamento no fim com "sem orçamento definido", "—" e "Definir orçamento", e a linha de total; no celular a lista do `MobileOrcamentos` com o mês numa faixa abaixo da topbar; trocar de mês muda a URL e os dados; estados carregando, sem categorias de despesa e erro com "Tentar de novo"; os testes passam

## [x] T09 [Front] Formulário de orçamento

- **Cobre:** RN04, RN05, CA03, CA05, CA06, CA18
- **Depende de:** T05, T08
- **Arquivos:** `apps/web/src/domains/budgets/components/{BudgetFormDialog.tsx,BudgetsScreen.tsx,BudgetsScreen.spec.tsx}`
- **Pronto quando:** "Editar orçamento" abre um campo por categoria preenchido com o mês; "Definir orçamento" abre com o foco naquela categoria; salvar atualiza a tabela e o total; apagar o valor remove o orçamento só daquele mês; valor inválido mostra o erro no campo; falha ao salvar mostra erro sem perder o digitado; no celular o formulário é tela cheia com "Copiar do mês anterior" no topo; os testes passam

## [x] T10 [Front] Modal de cópia com "Desfazer"

- **Cobre:** RN06, RN07, RN08, CA09, CA10, CA11, CA12, CA13, CA14, CA18
- **Depende de:** T06, T08
- **Arquivos:** `apps/web/src/domains/budgets/{utils/copy-selection.ts,utils/copy-selection.spec.ts,components/CopyBudgetDialog.tsx,components/CopyBudgetDialog.spec.tsx,components/BudgetsScreen.tsx}`
- **Pronto quando:** o modal mostra o título com o mês anterior, a faixa com total e categorias da origem e a grade de 12 meses a partir do mês da tela (6 colunas no desktop, 3 no celular), com o mês da tela marcado; caixas e atalhos mudam a seleção, e os estados, o resumo e "Copiar para N meses" acompanham, considerando "Substituir"; o botão fica desabilitado sem mês efetivo; o sucesso lista os meses copiados, e "Desfazer" chama o `PUT` com o `before`; falha mostra erro sem perder a seleção; os testes passam

## [x] T11 [Docs] Documentação e validação final

- **Cobre:** CA19, CA20, CA21, CA22
- **Depende de:** T01 a T10
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/backend.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:** o `CLAUDE.md` cita as rotas e a página de orçamentos; a `backend.md` diz que orçamento é por mês; a `frontend.md` lista o `OrcamentosCopiar.dc.html`; `lint`, `format:check`, `typecheck` e `test` passam; `implementation.md` registra as evidências, as divergências do design e o aviso de rodar `pnpm db:seed`, e CA19, CA20 e CA21 ficam ⚠️ até o dev conferir no navegador

## Cobertura dos CAs

| CA   | Tarefas                |
| ---- | ---------------------- |
| CA01 | T04, T08               |
| CA02 | T08                    |
| CA03 | T05, T09               |
| CA04 | T04                    |
| CA05 | T05, T09               |
| CA06 | T03, T05, T07, T09     |
| CA07 | T05                    |
| CA08 | T07, T08               |
| CA09 | T04, T10               |
| CA10 | T10                    |
| CA11 | T06, T10               |
| CA12 | T06, T10               |
| CA13 | T10                    |
| CA14 | T06, T10               |
| CA15 | T08                    |
| CA16 | T04, T05, T06          |
| CA17 | T01                    |
| CA18 | T08, T09, T10          |
| CA19 | T11 (manual, dev)      |
| CA20 | T08, T11 (manual, dev) |
| CA21 | T11 (manual, dev)      |
| CA22 | T11                    |
