# Plano — #7 Login e logout

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/7-login-e-logout`
- **Design:** `LoginOdometro.dc.html` (login); "Sair" sem artboard (Dúvida 1 da spec)

## Abordagem

**Login:** `POST /auth/login` valida e-mail e senha com os schemas de `@repo/shared`, busca o usuário pelo e-mail e compara a senha com o bcrypt. Se o usuário não existir, compara com um hash "dummy" calculado no boot, para o tempo de resposta não revelar quais e-mails têm conta. Qualquer falha vira `401 "E-mail ou senha incorretos"`. No sucesso, grava o cookie de sessão exatamente como o cadastro e responde `200 { user }`.

**Logout:** `POST /auth/logout` apaga o cookie **antes** de qualquer verificação (Dúvida 5). Depois, a guarda de sessão (`authGuard`) confere o token, e o service grava o `jti` na lista de sessões encerradas, que vale até o token expirar. A partir daí, a guarda recusa aquele token com "Sessão encerrada".

**Onde fica a lista de sessões encerradas (Dúvida 8: sem Redis).** Vai numa tabela nova no Postgres, `revoked_sessions (jti, expires_at)`:

- **Mesma ideia do Redis do guia**, trocando o "TTL que some sozinho" por uma faxina explícita: cada logout apaga as linhas cujo `expires_at` já passou (CA10). A tabela guarda só as sessões encerradas e ainda não vencidas, então fica pequena.
- **Custo por requisição na T08:** uma busca pela chave primária (`jti`), na mesma conexão que o `loadUser` da T08 já vai usar. O Redis economizaria só essa ida ao banco, o que não compensa uma peça nova de infraestrutura agora.
- **Alternativas descartadas:**
  - _Versão da sessão no usuário_ (`sessionVersion`): sair derrubaria **todas** as sessões do usuário, o que é o "sair de todos os dispositivos" que a spec deixa de fora.
  - _Lista em memória na API_: some quando a API reinicia, e um token encerrado voltaria a valer.
  - _Só apagar o cookie_: não cumpre "o mesmo token passa a ser recusado".

**Outras decisões, e onde elas divergem da issue ou do guia:**

1. **Sem Redis e sem `@repo/cache`** (Dúvida 8). A T49 (bloqueio por tentativas, milestone Futuro) cita o Redis e vai precisar reavaliar onde contar as tentativas quando sair do Futuro.
2. **O logout sempre apaga o cookie** (Dúvida 5): o middleware `clearSessionCookie` grava o `Set-Cookie` de expiração antes do `authGuard`, e o cabeçalho continua na resposta mesmo quando o `errorHandler` responde 401 ou 500.
3. **Logout responde `204`**, sem corpo; a issue não define o status.
4. **Log estruturado sem biblioteca:** `logAccess(event, fields)` escreve **uma linha JSON** com `console.info`. Isso segue o `CLAUDE.md` (pino só quando houver deploy) e deixa a troca futura num lugar só.
5. **`revoked_sessions` sem `user_id`:** a regra "toda tabela de dados tem `userId`" vale para dado do usuário, e isto é controle de sessão. Sem a chave estrangeira, o logout grava mesmo se o usuário tiver sido apagado, como pede a issue. A exceção sobe para o `backend.md`.
6. **Senha do seed como hash pronto:** `fixtures.ts` guarda o hash bcrypt (12 rounds) de `Tino@2026`, calculado uma vez, em vez de o seed calcular. Assim o `@repo/database` não ganha o `bcrypt`, que é nativo. Um teste da API confere que o hash bate com a senha.
7. **O "Sair" liga `shared` e o domínio pela camada certa:** `shared` não importa de domínio. O `AppShell` recebe `onSignOut` por prop, e um componente do domínio `auth` (`SignedInShell`), montado pelo `app/(app)/layout.tsx`, chama o `useLogout` e repassa a função. É o mesmo arranjo do `NewTransactionHost`.

## O que já existe e será reaproveitado

- `signSessionToken`, `verifySessionToken` (já recusa token sem `sub`, `jti` ou `exp`), `SESSION_COOKIE`, `sessionCookieOptions` e `readSessionCookie` (T06).
- `comparePassword` e `hashPasswordSync` (`shared/utils/hash.ts`); o `hashPasswordSync` foi criado na T06 justamente para o hash "dummy".
- `emailSchema`, `AUTH_MESSAGES` e `PASSWORD_MAX_LENGTH` de `@repo/shared`; `authUserSchema` como lista branca da saída.
- `validate({ body })`, `HttpError` e `errorHandler`; `startTestServer` e o banco de teste.
- Web: `AuthSplitScreen`, `BrandMark size="lg"`, `Input fieldSize="lg"`, `PasswordInput`, `Button size="xl"`, o padrão do `RegisterForm`/`useRegister`, `CURRENT_USER_QUERY_KEY` e o popover nativo do `MoreMenu`.

## Mudanças por camada

### Banco

```prisma
// Sessões encerradas antes de expirar; a linha só importa até expiresAt
model RevokedSession {
  jti       String   @id @db.Uuid
  expiresAt DateTime @map("expires_at")

  @@index([expiresAt])
  @@map("revoked_sessions")
}
```

- Migration **aditiva** (`pnpm db:migrate --name revoked_sessions`): só cria a tabela e o índice.
- `seed/fixtures.ts`: `SEED_PASSWORD = 'Tino@2026'` e `SEED_USER.passwordHash` com o hash bcrypt dela. O comentário "Não corresponde a nenhuma senha" sai.
- `index.ts` exporta `SEED_USER` e `SEED_PASSWORD`, para o teste da API conferir o hash.

### `@repo/shared` (`credentials.ts`)

- `AUTH_MESSAGES.invalidCredentials: 'E-mail ou senha incorretos'`.
- `loginPasswordSchema`: string sem `trim`, `min(1, passwordRequired)` e `max(PASSWORD_MAX_LENGTH, passwordTooLong)`, **sem** a regra de força (Dúvida 4).

### API — módulo `modules/auth/`

| Rota                | Acesso                         | Entrada               | Saída                                                                                                                             |
| ------------------- | ------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/login`  | pública                        | `{ email, password }` | `200 { user: { id, name, email } }` + `Set-Cookie: session=…`                                                                     |
|                     |                                |                       | `400 { message }` (primeiro campo inválido) · `401 { message: 'E-mail ou senha incorretos' }`                                     |
| `POST /auth/logout` | cookie de sessão (`authGuard`) | —                     | `204` + `Set-Cookie: session=; Expires=Thu, 01 Jan 1970…` (cookie apagado)                                                        |
|                     |                                |                       | `401 { message }` ("Sessão não encontrada", "Sessão inválida ou expirada" ou "Sessão encerrada"), **também com o cookie apagado** |

- `auth.schema.ts`: `loginSchema = z.object({ email: emailSchema, password: loginPasswordSchema })`.
- `auth.revocation.ts`:
  - `revokeSession({ jti, exp })`: se `exp` já passou, não grava nada (CA06). Senão, `deleteMany({ expiresAt: { lte: agora } })` (faxina, CA10) e `createMany({ data: [{ jti, expiresAt: exp * 1000 }], skipDuplicates: true })`, idempotente para dois logouts simultâneos.
  - `isSessionRevoked(jti)`: `findUnique` pelo `jti`.
- `auth.service.ts`:
  - `DUMMY_PASSWORD_HASH = hashPasswordSync(...)`, no carregamento do módulo (~250 ms, uma vez).
  - `login({ email, password }, ip)`: `findUnique({ where: { email } })` → `comparePassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH)` → falha: `logAccess('access:login', { ip, target: user?.id, result: 'failure', reason: user ? 'invalid-password' : 'user-not-found' })` e `UnauthorizedError(AUTH_MESSAGES.invalidCredentials)` → sucesso: log com `result: 'success'` e `{ token, user }`.
  - `logout(session, ip)`: `revokeSession(session)` e `logAccess('access:logout', { ip, target: session.sub })`.
- `auth.controller.ts`: `postLogin` (grava o cookie, `200 { user }`, com `req.ip ?? 'unknown'`) e `postLogout` (`204`).
- `auth.routes.ts`:
  - `authRouter.post('/auth/login', validate({ body: loginSchema }), postLogin)`;
  - `authRouter.post('/auth/logout', clearSessionCookie, authGuard, postLogout)`.
- `auth.cookie.ts`: `clearSessionCookie`, middleware que chama `res.clearCookie(SESSION_COOKIE, sessionCookieOptions())` e segue. O Express 5 ignora o `maxAge` no `clearCookie`, e as outras opções (`path`, `sameSite`, `secure`) precisam bater para o navegador apagar o cookie certo.

### API — infraestrutura compartilhada

- `shared/errors/http-error.ts`: `UnauthorizedError` (401).
- `shared/middlewares/auth-guard.ts`, como no guia:
  - sem cookie → `UnauthorizedError('Sessão não encontrada')`;
  - `verifySessionToken` **dentro** do `try` → `'Sessão inválida ou expirada'`;
  - `isSessionRevoked` **fora** do `try` → `'Sessão encerrada'`;
  - grava `req.session = { sub, jti, exp }`.

  Nesta task, só o logout usa a guarda; a T08 a aplica às rotas de dados.

- `shared/types/express.d.ts`: `session: SessionToken`, ao lado do `userId`.
- `shared/logging/access-log.ts`: `logAccess(event, fields)` escreve `console.info(JSON.stringify({ event, at, ...fields }))`. O tipo dos campos só aceita `ip`, `target`, `result` e `reason`, então senha e token não têm por onde entrar (CA09).

**IP:** sem `trust proxy` (T08/T49), o `req.ip` é o do servidor do Next, que repassa `/api`. Fica registrado como limitação conhecida.

### Web

**Login** (`LoginOdometro.dc.html`):

- `app/(auth)/entrar/page.tsx`: `metadata.title = 'Entrar'`, monta `<LoginScreen />`.
- `domains/auth/`:
  - `components/LoginScreen.tsx`: `AuthSplitScreen` + `LoginForm`.
  - `components/LoginForm.tsx`, no padrão do `RegisterForm`:
    - `BrandMark size="lg"`, título "Entrar" e o subtítulo do artboard;
    - E-mail (`autocomplete="email"`) e Senha (`PasswordInput`, `current-password`, **sem** "Esqueci a senha", Dúvida 2);
    - botão `xl` "Entrar"/"Entrando…";
    - 401 → "E-mail ou senha incorretos" em `role="alert"`; outro erro → "Não foi possível entrar. Tente de novo."; os valores ficam;
    - rodapé "Ainda não tem conta? Criar conta" (link para `/criar-conta`) e "Seus dados ficam só com você.".
  - `schemas/login-form.schema.ts`: `{ email: emailSchema, password: loginPasswordSchema }` e `toLoginFormErrors`.
  - `services/auth.ts`: `login(payload)` e `logout()`.
  - `hooks/useLogin.ts`: mutation; no sucesso, invalida `CURRENT_USER_QUERY_KEY` e faz `router.replace('/')`.
- `RegisterForm`: o rodapé ganha "Já tem conta? Entrar" (link para `/entrar`) acima de "Seus dados ficam só com você.".

**Sair** (Dúvida 1):

- `domains/auth/hooks/useLogout.ts`: `useMutation` cujo `mutationFn` é `logout().catch(() => undefined)` (sai mesmo se a API falhar, RN06); no `onSettled`, `queryClient.clear()` e `router.replace('/entrar')`. O `isPending` evita duplo clique.
- `domains/auth/components/SignedInShell.tsx` (`'use client'`): chama `useLogout` e renderiza `<AppShell onSignOut={…} isSigningOut={…}>`. O `app/(app)/layout.tsx` troca `AppShell` por ele.
- `shared/components/layout/AppShell.tsx`: recebe `onSignOut` e `isSigningOut` e repassa ao `NavRail` e à `TabBar`.
- `shared/components/layout/UserMenu.tsx` (novo, desktop):
  - o avatar do rail vira um `<button>` com `aria-label="Conta: <nome>"` e `popoverTarget`, com o mesmo visual do `Avatar` atual;
  - o popover (`popover="auto"`) abre à direita do rail, ancorado embaixo, com nome, e-mail e o botão "Sair" ("Saindo…" enquanto envia);
  - Esc, clique fora e a volta do foco vêm do navegador, como no `MoreMenu`.
- `NavRail`: troca o `Avatar` pelo `UserMenu`; o `ShellUser` ganha `email`, que o `/me` já devolve.
- `MoreMenu` (celular): o último item, depois de uma linha, é o botão "Sair" com o ícone novo `SignOutIcon` (`shared/components/icons.tsx`, no traço dos outros ícones).

**Sem confirmação** ao sair (Dúvida 1).

## Arquivos

| Ação    | Arquivo                                                                                                   | Motivo                                                          |
| ------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| alterar | `packages/database/prisma/schema.prisma`                                                                  | Model `RevokedSession`                                          |
| criar   | `packages/database/prisma/migrations/<data>_revoked_sessions/migration.sql`                               | Tabela `revoked_sessions` (gerada pelo `db:migrate`)            |
| alterar | `packages/database/src/seed/fixtures.ts` · `src/index.ts`                                                 | Senha de desenvolvimento e hash; exportar para o teste          |
| alterar | `packages/shared/src/credentials.ts` (+ spec)                                                             | `invalidCredentials` e `loginPasswordSchema`                    |
| alterar | `apps/api/src/modules/auth/auth.schema.ts`                                                                | `loginSchema`                                                   |
| criar   | `apps/api/src/modules/auth/auth.revocation.ts` (+ spec)                                                   | Encerrar sessão e consultar encerradas                          |
| alterar | `apps/api/src/modules/auth/auth.service.ts` (+ spec)                                                      | `login` e `logout`                                              |
| alterar | `apps/api/src/modules/auth/auth.controller.ts`                                                            | `postLogin` e `postLogout`                                      |
| alterar | `apps/api/src/modules/auth/auth.routes.ts` (+ spec)                                                       | Rotas novas                                                     |
| alterar | `apps/api/src/modules/auth/auth.cookie.ts` (+ spec)                                                       | `clearSessionCookie`                                            |
| criar   | `apps/api/src/shared/middlewares/auth-guard.ts` (+ spec)                                                  | Guarda da sessão                                                |
| criar   | `apps/api/src/shared/logging/access-log.ts` (+ spec)                                                      | Log estruturado de acesso                                       |
| alterar | `apps/api/src/shared/errors/http-error.ts`                                                                | `UnauthorizedError`                                             |
| alterar | `apps/api/src/shared/types/express.d.ts`                                                                  | `req.session`                                                   |
| alterar | `apps/api/src/shared/utils/hash.spec.ts`                                                                  | O hash do seed bate com `SEED_PASSWORD`                         |
| criar   | `apps/web/src/app/(auth)/entrar/page.tsx`                                                                 | Rota `/entrar`                                                  |
| criar   | `apps/web/src/domains/auth/components/{LoginScreen,LoginForm,SignedInShell}.tsx` (+ specs)                | Tela de login e ligação do "Sair"                               |
| criar   | `apps/web/src/domains/auth/{hooks/useLogin.ts,hooks/useLogout.ts,schemas/login-form.schema.ts}` (+ specs) | Lógica do login e do logout                                     |
| alterar | `apps/web/src/domains/auth/services/auth.ts`                                                              | `login` e `logout`                                              |
| alterar | `apps/web/src/domains/auth/components/RegisterForm.tsx` (+ spec)                                          | Link "Já tem conta? Entrar"                                     |
| alterar | `apps/web/src/app/(app)/layout.tsx`                                                                       | Montar `SignedInShell`                                          |
| criar   | `apps/web/src/shared/components/layout/UserMenu.tsx` (+ spec)                                             | Menu do avatar com "Sair"                                       |
| alterar | `apps/web/src/shared/components/layout/{AppShell,NavRail,TabBar,MoreMenu}.tsx` (+ specs)                  | Repassar e exibir o "Sair"                                      |
| alterar | `apps/web/src/shared/components/icons.tsx`                                                                | `SignOutIcon`                                                   |
| remover | `apps/web/src/shared/components/layout/Avatar.tsx`                                                        | Vira parte do `UserMenu`, se nada mais o usar                   |
| alterar | `README.md`                                                                                               | Login do usuário de desenvolvimento (e-mail e senha)            |
| alterar | `CLAUDE.md` · `.specs/guidelines/backend.md` · `.specs/guidelines/frontend.md`                            | Login, logout, `revoked_sessions`, `authGuard`, log, `UserMenu` |

## Testes

| Arquivo                                                     | Cenários                                                                                                                                                                                                                                                                                             | CAs                                |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `credentials.spec.ts`                                       | `loginPasswordSchema`: vazio → "Informe a senha."; "abc" passa (sem regra de força); 65 caracteres → teto; espaços preservados                                                                                                                                                                       | CA04                               |
| `hash.spec.ts`                                              | `comparePassword(SEED_PASSWORD, SEED_USER.passwordHash)` é verdadeiro, e o hash é `$2b$12$`                                                                                                                                                                                                          | CA15                               |
| `auth.revocation.spec.ts`                                   | Grava com `expiresAt` = `exp`; `isSessionRevoked` verdadeiro só para o `jti` gravado; token vencido não grava; linhas vencidas são apagadas no próximo encerramento; encerrar duas vezes não falha                                                                                                   | CA05, CA06, CA10                   |
| `auth-guard.spec.ts`                                        | Sem cookie, cookie inválido, token expirado (relógio falso) e sessão encerrada → 401 com cada mensagem; válido → `req.session` com `sub`, `jti` e `exp`                                                                                                                                              | CA07                               |
| `access-log.spec.ts`                                        | Uma linha JSON com `event`, `at` e os campos                                                                                                                                                                                                                                                         | CA09                               |
| `auth.service.spec.ts`                                      | Sucesso → token e `user` sem hash; senha errada e e-mail inexistente → mesmo `UnauthorizedError`; sem usuário, o `comparePassword` roda com o hash "dummy"; logs de sucesso, falha (cada `reason`) e logout sem a senha, o hash nem o token                                                          | CA02, CA03, CA09                   |
| `auth.routes.spec.ts`                                       | Login: 200 com e-mail em maiúsculas e espaços, cookie igual ao do cadastro, token fora do corpo; 400; 401 idênticos (status e corpo) para inexistente e senha errada. Logout: 204 e cookie apagado; o mesmo cookie no logout de novo → 401 "Sessão encerrada"; sem cookie → 401 com o cookie apagado | CA01, CA03, CA05                   |
| `login-form.schema.spec.ts`                                 | Saída é o corpo da API; primeira mensagem por campo                                                                                                                                                                                                                                                  | CA04                               |
| `LoginForm.spec.tsx`                                        | Campos inválidos sem chamar a API; sucesso invalida o usuário atual e vai para `/`; 401 → mensagem e valores preservados; erro genérico; "Entrando…" e um só envio; fluxo só com teclado, `aria-invalid` e foco no primeiro erro; link "Criar conta"                                                 | CA01, CA02, CA04, CA11, CA12, CA13 |
| `RegisterForm.spec.tsx`                                     | Link "Entrar" para `/entrar`                                                                                                                                                                                                                                                                         | CA13                               |
| `useLogout.spec.tsx`                                        | Com a API respondendo 204, 401, 500 ou falha de rede: `queryClient.clear()` e `router.replace('/entrar')` acontecem; duplo clique chama a API uma vez                                                                                                                                                | CA08                               |
| `UserMenu.spec.tsx` · `MoreMenu`/`NavRail`/`AppShell` specs | Botão do avatar com nome acessível; o menu mostra nome, e-mail e "Sair"; "Sair" chama `onSignOut`; "Saindo…" desabilitado; "Sair" no "Mais" do celular                                                                                                                                               | CA08, CA12                         |

**Só manual (dev):** CA14 (comparar com o artboard no desktop e no celular), o foco visível de CA12 e o fluxo ponta a ponta no navegador (entrar com o usuário do seed, sair, ver o cookie sumir no DevTools).

## Riscos e rollback

| Risco                                                                                                   | Mitigação                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O banco de teste (`tino_test`) sem a migration nova                                                     | Confirmar na implementação como o setup dos testes migra o banco; rodar `pnpm test` antes de marcar qualquer CA                                          |
| `DUMMY_PASSWORD_HASH` atrasa em ~250 ms o boot e cada arquivo de teste que importa o service            | Aceitável; é uma vez por processo                                                                                                                        |
| O tempo "equivalente" do CA03 não é medido em teste (seria instável)                                    | O teste garante a causa: o bcrypt roda nos dois caminhos com o mesmo custo (12 rounds). A diferença que sobra é uma busca no banco, igual nos dois casos |
| O `clearCookie` com opções diferentes das do `cookie` não apaga nada                                    | As duas chamadas usam `sessionCookieOptions()`; o teste de rota confere `Path=/` e a expiração no `Set-Cookie` do logout                                 |
| Depois do `queryClient.clear()`, a moldura ainda montada pode buscar o `/me` de novo antes de desmontar | Inofensivo até a T08 (o `/me` responde o usuário do seed). A T08 troca o `/me` pela sessão                                                               |
| Sem o `/me` (erro ou carregando), o rail fica sem avatar e o "Sair" do desktop some                     | Até a T08 o `/me` sempre responde; no celular, o "Sair" do "Mais" não depende do usuário. A T08 decide a moldura sem sessão                              |
| Até a T08, sair e abrir `/` pela URL mostra os dados do seed                                            | Aceito na spec (Contexto); vai para "Fora do escopo encontrado"                                                                                          |
| A senha `Tino@2026` fica no repositório                                                                 | É do banco local de desenvolvimento; a API não sobe em produção até a T08, e o seed nunca roda lá                                                        |

**Rollback:** a migration só cria uma tabela, que não é lida por nada fora do logout. Para desfazer, reverter os arquivos e criar uma migration que apague `revoked_sessions` (ou `pnpm db:reset` no ambiente local). As rotas novas só adicionam contrato.

## Autorizações necessárias

- [x] Migration / `schema.prisma`: tabela `revoked_sessions` (aditiva)
- [ ] Nova dependência: **não se aplica** (sem Redis nem `ioredis`; o `bcrypt` e o `jsonwebtoken` já existem)
- [x] Mudança de contrato de API: novas rotas `POST /auth/login` e `POST /auth/logout`
- [x] Mudança em autenticação ou sessão: login, encerramento de sessão por `jti`, `authGuard` e senha do usuário do seed
