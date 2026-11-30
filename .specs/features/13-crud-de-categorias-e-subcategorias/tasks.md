# Tarefas — #13 CRUD de categorias e subcategorias

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Shared] Constantes e mensagens de categoria

- **Cobre:** RN04, RN05, RN12
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{categories.ts,categories.spec.ts,index.ts}`
- **Pronto quando:** `@repo/shared` exporta `CATEGORY_TYPES`, `CATEGORY_NAME_MAX_LENGTH`, `CATEGORY_COLOR_VALUES` e `CATEGORY_MESSAGES`; o teste confirma que os tipos batem com o enum do banco e que as cores são as de `CATEGORY_COLORS`

## [x] T02 [Back] Schemas e totais

- **Cobre:** RN02, RN03, RN10, RN11
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/categories/{categories.schema.ts,categories.schema.spec.ts,categories.totals.ts,categories.totals.spec.ts}`
- **Pronto quando:** os schemas aceitam `{ name, type, color }` e `{ name, parentId }`, recusam `PATCH` vazio e id malformado; o cálculo de totais soma as subcategorias no pai e dá o sinal certo por tipo (despesa negativa vira positiva); os testes passam

## [x] T03 [Back] `GET /categories`

- **Cobre:** RN01, RN10, RN11, CA12, CA15
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/categories/{categories.service.ts,categories.controller.ts,categories.routes.ts,categories.routes.spec.ts}`, `apps/api/src/server.ts`
- **Pronto quando:** a rota devolve só as categorias do usuário com `monthCount`, `monthTotal` e `transactionCount`; o pai soma as subcategorias; transação de outro mês não entra no mês mas entra em `transactionCount`; os testes de rota passam

## [x] T04 [Back] Criar e editar

- **Cobre:** RN02, RN03, RN04, RN05, RN06, CA01, CA02, CA03, CA04, CA05, CA06, CA11, CA15
- **Depende de:** T03
- **Arquivos:** `apps/api/src/modules/categories/{categories.service.ts,categories.controller.ts,categories.routes.ts,categories.routes.spec.ts}`
- **Pronto quando:** `POST` cria categoria e subcategoria (tipo e cor herdados) e recusa subcategoria dentro de subcategoria e pai de outro usuário; `PATCH` renomeia e troca a cor do pai levando as subcategorias, e recusa cor em subcategoria; nome repetido responde 409 (ignorando maiúsculas e espaços); as categorias de `createDefaultCategories` são editáveis como as demais; os testes passam

## [x] T05 [Back] Excluir com destino

- **Cobre:** RN07, RN08, RN09, CA07, CA09, CA10, CA11, CA15
- **Depende de:** T04
- **Arquivos:** `apps/api/src/modules/categories/{categories.service.ts,categories.controller.ts,categories.routes.ts,categories.routes.spec.ts}`
- **Pronto quando:** `DELETE` sem transações leva as subcategorias; com transações e sem `moveTo` responde 400; com `moveTo` move as transações da categoria e das subcategorias, apaga os orçamentos e as subcategorias numa só transação; destino de outro tipo, da própria categoria, de uma subcategoria dela ou de outro usuário é recusado; os testes passam

## [x] T06 [Front] Componente `Tabs`

- **Cobre:** CA13
- **Depende de:** —
- **Arquivos:** `apps/web/src/shared/components/{Tabs.tsx,Tabs.spec.tsx}`, `apps/web/src/domains/design/components/ComponentsSection.tsx`
- **Pronto quando:** as abas trocam por clique e por setas, marcam `aria-selected`, aceitam a contagem no rótulo, aparecem na vitrine `/design`, e os testes (inclusive o de tokens) passam

## [x] T07 [Front] Serviço, hooks, schema e utilitários

- **Cobre:** RN04, RN05, RN08, RN12, CA06, CA10
- **Depende de:** T01
- **Arquivos:** `apps/web/src/domains/categories/{services/categories.ts,hooks/useCategories.ts,hooks/useCategoryMutations.ts,schemas/category-form.schema.ts,schemas/category-form.schema.spec.ts,utils/category-tree.ts,utils/category-tree.spec.ts,utils/delete-targets.ts,utils/delete-targets.spec.ts}`
- **Pronto quando:** os testes confirmam o schema com as mesmas mensagens da API, a ordem por maior total (empate por nome) com contagem das abas, a seleção inicial e após exclusão, e os destinos válidos (mesmo tipo, sem a excluída nem as subcategorias dela)

## [x] T08 [Front] Tela: abas, lista e painel enxuto

- **Cobre:** CA12, CA13, CA14, CA16
- **Depende de:** T03, T06, T07
- **Arquivos:** `apps/web/src/domains/categories/components/{CategoriesScreen.tsx,CategoryList.tsx,CategoryRow.tsx,CategoryDetail.tsx,CategoriesScreen.spec.tsx}`, `apps/web/src/app/(app)/categorias/page.tsx`
- **Pronto quando:** a página mostra abas com contagem, linhas com bolinha, nome, lançamentos e total do mês (cabeçalho com o nome do mês), subcategorias sob a selecionada e o painel com total, Editar e Excluir; tem estados carregando, vazio por aba e erro com "Tentar de novo"; no celular o painel empilha embaixo; os testes passam

## [x] T09 [Front] Formulário: criar categoria, subcategoria e editar

- **Cobre:** RN05, CA01, CA02, CA04, CA05, CA06, CA16
- **Depende de:** T04, T08
- **Arquivos:** `apps/web/src/domains/categories/components/{CategoryFormDialog.tsx,ColorPicker.tsx}`, `CategoriesScreen.tsx`, `CategoriesScreen.spec.tsx`
- **Pronto quando:** "Nova categoria" pede nome, tipo e cor; "+ subcategoria" pede só o nome; Editar pede nome e cor (tipo fixo; subcategoria só nome); nome repetido (409) vira erro no campo; falha de rede mostra erro sem perder o digitado; a lista atualiza ao salvar; os testes passam

## [x] T10 [Front] Exclusão com destino

- **Cobre:** RN07, RN08, RN09, CA07, CA08, CA10, CA16
- **Depende de:** T05, T09
- **Arquivos:** `apps/web/src/domains/categories/components/{CategoryFormDialog.tsx,CategoriesScreen.tsx,CategoriesScreen.spec.tsx}`
- **Pronto quando:** sem transações o diálogo só confirma; com transações mostra quantas são, avisa que as subcategorias saem junto e só habilita "Excluir" depois de escolher o destino; sem outra categoria do tipo para receber, orienta a criar uma antes; a seleção volta para a primeira da lista após excluir; os testes passam

## [x] T11 [Docs] Documentação e validação final

- **Cobre:** CA17, CA18, CA19
- **Depende de:** T01 a T10
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/frontend.md`, `implementation.md`
- **Pronto quando:** o `CLAUDE.md` cita o CRUD de categorias e o guideline cita o `Tabs`; `lint`, `format:check`, `typecheck` e `test` passam; `implementation.md` registra as evidências, e CA17 e CA18 (e a parte visual de CA05, CA08 e CA13) ficam ⚠️ até o dev conferir no navegador

## Cobertura dos CAs

| CA   | Tarefas           |
| ---- | ----------------- |
| CA01 | T04, T09          |
| CA02 | T04, T09          |
| CA03 | T04               |
| CA04 | T04, T09          |
| CA05 | T04, T09          |
| CA06 | T04, T07, T09     |
| CA07 | T05, T10          |
| CA08 | T10               |
| CA09 | T05               |
| CA10 | T05, T07, T10     |
| CA11 | T04, T05          |
| CA12 | T03, T08          |
| CA13 | T06, T08          |
| CA14 | T08               |
| CA15 | T03, T04, T05     |
| CA16 | T08, T09, T10     |
| CA17 | T11 (manual, dev) |
| CA18 | T11 (manual, dev) |
| CA19 | T11               |
