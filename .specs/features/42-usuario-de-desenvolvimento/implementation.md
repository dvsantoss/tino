# Implementação — #42 Usuário de desenvolvimento no lugar da sessão

> Memória da feature para o próximo dev ou agente. "Estado atual" é reescrito a cada sessão; as outras seções só crescem. Nada vira ✅ sem evidência.

## Estado atual

- **Status:** concluída com pendências
- **Atualizado em:** 2026-11-28 · **Branch:** `chore/42-usuario-de-desenvolvimento`
- **Feito:** T01–T05. API e web verificados com testes, `curl` na API real e no rewrite do web, e a subida recusada nos casos de erro
- **Falta:** ver o avatar no navegador, com a API no ar e fora dele (CA07 e CA08 nos itens manuais), que fica com o dev
- **Próximo passo:** o dev segue "Como testar"; depois, commit e PR. Em seguida, a T09 (contas)

## O que foi implementado

### API

- `shared/config/env.schema.ts`: o `envSchema`, com `NODE_ENV` (padrão `development`) e `DEV_USER_EMAIL` (`z.email()`); um `refine` recusa `production` com `PRODUCTION_DEV_USER_MESSAGE`. O `env.ts` só valida o `process.env` com ele e encerra o processo se houver erro.
- `shared/errors/http-error.ts`: a base `HttpError(status, message)`.
- `shared/middlewares/error-handler.ts`: responde `{ message }`; loga os 5xx de `HttpError` e o erro completo dos desconhecidos, que saem como "Erro interno no servidor.".
- `shared/middlewares/current-user.ts`: `currentUser(email)` faz `findUnique` pelo e-mail a cada requisição e grava `req.userId`; sem usuário, lança `HttpError(500, 'Usuário de desenvolvimento <email> não encontrado. Rode pnpm db:seed.')`.
- `shared/types/express.d.ts`: `Request.userId: string`.
- `modules/users/`: `GET /me` → `getMe` → `getUserProfile(userId)`, com `select` de `id`, `name` e `email`; 404 se o registro sumir no meio.
- `server.ts`: `createServer({ devUserEmail = env.DEV_USER_EMAIL })` monta `json` → `healthRouter` → `currentUser` → `usersRouter` → `errorHandler`.
- `shared/testing/test-server.ts`: `startTestServer(options)` sobe o servidor em porta 0 e devolve `baseUrl` e `close`. **Não estava no plano**: os testes de rota da T09 vão repetir esse trecho, e ele já aparecia no `health.routes.spec.ts` (que não foi mexido).
- `vitest.config.ts` com `DEV_USER_EMAIL: 'dev@test.local'` e `.env.example` com `DEV_USER_EMAIL=davi@tino.local`.

### Web

- Dependências `@tanstack/react-query` `^5.108.4` e `axios` `^1.21.1`.
- `next.config.ts`: `rewrites` de `/api/:path*` para `${API_URL}/:path*`, com `API_URL` padrão `http://localhost:3333`.
- `shared/lib/api.ts` (`baseURL: '/api'`), `shared/providers/QueryProvider.tsx` (no `app/layout.tsx`), `shared/services/currentUser.ts` (`getCurrentUser`, tipo `CurrentUser`) e `shared/hooks/useCurrentUser.ts` (`queryKey: ['me']`, `staleTime: Infinity`).
- `AppShell` virou `'use client'`, perdeu a prop `user` e passa `useCurrentUser().data` ao `NavRail`.

## Decisões

| Data       | Decisão                                                                      | Por quê                                                                                                                             | Quem decidiu   |
| ---------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 2026-11-28 | Sugestões das 6 dúvidas da spec aceitas                                      | —                                                                                                                                   | dev            |
| 2026-11-28 | Em produção, a API recusa sempre, com mensagem nova (não "Remova …")         | Sem a variável, a API também não teria usuário; a instrução levaria a um segundo erro                                               | plano aprovado |
| 2026-11-28 | Web fala com a API por `rewrites` do Next, sem CORS                          | Sem dependência na API; mesma origem facilita o cookie do login                                                                     | plano aprovado |
| 2026-11-28 | `createServer({ devUserEmail })`                                             | Testes usam os próprios usuários, sem depender do seed                                                                              | plano aprovado |
| 2026-11-28 | Helper `startTestServer` em `shared/testing`                                 | Evita repetir a subida do servidor em todo teste de rota                                                                            | agente         |
| 2026-11-28 | `rewrites: () => Promise.resolve([...])` em vez de `async () => [...]`       | A regra `require-await` acusa `async` sem `await`                                                                                   | agente         |
| 2026-11-28 | `eslint-disable-next-line no-unused-vars` no `errorHandler`                  | O Express só reconhece o handler de erro pelos 4 parâmetros, mesmo sem usar o `next`                                                | agente         |
| 2026-11-28 | Schema do `env` em `env.schema.ts`, testado direto; `parseEnv` do plano saiu | Regra do projeto: schema zod fica num arquivo `.schema` só dele. Testar o schema dispensa a função, que só repassava ao `safeParse` | dev            |

## Pegadinhas

- **O `.env` não sobrescreve o ambiente:** com `--env-file`, a variável que já existe no ambiente vence a do arquivo. Para testar a subida sem `DEV_USER_EMAIL` tendo a linha no `.env`, use `DEV_USER_EMAIL= node …` (vazio), não só omitir.
- **`pkill -f` com o próprio texto:** `pkill -f "dist/index.js"` num comando que contém esse texto derruba o próprio shell. Pare o processo pelo PID (`ss -ltnp` mostra quem ocupa a porta).
- **`env.ts` roda na importação:** qualquer teste que importe algo da API valida o `process.env` do Vitest; por isso o `vitest.config.ts` define `DEV_USER_EMAIL`. Variável obrigatória nova na API precisa entrar lá também.
- **`refine` do zod só roda com o objeto válido:** em produção com outro campo inválido, aparece só o erro do campo; a recusa de produção vem depois que ele for corrigido.

## Fora do escopo encontrado

| Data | O que foi encontrado                                                 | Onde | Severidade | O que estava sendo feito |
| ---- | -------------------------------------------------------------------- | ---- | ---------- | ------------------------ |
| —    | Nada novo (o aviso `noExternal` do tsdown já está registrado na T04) | —    | —          | —                        |

## Critérios de aceite

| CA   | Situação          | Evidência                                                                                                                                                  |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 | ✅                | `users.routes.spec.ts`; `curl localhost:3333/me` com o seed → `{"id":"01a2…","name":"Davi","email":"davi@tino.local"}`                                     |
| CA02 | ✅                | `/me` só responde com `req.userId` gravado pelo middleware; revisão: `getMe` lê `req.userId`, `getUserProfile` recebe `userId`, nenhum outro busca usuário |
| CA03 | ✅                | `users.routes.spec.ts`: apaga e recria com o mesmo e-mail e o próximo `/me` traz o id novo, com o mesmo servidor                                           |
| CA04 | ✅                | `users.routes.spec.ts`; na API real com `ninguem@tino.local`: `/me` → 500 com a mensagem, `/health` → 200, e a mensagem no console                         |
| CA05 | ✅                | `env.schema.spec.ts`; na API real com `DEV_USER_EMAIL=` → "Variáveis de ambiente inválidas: { DEV_USER_EMAIL: [ 'Invalid email address' ] }", exit 1       |
| CA06 | ✅                | `env.schema.spec.ts`; na API real com `NODE_ENV=production` → a mensagem de produção, exit 1                                                               |
| CA07 | ⚠️ não verificado | `AppShell.spec.tsx` (avatar com `aria-label` e inicial); `curl localhost:3000/api/me` pelo web → 200 com o Davi. Falta ver o avatar no navegador           |
| CA08 | ⚠️ não verificado | `AppShell.spec.tsx` (sem dado: moldura sem avatar e sem erro). Falta abrir o web com a API parada                                                          |
| CA09 | ✅                | README ("Usuário de desenvolvimento"), `CLAUDE.md` ("Usuário atual (até a T08)"), `backend.md` e `frontend.md`                                             |
| CA10 | ✅                | Ver "Validações"                                                                                                                                           |

## Validações

| Data       | Comando                | Resultado                                                                        |
| ---------- | ---------------------- | -------------------------------------------------------------------------------- |
| 2026-11-28 | `pnpm lint`            | ✅ sem erros                                                                     |
| 2026-11-28 | `pnpm format:check`    | ✅ depois de formatar `useCurrentUser.ts`                                        |
| 2026-11-28 | `pnpm typecheck`       | ✅ web e API                                                                     |
| 2026-11-28 | `pnpm test:cov`        | ✅ 326 testes: shared 250, web 48, database 18, API 10                           |
| 2026-11-28 | `pnpm build`           | ✅ web e API (aviso `noExternal` do tsdown, já conhecido)                        |
| 2026-11-28 | `curl` na API e no web | ✅ `/me` e `/health` na API; `/api/me` e `/contas` pelo web, todos como esperado |

## Como testar

1. Confira que `apps/api/.env` tem `DEV_USER_EMAIL=davi@tino.local`, rode `pnpm db:up`, `pnpm db:seed` e `pnpm dev`.
2. Abra http://localhost:3000: o avatar no pé do rail mostra **D**, e o leitor de tela anuncia "Davi" (CA07).
3. Abra http://localhost:3000/api/me: aparece `{ id, name, email }` do Davi (CA01).
4. Com o web aberto, rode `pnpm db:seed` de novo e recarregue `/api/me`: o id é outro, sem reiniciar a API (CA03).
5. Pare só a API e recarregue o web: a moldura aparece sem avatar e sem mensagem de erro (CA08).
6. Troque `DEV_USER_EMAIL` para um e-mail que não existe e suba a API: `/api/me` responde 500 com "Usuário de desenvolvimento … não encontrado. Rode pnpm db:seed." e `/health` continua 200 (CA04). Volte o valor.

## Para os guidelines

- Já subiram: o `currentUser` e o `req.userId` (`backend.md` e `CLAUDE.md`), o formato `{ message }` e o `errorHandler`, o `startTestServer`, o `/api` com `rewrites` e o `useCurrentUser` (`frontend.md`).
