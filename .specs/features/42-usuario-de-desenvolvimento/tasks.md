# Tarefas — #42 Usuário de desenvolvimento no lugar da sessão

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Back] `env` testável com `NODE_ENV` e `DEV_USER_EMAIL`

- **Cobre:** RN03, CA05, CA06
- **Depende de:** —
- **Arquivos:** `apps/api/src/shared/config/{env.ts,env.schema.ts,env.schema.spec.ts}`, `apps/api/vitest.config.ts`, `apps/api/.env.example`
- **Pronto quando:** o `envSchema` aceita a configuração de desenvolvimento, usa `development` como padrão, recusa e-mail ausente ou inválido e recusa produção com a mensagem do plano; os testes passam

## [x] T02 [Back] Erros da API e middleware do usuário atual

- **Cobre:** RN01, RN04, RN05, CA02, CA03, CA04
- **Depende de:** T01
- **Arquivos:** `apps/api/src/shared/errors/http-error.ts`, `apps/api/src/shared/middlewares/{error-handler,current-user}.ts`, `apps/api/src/shared/types/express.d.ts`, `apps/api/src/server.ts`
- **Pronto quando:** o `currentUser` grava `req.userId` a cada requisição de dados, o `/health` fica fora dele, e usuário inexistente responde 500 `{ message }` com a mensagem da spec e uma linha no console

## [x] T03 [Back] `GET /me`

- **Cobre:** RN01, RN02, CA01, CA02, CA03, CA04
- **Depende de:** T02
- **Arquivos:** `apps/api/src/modules/users/{users.routes,users.controller,users.service,users.routes.spec}.ts`, `apps/api/src/server.ts`
- **Pronto quando:** `GET /me` devolve `{ id, name, email }` do usuário configurado, acha o usuário recriado sem reiniciar e responde o erro da spec com e-mail inexistente, enquanto `/health` responde 200; os testes passam

## [x] T04 [Front] Camada de dados e nome no avatar

- **Cobre:** CA07, CA08
- **Depende de:** T03
- **Arquivos:** `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/src/shared/{lib/api.ts,providers/QueryProvider.tsx,services/currentUser.ts,hooks/useCurrentUser.ts}`, `apps/web/src/app/layout.tsx`, `apps/web/src/shared/components/layout/{AppShell,AppShell.spec}.tsx`
- **Pronto quando:** `/api/me` no web responde o mesmo que `/me` na API; o `AppShell` mostra o avatar com o nome quando o dado chega e nenhum avatar nem erro sem ele; os testes passam

## [x] T05 [Docs] Documentação e validação final

- **Cobre:** CA09, CA10
- **Depende de:** T01–T04
- **Arquivos:** `CLAUDE.md`, `README.md`, `.specs/guidelines/{backend,frontend}.md`, `implementation.md`
- **Pronto quando:** README e `CLAUDE.md` explicam o usuário de desenvolvimento, a variável e a saída na T08; os guidelines registram o `currentUser`, o formato `{ message }`, o `/api` e o `useQuery`; `lint`, `format:check`, `typecheck`, `test` e `build` passam
