# Plano — #42 Usuário de desenvolvimento no lugar da sessão

> Escrito depois da spec aprovada e aprovado pelo dev antes do código.

- **Status:** Aprovado
- **Spec:** [spec.md](spec.md)
- **Branch:** `chore/42-usuario-de-desenvolvimento`

## Abordagem

- **Middleware `currentUser(email)` na API.** Recebe o e-mail, procura o usuário a cada requisição (`findUnique` pelo índice único de `email`, Dúvida 2) e grava `req.userId`. É montado no `server.ts` depois do `healthRouter` e antes de qualquer rota de dados, então o `/health` nunca passa por ele (Dúvida 6). Na T08, ele é trocado pelo `authGuard`, que também grava `req.userId`; nenhum módulo muda (RN02).
- **O e-mail entra por parâmetro.** `createServer({ devUserEmail })` usa `env.DEV_USER_EMAIL` como padrão. Os testes passam o e-mail de um usuário criado por eles e nunca dependem do seed.
- **`env.ts` vira testável.** A validação passa para uma função pura `parseEnv(source)`, que devolve os dados ou os erros; o módulo continua lendo `process.env` e encerrando o processo com a mesma mensagem de hoje. Sem isso, testar o CA05 e o CA06 exigiria encerrar o próprio processo do Vitest.
- **Erros com classe e handler únicos.** Entra o `shared/errors/http-error.ts` previsto no `backend.md`, com a base `HttpError` (status e mensagem), e um `errorHandler` no fim do `server.ts`, que responde `{ message }`. O Express 5 já leva ao handler os erros lançados em middlewares `async`. A T09 acrescenta `NotFoundError`, `ValidationError` etc. sobre a mesma base.
- **O web fala com a API pela mesma origem.** Um `rewrites` no `next.config.ts` manda `/api/*` para a API (`API_URL`, padrão `http://localhost:3333`). O navegador só enxerga `localhost:3000`, então não há CORS para configurar nem dependência nova na API. Alternativa descartada: o pacote `cors` na API, que seria mais uma dependência e mais uma configuração para acertar quando o login usar cookie.
- **Camada de dados mínima no web (Dúvida 1).** `shared/lib/api.ts` (axios com `baseURL: '/api'`; o JWT e o 401 entram na T08), um `QueryProvider` no layout raiz e o hook `useCurrentUser`. Ficam em `shared` porque o usuário atual é usado pela moldura e, depois, pelo login, não por um domínio só.
- **`AppShell` vira componente cliente.** Ele chama `useCurrentUser()` e entrega o nome ao `NavRail`, que já aceita `user` desde a T04. Sem dado (carregando ou erro), não há avatar (Dúvida 5). As páginas continuam componentes de servidor, porque o `children` atravessa o componente cliente sem virar cliente.

### Ajuste na mensagem da Dúvida 4

A mensagem aprovada pede "Remova DEV_USER_EMAIL", mas, sem a variável, a API também não sobe, porque não tem de onde tirar o usuário até a T08. A instrução levaria o dev a um segundo erro. Proponho recusar **sempre** em produção, com uma mensagem que não promete uma saída que não existe:

> **"Sem login, a API não roda em produção: o usuário de desenvolvimento (DEV_USER_EMAIL) é só para desenvolvimento. O login chega na T08."**

Se preferir manter o texto original, a regra fica "em produção, `DEV_USER_EMAIL` é proibido; fora dela, obrigatório", e a API em produção sobe sem usuário, com todas as rotas de dados respondendo erro.

## O que já existe e será reaproveitado

- `prisma` de `@shared/database/prisma.js`, apontado para o `tino_test` nos testes pelo `vitest.config.ts`.
- O padrão do `health.routes.spec.ts`: servidor real em porta 0 e `fetch`.
- `Avatar` e o `user` opcional do `NavRail` (T04), com o nome acessível e a inicial.
- O padrão de teste do web: `renderToStaticMarkup` com `vi.mock`.

## Mudanças por camada

### Banco

Nenhuma. O índice único de `users.email` já existe.

### API

**Configuração** (`shared/config/env.ts`)

```ts
NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
DEV_USER_EMAIL: z.email(),
// + refine: NODE_ENV === 'production' → erro com a mensagem acima
```

O Vitest já define `NODE_ENV=test`; o `tsx watch` não define, então vale o padrão `development`. O `vitest.config.ts` passa um `DEV_USER_EMAIL` fixo (`dev@test.local`), só para o `env` validar; os testes de rota usam o e-mail dos usuários que eles mesmos criam.

**Middleware** (`shared/middlewares/current-user.ts`)

```ts
export function currentUser(email: string): RequestHandler;
// achou: req.userId = user.id; next()
// não achou: lança HttpError(500, 'Usuário de desenvolvimento <email> não encontrado. Rode pnpm db:seed.')
```

`req.userId: string` é declarado em `shared/types/express.d.ts` (ampliação do `Request` do Express). Ficar num `.d.ts` evita a regra `no-namespace` do `typescript-eslint`, que libera arquivos de declaração.

**Erros** (`shared/errors/http-error.ts` e `shared/middlewares/error-handler.ts`)

| Erro                     | Status | Corpo                                      | Console                    |
| ------------------------ | ------ | ------------------------------------------ | -------------------------- |
| `HttpError`              | o dele | `{ message }`                              | só os 5xx, com a mensagem  |
| qualquer outro (`Error`) | 500    | `{ message: 'Erro interno no servidor.' }` | o erro completo, com stack |

**Usuário atual** (`modules/users/`)

| Método | Caminho | Passa pelo `currentUser` | Resposta                         |
| ------ | ------- | ------------------------ | -------------------------------- |
| `GET`  | `/me`   | sim                      | `200 { id, name, email }` (CA01) |

`users.controller.ts` lê `req.userId` e chama `getUserProfile(userId)` (`users.service.ts`), que faz `findUnique` com `select` de `id`, `name` e `email`. Sem registro (apagado entre o middleware e o service), lança `HttpError(404, 'Usuário não encontrado.')`.

**`server.ts`**

```ts
export function createServer({ devUserEmail = env.DEV_USER_EMAIL } = {}) {
  // json → healthRouter → currentUser(devUserEmail) → usersRouter → errorHandler
}
```

### Web

| Arquivo                                 | O que faz                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `next.config.ts`                        | `rewrites`: `/api/:path*` → `${API_URL}/:path*`; `API_URL` cai em `http://localhost:3333` quando não definido       |
| `shared/lib/api.ts`                     | `axios.create({ baseURL: '/api' })`                                                                                 |
| `shared/providers/QueryProvider.tsx`    | Cliente; cria um `QueryClient` por aba (`useState`) e envolve o app                                                 |
| `shared/services/currentUser.ts`        | `getCurrentUser()`: `GET /me` → `CurrentUser` (`{ id, name, email }`)                                               |
| `shared/hooks/useCurrentUser.ts`        | `useQuery({ queryKey: ['me'], queryFn: getCurrentUser, staleTime: Infinity })`: o usuário não muda durante a visita |
| `app/layout.tsx`                        | Envolve o `<body>` com o `QueryProvider`                                                                            |
| `shared/components/layout/AppShell.tsx` | `'use client'`; tira a prop `user` e passa `useCurrentUser().data` ao `NavRail`                                     |

## Arquivos

| Ação    | Arquivo                                                   | Motivo                                             |
| ------- | --------------------------------------------------------- | -------------------------------------------------- |
| alterar | `apps/api/src/shared/config/env.ts`                       | `parseEnv`, `NODE_ENV`, `DEV_USER_EMAIL`           |
| criar   | `apps/api/src/shared/config/env.spec.ts`                  | CA05 e CA06                                        |
| criar   | `apps/api/src/shared/errors/http-error.ts`                | Base dos erros da API                              |
| criar   | `apps/api/src/shared/middlewares/error-handler.ts`        | Resposta `{ message }` e log dos 5xx               |
| criar   | `apps/api/src/shared/middlewares/current-user.ts`         | Usuário atual                                      |
| criar   | `apps/api/src/shared/types/express.d.ts`                  | Tipo de `req.userId`                               |
| criar   | `apps/api/src/modules/users/users.routes.ts`              | `GET /me`                                          |
| criar   | `apps/api/src/modules/users/users.controller.ts`          | Lê `req.userId`                                    |
| criar   | `apps/api/src/modules/users/users.service.ts`             | `getUserProfile(userId)`                           |
| criar   | `apps/api/src/modules/users/users.routes.spec.ts`         | CA01–CA04                                          |
| alterar | `apps/api/src/server.ts`                                  | Opção `devUserEmail`, middleware, rotas e handler  |
| alterar | `apps/api/vitest.config.ts`                               | `DEV_USER_EMAIL` dos testes                        |
| alterar | `apps/api/.env.example`                                   | `DEV_USER_EMAIL=davi@tino.local`, com comentário   |
| alterar | `apps/web/package.json`                                   | `@tanstack/react-query` e `axios`                  |
| alterar | `apps/web/next.config.ts`                                 | `rewrites` para a API                              |
| criar   | `apps/web/src/shared/lib/api.ts`                          | Cliente HTTP                                       |
| criar   | `apps/web/src/shared/providers/QueryProvider.tsx`         | TanStack Query                                     |
| criar   | `apps/web/src/shared/services/currentUser.ts`             | `getCurrentUser`                                   |
| criar   | `apps/web/src/shared/hooks/useCurrentUser.ts`             | Hook do usuário atual                              |
| alterar | `apps/web/src/app/layout.tsx`                             | `QueryProvider`                                    |
| alterar | `apps/web/src/shared/components/layout/AppShell.tsx`      | Nome do usuário no avatar                          |
| criar   | `apps/web/src/shared/components/layout/AppShell.spec.tsx` | CA07 e CA08                                        |
| alterar | `CLAUDE.md` · `README.md`                                 | Usuário de desenvolvimento e saída na T08 (CA09)   |
| alterar | `.specs/guidelines/backend.md` · `frontend.md`            | `currentUser`, erros `{ message }`, `/api` e query |

O seu `apps/api/.env` local precisa da linha `DEV_USER_EMAIL=davi@tino.local`. Ele fica fora do git, então não mexo nele: o README passa a pedir a linha, e eu aviso na entrega.

## Testes

| Arquivo                | Cenários                                                                                                                                                                                                                                                          | CA         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `env.spec.ts`          | válido em `development`; `NODE_ENV` ausente vira `development`; `DEV_USER_EMAIL` ausente ou inválido dá erro no campo; `production` dá erro com a mensagem                                                                                                        | CA05, CA06 |
| `users.routes.spec.ts` | cria um usuário com `uniqueEmail` e sobe o servidor com o e-mail dele: `GET /me` → 200 `{ id, name, email }`; apaga e recria com o mesmo e-mail → o próximo `GET /me` traz o id novo sem reiniciar; e-mail inexistente → 500 com a mensagem e `GET /health` → 200 | CA01–CA04  |
| `AppShell.spec.tsx`    | `useCurrentUser` mockado: com dado, avatar com `aria-label` do nome e a inicial; sem dado (carregando ou erro), sem avatar e sem texto de erro                                                                                                                    | CA07, CA08 |

O CA02 vem do `/me`, que só funciona se o middleware gravou `req.userId`, e da revisão (nenhum controller ou service busca usuário). Ficam manuais: o avatar no navegador com a API no ar e fora dele (CA07 e CA08), a mensagem do terminal ao subir sem a variável (CA05) e a leitura da documentação (CA09). CA10 com os quatro comandos da raiz.

## Riscos e rollback

| Risco                                                                                | Mitigação                                                                           |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Depois do merge, a API para de subir em quem não tem `DEV_USER_EMAIL` no `.env`      | A mensagem do `env` diz qual variável falta; README e `.env.example` trazem a linha |
| `API_URL` é lido quando o `next dev` ou o `next build` começa, não a cada requisição | Documentado no README: trocar a URL exige reiniciar o web                           |
| Uma consulta a mais por requisição                                                   | Busca por índice único, desprezível no uso local; sai na T08                        |
| `staleTime: Infinity` mostra nome antigo se o seed mudar o usuário com o web aberto  | Recarregar a página resolve; é só ambiente de desenvolvimento                       |

Rollback: sem migration. A mudança de contrato (`GET /me` e o corpo `{ message }`) só tem o web desta feature como cliente; reverter os commits basta.

## Autorizações necessárias

- [ ] Migration / `schema.prisma`
- [x] Nova dependência: `@tanstack/react-query` (5.x) e `axios` (1.x) no web, já previstas na stack do `CLAUDE.md`
- [x] Mudança de contrato de API: `GET /me` e o formato `{ message }` dos erros
- [x] Mudança em autenticação ou sessão: o `currentUser` ocupa o lugar da sessão até a T08
