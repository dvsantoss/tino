# tino

Gestão financeira pessoal: contas, categorias, transações, orçamentos e dashboard. Planejamento nas issues do GitHub, por milestone (ver `README.md`).

> O esqueleto do monorepo já existe (web com a moldura de navegação e páginas vazias, API com `GET /health`, `POST /auth/register` (cadastro público: cria o usuário e as categorias padrão numa transação e abre a sessão no cookie `HttpOnly` `session`), `POST /auth/login` (público: mesma resposta 401 para e-mail sem conta e senha errada, comparando com um hash "dummy"), `POST /auth/logout` (apaga o cookie sempre e, pelo `authGuard`, grava o `jti` em `revoked_sessions` até o token expirar, sem Redis) e `GET /auth/me` (`{ user }` da sessão); todas as outras rotas exigem sessão (ver "Sessão" abaixo); o CRUD de `/accounts` (com saldo atual, histórico de 6 meses e última transação calculados a partir das transações) e `GET /accounts/net-worth-history` (patrimônio dos 11 fins de mês anteriores e de hoje), o CRUD de `/categories` (categorias e subcategorias com lançamentos e total do mês; excluir com transações exige um destino), `POST /transactions` (receita ou despesa, em categoria ou subcategoria, ou transferência entre duas contas, gravada como duas pontas ligadas pelo `transferId`; o corpo é uma união pelo `type`, o valor chega positivo e a API grava com o sinal do tipo ou da ponta), `GET /transactions` (extrato do período paginado de 50 em 50, com a transferência numa linha só) e `GET /transactions/summary` (entradas, saídas, contagens e total de cada dia do período), as duas com busca e filtros opcionais (`q`, `accounts`, `categories`, `types`, `min`, `max`) montados num `where` único em `transactions.filters.ts`, `GET`, `PUT` e `DELETE /transactions/:id` (detalhe com o histórico de 6 meses da categoria, edição do formulário inteiro com nota e exclusão; a transferência abre pelo id de qualquer ponta, responde com o da saída e é editada e excluída nas duas pontas juntas, e trocar entre transferência e receita ou despesa é recusado), `GET /budgets?month=` e `GET /budgets/months` (orçamentos de um mês e o total de até 12 meses; cada mês é independente, sem herdar do anterior), `PUT /budgets` (substitui meses inteiros; categoria fora da lista fica sem orçamento, e o mesmo `PUT` desfaz a cópia) e `POST /budgets/copy` (copia um mês para os 12 seguintes, mantendo ou substituindo os que já têm orçamento, e devolve como estavam), a página Contas com patrimônio (variação e gráfico de 12 meses), lista, composição dos ativos e formulário de conta, a página Categorias com abas, lista, painel enxuto e formulários, a página Transações com o extrato agrupado por dia (resumo, tabela no desktop, lista no celular e "Carregar mais"), busca, chips e o modal "Filtros", com os filtros na URL, o detalhe da transação (painel à direita no desktop, tela cheia no celular, aberto por `?transacao=`, com edição, nota, exclusão confirmada e histórico da categoria; na transferência, De e Para no lugar de tipo, categoria e histórico), a página Orçamentos (mês na URL, `?mes=`; orçado por categoria de despesa, formulário do mês e o modal "Copiar do mês anterior" com a grade de 12 meses e "Desfazer"), o modal Nova transação montado na moldura (Despesa, Receita ou Transferência, com De e Para; botão nas topbars da Visão geral e de Transações, "+" da tab bar e tecla `N`; tela cheia com teclado numérico no celular), as páginas Criar conta (`/criar-conta`) e Entrar (`/entrar`), no grupo `(auth)` (tela dividida com o odômetro de juros compostos e o formulário; quem já entrou é levado à Visão geral), a proteção das telas internas (proxy do Next, moldura só com sessão e volta à página pedida depois do login), o "Sair" da moldura (menu do avatar no rail e item do "Mais" no celular), o banco `@repo/database` com schema, migration e seed, e os helpers de dinheiro e datas em `@repo/shared`). O restante da arquitetura abaixo é o **alvo**: ao criar arquivos novos, siga-a. Quando algo aqui deixar de bater com o código, atualize este arquivo.

## Como trabalhamos (SDD)

Toda feature passa por **spec → plano → tarefas → implementação**, com aprovação do dev entre as etapas. O fluxo, as regras e os templates estão em [`.specs/README.md`](.specs/README.md) — leia antes de começar qualquer feature.

## Stack

**Base** — o que usamos desde o início:

| Camada    | Tecnologia                                                  |
| --------- | ----------------------------------------------------------- |
| Monorepo  | pnpm workspaces · TypeScript                                |
| API       | Express 5 · zod · JWT (jsonwebtoken) · bcrypt               |
| Web       | Next 16 (App Router) · Tailwind v4 · TanStack Query · axios |
| Banco     | PostgreSQL · Prisma                                         |
| Build     | tsdown (API) · `next build` (web)                           |
| Qualidade | ESLint · Prettier · Vitest · husky + lint-staged            |

**Versões travadas de propósito:** TypeScript fica na 6.0 enquanto o `typescript-eslint` não aceitar a 7. As versões compartilhadas (`typescript`, `@types/node`, `vitest`) ficam no `catalog:` do `pnpm-workspace.yaml`; nos apps, use `"catalog:"`.

**Hash de senha:** bcrypt com 12 rounds (`apps/api/src/shared/utils/hash.ts`). Os componentes de UI são próprios, feitos a partir do design, em `src/shared/components` (T03).

**Candidatas para o futuro** — só entram quando uma feature precisar, com a necessidade justificada no `plan.md` e a autorização "Nova dependência" marcada:

| Tecnologia       | Quando faria sentido                                                        |
| ---------------- | --------------------------------------------------------------------------- |
| Redis (ioredis)  | Cache do dashboard, se as agregações ficarem lentas                         |
| S3/MinIO         | Anexar comprovantes ou importar extratos em arquivo                         |
| pino + Loki      | Logs estruturados e centralizados, quando houver deploy (até lá, `console`) |
| Cron (agendador) | Transações recorrentes ou lembretes de contas a vencer                      |

## Arquitetura

**apps/api** — Express 5 + TypeScript ESM. `index.ts` (boot) → `server.ts` (monta routers) → `src/modules/<dominio>/`. Cada módulo segue `*.routes.ts` → `*.controller.ts` → `*.service.ts`, com `*.schema.ts` (zod) e testes `*.spec.ts` colocados ao lado do arquivo testado. Imports usam os aliases `@modules/*` e `@shared/*` **com extensão `.js`** (nodenext). O `server.ts` monta `express.json` → `sameOrigin` (CSRF) → routers → `errorHandler`; cada rota declara o próprio `authenticate`; erros são `HttpError` (`shared/errors`) e saem como `{ message }`.

**Sessão** — o usuário vem do cookie `HttpOnly` `session` (JWT com `sub` = id do usuário). Toda rota de dados começa com `authenticate` (`shared/middlewares/authenticate.ts` = `[authGuard, loadUser]`): o `authGuard` confere o token e se a sessão não foi encerrada; o `loadUser` relê o usuário no banco a cada requisição e grava `req.userId` (usuário apagado → 401). Controllers só leem `req.userId` e services recebem `userId` por parâmetro. As rotas públicas ficam em `PUBLIC_ROUTES` no `src/route-coverage.spec.ts`, que falha se alguma rota nova ficar sem `authenticate`. O `sameOrigin` recusa com 403 escrita cujo `Origin` não é `WEB_URL`. A API não sobe sem `WEB_URL`, `JWT_SECRET` (32+ caracteres) e `SESSION_TTL_SECONDS` (validade da sessão, em segundos, para o token e o cookie). Testes de rota usam `startTestServer()` e mandam `cookie: sessionCookie(userId)` (`shared/testing/session.ts`).

**apps/web** — Next 16 App Router. `src/app/(app)|(auth)` só monta páginas (o `layout.tsx` de `(app)` monta a moldura: rail, tab bar e `<main>`; cada página põe a própria `Topbar`; rotas em pt-BR, como `/transacoes`); a lógica vive em `src/domains/<dominio>/{components,hooks,services,schemas,utils}` e o reaproveitável em `src/shared`. O design de referência é o canvas do Claude Design (ver [`.specs/guidelines/frontend.md`](.specs/guidelines/frontend.md)) e deve ser replicado fielmente. Dados via TanStack Query (`QueryProvider` no layout raiz) sobre `shared/lib/api.ts` (axios com `baseURL: '/api'`, que o `rewrites` do `next.config.ts` repassa para `API_URL`; sem CORS). A sessão é só o cookie `HttpOnly` da API (o JavaScript nunca vê o token): o `src/proxy.ts` manda para `/entrar?returnTo=…` quem abre tela interna sem o cookie, o `SignedInShell` só monta a moldura com o usuário do `useSession` (`GET /auth/me`), o interceptor do `api.ts` leva ao login em 401 e o `GuestGuard` tira quem já entrou das telas de entrada; o retorno passa por `sanitizeReturnTo` (`shared/lib/return-to.ts`).

**packages/** — código compartilhado entre os apps, consumido direto do TypeScript (`main: src/index.ts`). `@repo/shared` tem os helpers de dinheiro, datas e períodos e a paleta de categorias (`CATEGORY_COLORS`) e os schemas zod de credenciais (`credentials.ts`: nome, e-mail e senha), usados por web, API e seed; seus imports internos levam extensão `.ts` (o Turbopack não traduz `.js` para `.ts`). `@repo/database` tem o banco (Prisma 7 + PostgreSQL 18 no Docker; client gerado em `src/generated`, fora do git). O CLI se configura em `prisma.config.ts`, que carrega o `.env` com `process.loadEnvFile()`; em runtime o pacote não lê env: a API chama `createPrismaClient(env.DATABASE_URL)`. `createDefaultCategories(db, userId)` cria as categorias padrão do usuário (idempotente); o seed e o cadastro a usam. O seed cria o usuário de exemplo com nome, e-mail e senha do `packages/database/.env` (`SEED_USER_*`, validados com as regras do cadastro e com a senha guardada só como hash); nenhuma credencial fica no código. Comandos: `pnpm db:up`, `db:migrate`, `db:seed`, `db:reset`. Uma candidata do futuro que entrar ganha seu próprio pacote (`@repo/cache`, `@repo/storage`…).

## Regras do domínio

- **Dados são do usuário**: toda leitura e escrita filtra pelo usuário da sessão. Um usuário nunca vê nem altera dado de outro — vale também para ids recebidos na URL.
- **Dinheiro é centavo inteiro** no banco, na API e nos cálculos; vira `R$ 1.234,56` só na exibição.
- **Data de transação é `YYYY-MM-DD`**, sem hora e sem conversão de fuso.
- **"Hoje" é o dia em `America/Sao_Paulo`**, em web e API (`today()` de `@repo/shared`).
- **Transferência não é receita nem despesa**: fica fora de tudo que soma receitas e despesas (resumo do extrato, totais e histórico de categoria e os gráficos de dashboard e orçamentos), mas move o saldo das duas contas. O patrimônio não muda. Gráfico novo de receitas e despesas filtra `type` em receita e despesa.

Detalhes por camada: [`backend.md`](.specs/guidelines/backend.md) · [`frontend.md`](.specs/guidelines/frontend.md).
