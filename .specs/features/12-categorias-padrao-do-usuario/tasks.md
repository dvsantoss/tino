# Tarefas — #12 Categorias padrão do usuário

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] `createDefaultCategories`

- **Cobre:** RN01–RN05, CA01, CA02, CA03, CA04, CA06, CA07
- **Depende de:** —
- **Arquivos:** `packages/database/src/categories/{default-categories.ts,default-categories.spec.ts}`, `packages/database/src/index.ts`
- **Pronto quando:** a função cria as 7 de despesa e as 2 de receita sem pai e com cores da paleta, não duplica ao rodar de novo, recria só a que faltar e não toca em outro usuário; os testes passam

## [x] T02 [Back] Seed usa a função

- **Cobre:** CA05
- **Depende de:** T01
- **Arquivos:** `packages/database/src/seed/{fixtures.ts,seed.ts,seed.spec.ts}`
- **Pronto quando:** o seed chama `createDefaultCategories` e cria só o extra (subcategorias, Reembolso, Outras receitas) por cima; os testes do seed passam sem alterar nenhum valor

## [x] T03 [Docs] Documentação e validação final

- **Cobre:** CA08
- **Depende de:** T01, T02
- **Arquivos:** `CLAUDE.md`, `implementation.md`
- **Pronto quando:** o `CLAUDE.md` cita a função; `lint`, `format:check`, `typecheck` e `test` passam; `implementation.md` registra as evidências
