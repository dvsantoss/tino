# Tarefas — #82 T52 · Tags nas transações

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa. CA15 (`lint`, `format:check`, `typecheck` e `test` passando) vale para todas.

## [x] T01 [Banco] Tabelas de tags e regras do nome

- **Cobre:** RN02, RN03, RN04, RN06 · Dúvida 1, Dúvida 11
- **Depende de:** —
- **Arquivos:** `packages/database/prisma/schema.prisma`, migration `*_tags`, `packages/shared/src/tags.ts`, `tags.spec.ts`, `index.ts`
- **Pronto quando:** `pnpm db:migrate` cria `tags` e `transaction_tags` com a chave única `(user_id, key)` e as cascatas; `normalizeTagName`, `tagKey`, `formatTag`, os limites e `TAG_MESSAGES` estão testados em `tags.spec.ts`.

## [x] T02 [Back] Tags ao criar, editar e ler transações

- **Cobre:** RN01, RN02, RN03, RN05, RN07 · CA02, CA03, CA05, CA11 (corpo)
- **Depende de:** T01
- **Arquivos:** `transactions.tags.ts` (novo), `transactions.schema.ts`, `transactions.service.ts`, `transactions.transfers.ts`, `transactions.tags.routes.spec.ts` (novo)
- **Pronto quando:** `POST`/`PUT /transactions` aceitam `tags` por nome, criam as que faltam pela chave e substituem os vínculos na mesma transação do banco; a transferência tem as mesmas tags nas duas pontas; detalhe, lista e resposta do `POST` trazem `tags: { id, name }[]`; nome inválido e 11 tags são 400; os specs de rota existentes continuam passando.

## [x] T03 [Back] Filtro por tag e busca pelo nome da tag

- **Cobre:** RN08, RN09 · CA07, CA08 (API), CA11 (filtro) · Dúvida 9
- **Depende de:** T02
- **Arquivos:** `transactions.schema.ts`, `transactions.filters.ts`, `transactions.filters.routes.spec.ts`
- **Pronto quando:** `GET /transactions` e `/summary` aceitam `tags=<ids>` (OU entre elas, E com os outros filtros), ignoram id inexistente ou de outro usuário, e a busca acha por `viagem` e `#viagem`.

## [x] T04 [Back] Módulo `/tags`: listar, renomear e excluir

- **Cobre:** RN01, RN03, RN06 · CA09, CA10, CA11 · Dúvidas 4, 5 e 6
- **Depende de:** T01 (os testes de contagem usam T02)
- **Arquivos:** `apps/api/src/modules/tags/*`, `server.ts`, `tags.routes.spec.ts`, `src/isolation.spec.ts`
- **Pronto quando:** `GET /tags` lista com a contagem (sem a ponta de entrada) das mais usadas para as menos; `PUT /tags/:id` renomeia, aceita só trocar a grafia e responde 409 para nome de outra tag; `DELETE /tags/:id` tira a tag das transações sem mexer nelas; outro usuário leva 404; `route-coverage.spec.ts` passa.

## [x] T05 [Front] Domínio `tags` e o campo `TagInput`

- **Cobre:** RN03, RN04 · CA01, CA13 (parte automatizável) · Dúvidas 1, 2 e 11
- **Depende de:** T04 (contrato de `GET /tags`)
- **Arquivos:** `apps/web/src/domains/tags/{services/tags.ts,hooks/useTags.ts,hooks/useTagMutations.ts,utils/tag-options.ts,components/TagInput.tsx,components/TagChips.tsx}` + specs
- **Pronto quando:** `tag-options.spec.ts` cobre sugestões sem acento, ordem de uso, "Criar #nome" e chave repetida; `TagInput.spec.tsx` cobre escolher com setas e Enter, criar com Enter e vírgula, remover com "×" e Backspace, nome inválido e limite de 10, e os atributos de combobox.

## [x] T06 [Front] Tags no modal Nova transação

- **Cobre:** RN05 · CA01, CA02, CA12 (formulário), CA14 · Dúvidas 3 e 10
- **Depende de:** T02, T05
- **Arquivos:** `transaction-form.schema.ts`, `useNewTransactionForm.ts`, `useCreateTransaction.ts` (invalida tags), `NewTransactionForm.tsx`, `MobileNewTransactionForm.tsx`, specs
- **Pronto quando:** desktop e celular têm o campo "Tags" depois da categoria ou de De/Para, o `POST` leva `tags`, "Criar outra" mantém as tags e salvar invalida `['tags']`; a divergência do "Repetir" está no `implementation.md`.

## [x] T07 [Front] Tags no painel de detalhe

- **Cobre:** RN07 · CA03, CA04, CA05 (tela), CA12 (detalhe)
- **Depende de:** T02, T05
- **Arquivos:** `edit-transaction.schema.ts`, `useEditTransactionForm.ts`, `TransactionDetail.tsx`, `TransactionDetail.spec.tsx`
- **Pronto quando:** a linha "Tags" mostra as etiquetas e "+ tag" (que abre e foca o campo) em receita, despesa e transferência; adicionar ou remover conta como alteração e vai no `PUT`.

## [x] T08 [Front] Tags na linha do extrato

- **Cobre:** CA06 · Dúvida 7
- **Depende de:** T02
- **Arquivos:** `transaction-display.ts` (+ spec), `TransactionTable.tsx`, `TransactionList.tsx`, `services/transactions.ts` (tipo), `TransactionsScreen.spec.tsx`
- **Pronto quando:** a linha mostra `#a #b #c +N` abaixo da descrição no desktop e no celular, e a transferência mostra as tags uma vez.

## [x] T09 [Front] Filtro por tag no extrato

- **Cobre:** RN09 · CA07, CA08, CA12 (filtros) · Dúvida 8
- **Depende de:** T03, T05
- **Arquivos:** `statement-filters.ts`, `filter-labels.ts`, `filters/sections.ts`, `filters/TagSection.tsx` (novo), `FiltersDialog.tsx`, `StatementToolbar.tsx`, `services/transactions.ts`, specs
- **Pronto quando:** a seção "Tags" do modal aplica `?tag=<ids>`, o chip "+ Tag" aparece no desktop depois de "+ Valor", o chip aplicado mostra "Tag: #nome" ou "Tag: N tags" com "×", e id desconhecido na URL não vira chip nem erro.

## [x] T10 [Front] Aba "Tags" em Categorias: renomear e excluir

- **Cobre:** RN06 · CA09, CA10 · Dúvidas 4, 5 e 6
- **Depende de:** T04, T05
- **Arquivos:** `CategoriesScreen.tsx`, `CategoryList.tsx`, `domains/tags/components/{TagList,TagRenameDialog,TagDeleteDialog}.tsx`, `CategoriesScreen.spec.tsx`
- **Pronto quando:** a aba "Tags · n" lista nome e contagem; renomear mostra o 409 no campo; excluir confirma com a quantidade de transações e invalida tags, extrato e Visão geral; sem tags, aparece o vazio.

## [x] T11 [Banco] Tags no seed

- **Cobre:** Dúvida 12
- **Depende de:** T01
- **Arquivos:** `packages/database/src/seed/*`, `seed.spec.ts`
- **Pronto quando:** `pnpm db:reset` deixa o usuário de exemplo com `#viagem-recife`, `#namorada` e `#trabalho` em transações de categorias diferentes, e `#viagem-recife` também numa transferência (nas duas pontas).
