# Tarefas — #8 Sessão e proteção de rotas

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Banco] Seed a partir do `.env`

- **Cobre:** RN07, CA10, CA11, CA12 (parte do código)
- **Depende de:** —
- **Arquivos:** `packages/shared/src/credentials.ts`, `packages/database/src/seed/{seed-user.ts,seed-user.spec.ts,seed.ts,seed.spec.ts,index.ts,fixtures.ts}`, `packages/database/src/index.ts`, `packages/database/{package.json,.env.example}`, `apps/api/src/shared/utils/{hash.ts,hash.spec.ts}`
- **Pronto quando:**
  - `readSeedUser` valida `SEED_USER_NAME`, `SEED_USER_EMAIL` e `SEED_USER_PASSWORD` com as regras do cadastro, junta os erros numa mensagem e recusa produção;
  - `seed()` recebe o usuário por parâmetro; o `index.ts` calcula o hash com `PASSWORD_SALT_ROUNDS` antes de conectar;
  - `SEED_PASSWORD` e `SEED_USER` não existem mais; a API usa `PASSWORD_SALT_ROUNDS`;
  - os testes do `@repo/database`, do `@repo/shared` e o `hash.spec.ts` passam

## [x] T02 [Back] `authenticate`, `loadUser` e cookie apagado no 401

- **Cobre:** RN01, RN03, CA05
- **Depende de:** —
- **Arquivos:** `apps/api/src/shared/middlewares/{load-user.ts,load-user.spec.ts,authenticate.ts,auth-guard.ts,auth-guard.spec.ts}`, `apps/api/src/shared/testing/session.ts`, `apps/api/src/shared/types/express.d.ts`
- **Pronto quando:**
  - `loadUser` grava `req.userId` ou responde 401 "Sessão inválida ou expirada" com o cookie apagado;
  - o `authGuard` apaga o cookie nos 401 em que havia cookie;
  - `sessionCookie(userId)` devolve o header `Cookie` de uma sessão válida;
  - os testes passam

## [x] T03 [Back] Rotas protegidas, `/auth/me`, origem e fim do usuário de desenvolvimento

- **Cobre:** RN01, RN02, RN04, RN05, CA05, CA06, CA07, CA08, CA09
- **Depende de:** T02
- **Arquivos:** `apps/api/src/server.ts`, `apps/api/src/shared/middlewares/{same-origin.ts,same-origin.spec.ts}`, `apps/api/src/shared/config/{env.schema.ts,env.schema.spec.ts}`, `apps/api/.env.example`, `apps/api/src/shared/testing/test-server.ts`, `apps/api/src/modules/{accounts,categories,transactions,auth}/*.routes.ts`, `apps/api/src/modules/auth/auth.{controller,service}.ts`, todos os `*.routes.spec.ts`, `apps/api/src/{route-coverage.spec.ts,isolation.spec.ts}`; remover `current-user.ts` e `modules/users/`
- **Pronto quando:**
  - toda rota de dados tem `authenticate` como primeiro handler e responde 401 sem sessão;
  - `GET /auth/me` devolve `{ user }`;
  - `sameOrigin` recusa escrita de outra origem com 403;
  - `env` sem `DEV_USER_EMAIL` e sem a trava de produção, com `WEB_URL`;
  - `route-coverage.spec.ts` e `isolation.spec.ts` passam, e os testes de rota usam cookie de sessão;
  - `pnpm --filter api test` e `typecheck` passam

## [x] T04 [Front] `return-to`, proxy e interceptor do `api.ts`

- **Cobre:** RN06, CA01, CA02, CA03
- **Depende de:** T03 (contrato `/auth/me`)
- **Arquivos:** `apps/web/src/shared/lib/{return-to.ts,return-to.spec.ts,api.ts,api.spec.ts}`, `apps/web/src/{proxy.ts,proxy.spec.ts}`
- **Pronto quando:**
  - `sanitizeReturnTo` só aceita caminhos internos;
  - o proxy redireciona sem cookie com o `returnTo` e deixa passar com cookie;
  - o interceptor redireciona uma vez em 401, exceto no login, no logout e nas telas de entrada;
  - os testes passam

## [x] T05 [Front] `useSession`, `GuestGuard`, moldura e hooks de login, cadastro e saída

- **Cobre:** CA01, CA04, CA13
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/auth/{services/auth.ts,hooks/useSession.ts,hooks/useLogin.ts,hooks/useRegister.ts,hooks/useLogout.ts,components/SignedInShell.tsx,components/GuestGuard.tsx}` + specs, `apps/web/src/app/(auth)/layout.tsx`, `apps/web/src/shared/components/layout/AppShell.tsx` + spec; remover `shared/hooks/useCurrentUser.ts` e `shared/services/currentUser.ts`
- **Pronto quando:**
  - a moldura só aparece com o usuário da sessão;
  - logado em `/entrar` ou `/criar-conta` vai para o `returnTo` ou para a Visão geral;
  - o login volta para o `returnTo`; o logout recarrega em `/entrar`;
  - os testes do web passam

## [x] T06 [Docs] `CLAUDE.md`, guidelines e README

- **Cobre:** CA12, CA14
- **Depende de:** T01–T05
- **Arquivos:** `CLAUDE.md`, `README.md`, `.specs/guidelines/{backend,frontend}.md`
- **Pronto quando:** a sessão nova, as rotas públicas, como proteger uma rota e o seed pelo `.env` estão descritos; nenhum e-mail ou senha do usuário de exemplo antigo aparece no código, nos `.env.example` ou no README

## [x] T07 [Validação] Checagem final

- **Cobre:** CA15
- **Depende de:** T01–T06
- **Arquivos:** `implementation.md`
- **Pronto quando:** `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam, e o `implementation.md` tem os CAs com evidência e o "Como testar"
