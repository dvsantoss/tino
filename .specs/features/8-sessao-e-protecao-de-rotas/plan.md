# Plano — #8 Sessão e proteção de rotas

> Escrito depois da spec aprovada e aprovado pelo dev antes do código. Aqui ficam as decisões técnicas.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `feat/8-sessao-e-protecao-de-rotas`
- **Design:** sem artboard novo

## Abordagem

**API.** O `currentUser` (usuário fixo por e-mail) sai, e cada rota de dados passa a usar `authenticate = [authGuard, loadUser]`:

```
cookie "session" ──► authGuard ──────────────► loadUser ─────────────► controller
                     token legítimo, válido     usuário ainda existe?    lê req.userId
                     e não encerrado?           grava req.userId         (sem mudança)
                     (já existe, T07)           (novo)
```

Controllers e services não mudam: continuam lendo `req.userId`. O `authenticate` entra **em cada rota**, como no guia, e não num `app.use` global. Assim, o teste de cobertura consegue conferir rota a rota, e uma rota pública nova precisa ser declarada de propósito.

**Web.** São três camadas, cada uma barrando um caso:

| Camada                  | Onde roda                      | O que barra                                                                  |
| ----------------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| `proxy.ts`              | servidor do Next               | Quem **não tem cookie** e abre tela interna: redireciona antes de renderizar |
| `SignedInShell`         | navegador, `(app)`             | Cookie existe, mas a sessão é inválida: o `GET /auth/me` volta 401           |
| Interceptor do `api.ts` | navegador, qualquer requisição | Sessão que cai durante o uso: qualquer 401 leva ao login com o retorno       |

O proxy só confere se o cookie **existe**. Ele não consegue validar o token, porque o segredo fica na API e o proxy não deve ir ao banco. Quem valida é a API.

**Seed.** O usuário de exemplo passa a vir do `packages/database/.env`. O `seed()` recebe o usuário (já com o hash) por parâmetro, e só o ponto de entrada (`seed/index.ts`) lê o `.env`, valida e calcula o hash com o `bcrypt`. Os testes do seed passam um usuário de teste e não dependem do `.env`.

**Decisões que vão além da issue:**

1. **401 apaga o cookie.** Quando o `authGuard` ou o `loadUser` recusam um cookie que **existe** (token inválido, expirado, encerrado ou usuário apagado), a resposta 401 também apaga o cookie. Sem isso, o cookie morto continuaria no navegador e o proxy deixaria a pessoa entrar nas telas toda vez, só para levar um 401 em seguida. Com o cookie apagado, o proxy volta a barrar no servidor.
2. **Quem já está logado é redirecionado pelo navegador (`GuestGuard`), não pelo proxy.** Se o proxy mandasse para a Visão geral todo mundo que tem cookie em `/entrar`, um cookie inválido criaria um laço: `/entrar` → `/` → 401 → `/entrar` → … Só a API sabe se o cookie é válido.
3. **O 401 usa navegação completa** (`window.location.assign`), não o `router` do Next. O `api.ts` fica fora do React, e o recarregamento descarta todo o cache do usuário anterior de uma vez. Uma trava (`isRedirecting`) garante um redirecionamento só, mesmo com várias requisições falhando juntas.
4. **O logout também usa navegação completa** (`window.location.replace('/entrar')`). Hoje ele limpa o cache e chama `router.replace`. Com a T08, limpar o cache com a moldura ainda montada faria o `GET /auth/me` rodar de novo, voltar 401 e disparar o redirecionamento do interceptor, com um `returnTo` da página de onde a pessoa saiu. Recarregando, isso não acontece.
5. **12 rounds num lugar só.** O `SALT_ROUNDS` vira `PASSWORD_SALT_ROUNDS` em `@repo/shared/credentials.ts`, e a API e o seed usam a mesma constante.
6. **A moldura recebe o usuário por prop.** O `AppShell` (em `shared`) não pode importar do domínio `auth`. O `SignedInShell` (domínio) chama o `useSession` e passa o `user` ao `AppShell`, como já faz com o `onSignOut`. Com isso, `shared/hooks/useCurrentUser.ts` e `shared/services/currentUser.ts` saem.

## O que já existe e será reaproveitado

- `authGuard` e `SESSION_MESSAGES` (T07); `signSessionToken`, `SESSION_COOKIE`, `sessionCookieOptions`, `readSessionCookie` e `clearSessionCookie` (T06/T07).
- `authUserSchema`, como lista branca do `GET /auth/me`.
- `userNameSchema`, `emailSchema` e `passwordSchema` de `@repo/shared`, que passam a validar o `.env` do seed.
- Os `otherUser` que os testes de rota já criam (51 ocorrências em 7 arquivos): hoje eles provam o isolamento com o usuário fixo, e passam a provar com sessão.
- `createDefaultCategories`, `uniqueEmail` e `createTestClient` do `@repo/database`.
- `bcrypt` (já em `allowBuilds` no `pnpm-workspace.yaml`, então o build nativo já é permitido).

## Mudanças por camada

### Banco (`@repo/database`)

Não há migration.

- **`seed/seed-user.ts`** (novo): `readSeedUser(env = process.env)`
  - recusa `NODE_ENV=production` com "O seed não roda em produção." (Dúvida 7);
  - valida `SEED_USER_NAME`, `SEED_USER_EMAIL` e `SEED_USER_PASSWORD` com `userNameSchema`, `emailSchema` e `passwordSchema`;
  - ausente: "Defina SEED_USER_EMAIL em packages/database/.env (veja o .env.example)."; inválido: "SEED_USER_PASSWORD: <mensagem da regra>" (Dúvida 3);
  - junta todos os erros numa mensagem só, para o dev corrigir tudo de uma vez;
  - devolve `{ name, email, password }`, com o e-mail normalizado pelo schema.
- **`seed/seed.ts`**: `seed(prisma, { user, today })`, com `user: { name, email, passwordHash }` **obrigatório**. Continua apagando e recriando só o usuário daquele e-mail.
- **`seed/index.ts`**: `readSeedUser()` → `hash(password, PASSWORD_SALT_ROUNDS)` → `seed(...)`. Antes de conectar ao banco, então um `.env` errado não grava nada (CA11). A mensagem final passa a citar o e-mail ("Seed concluído: <e-mail> recriado com N transações.").
- **`seed/fixtures.ts`**: saem `SEED_PASSWORD` e `SEED_USER` (com o hash). Os dados financeiros ficam.
- **`index.ts`**: para de exportar `SEED_PASSWORD` e `SEED_USER`.
- **`package.json`**: `bcrypt` em `dependencies` e `@types/bcrypt` em `devDependencies`, nas mesmas versões da API (`^6.0.0`).
- **`.env.example`**: `SEED_USER_NAME=`, `SEED_USER_EMAIL=` e `SEED_USER_PASSWORD=`, vazios, com um comentário dizendo que a senha segue a regra do cadastro e só vale no banco local.

### `@repo/shared`

- `credentials.ts`: `export const PASSWORD_SALT_ROUNDS = 12`.

### API

**Rotas depois da T08:**

| Rota                                                     | Acesso                          |
| -------------------------------------------------------- | ------------------------------- |
| `GET /health`                                            | pública                         |
| `POST /auth/register` · `POST /auth/login`               | pública                         |
| `POST /auth/logout`                                      | só `authGuard` (como hoje)      |
| `GET /auth/me` (era `GET /me`)                           | `authenticate` → `200 { user }` |
| `/accounts…` · `/categories…` · `/transactions…` (todas) | `authenticate`                  |

**Mudança de contrato:** `GET /me`, que devolvia `{ id, name, email }`, vira `GET /auth/me`, que devolve `{ user: { id, name, email } }` (mesmo formato do login e do cadastro). O único cliente é o web, que muda junto.

- **`shared/middlewares/load-user.ts`** (novo): `findUnique({ where: { id: req.session.sub }, select: { id: true } })`. Sem usuário: apaga o cookie e responde `401 "Sessão inválida ou expirada"` (Dúvida 6). Com usuário: `req.userId = user.id`.
- **`shared/middlewares/authenticate.ts`** (novo): `export const authenticate = [authGuard, loadUser]`.
- **`shared/middlewares/auth-guard.ts`**: nos casos "inválida" e "encerrada" (há cookie), apaga o cookie antes do 401 (decisão 1). Sem cookie, nada muda.
- **`shared/middlewares/same-origin.ts`** (novo): em `POST`, `PUT`, `PATCH` e `DELETE`, se o header `Origin` existir e for diferente de `env.WEB_URL`, responde `403 "Origem não permitida"`. Sem `Origin` (curl, testes) ou em `GET`, segue. Entra no `server.ts` logo depois do `express.json()`, então protege também o login e o cadastro.
  - Por que funciona: o navegador **sempre** manda `Origin` em `POST` feito por `fetch`/XHR, e um site malicioso não consegue falsificá-lo. O rewrite do Next repassa o header, então o pedido legítimo chega com `Origin: http://localhost:3000`.
- **`server.ts`**: `createServer()` sem opções; `app.set('trust proxy', 1)` (o `req.ip` do log passa a ser o do navegador, não o do servidor do Next); a ordem fica `json` → `sameOrigin` → `health` → `auth` → dados → `errorHandler`. Sai o `currentUser`.
- **Routers**: cada rota de `accounts`, `categories` e `transactions` ganha `authenticate` como primeiro handler, antes do `validate`. Assim, um anônimo leva 401, e não 400 por um corpo inválido.
- **`modules/auth`**: `getMe` em `auth.controller.ts` e `getSessionUser(userId)` em `auth.service.ts` (`authUserSchema.parse`); rota `authRouter.get('/auth/me', authenticate, getMe)`.
- **`modules/users`**: removido (routes, controller, service e spec), porque o `/me` vai para `auth`.
- **`shared/config/env.schema.ts`**: saem `DEV_USER_EMAIL`, o `.refine` de produção e `PRODUCTION_DEV_USER_MESSAGE`; entra `WEB_URL: z.url()`, obrigatório e sem valor padrão, como o `DATABASE_URL`.
- **`shared/types/express.d.ts`**: o comentário do `userId` passa a citar o `loadUser`.
- **`shared/middlewares/current-user.ts`**: removido.
- **`.env.example`**: sai `DEV_USER_EMAIL`; entra `WEB_URL=http://localhost:3000`, com um comentário (a origem do web, usada contra CSRF).

### Web

- **`src/proxy.ts`** (novo): `export function proxy(request)`. Sem o cookie `session`, redireciona para `buildLoginUrl(pathname + search)`. O `matcher` exclui `api`, `_next`, os ícones, o `manifest`, `/entrar` e `/criar-conta`.
- **`shared/lib/return-to.ts`** (novo):
  - `sanitizeReturnTo(value)`: aceita só caminho que começa com uma `/` e não com `//` ou `/\`, e que não é `/entrar` nem `/criar-conta` (evita laço). Qualquer outra coisa vira `/`.
  - `buildLoginUrl(returnTo)` → `/entrar?returnTo=<encoded>`, sem o parâmetro quando o destino é `/`.
  - `currentReturnTo()` → `location.pathname + location.search`.
  - `consumeReturnTo(searchParams)` → `sanitizeReturnTo(searchParams.get('returnTo'))`.
- **`shared/lib/api.ts`**: `withCredentials: true` e um interceptor de resposta. Num 401, se a URL **não** for `/auth/login` nem `/auth/logout` e a página atual **não** for `/entrar` nem `/criar-conta`, faz `window.location.assign(buildLoginUrl(currentReturnTo()))`, uma vez só. O erro continua sendo rejeitado para quem chamou.
- **`domains/auth/services/auth.ts`**: `getSession()` → `GET /auth/me` → `data.user`.
- **`domains/auth/hooks/useSession.ts`** (novo): `useQuery({ queryKey: SESSION_QUERY_KEY, queryFn: getSession, staleTime: Infinity, retry: false })`.
- **`domains/auth/components/SignedInShell.tsx`**: enquanto o `useSession` não tem o usuário (carregando ou erro), devolve `null` (fundo do app, Dúvida 5). Com o usuário, monta `<AppShell user={user} …>`.
- **`domains/auth/components/GuestGuard.tsx`** (novo): com sessão, `router.replace(consumeReturnTo(searchParams))` e devolve `null`; carregando, também `null`; sem sessão (erro), mostra os filhos. Montado em `app/(auth)/layout.tsx`.
- **`useLogin`**: no sucesso, grava o usuário no cache da sessão e faz `router.replace(consumeReturnTo(searchParams))`. **`useRegister`**: grava o usuário no cache e vai para `/`.
- **`useLogout`**: `onSettled` → `queryClient.clear()` + `window.location.replace('/entrar')` (decisão 4).
- **`shared/components/layout/AppShell.tsx`**: recebe `user` por prop, sem o `useCurrentUser`.
- **Removidos**: `shared/hooks/useCurrentUser.ts` e `shared/services/currentUser.ts`.

### Documentação

- **`CLAUDE.md`**: o resumo (`GET /auth/me`, rotas protegidas, proxy); "Usuário atual (até a T08)" vira "Sessão", com `authenticate`, `PUBLIC_ROUTES` e o helper de teste; o trecho do web que fala em `sessionStorage` e JWT injetado sai (sessão no cookie `HttpOnly`, proxy + `SignedInShell` + interceptor); a regra "Dados são do usuário" perde o "até a T08"; e o seed passa a ler o `.env`.
- **`backend.md`**: como proteger uma rota nova (`authenticate` primeiro, e senão `PUBLIC_ROUTES`), `same-origin`, `WEB_URL` e o helper de sessão dos testes.
- **`frontend.md`**: proxy, `return-to`, interceptor, `useSession` e `GuestGuard`.
- **`README.md`**: sai a seção "Usuário de desenvolvimento" e a senha; entra "Usuário de exemplo" (preencher `SEED_USER_*` no `.env` e entrar com eles) e o `WEB_URL`.

## Arquivos

| Ação    | Arquivo                                                                                                                             | Motivo                                               |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| criar   | `packages/database/src/seed/seed-user.ts` · `seed-user.spec.ts`                                                                     | `.env` do seed validado (CA10, CA11)                 |
| alterar | `packages/database/src/seed/{seed,index,fixtures}.ts` · `seed.spec.ts` · `src/index.ts`                                             | Usuário por parâmetro, fim do hash fixo              |
| alterar | `packages/database/package.json` · `.env.example`                                                                                   | `bcrypt` e as variáveis `SEED_USER_*`                |
| alterar | `packages/shared/src/credentials.ts`                                                                                                | `PASSWORD_SALT_ROUNDS`                               |
| criar   | `apps/api/src/shared/middlewares/{load-user,authenticate,same-origin}.ts` + specs                                                   | Sessão nas rotas e CSRF                              |
| criar   | `apps/api/src/shared/testing/session.ts`                                                                                            | `sessionCookie(userId)` para os testes               |
| criar   | `apps/api/src/route-coverage.spec.ts` · `apps/api/src/isolation.spec.ts`                                                            | CA07 e CA06                                          |
| alterar | `apps/api/src/server.ts` · `shared/testing/test-server.ts` · `shared/middlewares/auth-guard.ts`                                     | Monta a sessão; cookie apagado no 401                |
| alterar | `apps/api/src/modules/{accounts,categories,transactions,auth}/*.routes.ts`                                                          | `authenticate` por rota; `/auth/me`                  |
| alterar | `apps/api/src/modules/auth/auth.{controller,service}.ts`                                                                            | `getMe`                                              |
| alterar | `apps/api/src/modules/**/*.routes.spec.ts` (8 arquivos)                                                                             | Cookie de sessão no lugar do `devUserEmail`          |
| alterar | `apps/api/src/shared/config/env.schema.ts` · `.spec.ts` · `apps/api/.env.example`                                                   | Sai `DEV_USER_EMAIL`, entra `WEB_URL`                |
| alterar | `apps/api/src/shared/utils/hash.ts` · `hash.spec.ts`                                                                                | Constante compartilhada; sai o teste do hash do seed |
| remover | `apps/api/src/shared/middlewares/current-user.ts` · `apps/api/src/modules/users/*`                                                  | Fim do usuário de desenvolvimento                    |
| criar   | `apps/web/src/proxy.ts` · `proxy.spec.ts`                                                                                           | CA01                                                 |
| criar   | `apps/web/src/shared/lib/return-to.ts` · `return-to.spec.ts` · `api.spec.ts`                                                        | CA01–CA03                                            |
| criar   | `apps/web/src/domains/auth/hooks/useSession.ts` · `components/GuestGuard.tsx` + specs                                               | CA04, CA13                                           |
| alterar | `apps/web/src/shared/lib/api.ts` · `app/(auth)/layout.tsx`                                                                          | Interceptor; `GuestGuard`                            |
| alterar | `apps/web/src/domains/auth/{components/SignedInShell,hooks/useLogin,hooks/useRegister,hooks/useLogout,services/auth}.ts(x)` + specs | Sessão real                                          |
| alterar | `apps/web/src/shared/components/layout/AppShell.tsx` · `AppShell.spec.tsx`                                                          | `user` por prop                                      |
| remover | `apps/web/src/shared/hooks/useCurrentUser.ts` · `shared/services/currentUser.ts`                                                    | Trocados pelo `useSession`                           |
| alterar | `CLAUDE.md` · `README.md` · `.specs/guidelines/{backend,frontend}.md`                                                               | CA14                                                 |

## Testes

- **`seed-user.spec.ts`**: valores válidos (e-mail normalizado); cada variável ausente; senha fraca e e-mail inválido com a mensagem da regra; vários erros juntos; recusa em produção (CA11).
- **`seed.spec.ts`**: passa um usuário de teste (`uniqueEmail`) com hash; confere que o usuário gravado tem esse nome, e-mail e hash, e que o `bcrypt.compare` da senha bate (CA10). Os testes dos dados financeiros não mudam.
- **`load-user.spec.ts`** / **`authenticate`**: sessão válida grava `req.userId`; usuário apagado → 401 "Sessão inválida ou expirada" com o cookie apagado (CA05).
- **`auth-guard.spec.ts`**: 401 com o cookie apagado quando o token é inválido ou encerrado; sem cookie, nada é apagado.
- **`same-origin.spec.ts`**: `POST`/`PUT`/`PATCH`/`DELETE` de outra origem → 403; da origem do web → segue; `GET` de outra origem e pedido sem `Origin` → seguem (CA08).
- **`route-coverage.spec.ts`**: percorre a pilha do app do `createServer()` e exige, em cada rota, `authGuard` e `loadUser` entre os handlers, exceto as de `PUBLIC_ROUTES` (`GET /health`, `POST /auth/register`, `POST /auth/login`) e `POST /auth/logout` (só `authGuard`). Também falha se uma rota da lista deixar de existir, para a lista não envelhecer (CA07).
- **`isolation.spec.ts`**: **um** servidor e dois usuários, cada um com a própria sessão, com dados em contas, categorias e transações. A lista de cada um só traz os seus; e ler, editar e excluir pelo id do outro (na URL e no corpo, como `accountId` e `categoryId`) dá 404, sem alterar o dado alheio (CA06). É o teste que prova que o usuário vem da sessão: hoje, com o usuário fixo, ele não seria possível.
- **Testes de rota existentes**: trocam `devUserEmail` por `headers: { cookie: await sessionCookie(userId) }` no helper `request` de cada arquivo. Ganham um caso "sem sessão → 401" por módulo (CA05).
- **`auth.routes.spec.ts`**: `GET /auth/me` com sessão → `{ user }`; sem sessão → 401.
- **`env.schema.spec.ts`**: sem `DEV_USER_EMAIL`; `WEB_URL` obrigatório; aceita `NODE_ENV=production` (CA09).
- **Web**: `return-to.spec.ts` (caminhos internos, `//evil.com`, `/\evil.com`, `https://…`, `javascript:`, vazio, `/entrar`); `proxy.spec.ts` (sem cookie → redirect com `returnTo` e busca preservados; com cookie → segue); `api.spec.ts` (401 → um redirecionamento só; 401 no `/auth/login` ou na tela de login → nada, CA02 e CA03); `GuestGuard.spec.tsx` (com sessão vai para o `returnTo` ou para `/`; sem sessão mostra o formulário, CA04); `SignedInShell` (sem moldura enquanto carrega, CA13); `useLogin` (volta para o `returnTo`); `useLogout` (passa a esperar o `window.location.replace`).
- **Só manual (dev):** a navegação real sem cookie e com sessão expirada no navegador (CA01, CA02, CA04, CA13) e o seed com o seu `.env` (CA10).

## Riscos e rollback

| Risco                                                                                            | Mitigação                                                                                                                                       |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| O `.env` local de cada dev para de funcionar: a API exige `WEB_URL` e o seed exige `SEED_USER_*` | As mensagens dizem qual variável falta e onde; o README e os `.env.example` mostram os valores. Vai para "Como testar" no `implementation.md`   |
| O usuário `davi@tino.local` continua no seu banco local, com a senha antiga                      | O seed apaga e recria só o usuário do e-mail do `.env`. Se você usar outro e-mail, o antigo fica até um `pnpm db:reset`; aviso no "Como testar" |
| O rewrite do Next não repassar o `Origin`, e o 403 barrar o próprio web                          | Coberto pelo "Como testar" (criar uma transação pelo web); se acontecer, a checagem passa a aceitar também o `Referer`, decisão registrada      |
| O `trust proxy` com valor 1 confiar num `X-Forwarded-For` forjado sem o Next na frente           | Em dev a API sempre fica atrás do Next; o valor do log é só informativo. A T49 (bloqueio por IP) revisa antes de usar o IP para bloquear        |
| Esquecer o `authenticate` numa rota futura                                                       | O `route-coverage.spec.ts` falha                                                                                                                |
| Mudança de contrato `GET /me` → `GET /auth/me`                                                   | Web e API mudam no mesmo PR; não há outro cliente                                                                                               |

**Rollback:** reverter o PR. Não há migration. Ao voltar, é preciso restaurar o `DEV_USER_EMAIL` no `.env` da API.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`: não há
- [x] Nova dependência: `bcrypt` e `@types/bcrypt` no `@repo/database` (já usados pela API; aprovado na Dúvida 2)
- [x] Mudança de contrato de API: `GET /me` → `GET /auth/me` (`{ user }`), e escrita de outra origem passa a dar 403
- [x] Mudança em autenticação ou sessão: toda a feature
