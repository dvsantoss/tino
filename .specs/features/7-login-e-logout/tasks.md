# Tarefas — #7 Login e logout

Legenda: `[ ]` a fazer · `[~]` em andamento ou parcial · `[x]` feita · `[-]` cancelada

Cada tarefa deve caber numa revisão focada. Todo CA da spec aparece em pelo menos uma tarefa.

## [x] T01 [Banco] Tabela de sessões encerradas e senha do seed

- **Cobre:** RN05, CA15
- **Depende de:** —
- **Arquivos:** `packages/database/prisma/schema.prisma`, `packages/database/prisma/migrations/<data>_revoked_sessions/`, `packages/database/src/seed/fixtures.ts`, `packages/database/src/index.ts`
- **Pronto quando:**
  - o model `RevokedSession` (`revoked_sessions`: `jti` uuid como chave, `expires_at` com índice) existe, com a migration aditiva gerada;
  - o seed grava o hash bcrypt de 12 rounds de `SEED_PASSWORD`, e `SEED_USER` e `SEED_PASSWORD` são exportados;
  - os testes do pacote passam

## [x] T02 [Shared] Mensagem e schema da senha do login

- **Cobre:** RN01, RN03, CA04
- **Depende de:** —
- **Arquivos:** `packages/shared/src/{credentials.ts,credentials.spec.ts}`
- **Pronto quando:**
  - `AUTH_MESSAGES.invalidCredentials` é "E-mail ou senha incorretos";
  - `loginPasswordSchema` exige a senha preenchida, até 64 caracteres, sem `trim` e sem a regra de força, com teste

## [x] T03 [Back] Guarda de sessão, revogação e log de acesso

- **Cobre:** RN05, RN07, CA05, CA06, CA07, CA09, CA10, CA15
- **Depende de:** T01
- **Arquivos:** `apps/api/src/modules/auth/{auth.revocation.ts,auth.revocation.spec.ts}`, `apps/api/src/shared/middlewares/{auth-guard.ts,auth-guard.spec.ts}`, `apps/api/src/shared/logging/{access-log.ts,access-log.spec.ts}`, `apps/api/src/shared/errors/http-error.ts`, `apps/api/src/shared/types/express.d.ts`, `apps/api/src/shared/utils/hash.spec.ts`
- **Pronto quando:**
  - `revokeSession` grava o `jti` até o `exp`, não grava token vencido, apaga os vencidos e aceita encerrar duas vezes; `isSessionRevoked` consulta;
  - `authGuard` responde 401 com as três mensagens e grava `req.session` na sessão válida;
  - `logAccess` escreve uma linha JSON só com os campos permitidos;
  - o hash do seed bate com `SEED_PASSWORD`;
  - os testes passam

## [x] T04 [Back] `POST /auth/login` e `POST /auth/logout`

- **Cobre:** RN01–RN07, CA01, CA02, CA03, CA05, CA09
- **Depende de:** T02, T03
- **Arquivos:** `apps/api/src/modules/auth/{auth.schema.ts,auth.service.ts,auth.service.spec.ts,auth.controller.ts,auth.routes.ts,auth.routes.spec.ts,auth.cookie.ts,auth.cookie.spec.ts}`
- **Pronto quando:**
  - o login responde `200 { user }` com o cookie de sessão, e `401` idêntico para e-mail inexistente e senha errada, comparando com o hash "dummy" quando não há usuário;
  - o logout responde `204`, encerra a sessão e apaga o cookie, e o mesmo cookie passa a receber 401 "Sessão encerrada";
  - o logout apaga o cookie também nas respostas 401;
  - os logs `access:login` e `access:logout` saem sem senha, hash nem token;
  - os testes passam

## [x] T05 [Front] Tela "Entrar" e link no cadastro

- **Cobre:** RN02, RN03, CA01, CA02, CA04, CA11, CA12, CA13, CA14
- **Depende de:** T02, T04
- **Arquivos:** `apps/web/src/app/(auth)/entrar/page.tsx`, `apps/web/src/domains/auth/{components/LoginScreen.tsx,components/LoginForm.tsx,components/LoginForm.spec.tsx,hooks/useLogin.ts,schemas/login-form.schema.ts,schemas/login-form.schema.spec.ts,services/auth.ts}`, `apps/web/src/domains/auth/components/{RegisterForm.tsx,RegisterForm.spec.tsx}`
- **Pronto quando:**
  - `/entrar` segue o artboard, sem "Esqueci a senha";
  - o sucesso invalida o usuário atual e vai para `/`;
  - o 401 mostra "E-mail ou senha incorretos" e os valores ficam;
  - os estados "Entrando…" e de erro genérico funcionam;
  - há links entre login e cadastro;
  - os testes passam

## [x] T06 [Front] "Sair" na moldura

- **Cobre:** RN06, CA08, CA12
- **Depende de:** T04
- **Arquivos:** `apps/web/src/domains/auth/{hooks/useLogout.ts,hooks/useLogout.spec.tsx,components/SignedInShell.tsx}`, `apps/web/src/app/(app)/layout.tsx`, `apps/web/src/shared/components/layout/{UserMenu.tsx,UserMenu.spec.tsx,AppShell.tsx,NavRail.tsx,TabBar.tsx,MoreMenu.tsx,Avatar.tsx}` (+ specs), `apps/web/src/shared/components/icons.tsx`
- **Pronto quando:**
  - o avatar do rail abre o menu com nome, e-mail e "Sair";
  - o "Mais" do celular tem "Sair";
  - sair limpa o cache e vai para `/entrar` com a API respondendo sucesso, erro ou nada;
  - o duplo clique chama a API uma vez;
  - os testes passam

## [x] T07 [Docs] README, CLAUDE.md e guidelines

- **Cobre:** CA15
- **Depende de:** T01–T06
- **Arquivos:** `README.md`, `CLAUDE.md`, `.specs/guidelines/backend.md`, `.specs/guidelines/frontend.md`
- **Pronto quando:**
  - o README traz o e-mail e a senha do usuário de desenvolvimento;
  - o `CLAUDE.md` cita login, logout e `revoked_sessions` no esqueleto;
  - o `backend.md` registra `UnauthorizedError`, `authGuard`, `logAccess` e a exceção de `revoked_sessions` sem `userId`;
  - o `frontend.md` registra o `UserMenu` e o `SignedInShell`

## [x] T08 [Validação] Checagem final

- **Cobre:** CA16
- **Depende de:** T01–T07
- **Arquivos:** `.specs/features/7-login-e-logout/implementation.md`
- **Pronto quando:**
  - `pnpm lint`, `format:check`, `typecheck`, `test` e `build` passam;
  - o `implementation.md` tem as evidências de cada CA e o "Como testar"
