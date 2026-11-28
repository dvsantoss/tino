# Tarefas — #9 Criar, editar e arquivar contas

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Banco] `archivedAt` e constantes de contas

- **Cobre:** RN03, RN06
- **Depende de:** —
- **Arquivos:** `packages/database/prisma/schema.prisma`, migration `add_account_archived_at`, `packages/shared/src/{accounts.ts,accounts.spec.ts,index.ts}`
- **Pronto quando:** a migration aplica no banco de desenvolvimento e no de testes; `@repo/shared` exporta tipos, limites e mensagens; os testes passam

## [x] T02 [Back] Erros, `validate` e schemas de contas

- **Cobre:** RN06, CA05, CA10
- **Depende de:** T01
- **Arquivos:** `apps/api/src/shared/errors/http-error.ts`, `apps/api/src/shared/middlewares/{validate,validate.spec}.ts`, `apps/api/src/modules/accounts/{accounts.schema,accounts.schema.spec}.ts`
- **Pronto quando:** corpo inválido vira 400 com a primeira mensagem, parâmetro inválido vira 404, o corpo validado substitui o original; os schemas recusam os casos do CA05; os testes passam

## [x] T03 [Back] Rotas de contas

- **Cobre:** RN01–RN04, CA01–CA10
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/accounts/{accounts.routes,accounts.controller,accounts.service,accounts.routes.spec}.ts`, `apps/api/src/server.ts`
- **Pronto quando:** `GET`, `POST`, `PATCH` e `DELETE` de `/accounts` seguem a tabela do plano, inclusive 404 para conta de outro usuário e 409 para nome repetido e conta com transações; os testes passam

## [x] T04 [Front] Dependências, `Dialog` e base de testes com DOM

- **Cobre:** CA12
- **Depende de:** —
- **Arquivos:** `apps/web/package.json`, `apps/web/vitest.config.ts`, `apps/web/src/shared/testing/setup.ts`, `apps/web/src/shared/components/{Dialog,Dialog.spec}.tsx`, `apps/web/src/shared/components/icons.tsx`, `apps/web/src/domains/design/components/ComponentsSection.tsx`
- **Pronto quando:** o `Dialog` abre e fecha pelo `open`, Esc chama `onClose`, aparece na vitrine; os testes atuais continuam passando no ambiente `node`

## [x] T05 [Front] Dados e regras do formulário

- **Cobre:** RN05, RN06, CA02, CA03, CA05, CA11
- **Depende de:** T01, T03
- **Arquivos:** `apps/web/src/domains/accounts/{services,hooks,schemas,utils}/**`
- **Pronto quando:** o schema do formulário aplica as mesmas regras da API e converte o saldo do cartão; os grupos saem na ordem do artboard; os testes passam

## [x] T06 [Front] Tela de Contas e formulário

- **Cobre:** RN01–RN06, CA01, CA03, CA04, CA06, CA07, CA08, CA09, CA11, CA12, CA13, CA14
- **Depende de:** T04, T05
- **Arquivos:** `apps/web/src/domains/accounts/components/**`, `apps/web/src/app/(app)/contas/page.tsx`
- **Pronto quando:** a página lista as contas por grupo, mostra as arquivadas, cria, edita, arquiva, desarquiva e exclui pelo modal, com os estados da tela; os testes passam

## [x] T07 [Docs] Documentação e validação final

- **Cobre:** CA15
- **Depende de:** T01–T06
- **Arquivos:** `CLAUDE.md`, `.specs/guidelines/{backend,frontend}.md`, `implementation.md`
- **Pronto quando:** os guidelines registram `validate`, as classes de erro, o id malformado → 404, o `Dialog` e os testes com DOM; `lint`, `format:check`, `typecheck`, `test` e `build` passam
