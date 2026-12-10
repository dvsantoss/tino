# Implementação — #8 Sessão e proteção de rotas

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências (verificação manual do dev)
- **Atualizado em:** 2026-12-09 · **Branch:** `feat/8-sessao-e-protecao-de-rotas`
- **Feito:** T01–T07: seed pelo `.env`, `authenticate` em todas as rotas de dados, `GET /auth/me`, `sameOrigin`, fim do usuário de desenvolvimento, proxy do Next, `return-to`, interceptor do 401, `useSession`, `GuestGuard`, docs.
- **Falta:** o dev preencher os `.env` (ver "Como testar") e conferir no navegador os CAs marcados ⚠️.
- **Próximo passo:** "Como testar", passos 1 a 7.

## O que foi implementado

### Banco

- `seed/seed-user.ts`: `readSeedUser()` lê `SEED_USER_NAME`, `SEED_USER_EMAIL` e `SEED_USER_PASSWORD`, valida com os schemas do cadastro, junta os erros numa mensagem e recusa `NODE_ENV=production`.
- `seed()` recebe `{ user: { name, email, passwordHash }, today }`. O `seed/index.ts` valida, calcula o hash (`bcrypt`, `PASSWORD_SALT_ROUNDS`) e só então conecta.
- Saíram `SEED_PASSWORD` e `SEED_USER` (e o hash fixo) de `fixtures.ts` e do `index.ts`. `bcrypt` e `@types/bcrypt` entraram no `@repo/database`.
- `@repo/shared`: `PASSWORD_SALT_ROUNDS = 12`, usado pela API e pelo seed.

### API

- `load-user.ts`, `authenticate.ts` (`[authGuard, loadUser]`) e `same-origin.ts`. O `authGuard` e o `loadUser` apagam o cookie no 401 quando havia cookie (`rejectSessionCookie`).
- `authenticate` como primeiro handler de todas as rotas de `accounts`, `categories` e `transactions`. `GET /auth/me` → `{ user }`.
- `server.ts`: `trust proxy` = 1, `sameOrigin` antes dos routers, sem `currentUser`. `createServer()` e `startTestServer()` sem opções.
- `env`: sai `DEV_USER_EMAIL` e a trava de produção; entra `WEB_URL` (só `http`/`https`, guardado como origem).
- Removidos `current-user.ts` e o módulo `users` (o `/me` foi para `auth`).
- Testes: `sessionCookie(userId)` em `shared/testing/session.ts`; `src/route-coverage.spec.ts` e `src/isolation.spec.ts`.

### Web

- `src/proxy.ts` com `matcher` que exclui `/api`, arquivos do Next, ícones, manifest e as telas de entrada.
- `shared/lib/return-to.ts` (`sanitizeReturnTo`, `buildLoginUrl`, `currentReturnTo`, `consumeReturnTo`, `isAuthPath`).
- `api.ts`: `withCredentials` e `handleUnauthorized` (401 → login uma vez só, por navegação completa).
- `useSession` (`GET /auth/me`), `GuestGuard` no `(auth)/layout.tsx`, `SignedInShell` só com usuário, `AppShell` com `user` por prop.
- `useLogin` volta para o `returnTo`; `useLogin`/`useRegister` gravam o usuário no cache da sessão; `useLogout` faz `window.location.replace('/entrar')`.
- Removidos `shared/hooks/useCurrentUser.ts` e `shared/services/currentUser.ts`.

## Decisões

| Data       | Decisão                                                                                        | Por quê                                                                                                                                                                             | Quem decidiu |
| ---------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-09 | `useLogout` não chama mais `queryClient.clear()`; só `window.location.replace('/entrar')`      | O `clear()` com a moldura montada faria o `useSession` buscar de novo, levar 401 e o interceptor sobrescreveria a navegação com um `returnTo`. O recarregamento já descarta o cache | agente       |
| 2026-12-09 | `WEB_URL` aceita só `http`/`https` e é guardado como origem                                    | `localhost:3000` (sem esquema) passava como URL válida com origem `null`, e toda escrita levaria 403                                                                                | agente       |
| 2026-12-09 | O `returnTo` é lido de `window.location.search`, sem `useSearchParams`                         | O `useSearchParams` exigiria `<Suspense>` nas páginas de entrada; assim elas continuam estáticas                                                                                    | agente       |
| 2026-12-09 | O `route-coverage.spec.ts` também chama cada rota protegida sem cookie e espera 401            | Prova o comportamento, não só a ordem dos handlers; cobre o "sem sessão → 401" de todos os módulos num lugar só                                                                     | agente       |
| 2026-12-09 | Nome e e-mail fictícios dos testes (`Davi`, `davi@tino.local`) viraram `Ana`/`ana@exemplo.com` | Pedido do dev: o e-mail antigo não aparece mais no repositório                                                                                                                      | dev          |

## Tentado e descartado

- Seed como um arquivo `prisma/seed.sql` (bloco `DO` aplicado pelo `psql` do container a uma conta criada pelo cadastro, por e-mail) no lugar do seed em TypeScript — revertido pelo dev em 2026-12-10: o seed em código usa o Prisma tipado (o `tsc` pega mudança de schema), reaproveita `createDefaultCategories` e as cores de `@repo/shared`, roda em qualquer `DATABASE_URL` e tem testes no Vitest; o `.sql` duplicava regras e só quebraria ao rodar. As credenciais já ficavam fora do repositório com o `.env`.
- `z.url()` puro no `WEB_URL`: aceitava `localhost:3000`.
- Regex com caracteres de controle no `sanitizeReturnTo`: o ESLint (`no-control-regex`) recusa; virou `charCodeAt(0) < 0x20`.

## Pegadinhas

- **`.env` locais:** a API não sobe sem `WEB_URL` em `apps/api/.env`, e o seed não roda sem `SEED_USER_*` em `packages/database/.env`. O `DEV_USER_EMAIL` que estiver no seu `.env` é ignorado e pode ser apagado.
- O `next start` cria um processo filho (`next-server`): matar o `npx` não derruba a porta.
- O rewrite do Next repassa o `Origin` (verificado com `curl`); é isso que deixa o `sameOrigin` funcionar sem CORS.

## Fora do escopo encontrado

| Data       | O que foi encontrado                                                                                                 | Onde                                         | Severidade | O que estava sendo feito |
| ---------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------- | ------------------------ |
| 2026-12-09 | A senha e o e-mail antigos continuam no histórico do git e nas specs já entregues (T07, T42), por decisão (Dúvida 4) | commits antigos · `.specs/features/{7,42}-*` | baixa      | T06                      |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                                                      |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅ / ⚠️ navegador | `proxy.spec.ts`, `return-to.spec.ts`, `LoginForm.spec.tsx` (volta ao `returnTo`); `curl` no build: `/transacoes?de=…` sem cookie → 307 para `/entrar?returnTo=%2Ftransacoes%3Fde%3D2026-11-01` |
| CA02 | ✅ / ⚠️ navegador | `api.spec.ts` (redireciona com a página atual, uma vez só com três 401 juntos)                                                                                                                 |
| CA03 | ✅                | `api.spec.ts` (401 de `/auth/login` e na tela `/entrar` não redirecionam); `LoginForm.spec.tsx` (mensagem de credenciais)                                                                      |
| CA04 | ✅ / ⚠️ navegador | `GuestGuard.spec.tsx`                                                                                                                                                                          |
| CA05 | ✅                | `load-user.spec.ts`, `auth-guard.spec.ts`, `route-coverage.spec.ts` (toda rota protegida sem cookie → 401); `curl`: `/api/accounts` → 401                                                      |
| CA06 | ✅                | `isolation.spec.ts` (um servidor, duas sessões: listas, URL e corpo) + os casos de outro usuário dos testes de rota, agora com sessão                                                          |
| CA07 | ✅                | `route-coverage.spec.ts`; tirando o `authenticate` do `GET /categories`, 2 testes falharam; devolvido, 38 passaram                                                                             |
| CA08 | ✅                | `same-origin.spec.ts`; `curl` pelo rewrite do Next: `Origin` do web → 400 (passou para a validação), `Origin: https://evil.com` → 403                                                          |
| CA09 | ✅                | `env.schema.spec.ts` (sobe em produção, `WEB_URL` obrigatório); `git grep DEV_USER_EMAIL` vazio fora das specs antigas                                                                         |
| CA10 | ✅ / ⚠️ seed real | `seed.spec.ts` (grava nome, e-mail e hash recebidos; `bcrypt.compare` confere) e `seed-user.spec.ts`                                                                                           |
| CA11 | ✅                | `seed-user.spec.ts`; `pnpm db:seed` com o `.env` atual parou com "Defina SEED_USER_EMAIL…" antes de conectar                                                                                   |
| CA12 | ✅                | `git grep` por `davi@tino`, `Tino@2026`, o hash antigo e `DEV_USER_EMAIL` vazio fora de `.specs/features`                                                                                      |
| CA13 | ✅ / ⚠️ navegador | `SignedInShell.spec.tsx` (sem moldura carregando ou sem sessão)                                                                                                                                |
| CA14 | ✅                | `CLAUDE.md`, `backend.md`, `frontend.md` e `README.md` atualizados                                                                                                                             |
| CA15 | ✅                | Validações abaixo                                                                                                                                                                              |

## Validações

| Data       | Comando             | Resultado                                                            |
| ---------- | ------------------- | -------------------------------------------------------------------- |
| 2026-12-09 | `pnpm lint`         | ok                                                                   |
| 2026-12-09 | `pnpm format:check` | ok                                                                   |
| 2026-12-09 | `pnpm typecheck`    | ok                                                                   |
| 2026-12-09 | `pnpm test`         | 1.323 testes ok (shared 355 · web 545 · database 37 · api 386)       |
| 2026-12-09 | `pnpm build`        | ok; o web lista `ƒ Proxy (Middleware)` e as páginas seguem estáticas |

## Divergências do design

- Nenhuma: sem tela nova.

## Como testar

1. Em `apps/api/.env`: adicione `WEB_URL=http://localhost:3000` e apague o `DEV_USER_EMAIL`.
2. Em `packages/database/.env`: preencha `SEED_USER_NAME`, `SEED_USER_EMAIL` e `SEED_USER_PASSWORD` (senha com maiúscula, minúscula, número e símbolo). Rode `pnpm db:seed`: aparece "Seed concluído: <seu e-mail> recriado com N transações.". O usuário antigo `davi@tino.local` só some com `pnpm db:reset`.
3. `pnpm dev`, numa janela anônima: abra `http://localhost:3000/transacoes`. Esperado: vai para `/entrar?returnTo=%2Ftransacoes`, sem a moldura piscar antes.
4. Entre com o e-mail e a senha do passo 2. Esperado: volta para `/transacoes` com os dados de exemplo; o avatar mostra o nome do `.env`.
5. Com a sessão aberta, abra `/entrar` e `/criar-conta`. Esperado: vai para a Visão geral.
6. Sessão que cai: no DevTools → Application → Cookies, apague o `session` e clique em outra aba do app (ou recarregue). Esperado: vai para o login com o `returnTo` da página.
7. Crie uma conta nova em `/criar-conta` e confira que a Visão geral está vazia (só os dados dela), e não com os do usuário de exemplo. Crie uma transação para confirmar que a escrita pelo web não leva 403.

## Para os guidelines

- Feito nesta task: `authenticate` por rota, `PUBLIC_ROUTES`, `sameOrigin`, `trust proxy`, `sessionCookie` nos testes (`backend.md`); proxy, `return-to`, interceptor, `useSession`, `GuestGuard` e logout com navegação completa (`frontend.md`).
